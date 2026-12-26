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

from collections import Counter
from shapely import contains_xy
from shapely.geometry import Polygon,LineString
from shapely.ops import polygonize,unary_union
from hashlib import sha256
from scipy.spatial.transform import Rotation

def plane(tris,axis,level):
    lines=[]
    for t in tris[(tris[:,:,axis].min(1)<level)&(tris[:,:,axis].max(1)>level)]:
        points=[]
        for a,b in zip(t,np.roll(t,1,axis=0)):
            if (a[axis]<level)!=(b[axis]<level):
                points.append(tuple(np.delete(a+(b-a)*(level-a[axis])/(b[axis]-a[axis]),axis).round(5)))
        if len(set(points))==2:lines.append(LineString(points))
    return list(polygonize(lines))

def bed(x,y):
    i,j=(x+360)/2.5,(y+570)/2.5
    u,v=i.astype(int),j.astype(int)
    a,b,c,d=grid[v,u],grid[v,u+1],grid[v+1,u],grid[v+1,u+1]
    i,j=i%1,j%1
    return np.where(i+j<=1,a*(1-i-j)+b*i+c*j,d*(i+j-1)+c*(1-i)+b*(1-j))

def bearing(t):
    z=t[:,:,2].min()
    bottom=unary_union([Polygon(f[:,:2]) for f in t if f[:,2].max()<z+.0001])
    a,b,c,d=bottom.bounds
    x,y=np.meshgrid(np.arange(a,c,.25),np.arange(b,d,.25))
    mask=contains_xy(bottom,x,y)
    v=bed(x[mask],y[mask])-z
    return dict(bottom=round(float(z),4),probes=v.size,unsupported=int((v<-.001).sum()),min=round(float(v.min()),4),max=round(float(v.max()),4))

def vertical(t,x,y):
    a,b,c=t.transpose(1,0,2)
    ab=b-a;ac=c-a
    den=ab[:,0]*ac[:,1]-ab[:,1]*ac[:,0]
    den[abs(den)<1e-9]=np.nan
    s=((x-a[:,0])*ac[:,1]-(y-a[:,1])*ac[:,0])/den
    u=((y-a[:,1])*ab[:,0]-(x-a[:,0])*ab[:,1])/den
    z=(a[:,2]+s*ab[:,2]+u*ac[:,2])[(s>=-1e-6)&(u>=-1e-6)&(s+u<=1.000001)]
    assert len(z),(x,y)
    return [round(float(z.min()),5),round(float(z.max()),5)]

