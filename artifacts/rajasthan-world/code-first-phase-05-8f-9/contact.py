from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
e=Path(__file__).parent/'evidence'/'final'
font='/usr/share/fonts'
import subprocess
def face(name,size):
 return ImageFont.truetype(subprocess.check_output(['fc-match','-f','%{file}',name]).decode(),size)
title=face('DejaVu Serif',46)
column_font=face('DejaVu Sans:style=Bold',21)
small=face('DejaVu Sans',19)
paper='#fff8ed'
ink='#46251d'
rust='#8c442b'
def make(name,rows,cols,caption,width):
 w=width
 h=int(w*.625)
 step=w+18
 im=Image.new('RGB',(len(cols)*step+64,155+len(rows)*(h+58)),paper)
 d=ImageDraw.Draw(im)
 d.text((40,23),caption,font=title,fill=ink)
 for i,text in enumerate(cols):d.text((42+i*step,98),text,font=column_font,fill=rust)
 for j,(row,files) in enumerate(rows):
  y=140+j*(h+58)
  for i,f in enumerate(files):
   x=40+i*step
   with Image.open(e/(f+'.png')) as src:
    src.thumbnail((w,h),Image.Resampling.LANCZOS)
    im.paste(src,(x,y))
  d.text((42,y+h+7),row,font=small,fill=ink)
 im.save(e/(name+'.jpg'),quality=93,subsampling=0)
names=['Junagarh','Mehrangarh','Kumbhalgarh','Amber']
def matched(name,title,rows,width=694):
 make(name,[(label,['../baseline/'+src,src]) for label,src in rows],['05.8F.8','05.8F.9'],title,width)
make('contact-sheet',[(name,[f'preset-{i}-{l}' for l in (2,1,0)]) for i,name in enumerate(names)],
     ['Regional','Approach','Detail'],'The Living Signal   /   05.8F.9',570)
for l,label in enumerate(['Detail','Approach','Regional']):
 matched('matched-'+label.lower(),label+'   /   Matched camera positions',[(name,f'preset-{i}-{l}') for i,name in enumerate(names)])
matched('mehrangarh','Mehrangarh   /   Eastern approach',[
 ('At the bend','east-front'),('Along the carriageway','east-side'),('Rear of the flank','east-rear'),
 ('Plan','east-plan'),('Low inspection','east-low'),('Lower approach','east-landing')])
for mode in ['map','mid','native']:
 matched('kumbhalgarh-'+mode,'Kumbhalgarh   /   '+{'map':'Map mesh','mid':'Loading mesh','native':'Settled views'}[mode],[
 ('10   ·   Eastern approach','flank-viaduct-'+mode),('11   ·   Vijay Pol','flank-vijay-'+mode),
 ('12   ·   Reverse slope','flank-north-'+mode),('13   ·   Watercourse','flank-bank-'+mode),
 ('Temple terrace','ridge-platform-'+mode),('Full perimeter','flank-perimeter-'+mode)])
matched('water','Maota   /   Garden and reflections',[
 ('17   ·   Grazing view','lake-grazing'),('Island plinth','lake-plinth'),('Southern bank','lake-south'),
 ('Garden plan','lake-kyari'),('Elevated view','lake-overview')])
matched('ecology','Rajasthan   /   Vegetation and rivers',[(label,'ecology-'+name) for name,label in [
 ('west','Western drylands'),('jodhpur','Mehrangarh plain'),('east','Eastern riverbank'),('riparian','River corridor'),
 ('ridge','Kumbhalgarh hillside'),('headwater','13   ·   End of the cached line'),('basin','Amber basin')]])
matched('regional','Rajasthan   /   State and site context',[('Overview','survey-map')]+[(name,'stream-'+str(i)+'-2') for i,name in enumerate(names)])
make('inspection',[(name,[f'wall-{i}',f'pan-{i}',f'other-{i}']) for i,name in enumerate(names)],
 ['Surface focus','Wheel and pan','Alternate angle'],'Masonry and alternate views',530)
import json
def read(name):return json.loads((e/(name+'.json')).read_text())
checks={}
for name in ['poses','extra-poses']:
 before=read('../baseline/'+name);after=read(name)
 assert len(before)==len(after)
 for a,b in zip(before,after):
  assert all(a[k]==b[k] for k in ['label','mode','i','eye','target','fov'])
 checks[name]=len(after)
a,b=[read(s+'ecology')['poses'] for s in ['../baseline/','']]
assert len(a)==len(b) and all(x[k]==y[k] for x,y in zip(a,b) for k in ['name','eye','aim'])
checks['ecology']=len(a)
(e/'matched-poses.json').write_text(json.dumps(checks,indent=2))
