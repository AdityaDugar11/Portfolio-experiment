"""Independent cross-check of station heights against the delivered sampled fields."""
import ast
import json, math, re
import numpy as np
from pathlib import Path
base=Path(__file__).parent
e=base/'evidence'/'final'
def read(k):return json.loads((e/(k+'.json')).read_text())
def grid(i):
 n,x0,z0,w={2:(385,-600,-600,1260),1:(257,-370,-370,740)}[i]
 h=np.fromfile(base/f'lod/{i}-0.bin',dtype='<i2').reshape(n,n)*.01
 def sample(x,z):
  u=(x-x0)*(n-1)/w;v=(z-z0)*(n-1)/w
  a,b=int(u),int(v)
  cell=h[b:b+2,a:a+2]
  if cell.min()<-320:return None
  return float(np.array([1-v+b,v-b])@cell@np.array([1-u+a,u-a]))
 return sample
def path(points,fn):
 values=[]
 for a,b in zip(points,points[1:]):
  for t in np.linspace(0,1,math.ceil(math.dist(a[:2],b[:2]))+1):
   x,z,y=np.array(a)*(1-t)+np.array(b)*t
   h=fn(x,z)
   if h is not None:values.append(y-h)
 return dict(sampled=len(values),minimum=min(values),maximum=max(values),below=sum(int(v<0) for v in values))
# Parse the emitted station lists directly. Keep the analytic terminal formula separate.
s=(base/'circulation.ts').read_text()
points=json.loads(s.split('export const access = ')[1].split(',[158+')[0]+']')
points.append([158+49.22*math.sin(.72),188+49.22*math.cos(.72),85-63*.292])
links=json.loads(s.split('export const templeLinks = ')[1].split('export function')[0])
k=grid(2);m=grid(1)
out={'access':path(points,k),'templeLinks':[path(x,k) for x in links],
     'stairToApronVertical':abs(points[-1][2]-66.59),'stairToApronOverlap':(5.4+.69*63+.718/2)-(52.1-3.1),
     'rearThresholdRise':read('verify-check-2')['history'][-1]['junctions'][0]['start'][2]-85,
     'wall':[]}
for i in range(4):
 a,b=read('wall-'+str(i)),read('pan-'+str(i));unit=10 if i==0 else 1
 out['wall'].append(dict(mesh=a['mesh'],initial=math.dist(a['eye'],a['aim'])*unit,zoom=math.dist(b['eye'],b['aim'])*unit,pan=math.dist(b['aim'],a['aim'])*unit))
 assert out['wall'][-1]['pan']>0 and 1<out['wall'][-1]['zoom']<a['metres']<3
s=(base/'repairs.mts').read_text()
for name,end in [('bridge',[221,-48,33.1]),('lowerApproach',[122,-188,84])]:
 line=next(x for x in s.splitlines() if name+'[0]]' in x)
 out[name]=path(ast.literal_eval(line.strip().split(','+name+'[0]')[0]+']')+[end],m)
# Check the return starts inside the two rotated wing boxes and the opposite
# ends against the existing station lists, independently of the generated rails.
site=(base/'../code-first-phase-05-6a/site.ts').read_text()
out['wingReturns']=[]
for sign,(x,z) in zip((-1,1),[(110,171),(192,149)]):
 assert f'[{x},{z}]' in site and f'[{x},{z}]' in s
 u,v=5*sign,-1.5
 along=u*math.cos(.29)-v*math.sin(sign*.29)
 across=u*math.sin(sign*.29)+v*math.cos(.29)
 inset=min(6.5-abs(along),2.9-abs(across))
 assert inset>0
 out['wingReturns'].append(dict(station=[x,z],startInset=inset))
crestFile=(base/'../code-first-phase-05-4d/site.ts').read_text()
crest=np.asarray(ast.literal_eval(crestFile.split('export const crest: Level[] = ')[1].split(';')[0]))[:,:2]
a=crest;b=np.roll(a,-1,axis=0);d=b-a
out['crestOffsets']={}
for x,z in [(39,48),(76,-124),(47,32)]:
 t=np.clip((([x,z]-a)*d).sum(axis=1)/(d*d).sum(axis=1),0,1)
 gap=np.linalg.norm(a+d*t[:,None]-[x,z],axis=1).min()
 out['crestOffsets'][f'{x},{z}']=float(gap)
 assert gap<2.1
for name in ['access','bridge','lowerApproach']:
 assert out[name]['below']==0
assert all(link['below']==0 for link in out['templeLinks'])
(e/'contacts.json').write_text(json.dumps(out,indent=2))
print(out)
