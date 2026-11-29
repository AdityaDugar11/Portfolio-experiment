"""Create a cached western dune refinement on the approved 05.1A mesh."""
import hashlib
import json
from pathlib import Path
import struct

import numpy as np
import shapely
from shapely.geometry import LineString, Polygon

EDGE_BITS = 20
EDGE_MASK = (1 << EDGE_BITS) - 1

# Metres are compressed into atlas relief. X and north are projected kilometres.
# Width and height give the large crescents; smaller, offset dunes link their horns.
CRESTS = (
    (-367, 146, 18, 5.3, .44), (-384, 119, 19, 6.7, .72),
    (-405, 92, 14, 5.4, .58), (-426, 69, 24, 8.7, .25),
    (-415, 47, 19, 7.2, .81), (-425, 26, 14, 5.6, .47),
    (-394, 12, 22, 7.2, .58), (-368, -23, 18, 6.4, .93),
    (-372, -52, 21, 7.7, .69), (-358, -76, 16, 5.3, .95),
    (-328, -105, 15, 4.9, .71), (-307, -132, 17, 4.1, .80),
    (-284, -166, 14, 3.3, .66), (-344, 125, 13, 4.0, .96),
    (-367, 81, 20, 4.6, .92), (-389, 62, 19, 5.8, .48),
    (-385, 34, 19, 5.6, .29), (-371, 15, 11, 3.7, .78),
    (-346, -2, 15, 4.4, .36), (-341, -37, 15, 4.1, .91),
    (-329, -68, 13, 3.5, .56), (-286, -100, 11, 2.6, 1.09),
    (-314, 108, 13, 3.1, .60), (-302, 87, 10, 2.1, .94),
    (-349, 60, 22, 3.7, .25), (-330, 33, 14, 2.5, .57),
    (-316, 3, 14, 2.8, .74), (-306, -19, 18, 2.7, .68),
    (-319, -48, 11, 2.9, .43), (-278, -56, 12, 1.6, .80),
)