def validate():
    report={}
    for pose in ('proof','closed'):
        old=load(Path('../code-first-phase-05-8f-2/assets/'+pose+'.glb'))
        new=load(Path('assets/'+pose+'.glb'))
        keep={k for k in old if not k.startswith('kesar')}
        assert keep=={k for k in new if not k.startswith('ky_')}
        assert all(np.array_equal(old[k],new[k]) for k in keep)
        prior=load(Path('../code-first-phase-05-8f-3/assets/'+pose+'.glb'))
        assert keep=={k for k in prior if not k.startswith('ky_')} and len(keep)==4099
        fixed={'ky_'+k for k in ('spread','plinth','lower','middle','high','span','shore_seat')}
        assert all(np.array_equal(prior[k],new[k]) for k in keep|fixed)
        report[pose]=dict(identicalSupports=sorted(fixed),unchangedNonGarden=len(keep),gardenMeshes=len(new)-len(keep))
    garden=load(Path('assets/garden.glb'))
    assert all(np.array_equal(new[k],t) for k,t in garden.items())
    for k,t in garden.items():
        assert np.isfinite(t).all()
        verts,idx=np.unique(t.reshape(-1,3),axis=0,return_inverse=True)
        faces=idx.reshape(-1,3)
        pairs=Counter((int(a),int(b)) for f in faces for a,b in zip(f,[f[1],f[2],f[0]]))
        assert all(a!=b and n==pairs[b,a]==1 for (a,b),n in pairs.items()),k
    report['topology']=dict(closedOrientedMeshes=len(garden),triangles=sum(len(t) for t in garden.values()))
    transcript=json.loads(Path('evidence/mcp.json').read_text())
    report['lint']=dict(Counter(re.findall(r'\[WARN\|(\w+)\]',transcript['lint'])))
    report['mcpHash']=sha256(Path('assets/garden.glb').read_bytes()).hexdigest()
    if Path('private-review/mcp.glb').exists():assert sha256(Path('private-review/mcp.glb').read_bytes()).hexdigest()==report['mcpHash']
    for pose in ['structure','garden','proof','closed']:
        lines=Path('evidence/'+pose+'-native.txt').read_text().splitlines()
        assert lines[0].startswith('OK') and all('WT=ok NM=0 B=0' in l for l in lines if l.startswith('- ky_'))
    report['bearing']={'before':bearing(old['kesar_kyari_platform']),**{k:bearing(garden['ky_'+k]) for k in ['spread','span','shore_seat']}}
    assert all(v['unsupported']==0 for k,v in report['bearing'].items() if k!='before')
    hits={}
    def junction(x,y,*parts):
        heights=[vertical(garden['ky_'+key],x,y) for key in parts]
        assert all(b[0]<=a[1]+.001 and a[0]<=b[1]+.001 for a,b in zip(heights,heights[1:])),(x,y,parts,heights)
        hits[str((x,y))]=dict(zip(parts,heights))
    for x,y in [(196,21),(261,22),(195,-56),(261,-56),(240,-87),(261,-87),(228,-19)]:
        junction(x,y,'spread','plinth','string','lower','promenade',*(['middle','walk'] if y<8 else []),*(['high','marble'] if x==228 else []))
    junction(239.7,-78,'middle','span','landing')
    junction(224.01,-78,'shore_seat','span','shore','landing')
    junction(243.4,-57.62,'walk','high','entry','marble')
    for i,x in enumerate([196.3,228.2,262.15]):junction(x,7.97,'promenade','first'+str(i),'walk')
    for i,x in enumerate([210.55,245.85,228.2]):junction(x,-8.65,'walk','second'+str(i),'marble')
    junction(254.2,-60.15,'walk','arcade','gallery_roof')
    junction(244.4,-87.1,'gallery','gallery_landing')
    report['junctions']=hits
    water=np.fromfile('private-review/water.bin',dtype='<f4').reshape(-1,3,3)
    lake=unary_union([Polygon(t[:,:2]) for t in water])
    contour=Polygon(json.loads(Path('../code-first-phase-05-8d/assets/osm-outlines.json').read_text())['island'])
    plinth=plane(garden['ky_plinth'],2,.04)[0]
    delta=plinth.boundary.hausdorff_distance(contour.boundary)
    assert delta<.0001 and lake.intersection(plinth).area<.002
    assert not any(lake.distance(plinth.boundary.interpolate(i/2000,normalized=True))>.0001 for i in range(2000))
    assert {k for k,t in garden.items() if t[:,:,2].min()<.04<t[:,:,2].max()}=={'ky_plinth','ky_span','ky_shore_seat'}
    report['water']=dict(datum=.04,ringError=delta,overlapM2=lake.intersection(plinth).area,edgeChecks=2000,lowestPaving=float(garden['ky_promenade'][:,:,2].min()),area=lake.area,triangles=len(water))
    sections={}
    for y in [-19,-78]:
        xs=np.arange(173,286,.25)
        line=LineString([(xs[0],y),(xs[-1],y)])
        waterlines=lake.intersection(line)
        row=dict(bed=np.column_stack([xs,bed(xs,xs*0+y)]).round(4).tolist(),
                 water=[[l.bounds[0],l.bounds[2]] for l in getattr(waterlines,'geoms',[waterlines])])
        for key,model in [('before',{k:v for k,v in prior.items() if k.startswith('ky_')}),('proof',garden)]:
            row[key]=[dict(name=k,outline=list(poly.exterior.coords)) for k,t in model.items() for poly in plane(t,1,y)]
        assert any(l['name']=='ky_spread' for l in row['proof'])
        sections[y]=row
    Path('assets/sections.json').write_text(json.dumps(sections,separators=(',',':'))+'\n')
    Path('evidence/geometry.json').write_text(json.dumps(report,indent=2)+'\n')
    print({k:v for k,v in report.items() if k!='junctions'},'junctions',len(hits))
if __name__=='__main__':
    grid=np.fromfile('private-review/grid.bin',dtype='<f4').reshape(369,329,3)[:,:,1]
    validate()
