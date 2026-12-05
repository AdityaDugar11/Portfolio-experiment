"""Build matched hardware sheets and optionally a local-only owner comparison."""
import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = Path(__file__).resolve().parent
REVIEW = HERE / 'review'
PAPER = '#f2eee3'
INK = '#29271f'
TITLE = ImageFont.load_default(size=27)
LABEL = ImageFont.load_default(size=19)


def open_rgb(file):
    with Image.open(file) as image:
        return image.convert('RGB')


def view(key, before=False):
    return open_rgb((REVIEW / 'baseline' if before else REVIEW) / f'{key}.jpg')


def sheet(title, rows, path, width=1440, height=425):
    gap, header, caption = 16, 62, 36
    columns = max(len(row) for row in rows)
    w = (width - (columns + 1) * gap) // columns
    paper = Image.new('RGB', (width, header + len(rows) * (height + gap + caption)), PAPER)
    draw = ImageDraw.Draw(paper)
    draw.text((gap, 15), title, fill=INK, font=TITLE)
    for r, row in enumerate(rows):
        y = header + r * (height + gap + caption)
        for c, (name, image) in enumerate(row):
            x = gap + c * (w + gap)
            image = ImageOps.contain(image, (w, height), Image.Resampling.LANCZOS)
            paper.paste(image, (x+(w-image.width)//2, y+(height-image.height)//2))
            draw.text((x, y+height+5), name, fill=INK, font=LABEL)
    paper.save(path, quality=91, optimize=True)


def pair(key, label):
    return [(f'05.6B · {label}', view(key, True)), (f'05.6C · {label}', view(key))]


def strip(image):
    return image.crop((0, int(image.height*.27), image.width, int(image.height*.755)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reference', type=Path, help='Local owner image for the private sheet')
    parser.add_argument('--normal-2k', type=Path, help='Controlled close render before the normal-map downsample')
    args = parser.parse_args()
    compare = REVIEW / 'comparisons'
    compare.mkdir(exist_ok=True)
    for file, label, views in [
        ('gateway','Dressed gateway stone', [('entrance','Cinematic entrance'), ('ram-pol','Ram Pol')]),
        ('bastions','Curved bastions · circumferential inspection', [(f'bastion-{cardinal}', cardinal.title()) for cardinal in ['south','east','north','west']]),
        ('masonry','Defensive masonry', [('masonry','Close'), ('medium-masonry','Medium'), ('rampart','Rampart')]),
        ('palace','Palace lime plaster and dressed surrounds', [('palace','Summit'), ('courtyard','Courtyards')]),
        ('stairs','Stairs and paving', [('stair-detail','Treads'), ('approach','Approach')]),
        ('timber','Static timber doors', [('timber-detail','Boards and ironwork')]),
        ('ground','Rock and ground', [('terrain','Exposed shoulder')]),
        ('hero','Elevated hero · matched camera and lighting', [('hero','Cinematic hero')]),
        ('medium','Medium architectural overview and preserved phase camera', [('overview','Three-quarter view'), ('matched','Fixed phase camera')]),
        ('mobile','Pixel 7 portrait browser emulation', [('mobile-overview','Overview'), ('mobile-entrance','Entrance')]),
        ('site','Full-site and elevation checks', [('aerial','Full site'), ('side','East elevation'), ('rear','Rear elevation')]),
    ]:
        sheet(label, [pair(key, title) for key,title in views], compare / (file+'.jpg'), height=520 if file=='mobile' else 430)
    diagnostics=REVIEW/'diagnostic'
    rows=[]
    for distance,label in [('close','Close'),('medium','Medium'),('hero','Hero-equivalent')]:
        rows.append([(f'{label} · {title}',strip(open_rgb(diagnostics/f'{key}-{distance}.jpg')))
                     for key,title in [('baseline','05.6B baseline'),('candidate','Photo at source scale'),('refined','Refined photo')]])
    sheet('Controlled PBR diagnostic · identical specimens and light',rows,REVIEW/'material-diagnostic.jpg',1840,226)
    if args.normal_2k:
        def crop_wall(path):
            im=open_rgb(path)
            return im.crop((93,164,505,356))
        sheet('Defensive wall normals · same colour, geometry and exposure', [[
            ('2K normal',crop_wall(args.normal_2k)),('1K normal',crop_wall(diagnostics/'refined-close.jpg'))
        ]], REVIEW/'normal-resolution.jpg', 1320,260)
    if args.reference:
        private=HERE/'private-review'
        private.mkdir(exist_ok=True)
        sheet('Private · Kumbhalgarh surface comparison', [[
            ('Owner reference',open_rgb(args.reference)),('05.6B baseline',view('hero',True)),('05.6C refined',view('hero'))
        ]],private/'three-way-comparison.jpg',1870,465)


if __name__ == '__main__':
    main()
