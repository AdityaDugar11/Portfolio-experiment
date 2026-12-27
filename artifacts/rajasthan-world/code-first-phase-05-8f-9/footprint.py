from pathlib import Path
import json, gzip, statistics, math
from urllib.parse import urlparse,unquote
e=Path(__file__).parent/'evidence'/'final'
def read(k):return json.loads((e/(k+'.json')).read_text())
cold=read('benchmark')['cold']
def paths(key):
 return {unquote(urlparse(r['name']).path.lstrip('/')) for r in cold[key]['resources'] if r['name'].startswith('http')}
def size(p):return (e.parent.parent/('' if p.startswith('lod/') else 'dist')/p).stat().st_size
allfiles=paths('returned')|{'index.html'}
allfiles.update(unquote(urlparse(r['name']).path.lstrip('/')) for visit in cold['returned']['history'] for r in visit.get('workerRequests',[]) if r['name'].split('?')[0].endswith('-4.bin'))
assert any("ground.worker-" in p for p in allfiles)
sizes={p:size(p) for p in sorted(allfiles)}
(e/'runtime-files.json').write_text(json.dumps(sizes,indent=2))
total=sum(sizes.values())
base=sum(size(p) for p in paths('-1')|{'index.html'} if not p.startswith('lod/'))
print('files, raw, fixed, ten',len(sizes),total,base,base+(total-base)*2.5)
print('Page 01',sum(x['transferSize'] for x in read('page01')['requests']),[(x['name'],x['responseStatus']) for x in read('page01')['requests'] if x['responseStatus']!=200])
print('map LOD transfer',sum(r['transferSize'] for r in cold['-1']['resources'] if '/lod/' in r['name']))
print('heap',max(d['heap'] for d in cold.values() if type(d)==dict))
a=sorted(x['dt'] for x in read('mobile-frames')['rows'])
print('mobile',len(a),statistics.median(a),*[a[math.ceil(len(a)*p)-1] for p in [.95,.99,1]])
for k,x in read('summary')['cold'].items():
 print(k,*[x.get(p) for p in ['motion','interactive','loaded','attachDraw','minimumClearance']],*[round(x['inventory'][p]/2**20,2) for p in ['textureBytes','geometryBytes']],x['inventory']['instances'],x.get('cached',{}).get('dt'))
print('min',min(x['clearance'] for x in read('directed')))
