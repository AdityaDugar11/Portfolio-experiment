"""Restore the exact F.2 buffers for three palace nodes that shared the removed canopy."""
import json,struct
from pathlib import Path

def read(path):
    data=path.read_bytes()
    size=struct.unpack_from('<I',data,12)[0]
    return json.loads(data[20:20+size]),bytearray(data[28+size:])

for pose in ['proof.glb','closed.glb']:
    old,source=read(Path('../code-first-phase-05-8f-2/assets')/pose)
    path=Path('assets')/pose
    new,buffer=read(path)
    for key in ['shila_canopy','suraj_pol_chhatri_0_drum','suraj_pol_chhatri_1_drum']:
        a,b=[next(n for n in model['nodes'] if n.get('name')==key) for model in (old,new)]
        b.update(a,mesh=b['mesh'])
        if key.endswith('1_drum'):continue # same definition as drum 0
        x,y=[model['meshes'][node['mesh']] for model,node in [(old,a),(new,b)]]
        y['extras']=x['extras']
        def indices(mesh):
            p=mesh['primitives'][0]
            return [p['indices'],p['attributes']['NORMAL'],p['attributes']['POSITION']]
        for i,j in zip(indices(x),indices(y)):
            src,dst=old['accessors'][i],new['accessors'][j]
            v,w=old['bufferViews'][src['bufferView']],new['bufferViews'][dst['bufferView']]
            n=v['byteLength']
            assert n==w['byteLength'] and src['count']==dst['count']
            dst.update(src,bufferView=dst['bufferView'])
            u,t=v['byteOffset'],w['byteOffset']
            buffer[t:t+n]=source[u:u+n]
    meta=json.dumps(new,separators=(',',':')).encode()
    meta+=b' '*(-len(meta)%4)
    path.write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(meta)+len(buffer)+28,len(meta),b'JSON')+
                     meta+struct.pack('<I4s',len(buffer),b'BIN\0')+buffer)
