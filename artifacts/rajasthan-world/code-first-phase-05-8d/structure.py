"""Audit the encoded scene and record architectural joints from the Sculta contact report."""
from collections import Counter, defaultdict
import json
import math
from pathlib import Path
import struct

BASE = Path(__file__).resolve().parent
EVIDENCE = BASE/"evidence"


def open_glb(path):
    data=path.read_bytes()
    magic,version,length,json_length,tag=struct.unpack_from("<4sIII4s",data)
    assert (magic,version,length,tag)==(b"glTF",2,len(data),b"JSON")
    offset=20+json_length
    buffer_length,tag=struct.unpack_from("<I4s",data,offset)
    assert tag==b"BIN\0" and offset+8+buffer_length==len(data)
    return json.loads(data[20:offset]),data[offset+8:]


def values(doc,buffer,index):
    a=doc["accessors"][index]
    v=doc["bufferViews"][a["bufferView"]]
    fmt="<"+{5126:"f",5123:"H",5125:"I",5121:"B"}[a["componentType"]]*{"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4}[a["type"]]
    offset=v.get("byteOffset",0)+a.get("byteOffset",0)
    size=struct.calcsize(fmt)
    stride=v.get("byteStride",size)
    assert offset+(a["count"]-1)*stride+size <= v.get("byteOffset",0)+v["byteLength"]
    return [struct.unpack_from(fmt,buffer,offset+i*stride) for i in range(a["count"])]


def inspect(label):
    path=BASE/"assets"/f"{label}.glb"
    doc,buffer=open_glb(path)
    assert doc["asset"]["extras"]["sculta_unit"]=="m"
    assert doc["asset"]["extras"]["sculta_yup"] is True
    total={}
    stats=Counter()
    for number,mesh in enumerate(doc["meshes"]):
        total[number]=0
        for primitive in mesh["primitives"]:
            assert primitive.get("mode",4)==4
            a=primitive["attributes"]
            positions=values(doc,buffer,a["POSITION"])
            normals=values(doc,buffer,a["NORMAL"])
            indices=[i for i, in values(doc,buffer,primitive["indices"])]
            assert len(indices)%3==0 and max(indices)<len(positions)
            assert len(normals)==len(positions)
            assert all(math.isfinite(scalar) for pos in positions for scalar in pos)
            assert all(abs(math.hypot(*normal)-1)<.002 for normal in normals)
            if "TEXCOORD_0" in a:
                assert len(values(doc,buffer,a["TEXCOORD_0"]))==len(positions)
                stats["authoredUVPrimitives"]+=1
            signed=0.0
            for offset in range(0,len(indices),3):
                a,b,c=(positions[i] for i in indices[offset:offset+3])
                signed+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))
            assert signed>0,(mesh.get("name"),signed)
            stats["positiveWinding"]+=1
            total[number]+=len(indices)//3
    placements={v["name"]:v for v in doc["nodes"] if "mesh" in v}
    for entry in placements.values():
        if "sculta" not in entry.get("extras",{}):
            continue
        solid=entry["extras"]["sculta"]
        assert solid["watertight"] and solid["non_manifold_edges"]==0
    return placements,{"bytes":path.stat().st_size,"names":list(placements),"meshDefinitions":len(total),
        "uniqueTriangles":sum(total.values()),"placedTriangles":sum(total[n["mesh"]] for n in placements.values()),
        "materialNames":[m["name"] for m in doc["materials"]],
        "nativeUvPrimitives":stats["authoredUVPrimitives"],"positiveWindingPrimitives":stats["positiveWinding"],
        "nodes":len(doc["nodes"])}


targets={
    "suraj_pol":["jaleb_east_north","jaleb_east_south","suraj_route","jaleb_court_paving"],
    "chand_pol":["jaleb_west_lower","jaleb_west_upper","chand_route","jaleb_court_paving"],
    "ganesh_pol":["ganesh_east_range","ganesh_west_range","ganesh_route"],
    "jaleb_retaining_base":["public_retaining_base","north_spur"],
    "private_retaining_base":["public_retaining_base","residential_retaining_base"],
    "residential_retaining_base":["west_spur","south_spur"],
    "diwan_i_aam_hip":["diwan_i_aam_chajja_2"],
    "aram_bagh_lipped_basin":["private_court_paving","aram_bagh_axis"],
}
unused,clay=inspect("clay")
nodes,detail=inspect("detail")
report=json.loads((EVIDENCE/"contact-lint.json").read_text())
assert not report["boolean_approximate"]
pairs={frozenset([link["a"],link["b"]]):link["kind"] for link in report["contacts"]}
joints={}
for name,others in targets.items():
    for other in others:
        kind=pairs.get(frozenset([name,other]))
        assert kind in ("Intersecting","FlushContact"),(name,other,kind)
        joints[name+" / "+other]=kind
neighbors=defaultdict(set)
for link in report["contacts"]:
    if link["kind"] in ("Intersecting","FlushContact"):
        a,b=link["a"],link["b"]
        neighbors[a].add(b)
        neighbors[b].add(a)
remaining=set(nodes)
components=[]
while remaining:
    first=min(remaining)
    connected={first}
    todo=[first]
    remaining.remove(first)
    while todo:
        for item in neighbors[todo.pop()] & remaining:
            remaining.remove(item)
            todo.append(item)
            connected.add(item)
    components.append(sorted(connected))
components.sort(key=lambda c:-len(c))
output={"clay":clay,"detail":detail,"criticalJoints":joints,
        "contactCounts":Counter(link["kind"] for link in report["contacts"]),
        "findings":Counter(link["code"] for link in report["findings"]),
        "largestContactComponent":len(components[0]),
        "separateContactComponents":components[1:]}
(EVIDENCE/"structure.json").write_text(json.dumps(output,indent=2)+"\n")
print("Checked",len(joints),"critical pairs;",len(nodes),"architectural placements;",len(components),"contact components")
