"""Cache geographically grounded lakes, rivers, wet banks, and roads on the approved Aravalli mesh."""
import hashlib
import json
from pathlib import Path
import struct

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, label
from scipy.spatial import cKDTree
import shapely
from shapely.geometry import LineString, Polygon

from prepare_desert import smooth

X0, N0, X1, N1 = -500., -410., 505., 492.5
WIDTH, HEIGHT = 896, 804
MAGIC = b'RJW1'


def build_height_sampler(points, faces):
    tri = points[faces]
    xz = tri[:, :, [0, 2]]
    centroids = xz.mean(axis=1)
    tree = cKDTree(centroids)

    def sample(qx, qz):
        qx = np.atleast_1d(np.asarray(qx, dtype='float64'))
        qz = np.atleast_1d(np.asarray(qz, dtype='float64'))
        q = np.column_stack([qx, qz])
        _, cand = tree.query(q, k=20)
        out = np.empty(len(q), dtype='float32')
        for i in range(len(q)):
            px, pz = q[i]
            found = False
            for tid in cand[i]:
                a, b, c = xz[tid]
                v0x, v0z = b[0] - a[0], b[1] - a[1]
                v1x, v1z = c[0] - a[0], c[1] - a[1]
                det = v0x * v1z - v1x * v0z
                if abs(det) < 1e-10:
                    continue
                dx, dz = px - a[0], pz - a[1]
                u = (dx * v1z - v1x * dz) / det
                v = (v0x * dz - dx * v0z) / det
                if u >= -1e-3 and v >= -1e-3 and (u + v) <= 1.001:
                    w0, w1, w2 = 1.0 - u - v, u, v
                    out[i] = tri[tid, 0, 1] * w0 + tri[tid, 1, 1] * w1 + tri[tid, 2, 1] * w2
                    found = True
                    break
            if not found:
                out[i] = tri[cand[i, 0], :, 1].mean()
        return out

    return sample


def chaikin_ring(coords, passes=2):
    pts = np.asarray(coords[:-1], dtype='float64')
    if len(pts) < 3:
        return coords
    for _ in range(passes):
        nxt = np.roll(pts, -1, axis=0)
        q = 0.75 * pts + 0.25 * nxt
        r = 0.25 * pts + 0.75 * nxt
        pts = np.empty((len(pts) * 2, 2), dtype='float64')
        pts[0::2] = q
        pts[1::2] = r
    return np.vstack([pts, pts[:1]])


def extract_lakes(guides, spectral_path, safe_land):
    lakes = []
    for item in guides:
        if item['layer'] == 'lakes' and len(item['xyz']) > 5:
            poly = Polygon(np.asarray(item['xyz'])[:, :2]).buffer(0)
            for part in shapely.get_parts(poly.intersection(safe_land)):
                if part.geom_type == 'Polygon' and part.area >= 6.0:
                    lakes.append(part)

    with Image.open(spectral_path) as im:
        small = np.asarray(im.resize((WIDTH, HEIGHT), Image.Resampling.BOX), dtype='float32') / 255.0
    wet = small[:, :, 0]
    xs_g = X0 + (np.arange(WIDTH) + 0.5) * (X1 - X0) / WIDTH
    ns_g = N1 - (np.arange(HEIGHT) + 0.5) * (N1 - N0) / HEIGHT
    gx, gn = np.meshgrid(xs_g, ns_g)
    inside = shapely.contains_xy(safe_land, gx, gn)
    # Exclude arid western salt-flat noise; keep persistent eastern/southern reservoirs and lakes.
    lbl, _ = label((wet > 0.34) & inside & (gx > -140.0))
    areas = np.bincount(lbl.ravel())
    for cid in np.flatnonzero(areas[1:] >= 6) + 1:
        mask = (lbl == cid)
        ys, xs = np.where(mask)
        # Build polygon from dilated pixel squares so shorelines are organic and connected.
        pts = [Polygon([
            (X0 + x * (X1 - X0) / WIDTH, N1 - (y + 1) * (N1 - N0) / HEIGHT),
            (X0 + (x + 1) * (X1 - X0) / WIDTH, N1 - (y + 1) * (N1 - N0) / HEIGHT),
            (X0 + (x + 1) * (X1 - X0) / WIDTH, N1 - y * (N1 - N0) / HEIGHT),
            (X0 + x * (X1 - X0) / WIDTH, N1 - y * (N1 - N0) / HEIGHT),
        ]) for y, x in zip(ys, xs)]
        merged = shapely.union_all(pts).buffer(0.95, join_style='round').buffer(-0.72, join_style='round')
        for part in shapely.get_parts(merged.intersection(safe_land)):
            if part.geom_type == 'Polygon' and part.area >= 6.0:
                smooth_poly = Polygon(chaikin_ring(part.exterior.coords, passes=1)).buffer(0)
                if smooth_poly.is_valid and smooth_poly.area >= 6.0:
                    lakes.append(smooth_poly)

    merged_all = shapely.union_all(lakes).buffer(0.35, join_style='round').buffer(-0.35, join_style='round')
    result = [p for p in shapely.get_parts(merged_all) if p.geom_type == 'Polygon' and p.area >= 6.0]
    return sorted(result, key=lambda p: p.area, reverse=True)[:12]


