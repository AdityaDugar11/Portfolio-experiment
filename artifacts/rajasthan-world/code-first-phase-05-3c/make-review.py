"""Lay out matched Chrome captures without resampling their individual source files."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

REVIEW = Path(__file__).resolve().parent / 'review'
TILE_W, TILE_H = 790, 444
PAD, CAPTION = 18, 48
ROWS = [
    ('01-historical-overview', '02-overview-2.5', 'Regional overview | 3.5× to 2.5×'),
    ('match-b-panorama', 'match-c-panorama', 'Exterior panorama | precinct and local road'),
    ('match-b-approach', 'match-c-approach', 'Approach | ground and planting'),
    ('match-b-entrance', 'match-c-entrance', 'Frontal entrance | road-to-apron contact'),
    ('match-b-foundation', 'match-c-foundation', 'Foundation | surrounding grade'),
    ('match-b-joint', 'match-c-joint', 'Bastion | repaired junction and cast shadow'),
    ('match-b-courtyard', 'match-c-courtyard', 'Courtyard | paving and building contact'),
    ('match-b-side', 'match-c-side', 'North perimeter | terrain and horizon'),
]
WIDTH = TILE_W * 2 + PAD * 3
HEIGHT = 118 + len(ROWS) * (TILE_H + CAPTION + PAD)
sheet = Image.new('RGB', (WIDTH, HEIGHT), '#231e19')
draw = ImageDraw.Draw(sheet)
title = ImageFont.load_default(size=32)
label = ImageFont.load_default(size=19)
draw.text((PAD, 16), 'Junagarh environmental integration', fill='#f8ebda', font=title)
draw.text((PAD, 62), 'Historical 05.3B', fill='#f8ebda', font=label)
draw.text((PAD * 2 + TILE_W, 62), 'Phase 05.3C', fill='#f8ebda', font=label)

for row, (before, after, caption) in enumerate(ROWS):
    y = 101 + row * (TILE_H + CAPTION + PAD)
    draw.text((PAD, y), caption, fill='#e4caac', font=label)
    for column, file in enumerate((before, after)):
        x = PAD + column * (TILE_W + PAD)
        with Image.open(REVIEW / f'{file}.png') as source:
            if source.size != (1920, 1080):
                raise ValueError(f'{file} was captured at {source.size}')
            sheet.paste(source.convert('RGB').resize((TILE_W, TILE_H), Image.Resampling.LANCZOS), (x, y + CAPTION))

sheet.save(REVIEW / '18-matched-before-after.jpg', quality=94, subsampling=0)
