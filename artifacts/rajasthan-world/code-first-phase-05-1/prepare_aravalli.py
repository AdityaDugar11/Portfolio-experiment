"""Refine the measured Aravalli corridor on the approved desert mesh."""
import hashlib
import json
from pathlib import Path
import struct

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
import shapely
from shapely.geometry import LineString

from prepare_desert import EDGE_BITS, EDGE_MASK, anchor_height, edge_keys, refine, smooth

# Projected east/north coordinates in km. These corridors select measured terrain.
SPINE = ((-140, -232), (-102, -213), (-70, -189), (-49, -161), (-24, -119), (7, -75),
         (42, -34), (69, 9), (89, 47), (126, 91), (157, 136), (176, 171))
BRANCH = ((112, 49), (154, 60), (185, 83), (207, 115), (223, 151))
FOOTHILLS = ((-77, -214), (-47, -251), (-20, -269), (2, -299))
ROOF_LIMIT = 302_200


def corridor(x, north, line, inner, outer):
    distance = np.full_like(x, np.inf)
    for (ax, ay), (bx, by) in zip(line, line[1:]):
        dx, dy = bx - ax, by - ay
        t = np.clip(((x - ax) * dx + (north - ay) * dy) / (dx * dx + dy * dy), 0, 1)
        distance = np.minimum(distance, np.hypot(x - ax - dx * t, north - ay - dy * t))
    return 1 - smooth(inner, outer, distance)


def sample(height, xs, ns, x, north):
    ix = (x - xs[0]) / (xs[1] - xs[0])
    iy = (north - ns[0]) / (ns[1] - ns[0])
    return map_coordinates(height, [iy, ix], order=1, mode='nearest', prefilter=False)


def nested_elevation(height, x, north, path, sigma, fade):
    with np.load(path) as grid:
        xs, ns = grid['x'], grid['y']
        window = np.minimum(np.minimum(x - xs[0], xs[-1] - x), np.minimum(north - ns[0], ns[-1] - north))
        selected = window > 0
        if selected.any():
            detail = gaussian_filter(grid['z'], sigma)
            weight = smooth(0, fade, window[selected])
            height[selected] += (sample(detail, xs, ns, x[selected], north[selected]) - height[selected]) * weight