def triangulate_lake(lake, sample_height):
    outer = lake.exterior.simplify(0.14)
    ring_xy = np.asarray(shapely.segmentize(outer, 1.30).coords)[:-1]
    if len(ring_xy) < 4:
        return None

    min_x, min_n, max_x, max_n = lake.bounds
    ix = np.arange(min_x + 0.8, max_x, 1.65)
    in_ = np.arange(min_n + 0.8, max_n, 1.65)
    if len(ix) and len(in_):
        gx, gn = np.meshgrid(ix, in_)
        cand = np.column_stack([gx.ravel(), gn.ravel()])
        inner_mask = shapely.contains_xy(lake.buffer(-0.45), cand[:, 0], cand[:, 1])
        interior_xy = cand[inner_mask]
    else:
        interior_xy = np.empty((0, 2), dtype='float64')

    from shapely.geometry import MultiPoint
    geom_for_tri = lake.union(MultiPoint(interior_xy)) if len(interior_xy) else lake
    tris = shapely.get_parts(shapely.constrained_delaunay_triangles(geom_for_tri))
    coords = shapely.get_coordinates(tris).reshape(-1, 4, 2)[:, :3]
    centers = coords.mean(axis=1)
    keep = shapely.contains_xy(lake, centers[:, 0], centers[:, 1])
    coords = coords[keep]
    if not len(coords):
        return None

    verts_xy, inv = np.unique(coords.reshape(-1, 2).round(4), axis=0, return_inverse=True)
    faces = inv.reshape(-1, 3)
    tri_xn = verts_xy[faces]
    signed = (tri_xn[:, 1, 0] - tri_xn[:, 0, 0]) * (tri_xn[:, 2, 1] - tri_xn[:, 0, 1]) - \
             (tri_xn[:, 1, 1] - tri_xn[:, 0, 1]) * (tri_xn[:, 2, 0] - tri_xn[:, 0, 0])
    faces = faces[np.abs(signed) > 1e-6]
    signed = signed[np.abs(signed) > 1e-6]
    faces[signed < 0] = faces[signed < 0, ::-1]

    shore_xy = np.asarray(outer.coords)
    shore_y = sample_height(shore_xy[:, 0], -shore_xy[:, 1])
    lake_level = float(np.percentile(shore_y, 50)) + 0.05

    terrain_y = sample_height(verts_xy[:, 0], -verts_xy[:, 1])
    dist_shore = shapely.distance(shapely.points(verts_xy), outer)
    t = np.clip(dist_shore / 0.85, 0.0, 1.0)
    target_y = np.maximum(lake_level, terrain_y + 0.03)
    shore_tuck = np.minimum(lake_level, terrain_y - 0.025)
    water_y = shore_tuck + (target_y - shore_tuck) * t
    depth = np.where(dist_shore < 0.06, 0.0, np.clip((water_y - terrain_y) / 0.38, 0.08, 1.0))

    xyz = np.column_stack([verts_xy[:, 0], water_y, -verts_xy[:, 1]]).astype('float32')
    return xyz, depth.astype('float32'), faces.astype('uint32')


