"""Verify the exported GLB and probe photographic map round-tripping."""
import collections
import json
import math
from pathlib import Path
import struct
import subprocess
import tempfile
import time
import os

ROOT = Path(__file__).resolve().parent
SCULTA = os.environ.get("SCULTA_CLI", "/home/adityadugar/Documents/sculta/target/release/sculta")


def open_glb(path):
    data = path.read_bytes()
    magic, version, length, json_length, chunk = struct.unpack_from("<4sIII4s", data)
    assert (magic, version, length, chunk) == (b"glTF", 2, len(data), b"JSON")
    offset = 20 + json_length
    binary_length, binary_chunk = struct.unpack_from("<I4s", data, offset)
    assert binary_chunk == b"BIN\x00" and offset + 8 + binary_length == length
    return json.loads(data[20:offset]), data[offset+8:]


def entries(doc, binary, index):
    accessor = doc["accessors"][index]
    view = doc["bufferViews"][accessor["bufferView"]]
    arity = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[accessor["type"]]
    pattern = "<" + {5126: "f", 5123: "H", 5125: "I", 5121: "B"}[accessor["componentType"]] * arity
    size = struct.calcsize(pattern)
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    stride = view.get("byteStride", size)
    end = start + (accessor["count"] - 1) * stride + size
    assert end <= view.get("byteOffset", 0) + view["byteLength"]
    return [struct.unpack_from(pattern, binary, start + i*stride) for i in range(accessor["count"])]


def model_checks():
    path = ROOT / "gateway.glb"
    doc, data = open_glb(path)
    assert doc["asset"]["extras"]["sculta_unit"] == "m"
    assert doc["asset"]["extras"]["sculta_yup"] is True
    totals = collections.Counter()
    triangles = {}
    for number, mesh in enumerate(doc["meshes"]):
        totals["uniqueMeshes"] += 1
        for primitive in mesh["primitives"]:
            assert primitive["mode"] == 4
            attributes = primitive["attributes"]
            coords = entries(doc, data, attributes["POSITION"])
            indices = [v for v, in entries(doc, data, primitive["indices"])]
            assert len(indices) % 3 == 0 and max(indices) < len(coords)
            normals = entries(doc, data, attributes["NORMAL"])
            assert len(normals) == len(coords)
            assert all(abs(math.hypot(*n)-1) < 0.001 for n in normals)
            assert all(math.isfinite(x) for v in coords for x in v)
            # Winding check in exported Y-up coordinates. The axis change
            # is a rotation, so a positive closed-solid volume must stay positive.
            six_volume = 0.0
            for start in range(0, len(indices), 3):
                a, b, c = (coords[i] for i in indices[start:start+3])
                six_volume += (a[0]*(b[1]*c[2]-b[2]*c[1])
                               + a[1]*(b[2]*c[0]-b[0]*c[2])
                               + a[2]*(b[0]*c[1]-b[1]*c[0]))
            assert six_volume > 0
            totals["positiveWindingVolumePrimitives"] += 1
            tris = len(indices) // 3
            triangles[number] = triangles.get(number, 0) + tris
            totals["uniqueTriangles"] += tris
            for name in ("TEXCOORD_0", "TANGENT"):
                if name in attributes:
                    values = entries(doc, data, attributes[name])
                    assert len(values) == len(coords) and all(math.isfinite(x) for v in values for x in v)
                    totals[name] += 1
    mesh_nodes = [node for node in doc["nodes"] if "mesh" in node]
    tagged = [node["extras"]["sculta"] for node in mesh_nodes if "extras" in node]
    assert tagged and all(part["watertight"] for part in tagged)
    assert all(part["non_manifold_edges"] == 0 for part in tagged)
    assert all(part["components"] == 1 for part in tagged)
    lint = json.loads((ROOT/"evidence/contact-lint.json").read_text())
    assert not lint["boolean_approximate"]
    neighbors = collections.defaultdict(set)
    for link in lint["contacts"]:
        a, b = link["a"], link["b"]
        neighbors[a].add(b)
        neighbors[b].add(a)
    visited = set()
    pending = ["gate_and_returns"]
    while pending:
        name = pending.pop()
        if name not in visited:
            visited.add(name)
            pending.extend(neighbors[name] - visited)
    parts = {node["name"] for node in mesh_nodes}
    return {
        **totals,
        "bytes": path.stat().st_size,
        "nodes": len(doc["nodes"]),
        "meshNodes": len(mesh_nodes),
        "instancedTriangles": sum(triangles[node["mesh"]] for node in mesh_nodes),
        "materialNames": [m["name"] for m in doc["materials"]],
        "sceneRoot": doc["nodes"][doc["scenes"][0]["nodes"][0]]["name"],
        "contactKinds": dict(collections.Counter(link["kind"] for link in lint["contacts"])),
        "contactGraphUnreachable": sorted(parts - visited),
    }


