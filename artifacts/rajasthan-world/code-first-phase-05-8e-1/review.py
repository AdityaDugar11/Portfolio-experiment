"""Build matched contact sheets and verify unchanged framing."""
from pathlib import Path
import json
from PIL import Image, ImageChops, ImageStat, ImageDraw, ImageFont, ImageOps
HERE=Path(__file__).resolve().parent
E=HERE/'evidence'
V=E/'verify'
metrics=json.loads((V/'metrics.json').read_text())['frames']
font=ImageFont.truetype('/usr/share/fonts/google-noto-vf/NotoSans[wght].ttf',18)
def sheet(name, files, labels, columns=2):
    width,height=800,530
    canvas=Image.new('RGB',(width*columns,height*((len(files)+columns-1)//columns)),'#242322')
    draw=ImageDraw.Draw(canvas)
    for n,(file,label) in enumerate(zip(files,labels)):
        im=ImageOps.contain(Image.open(file).convert('RGB'),(width,500))
        x,y=n%columns*width,n//columns*height
        canvas.paste(im,(x+(width-im.width)//2,y))
        draw.text((x+12,y+504),label,font=font,fill='white')
    canvas.save(E/name,quality=91)
def mae(a,b):
    return sum(ImageStat.Stat(ImageChops.difference(Image.open(a).convert('RGB'),Image.open(b).convert('RGB'))).mean)/3
stats={}
for view in ['hero','rear','comparison','approach','aerial','masonry','lab-stone','lab-ochre','lab-cream','lab-wood','suraj-eye','chand-eye','public','private','lake','lab']:
    a,b=(view+'-calibrated',view+'-combined')
    for field in ['camera','target','viewport']:
        assert metrics[a][field]==metrics[b][field],(view,field)
    for field in ['fov','aspect','dpr','exposure','tone','sun','hemi','fog']:
        assert metrics[a]['state'][field]==metrics[b]['state'][field],(view,field)
    files=[V/(a+'.png'),V/(b+'.png')]
    sheet('matched-'+view+'.jpg',files,['05.8E · '+view,'05.8E.1 · '+view])
    stats[view]=mae(*files)
for view in ['hero','lab','masonry']:
    files=[V/(view+'-'+layer+'.png') for layer in ['macro','medium','micro','combined']]
    sheet('layers-'+view+'.jpg',files,['Macro','Medium','Micro','Combined'])
    sheet('lighting-'+view+'.jpg',[V/(view+'-neutral.png'),V/(view+'-combined.png')],['Neutral','Cinematic'])
stats['control_vs_historical']=mae(V/'hero-calibrated.png',HERE.parent/'code-first-phase-05-8e/evidence/verify/recommended.png')
stats['raw_hero_vs_batched']=mae(V/'raw-hero.png',V/'hero-combined.png')
stats['raw_masonry_vs_batched']=mae(V/'raw-masonry.png',V/'masonry-combined.png')
stats['restored_vs_combined']=mae(V/'context-restored.png',V/'hero-combined.png')
(E/'image-measurements.json').write_text(json.dumps(stats,indent=2)+'\n')
sheet('distance-study.jpg',[V/(view+'-combined.png') for view in ['aerial','hero','comparison','approach','suraj-eye','masonry']],['Regional aerial','Hero','Medium façade','Drone approach','Pedestrian','Masonry'],columns=2)