def build_river_ribbon(line, name, sample_height):
    length = line.length
    if length < 6.0:
        return None
    steps = max(4, int(np.ceil(length / 1.8)))
    dists = np.linspace(0.0, length, steps + 1)
    pts = np.asarray([line.interpolate(d).coords[0][:2] for d in dists])
    tangents = np.zeros_like(pts)
    tangents[1:-1] = pts[2:] - pts[:-2]
    tangents[0] = pts[1] - pts[0]
    tangents[-1] = pts[-1] - pts[-2]
    norms = np.linalg.norm(tangents, axis=1, keepdims=True)
    tangents /= np.maximum(norms, 1e-6)
    normals = np.column_stack([-tangents[:, 1], tangents[:, 0]])

    base_w = 0.62 if name in ('Chambal', 'Banas') else 0.45
    offsets = np.array([-1.0, -0.45, 0.0, 0.45, 1.0], dtype='float64')
    depths_profile = np.array([0.0, 0.45, 0.72, 0.45, 0.0], dtype='float32')
    n_pts = len(pts)
    grid_xy = np.empty((n_pts, 5, 2), dtype='float64')
    for i in range(n_pts):
        taper = 0.75 + 0.25 * (i / max(1, n_pts - 1))
        w = base_w * taper
        for j, off in enumerate(offsets):
            grid_xy[i, j] = pts[i] + normals[i] * (off * w)

    flat_xy = grid_xy.reshape(-1, 2)
    terr_y = sample_height(flat_xy[:, 0], -flat_xy[:, 1]).reshape(n_pts, 5)
    water_y = np.empty_like(terr_y)
    for i in range(n_pts):
        bank_min = min(terr_y[i, 0], terr_y[i, 4])
        center_y = min(terr_y[i, 2] + 0.05, bank_min + 0.025)
        center_y = max(center_y, terr_y[i, 2] + 0.025)
        water_y[i, 0] = terr_y[i, 0] - 0.06
        water_y[i, 4] = terr_y[i, 4] - 0.06
        water_y[i, 2] = center_y
        water_y[i, 1] = 0.5 * (water_y[i, 0] + center_y)
        water_y[i, 3] = 0.5 * (water_y[i, 4] + center_y)

    xyz = np.column_stack([flat_xy[:, 0], water_y.ravel(), -flat_xy[:, 1]]).astype('float32')
    depth = np.tile(depths_profile, n_pts).astype('float32')
    faces = []
    for i in range(n_pts - 1):
        for j in range(4):
            a = i * 5 + j
            b = a + 1
            c = a + 5
            d = c + 1
            faces.append((a, c, b))
            faces.append((b, c, d))
    return xyz, depth, np.asarray(faces, dtype='uint32')


