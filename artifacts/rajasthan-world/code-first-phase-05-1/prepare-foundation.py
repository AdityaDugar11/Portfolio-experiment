"""Cache the clipped, measured 05.1A mesh and original ten chapter anchors."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import struct
import tempfile

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
import shapely
from shapely.geometry import Polygon

HERE = Path(__file__).resolve().parent
PHASE_01 = HERE.parent / 'map-phase-01'
OUT = HERE / 'foundation/data'
GRID_CELLS = 256
CHUNKS = 4
EXAGGERATION = 28
MAGIC = b'RJ51'


def triangulate(state):
    west, south, east, north = state.bounds
    grid_x = np.linspace(west - .001, east + .001, GRID_CELLS + 1)
    grid_n = np.linspace(south - .001, north + .001, GRID_CELLS + 1)
    points = np.stack(np.meshgrid(grid_x, grid_n), axis=-1)
    a, b, c, d = points[:-1, :-1], points[:-1, 1:], points[1:, 1:], points[1:, :-1]
    triangles = np.concatenate([np.stack([a, b, c], axis=-2).reshape(-1, 3, 2),
                                np.stack([a, c, d], axis=-2).reshape(-1, 3, 2)])
    rings = shapely.polygons(triangles)
    shapely.prepare(state)
    inside = shapely.covers(state, rings)
    boundary_cells = ~inside & shapely.intersects(state, rings)
    clipped = shapely.intersection(state, rings[boundary_cells])
    polygons = shapely.get_parts(clipped)
    kinds = shapely.get_type_id(polygons)
    # Extract polygon components of any line/point/polygon GeometryCollection.
    polygons = np.concatenate([polygons[kinds == 3],
                               shapely.get_parts(polygons[kinds == 7])])
    polygons = polygons[(shapely.get_type_id(polygons) == 3) & (shapely.area(polygons) > 1e-9)]
    cut = shapely.get_coordinates(shapely.get_parts(shapely.constrained_delaunay_triangles(polygons)))
    triangles = np.concatenate([triangles[inside], cut.reshape(-1, 4, 2)[:, :3]]).round(6)
    signed = np.linalg.det(triangles[:, 1:] - triangles[:, :1])
    triangles = triangles[abs(signed) > 1e-9]
    triangles[signed[abs(signed) > 1e-9] < 0] = triangles[signed[abs(signed) > 1e-9] < 0, ::-1]
    assert abs(abs(signed).sum() / 2 - state.area) < .01, 'Coverage differs from projected boundary'

    vertices, ids = np.unique(triangles.reshape(-1, 2), axis=0, return_inverse=True)
    faces = ids.reshape(-1, 3)
    edges = np.vstack([faces[:, (0, 1)], faces[:, (1, 2)], faces[:, (2, 0)]])
    _, labels, counts = np.unique(np.sort(edges, axis=1), axis=0, return_inverse=True, return_counts=True)
    assert counts.max() == 2, 'Nonmanifold terrain edge'
    outer = edges[counts[labels] == 1]
    following = dict(outer)
    assert len(following) == len(outer), 'Branched terrain edge'
    start = int(outer[0, 0])
    border = [start]
    for _ in range(len(outer) - 1):
        border.append(following[border[-1]])
    assert following[border[-1]] == start and len(set(border)) == len(outer), 'Multiple rims or cracks'
    curve = Polygon(vertices[border])
    assert curve.boundary.hausdorff_distance(state.boundary) < .001, 'Rim deviates from state outline'

    cx, cn = triangles.mean(axis=1).T
    tile_x = np.searchsorted(grid_x[GRID_CELLS // CHUNKS:-1:GRID_CELLS // CHUNKS], cx)
    tile_n = np.searchsorted(grid_n[GRID_CELLS // CHUNKS:-1:GRID_CELLS // CHUNKS], cn)
    tile = tile_n * CHUNKS + tile_x
    counts = np.bincount(tile, minlength=CHUNKS ** 2) * 3
    return vertices, faces[np.argsort(tile, kind='stable')], np.asarray(border), counts


def anchor_heights(manifest, points, faces, heights):
    triangles = points[faces]
    low = triangles.min(axis=1)
    high = triangles.max(axis=1)
    assert [site['chapter'] for site in manifest['chapters']] == list(range(1, 11))
    for site in manifest['chapters']:
        position = np.asarray(site['blender_xyz_km'][:2])
        local = np.flatnonzero(((low <= position) & (high >= position)).all(axis=1))
        for index in local:
            a, b, c = triangles[index]
            u, v = np.linalg.solve(np.column_stack([b - a, c - a]), position - a)
            if min(u, v, 1 - u - v) >= -1e-7:
                y = heights[faces[index]] @ [1 - u - v, u, v]
                site['foundation_xyz_km'] = [position[0], round(float(y), 5), -position[1]]
                break
        else:
            raise ValueError(f"Chapter {site['chapter']} anchor is off mesh")
    manifest['foundation'] = {'axes': 'X east, Y up, Z south', 'vertical_exaggeration': EXAGGERATION}
    return manifest


def atomic_write(path, write):
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix=f'.{path.name}.', delete=False) as temp:
        staged = Path(temp.name)
        try:
            write(temp)
            temp.close()
            os.chmod(staged, 0o644)
            staged.replace(path)
        finally:
            staged.unlink(missing_ok=True)


def main(force):
    guides = PHASE_01 / '.cache/guides.json'
    dem = PHASE_01 / '.cache/regional-mesh.npz'
    chapters = PHASE_01 / 'data/chapters.json'
    sources = (Path(__file__).resolve(), guides, dem, chapters)
    missing = [str(path) for path in sources if not path.is_file()]
    if missing:
        raise SystemExit('Use the cached foundation payload or restore Phase 01 inputs: ' + ', '.join(missing))

    digest = hashlib.sha256()
    for path in sources:
        with path.open('rb') as source:
            for block in iter(lambda: source.read(65536), b''):
                digest.update(block)
    cache = OUT / 'terrain-cache.json'
    payload = OUT / 'terrain.bin'
    placements = OUT / 'anchors.json'
    signature = digest.hexdigest()
    if not force and cache.is_file() and payload.is_file() and placements.is_file():
        if json.loads(cache.read_text())['source_sha256'] == signature:
            print('Foundation cache is current. No geometry regenerated.', flush=True)
            return

    guide = json.loads(guides.read_text())[0]
    x_north = np.asarray(guide['xyz'])[:, :2]
    boundary = Polygon(x_north)
    assert boundary.is_valid and abs(boundary.area - 342515.77) < 8
    # Retain outline at preview scale, with only 40 m survey-path simplification.
    state = boundary.simplify(.04)
    points, faces, border, counts = triangulate(state)

    with np.load(dem) as grid:
        xs, ns, zs = grid['x'], grid['y'], grid['z']
        columns = (points[:, 0] - xs[0]) / (xs[1] - xs[0])
        rows = (points[:, 1] - ns[0]) / (ns[1] - ns[0])
        assert rows.min() >= 0 and rows.max() < len(ns)
        assert columns.min() >= 0 and columns.max() < len(xs)
        # Low-pass the 1.25 km source before resampling to the coarser atlas grid.
        filtered = gaussian_filter(zs, .85)
        height = map_coordinates(filtered, [rows, columns], prefilter=False, order=1) * EXAGGERATION / 1000
    assert np.isfinite(height).all() and 20 < height.max() < 60
    xyz = np.column_stack((points[:, 0], height, -points[:, 1]))
    anchors = anchor_heights(json.loads(chapters.read_text()), points, faces, height)

    def write_mesh(out):
        out.write(struct.pack('<4s4I', MAGIC, len(points), faces.size, len(border), len(counts)))
        for field, datatype in ((counts, '<u4'), (xyz, '<f4'), (faces, '<u4'), (border, '<u4')):
            field.astype(datatype, copy=False).tofile(out)

    metadata = {
        'source_sha256': signature, 'lattice_samples': [GRID_CELLS + 1] * 2,
        'tiles': [CHUNKS, CHUNKS], 'nonempty_tiles': int(np.count_nonzero(counts)),
        'vertices': len(points), 'triangles': len(faces), 'seam_vertices': len(border),
        'projected_area_km2': round(state.area, 3), 'peak_exaggerated_km': round(float(height.max()), 3),
    }
    atomic_write(payload, write_mesh)
    atomic_write(placements, lambda f: f.write((json.dumps(anchors, indent=2, ensure_ascii=False) + '\n').encode()))
    atomic_write(cache, lambda f: f.write((json.dumps(metadata, indent=2) + '\n').encode()))
    print(json.dumps(metadata), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--force', action='store_true')
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--desert', action='store_true', help='Refine only the approved western desert cache')
    modes.add_argument('--aravalli', action='store_true', help='Refine the measured Aravalli corridor')
    modes.add_argument('--vegetation', action='store_true', help='Prepare seeded vegetation on the approved mesh')
    modes.add_argument('--water', action='store_true', help='Prepare lakes, rivers, wet banks, and roads')
    args = parser.parse_args()
    if args.water:
        from prepare_water_roads import generate
        generate(OUT, PHASE_01 / '.cache', atomic_write, args.force)
    elif args.vegetation:
        from prepare_vegetation import generate
        generate(OUT, PHASE_01 / '.cache', atomic_write, args.force)
    elif args.aravalli:
        from prepare_aravalli import generate
        generate(OUT, PHASE_01 / '.cache', atomic_write, args.force)
    elif args.desert:
        from prepare_desert import generate
        generate(OUT, atomic_write, args.force)
    else:
        main(args.force)