def generate(out, measured, atomic_write, force=False):
    base = out / 'terrain.bin'
    desert = out / 'desert.bin'
    anchors_path = out / 'anchors.json'
    regional, mewar, native = [measured / file for file in ('regional-mesh.npz', 'mewar-mesh.npz', 'native-mesh.npz')]
    payload, metadata = out / 'aravalli.bin', out / 'aravalli-cache.json'
    digest = hashlib.sha256()
    for path in (base, desert, anchors_path, regional, mewar, native, Path(__file__), Path(__file__).with_name('prepare_desert.py')):
        with path.open('rb') as stream:
            while block := stream.read(65536):
                digest.update(block)
    signature = digest.hexdigest()
    if not force and payload.is_file() and metadata.is_file():
        if json.loads(metadata.read_text())['source_sha256'] == signature:
            print('Aravalli cache is current. No geometry regenerated.', flush=True)
            return

    foundation = base.read_bytes()
    magic, nv, ni, nr, nt = struct.unpack_from('<4s4I', foundation)
    assert magic == b'RJ51'
    rim = np.frombuffer(foundation, '<i4', nr, 20 + 4 * nt + 12 * nv + 4 * ni)
    rim_edges = np.sort(edge_keys(rim, np.roll(rim, -1)))
    approved = desert.read_bytes()
    magic, base_vertices, vertex_count, index_count, tile_count = struct.unpack_from('<4s4I', approved)
    assert magic == b'RJD1' and base_vertices == nv and tile_count == nt
    counts = np.frombuffer(approved, '<u4', nt, 20)
    offset = 20 + 4 * nt
    original = np.frombuffer(approved, '<f4', vertex_count * 3, offset).reshape(-1, 3)
    dune_original = np.frombuffer(approved, '<f4', vertex_count, offset + original.nbytes)
    source_faces = np.frombuffer(approved, '<i4', index_count, offset + original.nbytes + dune_original.nbytes).reshape(-1, 3)
    anchors = np.asarray([site['foundation_xyz_km'] for site in json.loads(anchors_path.read_text())['chapters']])
    source_tiles = np.repeat(np.arange(nt, dtype='uint8'), counts // 3)

    with np.load(regional) as grid:
        xs, ns, measured_z = grid['x'], grid['y'], grid['z']
    measured_fine = gaussian_filter(measured_z, .84)
    flank = gaussian_filter(measured_z, 2.15)
    measured_band = gaussian_filter(measured_z, 1.25) - gaussian_filter(measured_z, 6.6)
    broad_band = flank - gaussian_filter(measured_z, 6.6)
    amplitude = np.sqrt(gaussian_filter(measured_band**2, 3.1))

    def region_at(x, north):
        primary = corridor(x, north, SPINE, 21, 83)
        branches = corridor(x, north, BRANCH, 9, 43) * .86
        foothills = corridor(x, north, FOOTHILLS, 16, 69) * .80
        return np.maximum(np.maximum(primary, branches), foothills)

    points, faces, tiles = original, source_faces, source_tiles
    for level, minimum, quota in ((1, 16., 10800), (2, 37., 10200), (3, 49., 4600)):
        center = points[faces].mean(axis=1)
        x, north = center[:, 0], -center[:, 2]
        score = region_at(x, north) * sample(amplitude, xs, ns, x, north)
        eligible = score > minimum
        if level == 3:
            eligible &= (x > -80) & (x < -21) & (north > -195) & (north < -120)
        candidates = np.flatnonzero(eligible)
        quota = min(quota, (ROOF_LIMIT - len(faces)) // 6)
        if quota == 0 or len(candidates) == 0:
            continue
        if len(candidates) > quota:
            candidates = candidates[np.argsort(score[candidates], kind='stable')[-quota:]]
        picked = np.zeros(len(faces), dtype=bool)
        picked[candidates] = True
        points, faces, tiles = refine(points, faces, tiles, rim_edges, picked)

    # Blend measured high-resolution detail into the regional DEM across the nested cache margins.
    x, north = points[:, 0], -points[:, 2]
    region = region_at(x, north)
    energy = sample(amplitude, xs, ns, x, north)
    band = sample(broad_band, xs, ns, x, north)
    precise = sample(measured_fine, xs, ns, x, north)
    nested_elevation(precise, x, north, mewar, 4.1, 12.)
    nested_elevation(precise, x, north, native, 10.5, 8.)
    exposure = region * smooth(11, 53, energy)
    shoulder = sample(flank, xs, ns, x, north)
    local = precise - shoulder
    atlas_elevation = (shoulder + np.where(local > 0, local * .53, local * .82)) * .028
    measured_shape = np.where(band >= 0, band * .40, band * .43) * .028
    relief = np.clip(atlas_elevation - points[:, 1] + measured_shape, -6.1, 6.3)

    near_rim = np.flatnonzero(exposure > 0)
    ring = points[rim][:, (0, 2)]
    tree = shapely.STRtree([LineString([a, b]) for a, b in zip(ring, np.roll(ring, -1, axis=0))])
    pairs, distance = tree.query_nearest(shapely.points(points[near_rim][:, (0, 2)]),
                                         all_matches=False, max_distance=6.5, return_distance=True)
    exposure[near_rim[pairs[0]]] *= smooth(.8, 6.4, distance)
    for ax, _, az in anchors:
        exposure *= smooth(5.3, 12., np.hypot(x - ax, points[:, 2] - az))
    exposure[rim] = 0
    exposure[:vertex_count][dune_original > 0] = 0

    a, b, c = faces.T
    edges, uses = np.unique(np.concatenate((edge_keys(a, b), edge_keys(b, c), edge_keys(c, a))), return_counts=True)
    assert uses.max() == 2 and np.array_equal(edges[uses == 1], rim_edges), 'Terrain seam changed'
    edge_a, edge_b = (edges >> EDGE_BITS).astype('int32'), (edges & EDGE_MASK).astype('int32')
    mountain_edges = (exposure[edge_a] > 0) | (exposure[edge_b] > 0)
    edge_a, edge_b = edge_a[mountain_edges], edge_b[mountain_edges]
    run = np.maximum(.16, np.hypot(x[edge_a] - x[edge_b], north[edge_a] - north[edge_b]))
    # Limit single-edge elevation jumps from atlas exaggeration while preserving cliff faces.
    height = points[:, 1] + relief * exposure
    for _ in range(4):
        cap = height.copy()
        np.minimum.at(cap, edge_a, height[edge_b] + run * 1.62)
        np.minimum.at(cap, edge_b, height[edge_a] + run * 1.62)
        height -= np.minimum(height - cap, np.maximum(0., height - points[:, 1] + 6.2)) * exposure
    change = height - points[:, 1]
    points = points.copy()
    points[:, 1] = height
    dune = np.zeros(len(points), dtype='float32')
    dune[:vertex_count] = dune_original
    rock = region * (.16 + .84 * smooth(13., 62., energy))
    rock *= (.78 + .22 * smooth(6.5, 23., atlas_elevation)) * (1 - smooth(.1, 1.6, dune))
    rock[rim] = 0

    assert np.array_equal(points[rim], original[rim]), 'Approved boundary moved'
    assert np.array_equal(points[:vertex_count][dune_original > 0], original[dune_original > 0])
    western = source_tiles % 4 == 0
    assert np.array_equal(faces[tiles % 4 == 0], source_faces[western]), 'Western tile topology changed'
    for anchor in anchors:
        assert abs(anchor_height(anchor, points, faces) - anchor_height(anchor, original, source_faces)) < .00002
    assert len(faces) <= ROOF_LIMIT and np.isfinite(points).all()
    updated_counts = np.bincount(tiles, minlength=nt) * 3
    order = np.argsort(tiles, kind='stable')

    def write(stream):
        stream.write(struct.pack('<4s4I', b'RJA1', nv, len(points), faces.size, nt))
        for values, dtype in ((updated_counts, '<u4'), (points, '<f4'), (dune, '<f4'),
                              (rock, '<f4'), (faces[order], '<u4')):
            values.astype(dtype, copy=False).tofile(stream)

    report = {
        'source_sha256': signature, 'vertices': len(points), 'roof_triangles': len(faces),
        'added_triangles': len(faces) - index_count // 3, 'rim_vertices': len(rim),
        'refined_tiles': np.flatnonzero(updated_counts != counts).tolist(),
        'modified_elevation_vertices': int(np.count_nonzero(abs(change) > .001)),
        'max_increment_atlas_units': round(float(change.max()), 3),
        'max_incision_atlas_units': round(float(change.min()), 3),
    }
    atomic_write(payload, write)
    atomic_write(metadata, lambda stream: stream.write((json.dumps(report, indent=2) + '\n').encode()))
    print(json.dumps(report), flush=True)