def generate(out, measured, atomic_write, force=False):
    roof_file = out / 'aravalli.bin'
    base_file = out / 'terrain.bin'
    guides_file = measured / 'guides.json'
    spectral_file = measured / 'surface-masks.png'
    atlas_src = out.parent.parent / 'data/terrain-atlas.webp'
    water_file = out / 'water.bin'
    mask_file = out / 'water-roads-mask.webp'
    metadata_file = out / 'water-roads-cache.json'

    digest = hashlib.sha256()
    for f in (roof_file, base_file, guides_file, spectral_file, atlas_src, Path(__file__)):
        with f.open('rb') as stream:
            while block := stream.read(65536):
                digest.update(block)
    signature = digest.hexdigest()
    if not force and all(f.is_file() for f in (water_file, mask_file, metadata_file)):
        if json.loads(metadata_file.read_text())['source_sha256'] == signature:
            print('Water and roads cache is current. No geometry regenerated.', flush=True)
            return

    roof = roof_file.read_bytes()
    magic, _, nv, ni, nt = struct.unpack_from('<4s4I', roof)
    assert magic == b'RJA1' and nt == 16
    offset = 20 + nt * 4
    points = np.frombuffer(roof, '<f4', nv * 3, offset).reshape(-1, 3)
    faces = np.frombuffer(roof, '<u4', ni, offset + nv * 20).reshape(-1, 3)

    base = base_file.read_bytes()
    bmagic, bv, bi, nr, bt = struct.unpack_from('<4s4I', base)
    assert bmagic == b'RJ51' and bt == nt
    rim = np.frombuffer(base, '<u4', nr, 20 + bt * 4 + bv * 12 + bi * 4)
    state_poly = Polygon(np.column_stack([points[rim, 0], -points[rim, 2]]))
    safe_land = state_poly.buffer(-3.0)

    sample_height = build_height_sampler(points, faces)
    guides = json.loads(guides_file.read_text())

    # 1. Lakes & Rivers -> water.bin
    lakes = extract_lakes(guides, spectral_file, safe_land)
    river_lines = []
    for item in guides[1:]:
        if item['layer'] == 'rivers' and len(item['xyz']) >= 2:
            line = LineString(np.asarray(item['xyz'])[:, :2])
            clipped = line.intersection(safe_land)
            for part in shapely.get_parts(clipped):
                if part.geom_type == 'LineString' and part.length >= 6.0:
                    river_lines.append((item['name'], part))

    all_xyz, all_depth, all_faces = [], [], []
    v_offset = 0
    for lake in lakes:
        res = triangulate_lake(lake, sample_height)
        if res is None:
            continue
        xyz, depth, tri = res
        all_xyz.append(xyz)
        all_depth.append(depth)
        all_faces.append(tri + v_offset)
        v_offset += len(xyz)

    river_count = 0
    for rname, rline in river_lines:
        res = build_river_ribbon(rline, rname, sample_height)
        if res is None:
            continue
        xyz, depth, tri = res
        all_xyz.append(xyz)
        all_depth.append(depth)
        all_faces.append(tri + v_offset)
        v_offset += len(xyz)
        river_count += 1

    water_xyz = np.concatenate(all_xyz).astype('<f4')
    water_depth = np.concatenate(all_depth).astype('<f4')
    water_faces = np.concatenate(all_faces).astype('<u4').ravel()

    # 2. Wet shoreline & subtle road mask -> water-roads-mask.webp (896 x 804)
    water_img = Image.new('L', (WIDTH, HEIGHT), 0)
    draw = ImageDraw.Draw(water_img)
    def to_px(xy):
        px = (xy[:, 0] - X0) * WIDTH / (X1 - X0)
        py = (N1 - xy[:, 1]) * HEIGHT / (N1 - N0)
        return [tuple(p) for p in np.column_stack([px, py])]

    for lake in lakes:
        draw.polygon(to_px(np.asarray(lake.exterior.coords)), fill=255)
    for _, rline in river_lines:
        draw.line(to_px(np.asarray(rline.coords)), fill=255, width=2, joint='curve')

    water_px = np.asarray(water_img) > 127
    dist_water = distance_transform_edt(~water_px)
    xs_g = X0 + (np.arange(WIDTH) + 0.5) * (X1 - X0) / WIDTH
    ns_g = N1 - (np.arange(HEIGHT) + 0.5) * (N1 - N0) / HEIGHT
    gx, gn = np.meshgrid(xs_g, ns_g)
    inside_rim = shapely.contains_xy(state_poly.buffer(-2.6), gx, gn)
    wet_bank = np.exp(-(dist_water ** 2) / (2 * 2.1 ** 2)) * (~water_px) * inside_rim

    # Sample terrain slope on 896x804 grid for road slope attenuation
    grid_h = sample_height(gx.ravel(), -gn.ravel()).reshape(HEIGHT, WIDTH)
    dh_dx = np.gradient(grid_h, (X1 - X0) / WIDTH, axis=1)
    dh_dz = np.gradient(grid_h, (N1 - N0) / HEIGHT, axis=0)
    slope = np.hypot(dh_dx, dh_dz)

    with Image.open(atlas_src) as im:
        road_raw = np.asarray(im.resize((WIDTH, HEIGHT), Image.Resampling.BILINEAR), dtype='float32')[:, :, 2] / 255.0
    road_mask = np.clip(road_raw * 1.45, 0.0, 1.0)
    road_mask *= inside_rim * smooth(0.8, 2.2, dist_water) * (1.0 - smooth(0.22, 0.40, slope))

    bank_var = np.clip(wet_bank * 0.75 + (1.0 - smooth(0.0, 5.0, dist_water)) * 0.25, 0.0, 1.0)
    channels = np.uint8(np.rint(np.clip(np.stack([wet_bank, road_mask, bank_var], axis=-1), 0.0, 1.0) * 255.0))

    def write_water(stream):
        stream.write(struct.pack('<4s2I', MAGIC, len(water_xyz), len(water_faces)))
        water_xyz.tofile(stream)
        water_depth.tofile(stream)
        water_faces.tofile(stream)

    report = {
        'source_sha256': signature,
        'lakes': len(lakes),
        'river_segments': river_count,
        'water_vertices': int(len(water_xyz)),
        'water_triangles': int(len(water_faces) // 3),
        'mask_size': [WIDTH, HEIGHT],
    }
    atomic_write(water_file, write_water)
    atomic_write(mask_file, lambda s: Image.fromarray(channels).save(s, format='WEBP', lossless=True, method=3))
    atomic_write(metadata_file, lambda s: s.write((json.dumps(report, indent=2) + '\n').encode()))
    print(json.dumps(report), flush=True)
