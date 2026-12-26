"""Split independent rail runs across native lint passes, retaining every bearing wall."""
from validate import load,Path,re,json
from collections import Counter

folder=Path('private-review')
source=Path('assets/garden.sculta').read_text().splitlines()
for i in range(4):
    def keep(s):
        match=re.search(r'ky_(?:i_)?(?:post|fret|rail)(\d+)',s)
        return not match or int(match[1])%4==i
    (folder/f'run{i}.sculta').write_text('\n'.join(filter(keep,source))+'\n')
if Path('evidence/run3.json').exists():
    result={}
    for selection,glb in [('structure','structure'),('run','garden')]:
        keys=set(load(Path(f'assets/{glb}.glb')))
        reached={'ky_spread'}
        edges=set()
        counts=[]
        for report in (['structure-mcp'] if selection=='structure' else [f'run{i}' for i in range(4)]):
            s=json.loads(Path('evidence/'+report+'.json').read_text())['lint']
            assert 'CONTACT_CHECK_INCOMPLETE' not in s
            counts.append(dict(Counter(re.findall(r'\[WARN\|(\w+)\]',s))))
            edges.update(re.findall(r'(ky_\w+)<->(ky_\w+)=INTERSECTING',s))
        previous=0
        while previous!=len(reached):
            previous=len(reached)
            for a,b in edges:
                if a in reached or b in reached:reached.update([a,b])
        result[glb]=dict(perPassWarnings=counts,uniqueIntersections=len(edges),connected=len(keys&reached),total=len(keys),absent=sorted(keys-reached))
    print(result)
    Path('evidence/connection-audit.json').write_text(json.dumps(result,indent=2)+'\n')
    assert not any(d['absent'] for d in result.values())
