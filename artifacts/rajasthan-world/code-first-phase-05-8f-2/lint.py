"""Reconcile the two MCP selection reports without ignoring or renumbering findings."""
import json,re
from pathlib import Path
from collections import Counter
def warnings(path):
    lint=json.loads(Path(path).read_text())['lint']
    rows=re.findall(r'^- \[WARN\|([^\]]+)\] (.*?): ',lint,re.M)
    assert len(rows)==int(lint.split()[1])
    return rows
old=warnings('../code-first-phase-05-8f-1/evidence/mcp.json')
new=warnings('evidence/mcp.json')
intent='Intentional construction overlap'
unknown='Unresolved finding requiring further investigation'
def classify(pair):
    if pair=='ganesh_crown_ridge':return unknown,'Slender 8.72 × 0.28 × 0.19 m cap exceeds 45 to 1. Preserved with the crown. No load assessment.'
    a,b=pair.split('<->')
    if re.fullmatch('bend_rampart_[0-3]_retaining',a) and b.startswith('bend_rampart_'):
        return 'Unintended intersection','Adjacent square-cut ends extended 80 mm each. Replaced by a single ruled body with shared vertices.'
    if a.startswith('ceremony_wing'):
        return intent,'Left gallery end enters the jamb or returning eave. The gallery and arch stay distinct.'
    if a=='south_lake_retaining' and b in ('sun_link0','suraj_pol'):return intent,'Return ends at (37.4, 90.4), within the south shoulder. At most 0.14 m of northward overlap at the outer jamb, clear of the central passage.'
    if a.startswith(('sun_link','chand_pol')):return intent,'Gate shoulder keys into the return wall outside the passage.'
    if 'ganesh' in pair:
        if 'band' in a or 'niche' in a:return intent,'Recess surround is set into the wall with projecting trim.'
        if 'pier' in pair:return intent,'Applied pier has a buried rear face and meets the horizontal trim.'
        if 'crown' in pair:return intent,'Crown seats on the roof slab, with a separate ridge cover.'
        if a.startswith('ganesh_eave') and b.startswith('ganesh_eave'):return intent,'Stepped trim beds overlap by 10 or 20 mm in height.'
        return intent,'Roof or eave bears into the gate head.'
    if 'shoe' in pair or 'foundation' in pair:return intent,'Footing or pier shoe is partly buried in the supporting return.'
    if 'buttress' in pair:return intent,'The wall end or bearing course enters the tapered drum outside the road.'
    if 'north_lake' in pair:return intent,'Turning curtain seats in the palace perimeter below the parapet.'
    if 'bhairav_pol' in pair:return intent,'Gate masonry receives the flank outside the clear arch.'
    if 'walk' in pair:return intent,'Walk overlaps the retaining top by 24 mm or the breast by 20 mm.'
    return unknown,'Review contact directly on the exported selection.'
body=['# Structural lint resolution','',
'Both [original](../code-first-phase-05-8f-1/evidence/mcp.json) and [new](evidence/mcp.json) reports are retained with their native text. Each table follows native order. These are engineering classifications of a 36-part selection. A warning remains visible even when the fit is deliberate. None of these reported pairs was identified as a duplicate, a numerical false positive or a separation. Open terrain contacts were measured separately because the native lint scene contains no ground mesh.','',
'The old selection included four separate bend sections and two short lake segments. The new selection includes the whole retaining runs, walk, breast and descending cheek. This changes pair coverage. The warning count alone cannot measure improvement. The unresolved ridge warning occurs in both tables and refers to one object.','']
for label,rows in [('05.8F.1',old),('05.8F.2',new)]:
    counts=Counter(classify(pair)[0] for code,pair in rows)
    body.extend(['## '+label+' · '+str(len(rows))+' findings','', ' · '.join(str(n)+' '+k.lower() for k,n in counts.items()),'','| ID | Component or pair | Classification | Finding and treatment |','|---:|---|---|---|'])
    for i,(code,pair) in enumerate(rows,1):
        cls,why=classify(pair)
        body.append(f'| {i} | `{pair}` | {cls} | {why} |')
    body.append('')
    print(label,counts)
Path('STRUCTURAL_LINT_RESOLUTION.md').write_text('\n'.join(body))
