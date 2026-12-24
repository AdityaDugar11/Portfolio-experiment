"""Build labelled evidence sheets without modifying the original captures."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageChops,ImageStat
import json
from math import sqrt,tan,radians
HERE=Path(__file__).resolve().parent
E=HERE/'evidence';F=E/'final'
M=json.loads((F/'metrics.json').read_text())['frames']
fontfile='/usr/share/fonts/google-noto-vf/NotoSans[wght].ttf'
font=ImageFont.truetype(fontfile,18)
def sheet(name,keys,labels,columns=2,dest=E):
    w,h=800,530
    out=Image.new('RGB',(w*columns,h*((len(keys)+columns-1)//columns)),'#222222')
    d=ImageDraw.Draw(out)
    for i,(key,label) in enumerate(zip(keys,labels)):
        path=key if isinstance(key,Path) else F/(key+'.png')
        im=ImageOps.contain(Image.open(path).convert('RGB'),(w,500))
        x,y=i%columns*w,i//columns*h
        out.paste(im,(x+(w-im.width)//2,y));d.text((x+12,y+503),label,font=font,fill='white')
    out.save(dest/name,quality=92)
def mae(a,b):
    return sum(ImageStat.Stat(ImageChops.difference(Image.open(a).convert('RGB'),Image.open(b).convert('RGB'))).mean)/3
stats={}
for view in ['hero','marked','marked-top','ramp-eye','ramp-drone','suraj-facade','suraj-eye','suraj-court','proof-facade','section','chand','chand-eye','chand-court','chand-junction','chand-section','rear','lake','mansingh','jharokha','chhatri','masonry','aerial']:
    a,b=view+'-before',view+'-proof'
    for field in ['camera','target','viewport']:
        assert M[a][field]==M[b][field],(view,field)
    for field in ['fov','aspect','dpr','exposure','tone','sun','hemi','fog']:
        assert M[a]['state'][field]==M[b]['state'][field],(view,field)
    sheet('matched-'+view+'.jpg',[a,b],['05.8E.1 · '+view,'05.8F · '+view])
    stats[view]=mae(F/(a+'.png'),F/(b+'.png'))
for gate in ['suraj','chand']:
    sheet('door-'+gate+'.jpg',[gate+'-door-closed',gate+'-door-open'],['Closed fitted leaf assembly','Open assembly'])
for view in ['hero','suraj-facade','masonry']:
    keys=[view+'-layer-'+layer for layer in ['base','macro','medium','micro','combined']]
    sheet('layers-'+view+'.jpg',keys,['All added layers off','Macro only','Medium only','Micro only','Combined'],3)
    stats['layers-'+view]={layer:mae(F/(keys[0]+'.png'),F/(key+'.png')) for layer,key in zip(['macro','medium','micro','combined'],keys[1:])}
    sheet('lighting-'+view+'.jpg',[view+'-neutral',view+'-layer-combined'],['Neutral','Cinematic'])
sheet('terrain-only.jpg',['hero-before','terrain-light-before'],['05.8E.1 dark terrain','Restored 05.8E terrain · same geometry'])
sheet('discrepancy-sheet.jpg',['hero-before','hero-proof','suraj-facade-before','suraj-facade-proof','chand-court-before','chand-court-proof','rear-before','rear-proof'],['Prior historical geometry','Reconstructed candidate','Prior Suraj','Suraj reconstruction','Prior Chand','Chand reconstruction','Prior rear','Reconstructed rear'])
sheet('clay-comparison.jpg',['hero-clay','suraj-facade-clay','chand-clay','marked-clay'],['Geometry only · hero','Suraj façade','Chand façade','Marked gate'])
# Exact historical projected bbox center; draw annotations on a derived copy.
im=Image.open(F/'hero-before.png').convert('RGB')
d=ImageDraw.Draw(im)
d.ellipse((945,565,1022,633),outline='#ff4141',width=5)
d.line([(980,602),(1090,720),(1170,720)],fill='#ff4141',width=4)
d.rounded_rectangle((1167,691,1590,767),radius=9,fill='#23262b')
d.text((1180,704),'bhairav_pol core + rim + cap',font=ImageFont.truetype(fontfile,23),fill='white')
d.text((1180,735),'Projected center (983, 598)',font=font,fill='white')
d.ellipse((1097,541,1127,571),outline='#fff6ce',width=3)
d.text((1137,543),'Suraj Pol',font=font,fill='#ffffff',stroke_width=2,stroke_fill='#232323')
im.save(E/'marked-identification.jpg',quality=94)
stats['baseline-vs-historical']=mae(F/'hero-before.png',HERE.parent/'code-first-phase-05-8e-1/evidence/verify/hero-combined.png')
v=E/'verify'
stats['raw-hero-vs-batched']=mae(v/'raw-hero.png',v/'hero-combined.png')
stats['restoration']=mae(v/'context-restored.png',v/'hero-combined.png')
(E/'image-measurements.json').write_text(json.dumps(stats,indent=2)+'\n')
owner=Path('/home/adityadugar/Downloads/Rajasthan/Golden Majesty of Amber Fort.png')
if owner.exists():
    dest=HERE/'private-review';dest.mkdir(exist_ok=True)
    sheet('owner-reference.jpg',[owner,F/'hero-proof.png'],['Owner artistic target · unregistered viewpoint','05.8F candidate · actual scene'],dest=dest)
# The earlier licensed documentary photo comparison includes its original credits.
# This pairing compares unregistered viewpoints, not geometry at measured coordinates.
sheet('documented-reference-context.jpg',[
    HERE.parent/'code-first-phase-05-8d/evidence/architectural-references.jpg',
    F/'lake-proof.png',F/'rear-proof.png',F/'hero-proof.png'],
    ['Earlier documentary photo comparison · original credits retained','05.8F lake-facing view','05.8F rear range','05.8F hero'])
