"""Cross-check the delivered RJW1 channel endpoints against the projected source."""
import json, math
from pathlib import Path
root=Path(__file__).resolve().parent
out=root/'evidence/final'
guides=json.loads((root.parent/'map-phase-01/.cache/guides.json').read_text())
rivers=[g for g in guides if g['layer']=='rivers']
anchors=json.loads((root.parent/'code-first-phase-05-1/foundation/data/anchors.json').read_text())['chapters']
anchor=anchors[2]['foundation_xyz_km']
runs=json.loads((out/'probe.json').read_text())['roof']['channels']
results=[]
for i,r in enumerate(runs):
 s=r['start']; pos=(s['x'],s['z'])
 dist,name,g,j=min((math.dist(pos,(x,-y)),guide['name'],k,j)
                   for k,guide in enumerate(guides) if guide['layer']=='rivers'
                   for j,(x,y,_) in enumerate(guide['xyz']))
 guide=guides[g]
 results.append(dict(index=i,nearestGuide=g,nearestName=name,guideRow=j,
                     guideCount=len(guide['xyz']),source=guide['xyz'][j],
                     residualKm=dist,anchorKm=math.dist(pos,anchor[::2]),**r))
banas=results[1]
assert banas['nearestName']=='Banas' and banas['guideRow']==0 and banas['residualKm']<.00002
(out/'river-source.json').write_text(json.dumps(dict(guideCount=len(rivers),anchor=anchor,runs=results),indent=2))
print(len(rivers),banas)
