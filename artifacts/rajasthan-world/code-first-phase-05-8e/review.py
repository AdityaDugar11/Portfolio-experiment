"""Create labelled contact sheets from unchanged full-resolution evidence."""
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw, ImageFont, ImageChops, ImageStat
import json
HERE = Path(__file__).resolve().parent
E = HERE / 'evidence'
font = ImageFont.truetype('/usr/share/fonts/google-noto-vf/NotoSans[wght].ttf', 17)
def sheet(name, sources, columns=2, dest=E):
    width,height=800,525
    canvas=Image.new('RGB',(width*columns,height*((len(sources)+columns-1)//columns)), '#1b2027')
    draw=ImageDraw.Draw(canvas)
    for i,(src,label) in enumerate(sources):
        im=ImageOps.contain(Image.open(src).convert('RGB'),(width,500))
        x,y=i%columns*width,i//columns*height
        canvas.paste(im,(x+(width-im.width)//2,y))
        draw.text((x+10,y+502),label,font=font,fill='white')
    canvas.save(dest/name,quality=92)
for view in ['hero','masonry','suraj']:
    sheet('lighting-'+view+'.jpg', [(E/'isolation'/f'{view}-{p}.png',f'{view} · {p}') for p in ['A','B','C','Dh','Ds','D','E','N','F']],3)
for view in ['hero','rear','masonry','suraj']:
    sheet('matched-'+('entrance' if view=='suraj' else view)+'.jpg',[(E/'baseline'/f'{view}.png','Committed 05.8D'),(E/'verify'/f'{view}-calibrated.png','Calibrated · same camera and LOD')])
sheet('material-channels.jpg',[(E/'verify'/f'{v}-{c}.png',f'{v} · {c}') for c in ['albedo','normal','roughness','ao','pbr'] for v in ['lab','masonry']])
sheet('neutral-cinematic.jpg',[(E/'verify'/f'{v}-{c}.png',f'{v} · {c}') for v in ['lab','hero'] for c in ['neutral','calibrated']])
sheet('lod-comparison.jpg',[(E/'verify'/f'lod-{c}.png',c) for c in ['current','full']])
sheet('water-comparison.jpg',[(E/'water'/f'{v}-{c}.png',f'{v} · {c}') for v in ['hero','lake-edge'] for c in ['baseline','reflection','fresnel']],3)
sheet('contact-sheet.jpg',[(E/'verify'/f'{v}.png',v) for v in ['recommended','rear-calibrated','lab-calibrated','lab-neutral','masonry-calibrated','suraj-eye-calibrated','chand-eye-calibrated','lake-calibrated']],2)
owner=Path('/home/adityadugar/Downloads/Rajasthan/Golden Majesty of Amber Fort.png')
if owner.exists():
    private=HERE/'private-review'; private.mkdir(exist_ok=True)
    sheet('owner-context.jpg',[(owner,'Owner artistic reference · different viewpoint'),(E/'verify/recommended.png','Calibrated 05.8D geometry · unregistered viewpoint')],dest=private)
