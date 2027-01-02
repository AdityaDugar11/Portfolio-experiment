"""Make labeled review sheets without modifying the original PNGs."""
from pathlib import Path
from math import ceil
import re
import sys
from PIL import Image, ImageDraw, ImageFont

review = Path(sys.argv[1])
destination = review / "sheets"
destination.mkdir(exist_ok=True)
font = ImageFont.truetype("/usr/share/fonts/google-noto-vf/NotoSans[wght].ttf", 18)
groups = {
    "01-map-and-plateau": r"^(scale-|map$|03-|04-|05|before-(map|03|04|05)|detail$)",
    "02-towers-and-courts": r"^(1[1-9]|2[01]|53|54|58)-",
    "03-temples-and-paths": r"^(2[2-9]|4[2-6]|52|63|10|roof)(-|b-)",
    "04-western-ascent": r"^(gate-|pair-|lower-|0[6-9]|5[156]|64-|overview|before-(detail|06|overview))",
    "05-palaces": r"^(3[0-6]|4[789]|57|mainland|island)",
    "06-reservoirs": r"^(3[789]|40|41|50|59|60|61|62|shore)",
    "07-mobile": r"^mobile",
}
images = sorted((review / "screenshots").glob("*.png"))
covered = set()
for category, pattern in groups.items():
    selected = [p for p in images if re.search(pattern, p.stem)]
    covered.update(selected)
    for start in range(0, len(selected), 8):
        batch = selected[start:start + 8]
        sheet = Image.new("RGB", (1276, ceil(len(batch) / 2) * 370), "#f4efdf")
        draw = ImageDraw.Draw(sheet)
        for i, source in enumerate(batch):
            x, y = (i % 2) * 638, (i // 2) * 370
            with Image.open(source) as im:
                im.thumbnail((630, 337))
                sheet.paste(im, (x + (638 - im.width) // 2, y))
            draw.text((x + 10, y + 342), source.stem, font=font, fill="#33271a")
        output = destination / f"{category}-{start // 8 + 1}.jpg"
        with output.open("xb") as target:
            sheet.save(target, format="JPEG", quality=90)
assert covered == set(images), sorted(set(images) - covered)
