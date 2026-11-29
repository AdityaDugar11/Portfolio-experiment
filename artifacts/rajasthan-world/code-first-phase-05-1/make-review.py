"""Compose local review evidence from the owner's PNG and the browser capture."""
import json
from pathlib import Path
import re
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'review'
palette = json.loads((ROOT / 'palette.json').read_text())
reference = Image.open(sys.argv[1]).convert('RGB')
for entry in palette.values():
    actual = '#%02X%02X%02X' % reference.getpixel(tuple(entry['pixel']))
    assert actual == entry['hex'], (entry, actual)

foreground = '#f4ecd9'
background = '#2e1e17'
heading = ImageFont.load_default(size=25)
body = ImageFont.load_default(size=17)

render = Image.open(OUT / '01-overview.png').convert('RGB')
width, height, gap, label = 1000, 667, 14, 54
comparison = Image.new('RGB', (width * 2 + gap, height + label), background)
draw = ImageDraw.Draw(comparison)
for i, (image, title) in enumerate(((reference, 'Supplied visual reference'), (render, 'Live Three.js overview'))):
    image.thumbnail((width, height), Image.Resampling.LANCZOS)
    left = i * (width + gap)
    comparison.paste(image, (left + (width - image.width) // 2, label))
    draw.text((left + 18, 13), title, fill=foreground, font=heading)
comparison.save(OUT / '05-reference-comparison.jpg', quality=94, subsampling=0, optimize=True)

swatches = Image.new('RGB', (1008, 648), background)
draw = ImageDraw.Draw(swatches)
draw.text((18, 13), 'Rajasthan reference palette', fill=foreground, font=heading)
for i, (key, value) in enumerate(palette.items()):
    left, top = i % 4 * 250 + 17, i // 4 * 115 + 55
    draw.rounded_rectangle((left, top, left + 233, top + 66), radius=3, fill=value['hex'])
    title = re.sub(r'([a-z])([A-Z])', r'\1 \2', key).capitalize()
    draw.text((left, top + 72), f"{title}  {value['hex']}", fill=foreground, font=body)
swatches.save(OUT / '07-reference-palette.png', optimize=True)
