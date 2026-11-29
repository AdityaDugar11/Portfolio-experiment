"""Prepare the local terrain payload from Phase 01 survey and spectral inputs."""
import argparse
import json
import struct
from pathlib import Path
from zipfile import ZipFile

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import Delaunay
import shapely
from shapely.geometry import LineString, Polygon

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / 'map-phase-01'
OUT = HERE / 'data'
MIN_X, MIN_N, MAX_X, MAX_N = -500, -410, 505, 492.5
GRID = 1.25
RNG = np.random.default_rng(510)


def read_json(path):
    return json.loads(path.read_text())


def smooth(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def sample(image, x, n, spacing=GRID):
    if spacing == GRID:
        coords = [(n - MIN_N) / GRID, (x - MIN_X) / GRID]
    else:
        rows, cols = image.shape
        coords = [(MAX_N - n) * rows / (MAX_N - MIN_N) - .5,
                  (x - MIN_X) * cols / (MAX_X - MIN_X) - .5]
    return map_coordinates(image, coords, order=1, mode='nearest', prefilter=False)


def project(lon, lat):
    # Ellipsoidal Lambert Conformal Conic, the same WGS84 parameters as Phase 01.
    eccentricity = .08181919084262149
    def t(phi):
        e = eccentricity * np.sin(phi)
        return np.tan(np.pi / 4 - phi / 2) / ((1 - e) / (1 + e)) ** (eccentricity / 2)
    def m(phi):
        return np.cos(phi) / np.sqrt(1 - (eccentricity * np.sin(phi)) ** 2)
    p1, p2, p0 = np.radians([24, 29.5, 26.5])
    cone = np.log(m(p1) / m(p2)) / np.log(t(p1) / t(p2))
    radius = 6378.137 * m(p1) / (cone * t(p1) ** cone)
    rho = radius * t(np.radians(lat)) ** cone
    theta = cone * np.radians(np.asarray(lon) - 74)
    return rho * np.sin(theta), radius * t(p0) ** cone - rho * np.cos(theta)


def exterior_inputs(state, roads_zip):
    """Read the public-domain Natural Earth multipart polyline shapes."""
    with ZipFile(roads_zip) as archive:
        source = archive.read('ne_10m_roads.shp')
    lines = []
    offset = 100
    while offset < len(source):
        _, words = struct.unpack_from('>2i', source, offset)
        start = offset + 8
        x0, y0, x1, y1, parts, size = struct.unpack_from('<4d2i', source, start + 4)
        offset = start + words * 2
        if x1 < 69 or x0 > 79 or y1 < 23 or y0 > 31:
            continue
        starts = (*struct.unpack_from(f'<{parts}i', source, start + 44), size)
        ll = np.frombuffer(source, '<f8', size * 2, start + 44 + parts * 4).reshape(-1, 2)
        points = np.column_stack(project(ll[:, 0], ll[:, 1]))
        for first, end in zip(starts, starts[1:]):
            if end - first < 2:
                continue
            clipped = state.intersection(LineString(points[first:end]))
            for segment in shapely.get_parts(clipped):
                if segment.geom_type == 'LineString' and segment.length > 2:
                    lines.append(np.asarray(segment.simplify(.10).coords))
    return lines


def water_contours(masks, state, guides):
    """Recover persistent reservoir outlines from the existing Sentinel-2 water index."""
    rows, cols = masks.shape[:2]
    wet = (masks[:, :, 0] > 30).astype('uint8')
    wet = cv2.morphologyEx(wet, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    contours, _ = cv2.findContours(wet, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    lakes = []
    safe_land = state.buffer(-.34)
    for contour in sorted(contours, key=cv2.contourArea, reverse=True)[:170]:
        if cv2.contourArea(contour) < 75:
            break
        px, py = contour[:, 0, :].T + .5
        x = MIN_X + px / cols * (MAX_X - MIN_X)
        n = MAX_N - py / rows * (MAX_N - MIN_N)
        if not shapely.contains_xy(state, x.mean(), n.mean()):
            continue
        polygon = shapely.make_valid(Polygon(np.column_stack((x, n)))).buffer(.42)
        for part in shapely.get_parts(polygon.intersection(safe_land)):
            if part.geom_type == 'Polygon' and part.area >= 5:
                lakes.append(part.simplify(.13))
    # Verified vectors recover the state-line reservoirs where the raster narrows.
    for guide in guides:
        if guide['layer'] == 'lakes' and len(guide['xyz']) > 5:
            verified = shapely.make_valid(Polygon(np.asarray(guide['xyz'])[:, :2])).buffer(.10)
            lakes.extend(part for part in shapely.get_parts(verified.intersection(safe_land))
                         if part.geom_type == 'Polygon' and part.area >= 4)
    result = shapely.union_all(lakes).buffer(.19).buffer(-.19)
    return sorted(shapely.get_parts(result), key=lambda lake: lake.area, reverse=True)[:24]


def rasterize(paths, size, polygons=False):
    width, height = size
    image = Image.new('L', size)
    draw = ImageDraw.Draw(image)
    def pixels(points):
        return list(zip((points[:, 0] - MIN_X) / (MAX_X - MIN_X) * width,
                        (MAX_N - points[:, 1]) / (MAX_N - MIN_N) * height))
    for path in paths:
        if polygons:
            draw.polygon(pixels(np.asarray(path.exterior.coords)), fill=255)
            for hole in path.interiors:
                draw.polygon(pixels(np.asarray(hole.coords)), fill=0)
        else:
            draw.line(pixels(path), fill=255, width=2, joint='curve')
    return image


def make_mesh(state):
    # Clip only the boundary band of the regular, jittered Delaunay lattice.
    x, n = np.meshgrid(np.arange(MIN_X, MAX_X, 1.48), np.arange(MIN_N, MAX_N, 1.48))
    points = np.column_stack((x.ravel(), n.ravel()))
    points += RNG.uniform(-.30, .30, points.shape)
    usable = shapely.contains_xy(state.buffer(4), *points.T)
    points = points[usable]
    triangle = Delaunay(points).simplices
    inner = shapely.contains_xy(state.buffer(-3), *points.T)
    solid = np.all(inner[triangle], axis=1) & (np.ptp(points[triangle], axis=1).max(axis=1) < 3)
    triangles = [points[triangle[solid]]]
    near = points[triangle[~solid]]
    polys = shapely.polygons(near)
    clipped = shapely.intersection(polys, state)
    equal = shapely.equals(clipped, polys)
    triangles.append(near[equal])
    for polygon in shapely.get_parts(clipped[~equal]):
        if polygon.geom_type == 'Polygon' and polygon.area > 1e-8:
            faces = shapely.get_parts(shapely.constrained_delaunay_triangles(polygon))
            triangles.append(shapely.get_coordinates(faces).reshape(-1, 4, 2)[:, :3])
    triangles = np.concatenate(triangles)
    signed = np.linalg.det(triangles[:, 1:] - triangles[:, :1])
    triangles = triangles[np.abs(signed) > 1e-7]
    triangles[signed[np.abs(signed) > 1e-7] < 0] = triangles[signed[np.abs(signed) > 1e-7] < 0, ::-1]
    points, indexes = np.unique(triangles.reshape(-1, 2).round(5), axis=0, return_inverse=True)
    faces = indexes.reshape(-1, 3)
    # The wall inherits every actual roof seam vertex, including clipped intersections.
    edges = np.vstack((faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]))
    ordered = np.sort(edges, axis=1)
    _, labels, counts = np.unique(ordered, axis=0, return_inverse=True, return_counts=True)
    border = edges[counts[labels] == 1]
    assert abs(np.abs(signed).sum() / 2 - state.area) < .15
    boundary = dict(border)
    assert len(boundary) == len(border), (len(boundary), len(border))
    index = int(border[0, 0])
    ring_indices = [index]
    for _ in range(len(boundary) - 1):
        ring_indices.append(boundary[ring_indices[-1]])
    assert boundary[ring_indices[-1]] == index and len(set(ring_indices)) == len(boundary)
    return points, faces, np.asarray(ring_indices)


def main(roads_zip):
    OUT.mkdir(exist_ok=True)
    guides = read_json(SOURCE / '.cache/guides.json')
    state = shapely.orient_polygons(Polygon(np.asarray(guides[0]['xyz'])[:, :2]).simplify(.045))
    assert abs(state.area - 342515.77) < 8
    grid = np.load(SOURCE / '.cache/regional-mesh.npz')
    dem = grid['z']
    land = gaussian_filter(dem, .72)
    regional = gaussian_filter(dem, 8)
    masks = np.asarray(Image.open(SOURCE / '.cache/surface-masks.png'))
    lakes = water_contours(masks, state, guides)
    roads = exterior_inputs(state, roads_zip)
    print(f'{len(roads)} road segments; {len(lakes)} lake polygons')
    assert len(roads) >= 10 and len(lakes) >= 10
    atlas_size = (2560, 2300)
    road_mask = rasterize(roads, atlas_size)
    water_mask = rasterize(lakes, atlas_size, polygons=True)
    footprint = np.asarray(rasterize([state], atlas_size, polygons=True)) > 0
    contact_distance = distance_transform_edt(~footprint)
    ambient_contact = np.exp(-contact_distance / 21)
    cast = gaussian_filter(np.roll(footprint.astype('float32'), (-8, 13), axis=(0, 1)), 13)
    contact = np.uint8(255 * np.clip(ambient_contact * .60 + cast * .52, 0, 1))
    wet_depth = np.uint8(np.clip(distance_transform_edt(np.asarray(water_mask) > 127) / 7, 0, 1) * 255)
    Image.merge('RGB', (Image.fromarray(contact), Image.fromarray(wet_depth), water_mask)).resize((1536, 1380), Image.Resampling.BOX).save(OUT / 'contact-water.webp', lossless=True)
    ndvi = Image.fromarray(masks[:, :, 2]).resize(atlas_size, Image.Resampling.BILINEAR)
    sat = Image.open(SOURCE / '.cache/surface.jpg').convert('L').resize(atlas_size, Image.Resampling.BILINEAR)
    luma = np.asarray(sat).astype('float32')
    luma = np.uint8(np.clip(128 + (luma - gaussian_filter(luma, 7)) * 3.4, 0, 255))
    Image.merge('RGB', (Image.fromarray(luma), ndvi, road_mask)).save(OUT / 'terrain-atlas.webp', lossless=True)
    # Retain high-frequency measured slopes separately from the exaggerated mesh normals.
    normals = Image.open(SOURCE / '.cache/relief-normal.png').convert('RGB').resize((2048, 1840), Image.Resampling.LANCZOS)
    gradient = np.asarray(normals, dtype='float32')[:, :, :2]
    detail = np.uint8(np.clip(127.5 + (gradient - gaussian_filter(gradient, (3, 3, 0))) * 3.4, 0, 255))
    Image.fromarray(np.dstack((detail, np.full(detail.shape[:2], 128, np.uint8)))).save(
        OUT / 'measured-detail.webp', quality=88, method=4,
    )

    xx, nn = np.meshgrid(grid['x'], grid['y'])
    field = lambda scale: gaussian_filter(RNG.uniform(-1, 1, land.shape), scale)
    coarse, middle, fine = field(17) * 31, field(5) * 11, field(1.3) * 4.2
    ergs = np.zeros_like(land)
    dune_rng = np.random.default_rng(298)
    # Interlocking barchans and barchanoid ridges, each with tapered horns and a steeper lee.
    for cx, cn, extent_x, extent_n, count, bearing, scale in (
        (-367, 68, 37, 46, 29, .51, 1.13), (-365, -21, 40, 48, 26, .40, 1.08),
        (-327, -65, 57, 50, 29, .86, .94), (-270, -125, 55, 58, 24, .71, .84),
        (-305, 120, 41, 37, 14, 1.23, .62), (-239, 21, 54, 51, 18, .37, .60),
        (-233, -184, 56, 53, 15, .15, .57), (-194, 80, 45, 52, 9, .86, .44),
    ):
        centers = []
        for _ in range(count * 7):
            x0, n0 = np.array([cx, cn]) + dune_rng.normal(0, .57, 2) * [extent_x, extent_n]
            if not shapely.contains_xy(state, x0, n0) or any(np.hypot(x0 - a, n0 - b) < 9.4 for a, b in centers):
                continue
            centers.append((x0, n0))
            if len(centers) >= count:
                break
        for x0, n0 in centers:
            left = int(max(0, (x0 - 66 - MIN_X) / GRID))
            right = int(min(land.shape[1], (x0 + 66 - MIN_X) / GRID))
            bottom = int(max(0, (n0 - 66 - MIN_N) / GRID))
            top = int(min(land.shape[0], (n0 + 66 - MIN_N) / GRID))
            box = np.s_[bottom:top, left:right]
            ex, en = xx[box] - x0, nn[box] - n0
            theta = bearing + dune_rng.uniform(-.47, .47)
            u = ex * np.cos(theta) + en * np.sin(theta)
            v = -ex * np.sin(theta) + en * np.cos(theta)
            width = dune_rng.uniform(9, 32)
            wing = v / width
            crest = u + dune_rng.uniform(6, 18) * np.minimum(abs(wing), 1.3) ** 1.65
            crest += wing * dune_rng.uniform(-7, 7) + middle[box] * 2.8
            windward = dune_rng.uniform(7.5, 13.5)
            leeward = dune_rng.uniform(2.6, 4.3)
            stretch = np.abs(crest / np.where(crest < 0, windward, leeward))
            slope = np.exp(-stretch ** np.where(crest < 0, 1.54, 1.16))
            taper = 1 - smooth(.47, 1.08, abs(wing))
            dune_height = dune_rng.uniform(3.8, 10.6) * scale
            crest_y = dune_height * slope * taper
            ergs[box] = np.maximum(ergs[box], crest_y)
    ergs = gaussian_filter(ergs, .50)

    west = 1 - smooth(-340, 117, xx - .43 * nn + 34 * coarse)
    ridge_energy = gaussian_filter(abs(land - regional), 3.2)
    ridge = smooth(9, 94, ridge_energy)
    hills = gaussian_filter(dem, 2.15)
    rise = np.clip(hills - regional, -150, 280)
    remaining = np.clip(land - hills, -65, 79)
    h = 2.0 + np.clip(regional - 140, -85, None) * (.017 + .021 * ridge)
    h += rise * (.025 + .018 * ridge) + remaining * (.019 + .013 * ridge)
    # Add fractured spur relief where the data already locates weathered uplands.
    warp_x = xx + middle * 7 + coarse * 13
    fault = 1 - abs(np.sin(warp_x * .33 + nn * .181 + fine * 1.3))
    h += (middle * 3.4 + fine * 1.28) * (.49 + ridge * 1.74)
    h += (fault ** 2 - .32) * ridge * 1.55
    h += ergs
    relief = np.hypot(*np.gradient(gaussian_filter(h, .85))) / GRID
    lowland = smooth(61, 335, regional) * (1 - smooth(95, 380, nn))
    vegetation = (.073 + .42 * (1 - west) + .25 * ridge + .15 * lowland +
                  coarse * .35 + middle * .26 + fine * .105)
    vegetation *= 1 - smooth(.73, 1.91, relief) * .58
    vegetation *= 1 - smooth(.65, 5.7, ergs) * .94
    strata = np.clip((land - gaussian_filter(land, 3.8)) / 155 + .52, .12, 1)
    ao = np.clip(.85 + (h - gaussian_filter(h, 5)) * .020, .58, 1)

    manifest = read_json(SOURCE / 'data/chapters.json')
    sites = manifest['chapters']
    jaigarh = {'fort': 'Jaigarh Fort', 'latitude': 26.9850877, 'longitude': 75.8455928,
               'source': 'https://www.prod.incredibleindia.gov.in/content/incredible-india-v2/en/itineraries/pan-india/traversing-the-golden-triangle.html'}
    jaigarh['projected_km'] = list(project(jaigarh['longitude'], jaigarh['latitude']))
    assert np.max(np.abs(np.array([project(a['longitude'],a['latitude']) for a in sites]) -
                         np.array([a['blender_xyz_km'][:2] for a in sites]))) < .001
    for site in sites + [jaigarh]:
        x, n = site['blender_xyz_km'][:2] if 'chapter' in site else site['projected_km']
        t = np.hypot(xx - x, nn - n)
        blend = 1 - smooth(.7, 2.5, t)
        center = float(sample(h, np.array([x]), np.array([n]))[0])
        h = h * (1 - blend * .9) + center * blend * .9
        vegetation *= 1 - .85 * blend
    points, faces, border = make_mesh(state)
    x, n = points.T
    y = sample(h, x, n)
    water_vertices = []
    for lake in lakes:
        print(f'  lake {lake.area:.1f} km² near ({lake.centroid.x:.1f}, {lake.centroid.y:.1f})')
        min_x, min_n, max_x, max_n = lake.bounds
        where = np.flatnonzero((x > min_x - 1.7) & (x < max_x + 1.7) &
                               (n > min_n - 1.7) & (n < max_n + 1.7))
        ring_xy = np.asarray(shapely.segmentize(lake.exterior, .55).coords)
        level = float(np.percentile(sample(h, *ring_xy.T), 32)) + .12
        local = shapely.points(points[where])
        distance = shapely.distance(local, lake.boundary)
        inside = shapely.contains_xy(lake, x[where], n[where])
        signed = np.where(inside, -distance, distance)
        blend = 1 - smooth(.18, 1.55, signed)
        bed = level + np.clip(signed * .8, -2.85, .64) - .14
        y[where] = y[where] * (1 - blend) + bed * blend
        # Intersecting the bank narrowly allows a wet shoreline without a geometric gap.
        surface = shapely.segmentize(lake.buffer(.30).simplify(.095), .60)
        faces_xy = shapely.get_coordinates(shapely.get_parts(shapely.constrained_delaunay_triangles(surface))).reshape(-1, 4, 2)[:, :3]
        clockwise = np.linalg.det(faces_xy[:, 1:] - faces_xy[:, :1]) < 0
        faces_xy[clockwise] = faces_xy[clockwise, ::-1]
        verts = faces_xy.reshape(-1, 2)
        water_vertices.append(np.column_stack((verts[:, 0], np.full(len(verts), level), -verts[:, 1])))
    attrs = np.column_stack((sample(west, x, n),
                             sample(vegetation, x, n),
                             sample(ao, x, n),
                             sample(strata, x, n),
                             sample(ergs, x, n) / 10))
    xyz = np.column_stack((x, y, -n))
    # Interpolate the exact triangle height used by Three.js at each placement point.
    # Regional sampling is sufficient to reserve terrain, while forts will need local survey.
    for site in sites + [jaigarh]:
        px, pn = site['blender_xyz_km'][:2] if 'chapter' in site else site['projected_km']
        nearby = np.flatnonzero((abs(x - px) < 3) & (abs(n - pn) < 3))
        candidates = faces[np.all(np.isin(faces, nearby), axis=1)]
        a, b, c = points[candidates].transpose(1, 0, 2)
        weights = np.linalg.solve(np.stack((b - a, c - a), axis=2), (np.array([px, pn]) - a)[..., None])[..., 0]
        found = np.flatnonzero((weights >= -1e-7).all(axis=1) & (weights.sum(axis=1) <= 1.0000001))
        assert len(found)
        i = found[0]
        u, v = weights[i]
        height = y[candidates[i]] @ [1 - u - v, u, v]
        site['phase_05_1'] = {'xyz_km': [px, round(float(height), 4), -pn], 'terrain_reserve_radius_km': 1.2}
    manifest['phase_05_1'] = {'axes': 'X east, Y up, Z south', 'supplemental_placement': jaigarh}
    (OUT / 'placements.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')

    road_distance = distance_transform_edt(np.asarray(road_mask) < 127)
    shore_distance = distance_transform_edt(np.asarray(water_mask) < 127)
    candidates = RNG.choice(len(points), size=min(len(points), 128000), replace=False)
    tx, tn = points[candidates].T
    greenness = sample(np.asarray(ndvi).astype('float32') / 255, tx, tn, 'image')
    habitat = np.clip(attrs[candidates, 1] * (.39 + 1.71 * greenness), 0, 1)
    density = .021 + .88 * habitat ** 1.55
    clear = ((sample(road_distance, tx, tn, 'image') > 3.6) &
             (sample(shore_distance, tx, tn, 'image') > 3.4) &
             (sample(relief, tx, tn) < 2.3) &
             shapely.contains_xy(state.buffer(-1.3), tx, tn))
    for site in sites + [jaigarh]:
        px, _, pz = site['phase_05_1']['xyz_km']
        clear &= np.hypot(tx - px, tn + pz) > 1.2
    planted = clear & (RNG.random(len(tx)) < density)
    ids = candidates[planted]
    foliage = np.column_stack((xyz[ids], habitat[planted]))
    vertices = np.column_stack((xyz, attrs))
    water_vertices = np.concatenate(water_vertices)
    with (OUT / 'terrain.bin').open('wb') as out:
        out.write(struct.pack('<5I', len(vertices), faces.size, len(border), len(water_vertices), len(foliage)))
        for data, dtype in ((vertices, '<f4'), (faces, '<u4'), (border, '<u4'),
                            (water_vertices, '<f4'), (foliage, '<f4')):
            out.write(data.astype(dtype).tobytes())
    print(f'{len(vertices):,} vertices, {len(faces):,} terrain triangles, '
          f'{len(border):,} shared boundary vertices, {len(foliage):,} foliage instances')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('roads_zip', type=Path, help='Natural Earth ne_10m_roads.zip')
    main(parser.parse_args().roads_zip)
