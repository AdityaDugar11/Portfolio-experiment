from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
import numpy as np,json
root=Path(__file__).parent/'evidence'
final=root/'final'
def sheet(name,items,cols=3,w=510):
 h=round(w*800/1280)
 out=Image.new('RGB',(cols*(w+14)+14,64+((len(items)+cols-1)//cols)*(h+45)),'#f8f2e6')
 d=ImageDraw.Draw(out)
 font=ImageFont.truetype('/usr/share/fonts/dejavu-sans-fonts/DejaVuSans.ttf',16) if Path('/usr/share/fonts/dejavu-sans-fonts/DejaVuSans.ttf').exists() else ImageFont.load_default(size=16)
 d.text((14,17),'THE LIVING SIGNAL    /    05.9A      '+name.replace('-',' ').upper(),fill='#72381d',font=font)
 for j,(label,p) in enumerate(items):
  x=14+j%cols*(w+14);y=59+j//cols*(h+45)
  im=ImageOps.contain(Image.open(p),(w,h))
  out.paste(im,(x+(w-im.width)//2,y))
  d.text((x,y+h+5),label,fill='#462812',font=font)
 out.save(final/(name+'.jpg'),quality=91)
names='overview regional approach detail plateau western-ascent ram-pol-approach ram-pol ramparts vijay-stambha vijay-balconies vijay-west kirti-stambha rana-kumbha fateh-prakash kumbha-shyam meera kalika-mata samadhishvara gaumukh-kund at-the-spring padmini-palace water-court escarpment eastern-flank mobile restored'.split()
sheet('chittorgarh',[(n.replace('-',' ').title(),final/(n+'.png')) for n in names])
items=[];report={}
for i,key in enumerate(['Junagarh','Mehrangarh','Kumbhalgarh','Amber']):
 for tier,label in [(2,'Regional'),(1,'Approach'),(0,'Detail')]:
  paths=[root/p/f'fort-{i}-{tier}.png' for p in ['baseline','final']]
  a,b=[np.asarray(Image.open(p)) for p in paths]
  mask=(a!=b).any(axis=2)
  report[key+' '+label]=dict(sceneChanged=int(mask[54:741].sum()),fullChanged=int(mask.sum()))
  items.extend([(key+'   /   '+label+'   /   '+version,p) for version,p in zip(['F.9','05.9A'],paths)])
sheet('frozen-comparison',items,4,396)
assert json.loads((final/'frozen.json').read_text())==json.loads((root/'baseline/frozen.json').read_text())
(final/'pixel-diff.json').write_text(json.dumps(report,indent=1))
print(report)
assert all(r['sceneChanged']==0 for r in report.values())
