"""Inspect the existing photographic texture derivatives and committed GLB material IDs."""
import hashlib
import json
from pathlib import Path
import struct
from PIL import Image,ImageStat

HERE=Path(__file__).resolve().parent
TEXTURES=HERE.parent/"code-first-phase-05-6c/textures"
GLB=HERE.parent/"code-first-phase-05-8d/assets/detail.glb"
data=GLB.read_bytes()
header,version,size,chunk_length,tag=struct.unpack_from("<4sIII4s",data)
assert (header,version,size,tag)==(b"glTF",2,len(data),b"JSON")
doc=json.loads(data[20:20+chunk_length])
sources={}
for name in ("ashlar","plaster","paving","wood","rock"):
    sources[name]={}
    for kind in ("color","normal","arm"):
        file=TEXTURES/f"{name}-{kind}.webp"
        with Image.open(file) as im:
            image=im.convert("RGB")
            stat=ImageStat.Stat(image)
            channels=[]
            for band in image.split():
                hist=band.histogram()
                total=sum(hist)
                def q(f):
                    acc=0
                    for i,count in enumerate(hist):
                        acc+=count
                        if acc>=total*f:
                            return i
                    return 255
                channels.append([q(.05),q(.50),q(.95)])
            sources[name][kind]={"dimensions":image.size,"rgbMean":[round(x,3) for x in stat.mean],
                "rgbStd":[round(x,3) for x in stat.stddev],"rgbP05P50P95":channels,
                "bytes":file.stat().st_size,"sha256":hashlib.file_digest(open(file,"rb"),'sha256').hexdigest()}
placements={m["name"]:0 for m in doc["materials"]}
for node in doc["nodes"]:
    if "mesh" not in node:continue
    for primitive in doc["meshes"][node["mesh"]]["primitives"]:
        placements[doc["materials"][primitive["material"]]["name"]]+=1
repeat_scales=[node["scale"] for node in doc["nodes"] if "scale" in node and ("merlon" in node.get("name","") or "frieze_ornament" in node.get("name",""))]
result={"gltfMaterialNames":placements,"unit":doc["asset"]["extras"]["sculta_unit"],
        "nativeUVCount":sum("TEXCOORD_0" in p["attributes"] for m in doc["meshes"] for p in m["primitives"]),
        "textureSources":sources,"repeatNodeScalesDeclared":repeat_scales,
        "glbSha256":hashlib.sha256(data).hexdigest(),
        "sourceLicense":"Phase 05.6C ASSET_LICENSES.md, Poly Haven CC0; wood-arm is roughness-only."}
( HERE/"evidence/texture-audit.json").write_text(json.dumps(result,indent=2)+"\n")
print(placements)
