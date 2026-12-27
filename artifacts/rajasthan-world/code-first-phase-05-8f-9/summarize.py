import json,statistics,math,pathlib
folder=pathlib.Path(__file__).parent/'evidence'
import sys
if '--baseline' in sys.argv:folder/='baseline'
else:folder/='final'
def read(name):return json.loads((folder/(name+'.json')).read_text())
def stats(a):
 a=sorted(a)
 if not a:return None
 return [round(v,3) for v in [statistics.median(a),a[math.ceil(.95*len(a))-1],a[math.ceil(.99*len(a))-1],max(a)]]
out={}
for kind,run in read('benchmark').items():
 if kind=='version':continue
 total=0
 out[kind]={}
 for key in ['-1','0','1','2','3','returned']:
  data=run[key];m=data['history'][-1] if data['history'] else {}
  amount=sum(x['transferSize'] for x in data['resources'])
  # Worker timing entries belong to a different global and are absent from the window list.
  amount+=sum(x['transferSize'] for visit in data['history'] for x in visit.get('workerRequests',[]) if x['name'].split('?')[0].endswith('-4.bin'))
  info=data['info'];scene=info['scene']
  row=out[kind][key]=dict(bytes=amount-total,ready=data['ready'],memory=info['memory'],inventory={k:scene[k] for k in ['instances','batches','textureBytes','geometryBytes','meshes']},travel=stats(m.get('frameTimes',[])),**{k:round(v,2) for k,v in m.items() if isinstance(v,(int,float))})
  total=amount
  for measurement in data.get('measures',[]):
   records=measurement['rows']
   row[measurement['mode']]={k:stats([r[k] for r in records if k in r]) for k in ['dt','gpu','cpu','calls','triangles']}
   for label in ['shadow','reflection']:
    row[measurement['mode']][label]=stats([p['ms'] for r in records for p in r['passes'] if p['label']==label and p['calls']])
  print(kind,key,row['bytes'],*[row.get(k) for k in ['ready','paintBound','approachReady','approachVisible','workerMs','geometry','parse','decodeWait','upload','compile','detailVisible','done','travel']])
  for typ in ['cached','shadow','reflection','dry']:
   if typ in row:print(typ,row[typ]['dt'],row[typ]['gpu'],*[row[typ][k][0] for k in ['cpu','calls','triangles']])
(folder/'summary.json').write_text(json.dumps(out,indent=2))
