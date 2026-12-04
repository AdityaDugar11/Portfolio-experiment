"""Compose the recorded hardware renders without altering the source captures."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

REVIEW = Path(__file__).parent / 'review'
GAP = 18
BACKGROUND = '#261c17'
TEXT = '#f4e1cd'
FONT = ImageFont.load_default(size=20)
TITLE = ImageFont.load_default(size=26)


def compose(output, title, columns, width, height, cells):
    rows = (len(cells) + columns - 1) // columns
    sheet = Image.new('RGB', (columns * (width + GAP) + GAP, rows * (height + 46) + 66), BACKGROUND)
    draw = ImageDraw.Draw(sheet)
    draw.text((GAP, 15), title, font=TITLE, fill=TEXT)
    for i, (capture, label) in enumerate(cells):
        x = GAP + i % columns * (width + GAP)
        y = 61 + i // columns * (height + 46)
        with Image.open(REVIEW / f'{capture}.jpg') as original:
            original.thumbnail((width, height), Image.Resampling.LANCZOS)
            sheet.paste(original, (x + (width - original.width) // 2, y))
        draw.text((x, y + height + 8), label, font=FONT, fill=TEXT)
    sheet.save(REVIEW / f'{output}.jpg', quality=93, optimize=True)


compose('regional-contact-sheet', 'Rajasthan regional integration · Phase 05.5A', 3, 486, 324, [
    ('regional-baseline-053d', '05.3D regional baseline'), ('wide', '05.5A regional overview'),
    ('scale-170', 'Both landmarks · provisional 170x'), ('close', 'Mehrangarh regional close-up'),
    ('frontal', 'Elevated frontal architecture'), ('mountain', 'Rock-to-plains transition'),
    ('approach', 'Ground-level frontal approach'), ('jai', 'Documented Jai Pol approach'),
    ('north', 'North-up geographical placement'), ('masonry', 'Sandstone close-up'),
    ('mobile-overview', 'Mobile emulation · regional'), ('mobile-frontal', 'Mobile emulation · frontal'),
])
compose('scale-comparison', 'Matched regional display scales', 3, 540, 360, [
    ('scale-135', '135x'), ('scale-170', '170x · provisional'), ('scale-205', '205x'),
])
compose('architectural-comparison', 'Matched frontal architectural inspection', 2, 780, 520, [
    ('standalone-054d-frontal', '05.4D standalone · 1 unit per metre'), ('frontal', '05.5A integrated · 170x display scale'),
])
