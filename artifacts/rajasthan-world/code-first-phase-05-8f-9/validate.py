from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,subprocess
base=Path(__file__).resolve().parent
e=base/'evidence'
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
output('validation',checks)
print(checks)
