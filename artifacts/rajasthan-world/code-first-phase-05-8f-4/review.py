"""Compare captured metadata and frames. Build the public review sheets from renders only."""
import json,subprocess
from pathlib import Path
import numpy as np
from PIL import Image,ImageStat,ImageChops
e=Path('evidence')
def read(p):return json.loads(p.read_text())
def metric(stage):return read(e/stage/'metrics.json')
def diff(a,b):
    with Image.open(a) as left,Image.open(b) as right:
        return round(sum(ImageStat.Stat(ImageChops.difference(left.convert('RGB'),right.convert('RGB'))).mean)/3,6)
def sections():
    # Equal horizontal and vertical metres. Actual cap polygons, independently sampled lakebed.
    data=read(Path('assets/sections.json'))
    svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1660" height="1160" viewBox="0 0 1660 1160"><rect width="100%" height="100%" fill="#faf6ea"/><g font-family="sans-serif" fill="#252d27">']
    def label(x,y,s,px=20,bold=False):
        svg.append(f'<text x="{x}" y="{y}" font-size="{px}" font-weight="{700 if bold else 400}">{s}</text>')
    label(54,58,'Kesar Kyari   /   Foundation sections',36,True)
    label(54,96,'East–west cuts through exported meshes   •   Site metres, same scale on both axes   •   Water +0.04 m',21)
    for i,(cut,pose,title,note) in enumerate([('-19','before','A    05.8F.3    /    Northing −19 m','Footing −4.86 m     •     Embedment 0.70 m at centre'),
        ('-19','proof','A    05.8F.4    /    Northing −19 m','Footing −4.86 m     •     Embedment 0.70 m at centre'),
        ('-78','proof','B    05.8F.4    /    Northing −78 m','Shore stairs, clear span and return     •     Estimated geometry')]):
        r=data[cut];base=320+i*322
        label(54,base-162,title,24,True)
        label(796,base-162,note,21)
        def poly(points,color):
            pts=' '.join(f'{60+(x-173)*13.5:.2f},{base-z*13.5:.2f}' for x,z in points)
            svg.append(f'<polygon points="{pts}" fill="{color}" stroke="{color}" stroke-width=".4"/>')
        poly([(173,-6),(285.75,-6),(285.75,.04),(173,.04)],'#6b9992')
        poly([(173,-6),*r['bed'],(285.75,-6)],'#625043')
        for item in r[pose]:
            k=item['name']
            color='#ad632d' if 'spread' in k or 'span' in k else '#f5d799' if any(x in k for x in ['marble','walk','string','landing']) else '#c28d55' if 'plinth' in k else '#d8a367'
            poly(item['outline'],color)
        svg.append(f'<path d="M60 {base-.54} h1522" stroke="#205b60" stroke-dasharray="9 6" stroke-width="1.5"/>')
        for x in [180,200,220,240,260,280]:
            label(60+(x-173)*13.5-20,base+107,str(x),16)
        label(54,base+107,'E',16,True)
    label(54,1122,'Teal    Water      /      Umber    Estimated bed      /      Ochre    Masonry      /      Burnt orange    Retained footing and span',20,True)
    svg.append('</g></svg>')
    (e/'sections.svg').write_text('\n'.join(svg)+'\n')
def sheet(title,rows,width=760):
    cmd=['magick','montage','-background','#f8f3e8','-fill','#3b3028','-font','/usr/share/fonts/google-carlito-fonts/Carlito-Bold.ttf','-pointsize','21']
    for stage,key,name in rows:
        for pose,version in [('before','05.8F.3'),('proof','05.8F.4')]:
            cmd+=['-label',version+'    /    '+name,str(e/stage/(key+'-'+pose+'.png'))]
    subprocess.run(cmd+['-tile','2x','-geometry',f'{width}x+6+8','-quality','92',str(e/(title+'.jpg'))],check=True)