def smooth(low, high, v):
    t = np.clip((v - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def crests(outline):
    rng = np.random.default_rng(80051)
    forms = []
    for x, n, width, height, angle in CRESTS:
        forms.append((x, n, width, height, angle))
        for _ in range(rng.integers(1, 3)):
            sx, sn = x + rng.uniform(-10, 21), n + rng.uniform(-17, 17)
            if shapely.contains_xy(outline, sx, sn):
                forms.append((sx, sn, width * rng.uniform(.29, .62),
                              height * rng.uniform(.24, .52), angle + rng.uniform(-.20, .20)))
    return [(*shape, rng.uniform(.48, .93), rng.uniform(-.30, .30),
             rng.uniform(.83, 1.28), rng.uniform(.56, .84)) for shape in forms]


def support(points, forms):
    x, n = points[:, 0], -points[:, 2]
    priority = np.zeros(len(x), dtype=np.uint8)
    for cx, cn, width, height, angle, curl, skew, wind, slip in forms:
        nearest = np.flatnonzero((abs(x - cx) < 2.25 * width + 10) &
                                 (abs(n - cn) < 2.25 * width + 10))
        dx, dn = x[nearest] - cx, n[nearest] - cn
        u = dx * np.cos(angle) + dn * np.sin(angle)
        v = -dx * np.sin(angle) + dn * np.cos(angle)
        s = v / width
        lead = u - width * (curl * s**2 + skew * s)
        outer = (abs(s) < 1.30) & (lead > -2.9 * width * wind) & (lead < height / slip + 5)
        fine = (abs(s) < 1.15) & (lead > -1.32 * width * wind - 2) & (lead < height / slip + 2)
        crest = fine & ((lead > -3) & (lead < height / slip + .75)) & (height >= 4.6)
        priority[nearest] = np.maximum(priority[nearest], outer.astype('uint8') + fine + crest)
    return priority


def edge_keys(a, b):
    return (np.minimum(a, b).astype('uint64') << EDGE_BITS) | np.maximum(a, b).astype('uint64')


def refine(points, faces, tiles, rim_edges, selected):
    a, b, c = faces.T
    edges = np.stack((edge_keys(a, b), edge_keys(b, c), edge_keys(c, a)), axis=1)
    split = np.setdiff1d(np.unique(edges[selected]), rim_edges, assume_unique=True)
    if not len(split):
        return points, faces, tiles
    indexed = np.searchsorted(split, edges)
    matches = (indexed < len(split)) & (split[np.minimum(indexed, len(split) - 1)] == edges)
    ids = np.where(matches, indexed + len(points), -1).astype('int32')
    pattern = matches @ [1, 2, 4]
    first = (split >> EDGE_BITS).astype('int32')
    second = (split & EDGE_MASK).astype('int32')
    new_points = (points[first] + points[second]) * .5
    new_faces = [faces[pattern == 0]]
    new_tiles = [tiles[pattern == 0]]
    for mask in range(1, 8):
        here = pattern == mask
        if not here.any():
            continue
        aa, bb, cc = faces[here].T
        ab, bc, ca = ids[here].T
        if mask in (2, 6):
            aa, bb, cc, ab, bc, ca = bb, cc, aa, bc, ca, ab
        elif mask in (4, 5):
            aa, bb, cc, ab, bc, ca = cc, aa, bb, ca, ab, bc
        if mask == 7:
            parts = ((aa, ab, ca), (ab, bb, bc), (ca, bc, cc), (ab, bc, ca))
        elif mask in (3, 5, 6):
            parts = ((aa, ab, cc), (ab, bb, bc), (ab, bc, cc))
        else:
            parts = ((aa, ab, cc), (ab, bb, cc))
        new_faces.extend(np.column_stack(part) for part in parts)
        new_tiles.extend([tiles[here]] * len(parts))
    return np.concatenate((points, new_points)), np.concatenate(new_faces), np.concatenate(new_tiles)


def relief(points, forms, rim, anchors):
    x, n = points[:, 0], -points[:, 2]
    heights = np.zeros(len(x), dtype='float32')
    for cx, cn, width, height, angle, curl, skew, wind, slip in forms:
        local = np.flatnonzero((abs(x - cx) < width * 3.6 + 6) & (abs(n - cn) < width * 3.6 + 6))
        dx, dn = x[local] - cx, n[local] - cn
        u = dx * np.cos(angle) + dn * np.sin(angle)
        v = -dx * np.sin(angle) + dn * np.cos(angle)
        s = v / width
        # Off-centre crest bow, unequal horns, and a shallow shoulder on the windward apron.
        crest = width * (curl * np.minimum(s**2, 1.4) + skew * s + .17 * s**3)
        lead = u - crest
        side = abs(s) * np.where(s < 0, 1.04 + skew * .42, 1.04 - skew * .42)
        shoulder = 1 - smooth(.27, 1.09, side)
        shoulder *= 1 - .18 * np.clip(side, 0, 1) + .09 * np.sin(s * 3.2 + skew) * np.minimum(side, 1)
        windward = np.maximum(-lead, 0) / (width * wind)
        climb = np.exp(-windward**1.8) * (1 - smooth(2.1, 2.8, windward))
        delta = .29
        rounded = np.where(lead > delta, lead, np.maximum(0., lead + delta)**2 / (4 * delta))
        reach = height / slip * (.44 + .56 * shoulder)
        slipface = np.maximum(1 - rounded / reach, 0)**1.13
        slipface *= 1 - smooth(.76, 1.04, rounded / reach)
        dune = height * shoulder * climb * slipface
        lower = np.minimum(heights[local], dune)
        join = .30 * (1 - smooth(0., .86, abs(heights[local] - dune))) * smooth(0., .60, lower)
        heights[local] = np.maximum(heights[local], dune) + join

    local = np.flatnonzero(heights > 0)
    ring = points[rim][:, (0, 2)]
    # A segment index keeps distances local even along the long state boundary.
    tree = shapely.STRtree([LineString([a, b]) for a, b in zip(ring, np.roll(ring, -1, axis=0))])
    pairs, distance = tree.query_nearest(shapely.points(points[local][:, (0, 2)]),
                                         all_matches=False, max_distance=5.1, return_distance=True)
    heights[local[pairs[0]]] *= smooth(.40, 4.9, distance)
    for ax, _, az in anchors:
        heights *= smooth(7, 14, np.hypot(x - ax, points[:, 2] - az))
    heights[rim] = 0
    return heights


def anchor_height(point, vertices, faces):
    eye = point[[0, 2]]
    triangles = vertices[faces][:, :, (0, 2)]
    local = np.flatnonzero(((triangles.min(axis=1) <= eye) & (triangles.max(axis=1) >= eye)).all(axis=1))
    for i in local:
        a, b, c = triangles[i]
        u, v = np.linalg.solve(np.column_stack((b - a, c - a)), eye - a)
        if min(u, v, 1 - u - v) >= -1e-6:
            return float(vertices[faces[i], 1] @ [1 - u - v, u, v])
    raise RuntimeError('Anchor is outside the desert mesh')


def generate(out, atomic_write, force=False):
    base_path = out / 'terrain.bin'
    anchors_path = out / 'anchors.json'
    payload = out / 'desert.bin'
    metadata = out / 'desert-cache.json'
    base = base_path.read_bytes()
    sources = [base, anchors_path.read_bytes(), Path(__file__).read_bytes()]
    signature = hashlib.sha256(b''.join(sources)).hexdigest()
    if not force and payload.is_file() and metadata.is_file():
        if json.loads(metadata.read_text())['source_sha256'] == signature:
            print('Desert cache is current. No geometry regenerated.', flush=True)
            return

    magic, vertices, indices, rim_size, tile_count = struct.unpack_from('<4s4I', base)
    if magic != b'RJ51':
        raise ValueError('Desert refinement requires the approved foundation cache')
    counts = np.frombuffer(base, '<u4', tile_count, 20)
    offset = 20 + counts.nbytes
    original = np.frombuffer(base, '<f4', vertices * 3, offset).reshape(-1, 3)
    source_faces = np.frombuffer(base, '<i4', indices, offset + original.nbytes).reshape(-1, 3)
    rim = np.frombuffer(base, '<i4', rim_size, offset + original.nbytes + source_faces.nbytes)
    ring_edges = np.sort(edge_keys(rim, np.roll(rim, -1)))
    outline = Polygon(original[rim][:, (0, 2)] * [1, -1])
    forms = crests(outline)
    tiles = np.repeat(np.arange(tile_count, dtype='uint8'), counts // 3)
    points, faces = original, source_faces
    for level in (1, 2, 3):
        centroids = points[faces].mean(axis=1)
        selected = support(centroids, forms) >= level
        if selected.any():
            points, faces, tiles = refine(points, faces, tiles, ring_edges, selected)
        if len(points) >= 180_000 or len(faces) >= 260_000:
            raise RuntimeError('Desert mesh exceeded its 260k roof-triangle budget')

    a, b, c = faces.T
    edges, counts_per_edge = np.unique(np.concatenate((edge_keys(a, b), edge_keys(b, c), edge_keys(c, a))),
                                        return_counts=True)
    assert counts_per_edge.max() == 2 and np.array_equal(edges[counts_per_edge == 1], ring_edges)
    anchors = np.asarray([site['foundation_xyz_km'] for site in json.loads(sources[1])['chapters']])
    dune = relief(points, forms, rim, anchors)
    points[:, 1] += dune
    assert np.array_equal(points[rim], original[rim]), 'Approved state rim moved'
    for anchor in anchors:
        assert abs(anchor_height(anchor, points, faces) - anchor_height(anchor, original, source_faces)) < .00001
    face_counts = np.bincount(tiles, minlength=tile_count) * 3
    order = np.argsort(tiles, kind='stable')
    untouched = (face_counts == counts).sum()

    def write(out_file):
        out_file.write(struct.pack('<4s4I', b'RJD1', vertices, len(points), faces.size, tile_count))
        for values, dtype in ((face_counts, '<u4'), (points, '<f4'), (dune, '<f4'), (faces[order], '<u4')):
            values.astype(dtype, copy=False).tofile(out_file)

    detail = {
        'source_sha256': signature, 'base_vertices': vertices, 'vertices': len(points),
        'base_triangles': indices // 3, 'roof_triangles': len(faces), 'rim_vertices': len(rim),
        'unrefined_tile_count': int(untouched),
        'refined_tiles': np.flatnonzero(face_counts != counts).tolist(),
        'dune_forms': len(forms), 'displaced_vertices': int(np.count_nonzero(dune)),
        'peak_dune_relief_atlas_units': round(float(dune.max()), 3),
    }
    atomic_write(payload, write)
    atomic_write(metadata, lambda file: file.write((json.dumps(detail, indent=2) + '\n').encode()))
    print(json.dumps(detail), flush=True)
