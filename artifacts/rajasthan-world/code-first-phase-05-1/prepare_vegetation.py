"""Cache seeded vegetation locations and a ground mask on the approved roof mesh."""
import hashlib
import json
from pathlib import Path
import struct

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
import shapely
from shapely.geometry import Polygon

from prepare_desert import smooth

X0, N0, X1, N1 = -500., -410., 505., 492.5
WIDTH, HEIGHT = 896, 804
QUOTAS = (235, 610, 955, 1210)


def raster_sample(channel, east, north):
    row = (N1 - north) * HEIGHT / (N1 - N0) - .5
    col = (east - X0) * WIDTH / (X1 - X0) - .5
    return map_coordinates(channel, [row, col], order=1, mode='nearest', prefilter=False)


def habitat_masks(source, rng):
    with Image.open(source) as raster:
        r = np.asarray(raster.resize((WIDTH, HEIGHT), Image.Resampling.BOX), dtype='float32') / 255
    wet, land, ndvi = r.transpose(2, 0, 1)
    flat = rng.standard_normal(ndvi.shape).astype('float32')
    def patch(size):
        field = gaussian_filter(flat, size)
        return np.clip(.5 + field / (field.std() * 4.6), 0, 1)
    broad, groves, scrub = patch(13), patch(4.2), patch(1.15)
    x, n = np.meshgrid(X0 + (np.arange(WIDTH) + .5) * (X1 - X0) / WIDTH,
                       N1 - (np.arange(HEIGHT) + .5) * (N1 - N0) / HEIGHT)
    east = smooth(-246, 145, x - n * .23 + (broad - .5) * 45)
    south = smooth(5, 212, -n) * smooth(-218, -43, x)
    humid = np.maximum(east, south * .86)
    measured = smooth(.12, .52, ndvi)
    clumps = smooth(.27, .75, .41 * groves + .28 * broad + .31 * measured)
    habitat = (.10 + .74 * humid) * (.13 + clumps * .87) * (.45 + measured * .55)
    habitat *= land * (1 - smooth(.18, .52, wet))
    ground = np.clip(habitat * 1.65, 0, 1) * (.67 + scrub * .33)
    return habitat.astype('float32'), ground.astype('float32'), measured, wet, scrub


