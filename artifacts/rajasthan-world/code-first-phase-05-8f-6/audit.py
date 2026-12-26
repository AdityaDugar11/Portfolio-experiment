"""Geometry checks on existing station data. All distances use native model units."""
from pathlib import Path
import json,re,math
base=Path(__file__).parent
out=base/'evidence'
def read(file):return (base.parent/('code-first-phase-05-'+file)).read_text()
def points(src,label):
 data=re.search(r'const '+label+r': [^=]*= (\[.*?\]);',src,re.S)[1]
 return json.loads(data.replace(',\n]',']'))
m=read('4d/site.ts')
runs={name:points(m,name) for name in ['northReturn','southReturn','westShelf','eastShelf']}
runs['lowerBattery']=points(read('4d/architecture.ts'),'lowerBattery')
gaps=[]
for name,run in runs.items():
 for j,(a,b) in enumerate(zip(run,run[1:])):
  # The .42-high lower trim is centred .21 above the arithmetic mean of the deck.
  # Sample at the lower end along the centreline before plan miter correction.
  gaps.append(dict(run=name,segment=j,start=a,end=b,nominalRailSeparation=abs(a[2]-b[2])/2))
k=read('6a/site.ts')
kart=points(k,'kartar')
west=[[141,188],[125,184],[110,171],[83,172],[67,157],[46,152],[33,131]]
def nearest(p):
 def distance(a,b):
  u,v=b[0]-a[0],b[1]-a[1]
  t=min(1,max(0,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v)))
  return math.dist(p,[a[0]+t*u,a[1]+t*v]),a,b
 return min(distance(a,b) for a,b in zip(west,west[1:]))
data={'rails':gaps,'kartarToWestCenterline':[nearest(p) for p in [kart[0],kart[-1]]]}
(out/'wall-stations.json').write_text(json.dumps(data,indent=1))
print(sorted(gaps,key=lambda x:-x['nominalRailSeparation'])[:3],data['kartarToWestCenterline'])
