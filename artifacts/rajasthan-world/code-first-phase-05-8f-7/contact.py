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
 ['Regional surroundings','Approach geometry','Native detail'],'The Living Signal   /   05.8F.7',550)
make('comparisons',[(name,['before-'+src,src]) for name,src in [
 ('Junagarh · sandstone and ground','fort-0-0'),('Mehrangarh · ramp and rock shoulder','boundary-1'),
 ('Kumbhalgarh · lower approach and terrace','junctions'),('Amber · garden and lake','boundary-3')]],
 ['05.8F.6','05.8F.7'],'Four fort approaches',690)
