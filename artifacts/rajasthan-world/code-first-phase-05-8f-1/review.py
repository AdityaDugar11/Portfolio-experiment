"""Verify matched captures and assemble labelled review sheets from unedited frames."""
import json, re, subprocess as sp
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

root=Path(__file__).resolve().parent
e=root/'evidence'
def load(name):return json.loads((e/name/'metrics.json').read_text())
def rgb(a,b):
    with Image.open(a) as x, Image.open(b) as y:
        assert x.size==y.size
        return round(sum(ImageStat.Stat(ImageChops.difference(x.convert('RGB'),y.convert('RGB'))).mean)/3,6)
def sheet(dest,pairs,columns=2,w=880,h=550):
    cmd=['magick','montage','-background','#192321','-fill','#f8ecd7','-font',sp.check_output(['fc-match','-f','%{file}','sans'],text=True),'-pointsize','20','-gravity','center']
    for label,p in pairs:cmd.extend(['-label',label,str(p)])
    sp.run(cmd+['-tile',f'{columns}x','-geometry',f'{w}x{h}+3+5','-quality','94',str(dest)],check=True)
v=load('verify'); m=load('final'); frames=m['frames']
result={}
for name in ['final','clay']:
    captures=load(name)['frames']
    matched=[]
    for k,a in captures.items():
        if not k.endswith('-before'):continue
        view=k.removesuffix('-before')
        b=captures[view+'-proof']
        for prop in ['camera','target','viewport','stage']:
            assert a[prop]==b[prop],(view,prop)
        for prop in ['fov','aspect','sun','hemi','tone','exposure','profile','details','fog','dpr','surface','channel']:
            assert a['state'][prop]==b['state'][prop],(view,prop)
        matched.append(view)
    result[name]={'pairs':matched,'count':len(matched),'frames':len(captures)}
    for k,a in captures.items():
        with Image.open(e/name/(k+'.png')) as im:
            assert im.size==(1600,1000) and max(ImageStat.Stat(im).stddev)>5
        assert '5060' in a['renderer'] and 'WebGL 2' in a['webgl']
        assert a['uvAudit']['allFinite']
def paired(name,views,stage='final'):
    sheet(e/(name+'.jpg'),[(phase+'    /    '+v.replace('-',' ').title(),e/stage/f'{v}-{suffix}.png') for v in views for phase,suffix in [('05.8F','before'),('05.8F.1','proof')]])
paired('matched-hero',['hero','maota'])
paired('matched-palace',['terraces','gatehouse','ganesh'])
paired('marked-gateway',['marked','bend','marked-top'])
paired('clay-comparison',['maota','mansingh','ganesh','marked'],'clay')
paired('principal-gates',['suraj-facade','chand','suraj-court'])
paired('all-sides',['north','west','south','rear'])
sheet(e/'inspection.jpg',[(v.replace('-',' ').title(),e/'final'/f'{v}-proof.png') for v in ['aerial','plan','suraj-eye','chand-eye','jharokha','chhatri','detail','defence','painting','lake']])
sheet(e/'doors.jpg',[(gate.title()+' Pol   /   '+pose,e/'final'/f'{gate}-door-{pose}.png') for gate in ['suraj','chand'] for pose in ['closed','open']])
sheet(e/'light.jpg',[(v.title()+'   /   '+light,e/'final'/f'{v}-{suffix}.png') for v in ['maota','ganesh','detail'] for light,suffix in [('Neutral','neutral'),('Cinematic','proof')]])
private=root/'private-review'
private.mkdir(exist_ok=True)
sheet(private/'comparison.jpg',[
 ('05.8F   /   Lake elevation',e/'final/maota-before.png'),
 ('05.8F.1   /   Same camera, light and detail',e/'final/maota-proof.png'),
 ('05.8D photographic controls   /   Chainwit and Shlok Modi',root.parent/'code-first-phase-05-8d/evidence/architectural-references.jpg'),
 ('Owner artistic direction   /   Private, different view',Path.home()/'Downloads/Rajasthan/Golden Majesty of Amber Fort.png')],2,1152,764)
a=frames['hero-proof'];b=frames['hero-before'];raw=v['frames']['raw-hero']
result['MAE_RGB_8bit']={'historical':rgb(e/'final/hero-before.png',root.parent/'code-first-phase-05-8f/evidence/final/hero-proof.png'),
    'restored':rgb(e/'verify/hero-combined.png',e/'verify/context-restored.png'),
    'batched':rgb(e/'verify/hero-combined.png',e/'verify/raw-hero.png')}
for k in ['maota','detail','ganesh','hero','suraj-facade']:
    result['MAE_RGB_8bit'][k]={s:rgb(e/'final'/f'{k}-layer-base.png',e/'final'/f'{k}-layer-{s}.png') for s in ['macro','medium','micro','combined']}
assert all(x['hits']==x['samples'] and not x['blockers'] for x in a['routeAudit'].values())
assert all(x['forward']==x['reverse']==0 and x['above'] for x in a['portal'].values())
assert not any(a['markedCrossing'].values())
assert all(not any(r) for r in a['doorProbe'].values())
assert all(all(r) for r in frames['suraj-door-closed']['doorProbe'].values())
for t in a['textures']:
    for ch in t['channels']:
        assert ch['colorSpace']==('srgb' if ch['kind']=='map' else '') and ch['mipmaps'] and ch['anisotropy']==6 and ch['minFilter']==1008
for j in a['materialAudit']:
    if j['name']=='iron':assert j['metalness']==.65
    elif j['name']!='garden':
        assert all(j['sources'][c] for c in ['normal','map','arm']),j
        assert (j['sources']['ao'] is None)==(j['name']=='wood')
assert not v['frames']['lod-distant']['nearDetailsVisible'] and v['frames']['lod-near']['nearDetailsVisible']
assert v['checks']['disposal']=={'textures':0,'geometries':0} and v['checks']['restored']>=1
assert raw['drawCalls']>a['drawCalls'] and raw['bufferBytes']>a['bufferBytes']
native=(e/'model-native.txt').read_text()
gaps=re.findall(r'query: clearance\(\w+_pol, (\w+_door_open_\w+)\): CLEAR min_dist=([0-9.]+)',native)
assert len(gaps)==116 and min(float(d) for _,d in gaps)>.005
result['native']={'doorParts':len(gaps),'minimumClearance':min(float(d) for _,d in gaps),'minBoard':min(float(d) for name,d in gaps if '_board_' in name),'seats':native.count('INTERSECTING (min_dist=0.0000')}
for k in ['model','closed']:
    data=(e/f'{k}-native.txt').read_text()
    assert data.count('WT=ok NM=0 B=0')==int(re.search('parts=(\\d+)',data).group(1))
    result['native'][k]=data.splitlines()[0]
result['UV']=m['checks']['mapping']
assert all(rec['reversed']==0 and rec['maxError']<.01 for rec in result['UV'].values())
assert result['MAE_RGB_8bit']['historical']==0 and result['MAE_RGB_8bit']['restored']==0 and result['MAE_RGB_8bit']['batched']<.01
for vname,frame in [('F',b),('F1',a),('raw',raw),('maota',frames['maota-proof']),('mobile',v['frames']['mobile'])]:
    result[vname]={k:frame[k] for k in ['placementCount','meshTriangles','placedTriangles','packed','instancedBatches','drawCalls','triangles','residentTextures','bufferBytes','first','gpu','viewport']}
(e/'audit.json').write_text(json.dumps(result,indent=2)+'\n')
print(result['MAE_RGB_8bit'],result['native'],result['UV'])
