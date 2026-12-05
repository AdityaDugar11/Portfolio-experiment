"""Assemble labeled sheets from whole, unretouched browser captures."""

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = Path(__file__).resolve().parent
REVIEW = HERE / 'review'
PAPER = '#f2eee3'
INK = '#29271f'


def open_rgb(path):
    with Image.open(path) as image:
        return image.convert('RGB')


def sheet(name, title, rows, *, width=1600, height=420, directory=REVIEW):
    gap, heading, caption = 20, 64, 39
    columns = max(map(len, rows))
    cell = (width - (columns + 1) * gap) // columns
    paper = Image.new('RGB', (width, heading + len(rows) * (height + gap + caption)), PAPER)
    draw = ImageDraw.Draw(paper)
    draw.text((gap, 17), title, fill=INK, font=ImageFont.load_default(size=30))
    labels = ImageFont.load_default(size=20)
    for row, entries in enumerate(rows):
        y = heading + row * (height + gap + caption)
        for column, (file, label) in enumerate(entries):
            path = REVIEW / (file + '.jpg') if isinstance(file, str) else file
            image = ImageOps.contain(open_rgb(path), (cell, height), Image.Resampling.LANCZOS)
            x = gap + column * (cell + gap)
            paper.paste(image, (x + (cell - image.width) // 2, y + (height - image.height) // 2))
            draw.text((x, y + height + 5), label, fill=INK, font=labels)
    paper.save(directory / (name + '.jpg'), quality=93, optimize=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fort-reference', type=Path)
    parser.add_argument('--atlas-reference', type=Path)
    args = parser.parse_args()
    sheet('scale-comparison', 'Kumbhalgarh display-scale study · fixed camera and exposure', [[
        ('scale-30', '30x · conservative'), ('scale-42', '42x · balanced'), ('scale-54', '54x · larger')
    ]], width=2040, height=455)
    sheet('regional-contact-sheet', 'Phase 05.7A · Rajasthan inspection cameras', [
        [('three-forts', 'Three-fort framing'), ('kumbhalgarh-overview', 'Elevated Kumbhalgarh')],
        [('approach', 'Regional approach'), ('terrain-contact', 'Terrain contact')],
        [('vegetation-transition', 'Woodland transition'), ('walls', 'Defensive wall continuity')],
        [('junagarh', 'Junagarh R2'), ('mehrangarh', 'Mehrangarh 170x')],
    ])
    sheet('architectural-comparison', 'Kumbhalgarh · same native-space camera and exposure', [[
        ('standalone-kumbhalgarh', '05.6C · accepted standalone exterior'),
        ('kumbhalgarh-matched', '05.7A · regional exterior'),
    ]])
    sheet('three-fort-comparison', 'Rajasthan overview · same regional camera', [[
        ('two-fort-baseline', '05.5A · Junagarh and Mehrangarh'),
        ('regional-overview', '05.7A · with Kumbhalgarh'),
    ]])
    sheet('regional-tone', 'Kumbhalgarh · same overview camera and exposure', [[
        ('three-forts-baseline-tone', '05.6C stone response'), ('three-forts', '05.7A regional stone response')
    ]])
    sheet('entrance-comparison', 'Kumbhalgarh · Chapter 03 entrance options', [[
        ('cinematic-entrance', 'Cinematic entrance'), ('documented-ram-pol', 'Documented Ram Pol')
    ]])
    sheet('mobile-comparison', 'Kumbhalgarh and Rajasthan · Chrome Pixel 7 emulation', [[
        ('mobile-overview', 'Regional overview'), ('mobile-kumbhalgarh', 'Elevated Kumbhalgarh')
    ]], width=900, height=740)
    rows = []
    if args.atlas_reference:
        rows.append([(args.atlas_reference, 'Owner miniature reference'), ('regional-overview', 'Regional browser render')])
    if args.fort_reference:
        rows.append([(args.fort_reference, 'Owner Kumbhalgarh reference'), ('kumbhalgarh-overview', 'Elevated browser render')])
    if rows:
        private = HERE / 'private-review'
        private.mkdir(exist_ok=True)
        sheet('owner-context', 'Private · owner references and regional browser renders', rows, directory=private)


if __name__ == '__main__':
    main()
