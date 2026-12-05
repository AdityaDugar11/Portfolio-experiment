"""Assemble the phase's public hardware captures and optional private comparisons."""

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = Path(__file__).resolve().parent
REVIEW = HERE / 'review'
PRIVATE = HERE / 'private-review'
BASELINE = HERE.parent / 'code-first-phase-05-6a' / 'review'
INK = '#2c2a24'
PAPER = '#f3eee3'
LABEL = ImageFont.load_default(size=19)
TITLE = ImageFont.load_default(size=28)


def capture(name):
    with Image.open(REVIEW / f'{name}.jpg') as file:
        return file.convert('RGB')


def archived(name):
    with Image.open(BASELINE / f'{name}.jpg') as file:
        return file.convert('RGB')


def placement(sheet, panel, x, y, w, h):
    picture = ImageOps.contain(panel, (w, h), Image.Resampling.LANCZOS)
    sheet.paste(picture, (x + (w - picture.width) // 2, y + (h - picture.height) // 2))


def sheet(title, rows, path, width=1400, height=400):
    columns = max(len(row) for row in rows)
    gap, top, caption = 16, 65, 33
    cell = (width - (columns + 1) * gap) // columns
    result = Image.new('RGB', (width, top + len(rows) * (height + caption + gap)), PAPER)
    draw = ImageDraw.Draw(result)
    draw.text((gap, 18), title, fill=INK, font=TITLE)
    for j, row in enumerate(rows):
        y = top + j * (height + caption + gap)
        for i, (label, picture) in enumerate(row):
            x = gap + i * (cell + gap)
            placement(result, picture, x, y, cell, height)
            draw.text((x, y + height + 5), label, fill=INK, font=LABEL)
    result.save(path, quality=91, optimize=True)


def plan(data):
    image = Image.new('RGB', (650, 720), '#e9e4d7')
    draw = ImageDraw.Draw(image)
    points = [point for wall in data['wallPoints'] for point in wall]
    min_x, min_z = (min(point[axis] for point in points) for axis in [0, 1])
    max_x, max_z = (max(point[axis] for point in points) for axis in [0, 1])
    scale = min(535 / (max_x - min_x), 560 / (max_z - min_z))
    project = lambda x, z: (65 + (x - min_x) * scale, 62 + (z - min_z) * scale)
    for chain, color in zip(data['wallPoints'], ['#914833', '#914833', '#68452d', '#68452d', '#525c40']):
        draw.line([project(*point) for point in chain], fill=color, width=3)
    for label, (x, z) in [('Badal Mahal', (4, -10)), ('Ram Pol', (158, 188)),
                           ('Neelkanth', (319, 137)), ('Vijay Pol', (489, 354))]:
        px, py = project(x, z)
        draw.ellipse((px-4, py-4, px+4, py+4), fill=INK)
        offsets = {'Badal Mahal': (-120, -20), 'Ram Pol': (-100, 12),
                   'Neelkanth': (12, -17), 'Vijay Pol': (12, -5)}
        dx, dy = offsets[label]
        draw.text((px + dx, py + dy), label, fill=INK, font=LABEL)
    draw.line([(570, 91), (570, 60), (564, 70)], width=2, fill=INK)
    draw.text((562, 32), 'N', fill=INK, font=LABEL)
    bar = 500 * scale
    draw.line([(68, 652), (68 + bar, 652)], width=4, fill=INK)
    draw.text((67, 666), '500 metres', fill=INK, font=LABEL)
    return image


def crop(im, bounds):
    return im.crop(tuple(round(n * d) for n, d in zip(bounds, [im.width, im.height] * 2)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reference', type=Path, help='Local owner image for the private sheets')
    args = parser.parse_args()
    keys = [
        ('Cinematic hero', 'hero'), ('05.6A camera', 'matched'), ('Full site', 'aerial'),
        ('Three-quarter overview', 'overview'), ('Documented Ram Pol', 'ram-pol'), ('Interpreted entrance', 'entrance'),
        ('Ascending approach', 'approach'), ('Summit palaces', 'palace'), ('Terraced courts', 'courtyard'),
        ('Wall and bastion', 'rampart'), ('Close masonry', 'masonry'), ('Medium masonry', 'medium-masonry'),
        ('Exposed rock', 'terrain'), ('Woodland', 'forest'),
        ('East elevation', 'side'), ('Rear elevation', 'rear'), ('Distant silhouette', 'distant'),
        ('Mobile overview · emulated', 'mobile-overview'), ('Mobile entrance · emulated', 'mobile-entrance'),
    ]
    panel = [(label, capture(name)) for label, name in keys]
    desktop = panel[:-2]
    rows = [desktop[i:i+3] for i in range(0, len(desktop), 3)]
    sheet('Kumbhalgarh Fort · Phase 05.6B', rows + [panel[-2:]], REVIEW / 'contact-sheet.jpg', height=303)
    data = json.loads((REVIEW / 'measurements.json').read_text())
    sheet('Defense alignment · F1 enclosure and summit approaches', [[
        ('Full-site hardware aerial', capture('aerial')),
        ('Model centrelines · based on nomination p. 127', plan(data['site'])),
    ]], REVIEW / 'wall-alignment.jpg', height=635)
    samples = []
    for distance, label in [('close','Close'), ('medium','Medium'), ('hero','Hero-equivalent')]:
        row = []
        for variant, name in [('original','05.6A original'), ('candidate','Candidate'), ('final','Final')]:
            with Image.open(REVIEW / 'diagnostic' / f'{variant}-{distance}.jpg') as image:
                row.append((f'{label} · {name}', crop(image.convert('RGB'), (0,.33,1,.67))))
        samples.append(row)
    sheet('Controlled masonry tests · fixed geometry, light and camera', samples,
          REVIEW / 'material-diagnostic.jpg', width=1800, height=217)
    sheet('Fixed 05.6A camera · matched framing', [[
        ('05.6A · archived hardware render', archived('hero')),
        ('05.6B · same eye, target, FOV and viewport', capture('matched')),
    ]], REVIEW / 'fixed-camera-comparison.jpg')
    if args.reference:
        PRIVATE.mkdir(exist_ok=True)
        with Image.open(args.reference) as source:
            reference = source.convert('RGB')
        sheet('Private · Kumbhalgarh composition', [[
            ('Owner cinematic reference', reference),
            ('05.6A · rejected hardware render', archived('hero')),
            ('05.6B · axial cinematic study', capture('hero')),
        ]], PRIVATE / 'three-way-comparison.jpg', width=1900, height=414)
        for name,title,bounds,before,after in [
            ('gateway','Gateway and bastion composition',(.26,.34,.74,1),'entrance','entrance'),
            ('palace','Summit and palace frontage',(.38,0,.79,.29),'palace','palace'),
            ('walls','Defensive walls and battlements',(.08,.23,.71,.59),'rampart','rampart'),
            ('masonry','Close and medium masonry',(.31,.52,.70,.90),'masonry','masonry'),
            ('terrain','Geological shoulders and ground contact',(0,.31,.34,.95),'side','terrain'),
            ('vegetation','Woodland and slope cover',(.69,.05,1,.64),'distant','forest'),
        ]:
            rows=[[
                ('Owner reference detail', crop(reference, bounds)),
                ('05.6A archive', archived(before)),
                ('05.6B hardware render', capture(after)),
            ]]
            if name=='masonry':
                rows.append([('05.6A medium architecture',archived('rampart')),
                    ('05.6B medium bastion surface',capture('medium-masonry'))])
            sheet('Private · '+title, rows, PRIVATE / (name+'.jpg'), width=1760, height=345)


if __name__ == '__main__':
    main()
