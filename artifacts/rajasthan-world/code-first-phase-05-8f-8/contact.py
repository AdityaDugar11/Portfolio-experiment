from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
e=Path(__file__).parent/'evidence'
font='/usr/share/fonts'
import subprocess
def face(name,size):
 return ImageFont.truetype(subprocess.check_output(['fc-match','-f','%{file}',name]).decode(),size)
title=face('DejaVu Serif',46)
label=face('DejaVu Sans:style=Bold',21)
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
 for i,text in enumerate(cols):d.text((42+i*step,98),text,font=label,fill=rust)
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
make('contact-sheet',[(name,[f'boundary-{i}',f'fort-{i}-1',f'fort-{i}-0']) for i,name in enumerate(names)],
 ['Regional surroundings','Approach geometry','Native detail'],'The Living Signal   /   05.8F.8',550)
make('comparisons',[(name,['before-'+src,src]) for name,src in [
 ('Junagarh · sandstone and ground','fort-0-0'),('Mehrangarh · ramp and rock shoulder','boundary-1'),
 ('Kumbhalgarh · lower approach and terrace','junctions'),('Amber · garden and lake','boundary-3')]],
 ['05.8F.7','05.8F.8'],'Four fort approaches',690)
def matched(name,title,rows):
 make(name,[(label,['before-'+src,src]) for label,src in rows],['05.8F.7','05.8F.8'],title,680)
matched('kumbhalgarh','Kumbhalgarh · gate and circulation',[
 ('Frontal view','owner-front'),('Lower gate and return','west-wing'),('Stair landing','stair-toe'),
 ('Outer wings and terraces','gate-plan'),('Pavilion approach','pavilion'),('Temple route','temple')])
matched('mehrangarh','Mehrangarh · defensive returns and approaches',[
 ('Curtain junction','returns'),('Battery','battery'),('Lower bend','road'),('Bridge arrival','bridge')])
make('inspection',[(name,[f'wall-{i}',f'pan-{i}']) for i,name in enumerate(names)],['Surface focus','Wheel and pan'],'Native inspection',625)
make('regional',[('Map',['before-before-map','verify-map'])]+[(name,[f'before-boundary-{i}',f'boundary-{i}']) for i,name in enumerate(names)],['05.8F.7','05.8F.8'],'Regional terrain',660)