def generate(out, measured, atomic_write, force=False):
    roof_file = out / 'aravalli.bin'
    base_file = out / 'terrain.bin'
    anchors_file = out / 'anchors.json'
    spectral = measured / 'surface-masks.png'
    points_file, atlas_file = out / 'vegetation.bin', out / 'vegetation-ground.webp'
    metadata = out / 'vegetation-cache.json'
    digest = hashlib.sha256()
    for file in (roof_file, base_file, anchors_file, spectral, Path(__file__)):
        with file.open('rb') as stream:
            while block := stream.read(65536):
                digest.update(block)
    signature = digest.hexdigest()
    if not force and all(file.is_file() for file in (points_file, atlas_file, metadata)):
        if json.loads(metadata.read_text())['source_sha256'] == signature:
            print('Vegetation cache is current. No geometry regenerated.', flush=True)
            return

    roof = roof_file.read_bytes()
    magic, _, nv, ni, nt = struct.unpack_from('<4s4I', roof)
    assert magic == b'RJA1' and nt == 16
    offset = 20 + nt * 4
    points = np.frombuffer(roof, '<f4', nv * 3, offset).reshape(-1, 3)
    dune = np.frombuffer(roof, '<f4', nv, offset + nv * 12)
    rock = np.frombuffer(roof, '<f4', nv, offset + nv * 16)
    faces = np.frombuffer(roof, '<u4', ni, offset + nv * 20).reshape(-1, 3)
    base = base_file.read_bytes()
    magic, bv, bi, nr, bt = struct.unpack_from('<4s4I', base)
    assert magic == b'RJ51' and bt == nt
    rim = np.frombuffer(base, '<u4', nr, 20 + bt * 4 + bv * 12 + bi * 4)
    interior = Polygon(points[rim][:, [0, 2]]).buffer(-2.7)
    anchors = [site['foundation_xyz_km'] for site in json.loads(anchors_file.read_text())['chapters']]

    rng = np.random.default_rng(185105)
    habitat, ground, measured_green, water_index, scrub = habitat_masks(spectral, rng)
    tri = points[faces]
    normal = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    area = normal[:, 1] * .5
    slope = np.hypot(normal[:, 0], normal[:, 2]) / np.maximum(normal[:, 1], 1e-8)
    center = tri.mean(axis=1)
    x, n = center[:, 0], -center[:, 2]
    mountain = rock[faces].mean(axis=1)
    dune_face = dune[faces].max(axis=1)
    density = raster_sample(habitat, x, n)
    moisture = raster_sample(measured_green, x, n)
    valley = smooth(.07, .25, slope) * (1 - smooth(.36, .62, slope))

    # Keep higher rocky faces exposed while favoring shelves and protected lower flanks.
    density *= 1 - smooth(.31, .68, slope)
    density *= 1 - smooth(.06, .92, dune_face)
    density *= 1 + mountain * valley * (1.4 + moisture)
    density += .014 * (1 - smooth(.06, .65, dune_face)) * (1 - smooth(.18, .58, slope))
    priority = area * density**1.65
    zones = np.where(x < -220, 0, np.where(mountain > .27, 2,
                     np.where((x > 46) | ((x > -55) & (n < -169)), 3, 1)))

    records = []
    planted_regions = []
    occupied = set()
    for zone, quota in enumerate(QUOTAS):
        possible = np.flatnonzero((zones == zone) & (slope < .68) & (dune_face < .78) & (priority > 0))
        probability = priority[possible] / priority[possible].sum()
        chosen = rng.choice(possible, quota * 6, replace=True, p=probability)
        bary = rng.random((len(chosen), 2)).astype('float32')
        bary[bary.sum(axis=1) > 1] = 1 - bary[bary.sum(axis=1) > 1]
        a, b, c = tri[chosen].transpose(1, 0, 2)
        candidates = a + (b - a) * bary[:, :1] + (c - a) * bary[:, 1:]
        x, z = candidates[:, [0, 2]].T
        clear = shapely.contains_xy(interior, x, z) & (raster_sample(water_index, x, -z) < .27)
        for ax, _, az in anchors:
            clear &= np.hypot(x - ax, z - az) > 5.1
        total = 0
        for index in np.flatnonzero(clear):
            x, y, z = candidates[index]
            cell = (int(np.floor(x / 1.25)), int(np.floor(z / 1.25)))
            if cell in occupied:
                continue
            occupied.add(cell)
            value = rng.random()
            if zone == 0:
                kind = int(value > .54)   # Thorn canopy or compact scrub.
            else:
                kind = 0 if value < .15 else 1 if value < (.40 if zone == 1 else .29) else 2
            size = .78 + rng.beta(1.55, 2.6) * (2.28 if zone >= 2 else 1.65)
            if kind == 1:
                size *= .78
            height = size * rng.uniform(.78, 1.26) * (.77 if kind == 1 else 1.)
            records.append((x, y, z, size, height, rng.uniform(0., 2 * np.pi), kind, rng.random()))
            planted_regions.append(zone)
            total += 1
            if total == quota:
                break
        assert total == quota, (zone, total)

    plants = np.asarray(records, dtype='float32')
    assert plants.shape == (sum(QUOTAS), 8) and np.isfinite(plants).all()
    assert shapely.contains_xy(interior, plants[:, 0], plants[:, 2]).all()
    order = rng.permutation(len(plants))
    plants = plants[order]

    # Modulate the terrain beneath crowns using their positions, with a small leeward offset.
    contact = np.zeros((HEIGHT, WIDTH), dtype='float32')
    for x, _, z, size, height, *_ in plants:
        px = (x - X0 + height * .17) * WIDTH / (X1 - X0) - .5
        py = (N1 + z + height * .08) * HEIGHT / (N1 - N0) - .5
        col, row = int(px), int(py)
        sx, sy = np.arange(col - 3, col + 5), np.arange(row - 3, row + 5)
        radius = max(.57, float(size) * .44)
        falloff = np.exp(-((sx[None, :] - px)**2 + (sy[:, None] - py)**2) / (2 * radius * radius))
        box = contact[row - 3:row + 5, col - 3:col + 5]
        np.maximum(box, falloff, out=box)
    channels = np.uint8(np.rint(np.clip(np.stack([ground, contact, scrub], axis=-1), 0, 1) * 255))

    def write_plants(stream):
        stream.write(struct.pack('<4sI', b'RJV1', len(plants)))
        plants.astype('<f4', copy=False).tofile(stream)

    report = {
        'source_sha256': signature, 'instances': len(plants), 'atlas': [WIDTH, HEIGHT],
        'west_central_aravalli_east_south': np.bincount(planted_regions).tolist(),
        'thorn_scrub_woodland': np.bincount(plants[:, 6].astype(int)).tolist(),
    }
    atomic_write(points_file, write_plants)
    atomic_write(atlas_file, lambda stream: Image.fromarray(channels).save(stream, format='WEBP', lossless=True, method=3))
    atomic_write(metadata, lambda stream: stream.write((json.dumps(report, indent=2) + '\n').encode()))
    print(json.dumps(report), flush=True)
