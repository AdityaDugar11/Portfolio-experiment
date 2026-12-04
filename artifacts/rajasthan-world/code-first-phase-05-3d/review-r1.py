"""Check RGB equality on the entrance and assemble the Phase 05.3D-R1 review sheet."""

import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont

REVIEW = Path(__file__).resolve().parent / 'review' / 'r1'
VIEWS = {
    'approach': 'Ground-level approach',
    'entrance': 'Frontal entrance',
    'threshold': 'Gateway close-up',
    'street': 'Oblique wall connections',
    'panorama': 'Elevated overview',
}
TILE_W, TILE_H, PAD, ROW = 730, 411, 24, 454
sheet = Image.new('RGB', (TILE_W * 2 + PAD * 3, 100 + len(VIEWS) * ROW), '#261e18')
draw = ImageDraw.Draw(sheet)
label = ImageFont.load_default(size=19)
title = ImageFont.load_default(size=29)
draw.text((PAD, 16), 'Junagarh entrance restoration', fill='#fbefdc', font=title)
draw.text((PAD, 63), 'Original 05.3C', fill='#fbefdc', font=label)
draw.text((PAD * 2 + TILE_W, 63), 'Restored 05.3D-R1', fill='#fbefdc', font=label)
counts = {}

for row, (view, caption) in enumerate(VIEWS.items()):
    with Image.open(REVIEW / f'{view}-053c.png') as original, Image.open(REVIEW / f'{view}-r1.png') as restored:
        assert original.size == restored.size == (1920, 1080)
        images = (original.convert('RGB'), restored.convert('RGB'))
        delta = ImageChops.difference(*images)
        counts[view] = {'fullFrameDifferentPixels': sum(p != (0, 0, 0) for p in delta.getdata())}
        if view == 'panorama':
            entrance = (915, 520, 1770, 1040)
            count = sum(p != (0, 0, 0) for p in delta.crop(entrance).getdata())
            counts[view].update({'entranceCrop': entrance, 'entranceDifferentPixels': count})
            assert count == 0, f'Elevated entrance differs in {count} pixels.'
            assert counts[view]['fullFrameDifferentPixels'] > 0, 'Distant refinements should remain visible.'
        else:
            assert not delta.getbbox(), f'The {caption.lower()} differs from 05.3C.'
        line = 100 + row * ROW
        draw.text((PAD, line), caption, fill='#fbefdc', font=label)
        for column, frame in enumerate(images):
            sheet.paste(frame.resize((TILE_W, TILE_H), Image.Resampling.LANCZOS),
                        (PAD + column * (TILE_W + PAD), line + 32))

sheet.save(REVIEW / 'matched-entrance.jpg', quality=94, subsampling=0)
(REVIEW / 'pixel-comparison.json').write_text(json.dumps(counts, indent=2) + '\n')
print(json.dumps(counts))
