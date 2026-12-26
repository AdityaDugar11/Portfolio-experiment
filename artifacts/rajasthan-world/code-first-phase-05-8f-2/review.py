"""Check recorded frame metadata and label comparison sheets. Original PNGs are untouched."""
import json, re, subprocess
from pathlib import Path
import numpy as np
from PIL import Image,ImageChops,ImageStat

e=Path('evidence')
def read(p):return json.loads(p.read_text())
def metric(key):return read(e/key/'metrics.json')
def diff(p,q):
    with Image.open(p) as a,Image.open(q) as b:
        return round(sum(ImageStat.Stat(ImageChops.difference(a.convert('RGB'),b.convert('RGB'))).mean)/3,6)
result={}
for stage in ['final','clay','verify','live']:
    m=metric(stage); frames=m['frames'];pairs=[]
    for key,r in frames.items():
        assert '5060' in r['renderer'] and 'WebGL 2' in r['webgl']
        with Image.open(e/stage/(key+'.png')) as im:
            assert im.size==(r['viewport']['width'],r['viewport']['height'])
            data=np.asarray(im.convert('RGB'))
            assert data[::8,::8,0].std()>4
            assert not np.any((data[:,:,0]>231)&(data[:,:,1]<16)&(data[:,:,2]>231)),key
        if key.endswith('-before'):
            b=frames[key[:-7]+'-proof']
            for prop in ['camera','target','viewport','stage','state']:
                assert r[prop]==b[prop],(prop,key)
            pairs.append(key[:-7])
    result[stage]=dict(count=len(frames),matched=len(pairs),pairs=pairs)
m=metric('final');v=metric('verify');frames=m['frames'];a=frames['hero-proof']
assert all(not z['hits'] and not z['terrain'] and not z['missing'] for z in m['checks']['paths']['routes'].values())
assert all(not x['reversed'] and x['maxError']<.01 for x in m['checks']['mapping'].values())
assert all(not k['forward'] and not k['reverse'] and k['above'] for k in a['portal'].values())
assert not any(a['markedCrossing'].values())
assert all(not any(v) for v in a['doorProbe'].values())
assert all(all(v) for v in frames['chand-door-closed']['doorProbe'].values())
for mat in a['textures']:
    for ch in mat['channels']:
        assert ch['mipmaps'] and ch['anisotropy']==6 and ch['minFilter']==1008
        assert ch['colorSpace']==('srgb' if ch['kind']=='map' else '')
assert v['checks']['disposal']==dict(geometries=0,textures=0) and v['checks']['restored']>0
assert not v['frames']['lod-distant']['nearDetailsVisible'] and v['frames']['lod-near']['nearDetailsVisible']
for key in ['orbit','mobileTouch']:
    assert v['checks'][key]['rotated']!=v['checks'][key]['starting']
result['MAE']={key:diff(e/(p+'.png'),e/(q+'.png')) for key,p,q in [
    ('archived','final/hero-before','../../code-first-phase-05-8f-1/evidence/final/hero-proof'),
    ('restored','verify/hero-combined','verify/context-restored'),('raw','verify/hero-combined','verify/raw-hero'),
    ('stationary','final/stationary','final/stationary-2s'),('live','live/running','live/running-next'),
    ('reduced','live/still','live/still-repeat'),('joint','live/joint','live/joint-repeat')]}
assert result['MAE']['live']>0 and result['MAE']['stationary']>0 and not result['MAE']['joint'] and not result['MAE']['reduced']
for stage,name in [('motion','orbit'),('waves','water-motion')]:
    probe=read(e/(name+'-stream.json'))['streams']
    assert len(probe)==1 and probe[0]['nb_frames']=='144' and probe[0]['avg_frame_rate']=='24/1'
    prev=None;changes=[]
    for i in range(144):
        with Image.open(Path('private-review')/stage/f'{i:03}.jpg') as im:
            assert im.size==(1600,1000)
            rgb=np.asarray(im)
            assert not np.any((rgb[:,:,0]>219)&(rgb[:,:,1]<27)&(rgb[:,:,2]>219))
            mini=np.asarray(im.resize((240,150)),dtype=float)
            if prev is not None:changes.append(float(np.abs(mini-prev).mean()))
            prev=mini
    assert min(changes)>0
    result[stage]=dict(minDelta=min(changes),maxDelta=max(changes),medianDelta=float(np.median(changes)))
contacts=read(e/'contact.json')
for phase in ['original','corrected']:
    result[phase]={key:sum(row[phase][key] for row in contacts.values() if isinstance(row,dict)) for key in ['count','absent','suspended','buried']}
assert not any(result['corrected'][key] for key in ['absent','suspended','buried'])
for key in ['hero-before','hero-proof','low-before','low-proof','low-adaptive','low-off','hero-adaptive','hero-off','panorama-before','panorama-proof','panorama-adaptive','panorama-off']:
    result[key]={prop:frames[key][prop] for prop in ['drawCalls','triangles','placedTriangles','residentTextures','waterInfo'] if prop in frames[key]}
    result[key].update({k:frames[key]['gpu'][k] for k in ['samples','median','p95']})
(e/'audit.json').write_text(json.dumps(result,indent=2)+'\n')
print(result['MAE'],result['corrected'],result['original'],result['waves'])

font=subprocess.check_output(['fc-match','-f','%{file}','sans'],text=True)
def sheet(name,entries,width=850,cols=2):
    cmd=['magick','montage','-background','#18201e','-fill','#f7efdb','-font',font,'-pointsize','20','-gravity','center']
    for label,path in entries:cmd.extend(['-label',label,str(path)])
    subprocess.run(cmd+['-geometry',f'{width}x+3+6','-tile',str(cols)+'x','-quality','94',str(e/(name+'.jpg'))],check=True)
def pair(name,views,stage='final'):
    sheet(name,[(title+'     /     '+v.replace('-',' ').capitalize(),e/stage/(v+'-'+suffix+'.png')) for v in views for title,suffix in [('05.8F.1','before'),('05.8F.2','proof')]])
pair('hero',['hero','maota','panorama'])
pair('water',['overhead','low','margin'])
pair('surface',['waterline','kesar','grazing','low-neutral'])
pair('walls',['returns','ridgewall','landingwall'])
pair('approach',['upstream','towerjoin','abutment','ramp-eye'])
pair('clay',['towerjoin','through','returns'],'clay')
sheet('diagnostics',[(key,e/'final'/(v+'.png')) for v,key in [('overhead-proof','Final shading'),('shore','Shore distance'),('depth','Estimated optical depth'),('reflected','Reflected light × Fresnel')]],660)
sheet('mobile',[(v,e/'verify'/('mobile-'+v+'.png')) for v in ['panorama','low','kesar']],412,3)
items=[]
for v,x,y,title in [
 ('ridgewall',352,611,'01   South spur    /    Set drums into the full rising course'),
 ('returns',826,700,'02   Chand return    /    Seat the exposed tail and return the cap'),
 ('landingwall',476,675,'03   Suraj road    /    Carry the paving on fill to a stepped landing'),
 ('upstream',657,581,'04   Lower bend    /    Meet the guard with a continuous coping')]:
    out=Path('private-review')/('mark-'+v+'.jpg')
    subprocess.run(['magick',str(e/'final'/(v+'-before.png')),'-stroke','#ffdf83','-strokewidth','5','-fill','none','-draw',f'circle {x},{y} {x+88},{y}','-quality','96',str(out)],check=True)
    items.append((title,out))
sheet('diagnosis',items)
