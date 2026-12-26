"""Measure contact on the actual exported wall faces at <= 0.5 m intervals."""
import json,struct,re
from pathlib import Path
import numpy as np

def load(path):
    buf=path.read_bytes()
    size=struct.unpack_from('<I',buf,12)[0]
    g=json.loads(buf[20:20+size])
    def read(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
        return np.frombuffer(buf,{5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*(3 if a['type']=='VEC3' else 1),28+size+v.get('byteOffset',0)+a.get('byteOffset',0))
    def mesh(n):
        obj=g['meshes'][n['mesh']]['primitives'][0]
        pts=read(obj['attributes']['POSITION']).reshape(-1,3)
        if 'matrix' in n:
            m=np.array(n['matrix']).reshape(4,4).T
            pts=pts@m[:3,:3].T+m[:3,3]
        else:
            from scipy.spatial.transform import Rotation
            pts=Rotation.from_quat(n.get('rotation',[0,0,0,1])).apply(pts*np.array(n.get('scale',[1,1,1])))+np.array(n.get('translation',[0,0,0]))
        return pts[read(obj['indices'])].reshape(-1,3,3)[:,:,[0,2,1]]*[1,-1,1]
    return {n['name']:mesh(n) for n in g['nodes'] if 'mesh' in n and 'name' in n}
grid=np.fromfile('private-review/grid.bin',dtype='<f4').reshape(369,329,3)[:,:,1]
def contact(tris):
    # Extract lowest and highest centre-line hits of vertical probes.
    a,b,c=tris.transpose(1,0,2);u=b-a;v=c-a;cross=u[:,0]*v[:,1]-u[:,1]*v[:,0]
    cross[abs(cross)<1.e-8]=np.nan
    def query(x,y):
        s=((x-a[:,0])*v[:,1]-(y-a[:,1])*v[:,0])/cross
        t=((y-a[:,1])*u[:,0]-(x-a[:,0])*u[:,1])/cross
        z=(a[:,2]+s*u[:,2]+t*v[:,2])[(s>=-1.e-6)&(t>=-1.e-6)&(s+t<=1.000001)]
        i,j=(x+360)/2.5,(y+570)/2.5
        p,q=grid[int(j):int(j)+2,int(i):int(i)+2]
        i,j=i%1,j%1
        h=p[0]*(1-i-j)+p[1]*i+q[0]*j if i+j<=1 else q[1]*(i+j-1)+q[0]*(1-i)+p[1]*(1-j)
        return (float(h-min(z)),float(max(z)-h)) if len(z) else None
    return query
current=load(Path('assets/proof.glb')); prior=load(Path('../code-first-phase-05-8f-1/assets/proof.glb'))
paths=json.load(open('assets/paths.json'))
result={}
for key,chain in paths.items():
    if '_edge' in key:continue
    path=np.array(chain['stations'])
    for phase,mesh in [('corrected',current),('original',prior)]:
        match=[v for k,v in mesh.items() if k==key or re.fullmatch(key+r'(_\d+)?_retaining',k)]
        if not match:continue
        hit=contact(np.concatenate(match)); samples=[]
        for a,b in zip(path,path[1:]):
            n=int(np.ceil(np.linalg.norm(b[:2]-a[:2])/.5))
            for i in range(n):
                x,y,_=a+(b-a)*(i+.5)/n
                samples.append(hit(x,y))
        valid=[v for v in samples if v]
        result.setdefault(key,{})[phase]=dict(count=len(samples),absent=samples.count(None),suspended=sum(v[0]<-.01 for v in valid),buried=sum(v[1]<-.01 for v in valid),minBearing=round(min(v[0] for v in valid),3),minExposure=round(min(v[1] for v in valid),3))
        print(key,phase,*result[key][phase].values())
for pose in ['model','closed']:
    log=Path('evidence/'+pose+'-native.txt').read_text()
    assert log.startswith('OK') and not any('WT=ok NM=0 B=0' not in l for l in log.splitlines() if 'WT=' in l)
common=set(current)&set(prior)
result['unchanged']=sorted(k for k in common if np.array_equal(prior[k],current[k]))
result['modifiedCommon']=sorted(common-set(result['unchanged']))
Path('evidence/contact.json').write_text(json.dumps(result,indent=1)+'\n')
