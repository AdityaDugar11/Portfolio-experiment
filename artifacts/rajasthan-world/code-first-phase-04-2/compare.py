"""Assemble review plates from licensed photos and live WebGL captures."""
from pathlib import Path
from textwrap import wrap

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
REVIEW = ROOT / "review"
FONT = "/usr/share/fonts/google-noto-vf/NotoSans[wght].ttf"


def font(size, weight):
    face = ImageFont.truetype(FONT, size)
    face.set_variation_by_axes([weight])
    return face


plates = (
    ("07-exterior-comparison.png", "East frontage from the road",
     ROOT / "references/exterior-mehta.jpg", "01-exterior-render.png",
     "Pratap Singh Mehta · Wikimedia Commons · CC BY-SA 4.0",
     (
         ("Curtain and bastion", "The principal drum is broader and its platform is less stepped in the render."),
         ("Palace skyline", "The photo shows more varied roof pavilions, facade setbacks and deep window surrounds."),
         ("Street edge", "The low wall and curb are present. Street furniture, traffic and dense vegetation are omitted."),
     )),
    ("08-karan-comparison.png", "Karan Pol from the bridge",
     ROOT / "references/karan-boulay.jpg", "02-karan-render.png",
     "rene boulay · Wikimedia Commons · CC BY-SA 3.0",
     (
         ("Battlements", "The photograph shows a varying crown and tighter outer span. Behind it, less of the palace roof is visible."),
         ("Lantern piers", "The lamp heads and bases remain simpler than the carved originals. Their visible angle also differs."),
         ("Arch and yard", "The rendered surround has cleaner joints and stronger color contrast. The yard past the threshold is partial."),
     )),
    ("09-suraj-comparison.png", "Suraj Pol from the inner apron",
     ROOT.parent / "research/junagarh/references/01.jpg", "03-suraj-render.png",
     "rene boulay · Wikimedia Commons · CC BY-SA 3.0",
     (
         ("Facade and vault", "The nested arch reads from the same oblique angle. The vault is brighter and the surrounding stone blocks more regular."),
         ("Adjoining walls", "The left gallery and pale right return remain approximate. Deep surface loss and individual cornice blocks differ."),
         ("Guardians", "Both sculptures and their cages are present. Riders, facial features, ornament and the blanket folds are simplified."),
     )),
)

for filename, title, ref, render_name, credit, notes in plates:
    with Image.open(ref) as source, Image.open(REVIEW / render_name) as render:
        photo = source.convert("RGB")
        height = 770 if photo.height > photo.width else 565
        width = round(height * photo.width / photo.height)
        if width > 870:
            width = 870
            height = round(width * photo.height / photo.width)
        size = (width, height)
        border, gap = 29, 20
        note_width = 345
        panel_x = border + (width + gap) * 2
        top = 110
        page = Image.new("RGB", (panel_x + note_width + border, top + max(height, 445) + 61), "#f4f0e7")
        draw = ImageDraw.Draw(page)
        draw.text((border, 18), title, font=font(30, 660), fill="#2c2821")
        for x, label in ((border, "ORIGINAL PHOTOGRAPH"), (border + width + gap, "LIVE THREE.JS RENDER"),
                         (panel_x, "REMAINING DIFFERENCES")):
            draw.text((x, 79), label, font=font(14, 710), fill="#66584a")
        page.paste(photo.resize(size, Image.Resampling.LANCZOS), (border, top))
        page.paste(render.convert("RGB").resize(size, Image.Resampling.LANCZOS), (border + width + gap, top))
        draw.line((panel_x, top, panel_x + note_width, top), fill="#b8a78f", width=1)
        y = top + 18
        for label, description in notes:
            draw.text((panel_x, y), label, font=font(17, 700), fill="#2c2821")
            y += 27
            for line in wrap(description, 41):
                draw.text((panel_x, y), line, font=font(15, 420), fill="#473c33")
                y += 22
            y += 19
        draw.text((border, top + height + 13), credit, font=font(13, 470), fill="#473c33")
        draw.text((border, top + height + 32), "Photograph resized for comparison.", font=font(12, 400), fill="#66584a")
        draw.text((border + width + gap, top + height + 13), "Browser capture · authored geometry and scanned PBR textures",
                  font=font(13, 470), fill="#473c33")
        page.save(REVIEW / filename, optimize=True)
