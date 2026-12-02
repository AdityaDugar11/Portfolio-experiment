"""Compose the matched browser captures produced by the guarded verifier."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


REVIEW = Path(__file__).resolve().parent / 'review'


def sheet(filename, items, columns, width):
    height = width * 9 // 16
    gap, label = 12, 40
    rows = (len(items) + columns - 1) // columns
    panel = Image.new('RGB', (columns * (width + gap) + gap, rows * (height + label + gap) + gap), '#261c15')
    text = ImageDraw.Draw(panel)
    font = ImageFont.load_default(size=18)
    for index, (name, caption) in enumerate(items):
        x = gap + index % columns * (width + gap)
        y = gap + index // columns * (height + label + gap)
        with Image.open(REVIEW / name) as shot:
            assert shot.size == (1280, 720), (name, shot.size)
            panel.paste(shot.resize((width, height), Image.Resampling.LANCZOS), (x, y + label))
        text.text((x + 10, y + 8), caption, font=font, fill='#f8ebd6')
    panel.save(REVIEW / filename)


sheet('10-matched-scales.png', [
    (f'scale-{scale}.png', title) for scale, title in [
        (1, '1.0x'), (2.5, '2.5x'), (3, '3.0x'), (3.5, '3.5x  ·  provisional default'), (4, '4.0x')
    ]
], 3, 640)
sheet('11-matched-joint-and-foundation.png', [
    ('before-joint.png', '05.3A  ·  Southwest bastion joint'),
    ('detail-joint.png', '05.3B  ·  Southwest bastion joint'),
    ('before-foundation.png', '05.3A  ·  Curtain and bastion footing'),
    ('06-foundation.png', '05.3B  ·  Curtain and bastion footing'),
], 2, 1280)