def check_roundtrip(temp):
    src, modified, result = [temp / f"{name}.glb" for name in ("uv-stone", "mapped-stone", "roundtrip")]
    subprocess.run([SCULTA, "eval", "--strict", "--out", src], check=True, timeout=10,
                   input='units("m")\nstone = box(1,2,3) | unwrap() | mat("probe", color=(0.7,0.6,0.4))\n',
                   text=True, capture_output=True)
    doc, binary = open_glb(src)
    # Small existing PNG is used only to exercise the GLB image paths.
    png = (ROOT/"evidence/smoke/flange.png").read_bytes()
    doc["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(png)})
    binary += png
    binary += b"\0" * (-len(binary) % 4)
    doc["buffers"][0]["byteLength"] = len(binary)
    doc["images"] = [{"bufferView": len(doc["bufferViews"])-1, "mimeType": "image/png"}]
    doc["textures"] = [{"source": 0}]
    slots = doc["materials"][0]
    slots["pbrMetallicRoughness"].update(baseColorTexture={"index": 0}, metallicRoughnessTexture={"index": 0})
    slots.update(normalTexture={"index": 0}, occlusionTexture={"index": 0})
    chunk = json.dumps(doc, separators=(",", ":")).encode()
    chunk += b" " * (-len(chunk) % 4)
    modified.write_bytes(struct.pack("<4sIII4s", b"glTF", 2, 28+len(chunk)+len(binary), len(chunk), b"JSON")
                         + chunk + struct.pack("<I4s", len(binary), b"BIN\0") + binary)
    conversion = subprocess.run([SCULTA, "convert", modified, "-o", result], timeout=10, check=True,
                                text=True, capture_output=True)
    output, after = open_glb(result)
    slots = output["materials"][0]
    attrs = output["meshes"][0]["primitives"][0]["attributes"]
    image = output["images"][0]
    view = output["bufferViews"][image["bufferView"]]
    start = view.get("byteOffset", 0)
    return {
        "baseColorPngByteIdentical": after[start:start+view["byteLength"]] == png,
        "normalMapRetained": "normalTexture" in slots,
        "roughnessMapRetained": "metallicRoughnessTexture" in slots["pbrMetallicRoughness"],
        "occlusionMapRetained": "occlusionTexture" in slots,
        "uvRetained": "TEXCOORD_0" in attrs,
        "conversionOutput": (conversion.stdout + conversion.stderr).replace(str(temp), "<temporary directory>"),
    }


with tempfile.TemporaryDirectory(prefix="tls-05-8c-") as name:
    setup_ms = []
    for _ in range(7):
        started = time.perf_counter()
        subprocess.run([SCULTA, "--version"], check=True, timeout=5, capture_output=True)
        setup_ms.append(round((time.perf_counter()-started)*1000, 3))
    result = {
        "cliVersionProcessMs": setup_ms,
        "model": model_checks(),
        "textureRoundTrip": check_roundtrip(Path(name)),
    }
    (ROOT/"evidence/measurements.json").write_text(json.dumps(result, indent=2) + "\n")
