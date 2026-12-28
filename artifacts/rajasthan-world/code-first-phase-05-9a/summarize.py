from pathlib import Path
import statistics,json,numpy as np
base=Path(__file__).parent/'evidence/final'
load=lambda name:json.loads((base/(name+'.json')).read_text())
def quartiles(a):
    return [round(x,2) for x in np.percentile(a,[50,95,99,100])]
rows=[]
for b in load('benchmark'):
    m=b['site']['history'][0]
    s=b['site']['info']['scene']
    row=dict(run=b['run'],overview=b['map']['transfer'],increment=b['site']['transfer']-b['map']['transfer'],
             arrival=round(m['done'],2),frames=quartiles(m['frameTimes']),textureMiB=s['textureBytes']/2**20,
             geometryMiB=s['geometryBytes']/2**20,textureCount=len(s['textures']),memory=b['site']['info']['memory'],
             preparation={k:round(m[k],2) for k in ('stoneDecode','relief','curtain','workerMs','geometry','compile','upload','attachDraw')},
             first=b['first'],disposal=b['back']['disposals'][-1],back=b['back']['info']['memory'])
    for k in ['draw','motion','water']:
        values=b[k]['rows']
        row[k]=dict(frames=quartiles([r['dt'] for r in values]),
          calls=statistics.median(r['calls'] for r in values),
          triangles=statistics.median(r['triangles'] for r in values),
          reflectionSubmissions=sum(sum(p['label']=='reflection' for p in r['passes']) for r in values))
    rows.append(row)
a=load('directed')
pairs=[(x['id'],y['id']) for x,y in zip(a[:20],a[1:21])]
assert set(pairs)=={(i,j) for i in range(5) for j in range(5) if i!=j}
stress={}
for i in range(-1,5):
    v=[r for r in a if r['id']==i]
    stress[i]=dict(done=[round(r['marks']['done'],2) for r in v],memory=[r['memory'] for r in v],worstFrame=max((max(r['marks']['frameTimes']) for r in v if i>=0),default=None))
pressure={}
for job in ['bench','stress']:
    data=[json.loads(s) for s in (base/(job+'-pressure.jsonl')).read_text().splitlines()]
    pressure[job]=dict(events=data[-1]['events'],stall_us=data[-1]['stall_us'],peakSampleMiB=max(item['current'] for item in data)/2**20)
report=dict(order=pairs,observations=rows,stress=stress,pressure=pressure)
(base/'summary.json').write_text(json.dumps(report,indent=1))
print(json.dumps(report,indent=1))