def audit():
    result={}
    for stage in ['final','clay','verify','live']:
        frames=metric(stage)['frames'];pairs=[]
        for key,r in frames.items():
            assert '5060' in r['renderer'] and 'WebGL 2' in r['webgl']
            with Image.open(e/stage/(key+'.png')) as im:
                assert im.size==(r['viewport']['width'],r['viewport']['height'])
                data=np.asarray(im.convert('RGB'))
                assert data[::8,::8,0].std()>4,key
                assert not np.any((data[:,:,0]>231)&(data[:,:,1]<16)&(data[:,:,2]>231)),key
            if key.endswith('-before'):
                b=frames[key[:-7]+'-proof']
                def matched(shot):
                    state=shot['state'].copy()
                    sun=state.pop('sun')
                    light={field:sun[field] for field in ('color','intensity')}
                    light['direction']=list(np.subtract(sun['position'],sun['target']).round(6))
                    light['size']=sun['shadow']['mapSize']
                    return state,light,shot.get('waterInfo',{}).get('time')
                assert matched(r)==matched(b),key
                for prop in ['camera','target','viewport','stage','bank']:
                    assert r[prop]==b[prop],(prop,key)
                pairs.append(key[:-7])
        result[stage]=dict(count=len(frames),matched=len(pairs),pairs=pairs)
    final=metric('final')
    for which in ['oldUV','newUV']:
        assert all(not s['reversed'] and s['maxError']<.01 for s in final['checks'][which].values())
    for mat in final['frames']['hero-proof']['textures']:
        for ch in mat['channels']:
            assert ch['mipmaps'] and ch['anisotropy']==6 and ch['minFilter']==1008
            assert ch['colorSpace']==('srgb' if ch['kind']=='map' else '')
    for ver in ['old','new']:
        assert final['checks'][ver+'Travel']['passes']>35 and final['checks'][ver+'Static']['passes']==0
    hero=final['frames']['kyari-proof']
    for material in hero['materialAudit']:
        if material['name'] in ('quay','court','toe','path','earth','lime','jali','pool'):
            assert material['metalness']==0 and all(a>0 for a in material['normal'])
            assert material['period']>0 and 0<material['roughness']<=1
    for name in ['kyari','steps','tree','mirror','plaster']:
        assert diff(e/'final'/(name+'-before.png'),e/'final'/(name+'-proof.png'))>1
    v=metric('verify')
    assert v['checks']['disposal']==dict(geometries=0,textures=0) and v['checks']['restored']>0
    assert not v['frames']['lod-distant']['nearDetailsVisible'] and v['frames']['lod-near']['nearDetailsVisible']
    for key in ['orbit','mobileTouch']:assert v['checks'][key]['rotated']!=v['checks'][key]['starting']
    result['MAE']={key:diff(e/(p+'.png'),e/(q+'.png')) for key,p,q in [
      ('archived','final/hero-before','../../code-first-phase-05-8f-3/evidence/final/hero-proof'),
      ('restored','verify/kyari-combined','verify/context-restored'),('raw','verify/kyari-combined','verify/raw-kyari'),
      ('still','live/still','live/still-repeat'),('joint','live/joint','live/joint-repeat'),('moving','live/running','live/running-next')]}
    assert result['MAE']['still']==result['MAE']['joint']==0 and result['MAE']['moving']>0
    path=np.array(read(e/'motion.json')['checks']['motion']['path'])
    result['orbitMaxStep']=float(np.linalg.norm(np.diff(path,axis=0),axis=1).max())
    assert len(path)==144 and result['orbitMaxStep']<7
    streams=read(e/'orbit-stream.json')['streams']
    assert len(streams)==1 and streams[0]['nb_frames']=='144' and streams[0]['codec_type']=='video'
    for mode,name in [('detail','inspection'),('waves','waterline')]:
        stream=read(e/(name+'-stream.json'))['streams']
        points=np.asarray(read(e/(mode+'.json'))['checks']['motion']['path'])
        assert len(stream)==1 and stream[0]['nb_frames']=='144' and len(points)==144
        result[name+'MaxStep']=float(np.linalg.norm(np.diff(points,axis=0),axis=1).max())
        assert result[name+'MaxStep']<.6
    control=Path('private-review/proof/existing.png')
    if control.exists():
        result['MAE']['server4100']=diff(control,e/'final/kyari-before.png')
    (e/'audit.json').write_text(json.dumps(result,indent=2)+'\n')
    print(result)
if __name__=='__main__':
    sections()
    audit()
    sheet('overview',[('final','panorama','Amber and Maota'),('final','kyari','Garden terraces'),('final','gardenPlan','North-up plan')])
    sheet('contact',[('final','oblique','Low oblique'),('final','perimeterClose','Water level'),('final','corner','Corner and coping'),('final','mirror','Reflections')])
    sheet('architecture',[('final','reference','West elevation'),('final','parterres','Planting patterns'),('final','beds','Upper court'),('final','access','Access from shore')])
    sheet('foundation',[('final','cutaway','Section A'),('final','bedrock','Underwater, water hidden')])
    sheet('clay',[('clay','kyari','Neutral clay'),('clay','oblique','Neutral clay, low view')])
    sheet('mobile',[('final','mobile','Phone emulation'),('final','mobileDetail','Phone • stairs')],412)

    sheet('details',[('final','plaster','Plaster and tide line'),('final','rail','Balusters and sill'),('final','steps','Stair contact'),('final','path','Stone and inlay')])
    sheet('planting',[('final','tree','Branch structure'),('final','flower','Flower court'),('final','parterres','Pattern and density')])
    sheet('channels',[('final','baseColor','Base colour'),('final','normals','View normals'),('final','finish','Roughness'),('final','occlusion','Indirect occlusion'),('final','sunMask','Direct sun visibility')])
    sheet('lighting',[('final','kyariNeutral','Neutral daylight'),('final','kyari','Cinematic daylight'),('final','plasterNeutral','Neutral plaster'),('final','plaster','Cinematic plaster')])
