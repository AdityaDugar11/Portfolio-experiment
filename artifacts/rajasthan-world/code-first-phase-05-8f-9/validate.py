from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,subprocess
base=Path(__file__).resolve().parent
e=base/'evidence'/'final'
def load(name):return json.loads((e/(name+'.json')).read_text())
def output(name,data):(e/(name+'.json')).write_text(json.dumps(data,indent=2))
checks={}
rows=load('rails')
assert len(rows)>0
err=max(max(abs(a+offset-b),abs(c+offset-d)) for a,b,c,d,offset in rows)
assert err<1e-6
checks['coping']={'sections':len(rows),'maxError':err,'startMax':max(x['nominalRailSeparation'] for x in load('wall-stations')['rails'])}
for x in load('models'):
 i,l=x['i'],x['lod']
 buf=(base/f'lod/{i}-{l}.bin').read_bytes()
 n=int(np.frombuffer(buf,'<u4',count=1)[0])
 pts=np.frombuffer(buf,'<f4',count=3*n,offset=4).reshape(-1,3)
 colors=np.frombuffer(buf,'<u4',count=n,offset=4+12*n)&0xffffff
 faces=np.frombuffer(buf,'<u4',offset=4+16*n).reshape(-1,3)
 assert np.isfinite(pts).all() and faces.max()<n and len(faces)==x['triangles']
 assert (np.diff(np.sort(faces,axis=1),axis=1)>0).all()
 a,b,c=pts[faces].transpose(1,0,2)
 zero=int((np.linalg.norm(np.cross(b-a,c-a),axis=1)<1e-8).sum())
 checks[f'{i}-{l}']=dict(vertices=n,triangles=len(faces),nearZeroArea=zero,colors=len(np.unique(colors)),waterTriangles=len(faces)-x['architecture'])
 if i==3:assert len(faces)>x['architecture']
for i in range(4):
 data=load('verify-check-'+str(i))
 textures=data['info']['scene']['textures']
 assert all(t['space']==('srgb' if 'map' in t['slots'] else '') for t in textures)
 checks[f'color-{i}']=len(textures)
 if i==2:
  m=data['history'][-1]
  checks['margins']=[v['lowestFootingMargin'] for v in m['footings'].values()]
  checks['connections']=[v['footingMin'] for v in m['junctions']]
  assert min(checks['margins']+checks['connections'])>0
p=load('probe')
assert p['newOpenEdges']==p['invalid']==p['nonmanifold']==0 and not any(v['outside'] for v in p['stats'])
checks['terrain']=p['roof']
def luma(name):
 im=Image.open(e/(name+'.png')).convert('L')
 w,h=im.size
 return round(float(np.array(im)[int(h*.2):int(h*.8),int(w*.2):int(w*.8)].mean()),2)
checks['luma']={f.stem:luma(f.stem) for pat in ['ridge-after-*','reduced-2-*','restored'] for f in e.glob(pat+'.png')}
directed=load('directed')
pairs={(r['from'],r['to']) for r in directed if min(r['from'],r['to'])>=0}
assert len(pairs)==12 and all(r['count']==1 and r['canvas'] and r['clearance']>0 for r in directed)
checks['routes']=len(pairs)
checks['minRegionalClearance']=min(r['clearance'] for r in directed)
checks['minWaterClearance']=min(r['water'] for r in directed if r['to']==3)
assert checks['minWaterClearance']>0
assert all(r['before']!=r['after'] for r in load('touch'))
stamps=load('navigation-times')
assert all(t<=u for t,u in zip(stamps,stamps[1:]))
duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(e/'navigation.mp4')]))
checks['video']={'framesFromChrome':len(stamps),'captureSeconds':stamps[-1]-stamps[0],'encodedSeconds':duration}
assert abs(duration-stamps[-1]+stamps[0])<.3
# Runtime geographic registration, including the native datum restoration.
anchors=json.loads((base.parent/'code-first-phase-05-1/foundation/data/anchors.json').read_text())['chapters']
checks['registration']=[]
for j,row in enumerate(p['stats']):
 scale=[1,.108,.067,.082][j]
 assert row['scale']==[scale]*3
 actual=np.array(row['origin'])+np.array([0,[-1.4,3,103,36][j]*scale,0])
 error=float(np.linalg.norm(actual-anchors[j]['foundation_xyz_km']))
 assert error<1e-9
 checks['registration'].append({'chapter':j+1,'residualKm':error,'scale':scale})
east=load('east-contact')
assert east['minimum']>0 and not east['below'] and east['maxDeviation']<.0001
checks['structure']={}
for tier,rows in load('structural').items():
 assert len(rows)==23 and all(row['samples'] and row['min']>0 and not (row['holes'] or row['invalid'] or row['unmatched']) for row in rows.values())
 checks['structure'][tier]=dict(samples=sum(r['samples'] for r in rows.values()),
   deck=min(r['min'] for name,r in rows.items() if name.endswith('Deck')),
   embed=min(r['min'] for name,r in rows.items() if not name.endswith('Deck')))
runs=load('footprints')['runs']
def station(i,x,z):
 row=min(runs[i]['line'],key=lambda r:np.hypot(r[0]-x,r[1]-z))
 assert np.hypot(row[0]-x,row[1]-z)<1e-6
 return row
h=station(5,119,233)[4]
assert abs(h-station(8,119,233)[4])<.001
v=station(7,489,354)
assert abs(v[2]*np.sin(-.5)+v[3]*np.cos(-.5))<.002
checks['gateCentres']={'Hanuman':76+.68*6.2-h,'Vijay':75+.68*7.5-v[4],'upper':.68*5.3-.08}
assert min(checks['gateCentres'].values())>3
for i in range(4):
 pair=[v for v in load('zoom-chapters') if v['i']==i]
 assert [(r['sign'],r['tier']) for r in pair]==[(-1,0),(1,2)]
assert all(t['stage']=='map' and t['count']==1 and t['canvas'] for t in load('interrupt'))
output('validation',checks)
print(checks)
