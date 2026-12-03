"""Build the comparison sheets from guarded browser captures and optional licensed photos."""

import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

REVIEW = Path(__file__).resolve().parent / 'review'
BG, TEXT, INK = '#241b16', '#f8ebd9', '#312116'
WIDTH = 1536
TILE = 729
HEIGHT = 410
PAD = 26
def font(size):
    try:
        return ImageFont.truetype('/usr/share/fonts/google-noto-vf/NotoSans[wght].ttf', size)
    except OSError:
        return ImageFont.load_default(size=size)


FONT = font(20)
SMALL = font(16)
TITLE = font(34)
ROWS = [
    ('wide', 'Regional map at 2.5×'),
    ('panorama', 'Elevated fort'),
    ('street', 'Oblique street elevation'),
    ('approach', 'Ground-level approach'),
    ('entrance', 'Frontal entrance'),
    ('threshold', 'Close-up of the outer gateway'),
    ('roofline', 'East gallery and terrace railings'),
    ('south', 'South palace range'),
    ('rear', 'Rear elevation'),
    ('side', 'North perimeter'),
    ('courtyard', 'Court and unchanged open space'),
    ('joint', 'Bastion and curtain joint'),
    ('foundation', 'Foundation and grade'),
]


def tile(sheet, file, x, y, width, height):
    with Image.open(file) as source:
        image = source.convert('RGB')
        image.thumbnail((width, height), Image.Resampling.LANCZOS)
        left = x + (width - image.width) // 2
        top = y + (height - image.height) // 2
        sheet.paste(image, (left, top))
        return left, top, image.width, image.height


def pair_sheet():
    row_height = HEIGHT + 51
    top = 116
    sheet = Image.new('RGB', (WIDTH, top + len(ROWS) * row_height + 440), BG)
    draw = ImageDraw.Draw(sheet)
    draw.text((PAD, 16), 'Junagarh architectural refinement', fill=TEXT, font=TITLE)
    draw.text((PAD, 67), '05.3C', fill=TEXT, font=FONT)
    draw.text((PAD * 2 + TILE, 67), '05.3D', fill=TEXT, font=FONT)
    for i, (key, label) in enumerate(ROWS):
        y = top + i * row_height
        draw.text((PAD, y), label, fill=TEXT, font=FONT)
        for j, suffix in enumerate(('before', 'after')):
            tile(sheet, REVIEW / f'{key}-{suffix}.jpg', PAD + j * (TILE + PAD), y + 34, TILE, HEIGHT)
    y = top + len(ROWS) * row_height + 4
    for i, (view, label) in enumerate((('approach', 'Mobile approach'), ('entrance', 'Mobile entrance'))):
        x = PAD + i * (TILE + PAD)
        draw.text((x, y), label, fill=TEXT, font=FONT)
        for j, suffix in enumerate(('before', 'after')):
            dx = x + j * 347
            draw.text((dx + 90, y + 28), f'05.3{"C" if suffix == "before" else "D"}', fill=TEXT, font=SMALL)
            tile(sheet, REVIEW / f'mobile-{view}-{suffix}.jpg', dx, y + 55, 331, 350)
    sheet.save(REVIEW / 'matched-before-after.jpg', quality=90, subsampling=0)


def annotations(draw, bounds, points):
    x, y, w, h = bounds
    for i, (u, v) in enumerate(points, 1):
        cx, cy = x + u * w, y + v * h
        draw.ellipse((cx - 13, cy - 13, cx + 13, cy + 13), fill=TEXT, outline=INK, width=2)
        draw.text((cx, cy - 1), str(i), anchor='mm', fill=INK, font=SMALL)


def reference_sheet(photo, render, filename, title, photo_points, render_points, labels, credit):
    sheet = Image.new('RGB', (WIDTH, 775), BG)
    draw = ImageDraw.Draw(sheet)
    draw.text((PAD, 18), title, font=TITLE, fill=TEXT)
    draw.text((PAD, 70), 'Reference photograph', font=FONT, fill=TEXT)
    draw.text((PAD * 2 + TILE, 70), 'Browser render', font=FONT, fill=TEXT)
    source = tile(sheet, photo, PAD, 105, TILE, 450)
    modeled = tile(sheet, REVIEW / render, PAD * 2 + TILE, 105, TILE, 450)
    annotations(draw, source, photo_points)
    annotations(draw, modeled, render_points)
    for i, label in enumerate(labels, 1):
        draw.text((PAD, 569 + (i - 1) * 32), f'{i}  {label}', font=FONT, fill=TEXT)
    draw.text((PAD, 724), credit, font=SMALL, fill=TEXT)
    sheet.save(REVIEW / filename, quality=94, subsampling=0)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--entry-photo', type=Path)
    parser.add_argument('--range-photo', type=Path)
    args = parser.parse_args()
    pair_sheet()
    if args.entry_photo:
        reference_sheet(args.entry_photo, 'threshold-after.jpg', 'reference-outer-gateway.jpg',
                        'Outer east gateway', [(0.44, .50), (.47, .30), (.11, .46), (.73, .76)],
                        [(.505, .54), (.50, .28), (.25, .47), (.67, .72)],
                        ['Pointed opening with shallow stone rings and a darker recessed vault',
                         'Cross-shaped detailing on the pointed crown merlons',
                         'Narrow lantern pier with a separate roof and plinth',
                         'Low stepped parapets beside the approach'],
                        'Photograph by rene boulay via Wikimedia Commons, CC BY-SA 3.0. Resized and annotated. See REFERENCES.md.')
    if args.range_photo:
        reference_sheet(args.range_photo, 'roofline-after.jpg', 'reference-palace-range.jpg',
                        'Palace ranges and terrace railings', [(.66, .27), (.50, .37), (.59, .53)],
                        [(.78, .46), (.56, .53), (.49, .62)],
                        ['Flat terrace rails on the upper palace rather than defensive battlements',
                         'Overlapping gallery volumes and staggered roof heights',
                         'An outer defensive wall in front of the palace range'],
                        'Photograph by Jakub Hałun via Wikimedia Commons, CC BY-SA 4.0. Resized and annotated. See REFERENCES.md.')
