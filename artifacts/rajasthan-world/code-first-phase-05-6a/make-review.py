"""Assemble the phase's public hardware captures and optional private comparisons."""

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = Path(__file__).resolve().parent
REVIEW = HERE / 'review'
PRIVATE = HERE / 'private-review'
INK = '#2c2a24'
PAPER = '#f3eee3'
LABEL = ImageFont.load_default(size=19)
TITLE = ImageFont.load_default(size=28)


def capture(name):
    with Image.open(REVIEW / f'{name}.jpg') as file:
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
        ('Elevated hero', 'hero'), ('Three-quarter overview', 'overview'), ('Full site', 'aerial'),
        ('Ram Pol', 'entrance'), ('Ascending approach', 'approach'), ('Summit palaces', 'palace'),
        ('Courtyards and terraces', 'courtyard'), ('Wall and bastion', 'rampart'), ('Close masonry', 'masonry'),
        ('East elevation', 'side'), ('Rear elevation', 'rear'), ('Distant silhouette', 'distant'),
        ('Mobile overview · emulated', 'mobile-overview'), ('Mobile entrance · emulated', 'mobile-entrance'),
    ]
    panel = [(label, capture(name)) for label, name in keys]
    sheet('Kumbhalgarh Fort · Phase 05.6A', [panel[i:i+3] for i in range(0, len(panel), 3)],
          REVIEW / 'contact-sheet.jpg', height=303)
    data = json.loads((REVIEW / 'measurements.json').read_text())
    sheet('Defense alignment · F1 enclosure and summit approaches', [[
        ('Full-site hardware aerial', capture('aerial')),
        ('Model centrelines · based on nomination p. 127', plan(data['site'])),
    ]], REVIEW / 'wall-alignment.jpg', height=635)
    if args.reference:
        PRIVATE.mkdir(exist_ok=True)
        with Image.open(args.reference) as source:
            reference = source.convert('RGB')
        hero = capture('hero')
        sheet('Private · composition and framing', [[('Owner visual reference', reference),
               ('Standalone hardware render', hero)]], PRIVATE / 'matched-comparison.jpg')
        sheet('Private · summit architecture and rampart silhouette', [[
            ('Reference · skyline and descending defenses', crop(reference, (.19, 0, .82, .47))),
            ('Render · skyline and descending defenses', crop(hero, (.02, 0, .83, .55))),
        ]], PRIVATE / 'silhouette-comparison.jpg', height=340)
        sheet('Private · defensive masonry and dressed gateway stone', [[
            ('Reference · paired foreground bastions', crop(reference, (.29, .54, .69, .84))),
            ('Render · hardware close masonry', capture('masonry')),
        ]], PRIVATE / 'material-comparison.jpg')


if __name__ == '__main__':
    main()
