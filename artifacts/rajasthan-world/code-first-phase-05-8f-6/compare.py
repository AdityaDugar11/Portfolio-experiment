from pathlib import Path
from PIL import Image, ImageStat, ImageChops
import json
root=Path(__file__).parent/'evidence'
def frame(name):return Image.open(root/(name+'.png')).convert('RGB')
def diff(a,b,box):
 d=ImageChops.difference(frame(a).crop(box),frame(b).crop(box))
 return dict(meanAbsoluteRGB=ImageStat.Stat(d).mean,maximum=[v[1] for v in d.getextrema()])
data={}
for name in ['baseline-3','baseline-5','light-legacy','light-direction','light-native','light-corrected','cold-2','warm-2']:
 data[name]=ImageStat.Stat(frame(name).crop((550,466,599,541)).convert('L')).mean[0]
for name in ['reduced-2-3','reduced-2-5','reduced-2-7','restored']:
 data[name]=diff('reduced-2-1',name,(0,90,390,720))
data['amber']=diff('cold-3','warm-3',(0,60,1280,737))
(root/'lighting.json').write_text(json.dumps(data,indent=2))
print(data)
