from pathlib import Path
from PIL import Image
import json,hashlib
base=Path(__file__).parent
audit=[]
for name in json.loads((base.parent/'code-first-phase-05-8f-9/prefetch.json').read_text())[0]:
    p=base/'dist/assets'/name
    im=Image.open(p)
    before=[im.size,p.stat().st_size,im.mode,hashlib.sha256(p.read_bytes()).hexdigest()]
    size=768 if name.startswith('Diffuse') else 640 if name.startswith('nor') else 512
    if max(im.size)>size:
        im.thumbnail((size,size),Image.Resampling.LANCZOS)
        im.save(p,quality=91,subsampling=0,optimize=True)
    audit.append([name,before,im.size,p.stat().st_size])
(base/'evidence/textures.json').write_text(json.dumps(audit,indent=1))

# Keep full native scans separate from map-scale copies. Masks retain their resolution.
import numpy as np
regional=base/'dist/regional'
regional.mkdir(exist_ok=True)
checks={}
for name in ['Diffuse-BpeRxHfd.jpg','nor_gl-CDzggc7B.jpg','Rough-A4QIHJ_C.jpg',
             'nor_gl-BJZBxurP.jpg','Rough-DksZx_0Z.jpg','gravel-Diffuse-iYqaRhd9.jpg',
             'gravel-nor_gl-C1vz5-gn.jpg','Displacement-Mg5-Fdip.jpg','vegetation-ground-BL6o2ako.webp']:
    src=base/'dist/assets'/name
    dst=regional/name
    with Image.open(src) as im:
        size=1024 if name.startswith('vegetation') else 448
        im.thumbnail((size,size), Image.Resampling.LANCZOS)
        im.save(dst,quality=88,subsampling=0)
        checks[name]=[src.stat().st_size,dst.stat().st_size,im.size]
for prefix in ['terrain','aravalli']:
    src=next((base/'dist/assets').glob(prefix+'-*.bin'))
    a=np.fromfile(src,'<u4')
    b=a.copy()
    count=int(a[1 if prefix=='terrain' else 2])
    end=21+3*count
    faces=end+(2*count if prefix=='aravalli' else 0)
    b[24:end]-=a[21:end-3]
    b[faces+1:]-=a[faces:-1]
    dst=regional/src.name
    b.view('u1').reshape(-1,4).T.tofile(dst)
    restored=np.fromfile(dst,'u1').reshape(4,-1).T.copy().view('<u4').ravel()
    restored[21:end]=restored[21:end].reshape(-1,3).cumsum(axis=0,dtype=np.uint32).ravel()
    restored[faces:]=restored[faces:].cumsum(dtype=np.uint32)
    assert np.array_equal(restored,a)
    checks[src.name]=dict(roundtrip=True,sha256=hashlib.sha256(restored).hexdigest())
(base/'evidence/regional-assets.json').write_text(json.dumps(checks,indent=1))
