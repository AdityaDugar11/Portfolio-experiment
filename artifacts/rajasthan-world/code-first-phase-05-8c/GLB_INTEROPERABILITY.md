# GLB interoperability

[Gateway GLB](gateway.glb) · [Chrome evidence](evidence/browser.json) · [Binary checks](evidence/measurements.json) · [Native re-import](evidence/glb-native-inspect.txt).

GLB 2.0 declares metre units and Y-up. Sculta's `[x,y,z]` becomes glTF `[x,z,-y]` without a Three.js correction. The exported scene has positive Three.js Z toward the courtyard. Bounds in Three.js are `[-13.44, 0, -4.96]…[14.73, 16.50, 4.71]` m. The root is `suraj_pol` with seven named subgroups. There are 140 nodes, 132 mesh nodes, 21 distinct mesh definitions and four named PBR materials. The GLB weighs 1,472,896 bytes.

The binary check validated index ranges, finite positions, unit-length normals, positive signed volume across all 21 primitives, and populated UV/tangent attributes on seven unique primitives. There are 12,984 triangles across unique meshes and 28,996 across the placed GLB mesh nodes. Native inspection reports 25,692 faces after importing and welding the assembly. Browser counts use the raw exported triangle primitives. Model metadata reports one connected component per tagged solid. Native inspection independently reported positive volume, watertight shells and zero boundary or non-manifold edges.

Three.js r174 loaded the model with the existing `GLTFLoader`, on Chrome WebGL 2. The imported opening passed forward and reverse ray tests with positive jamb and crown controls. Clay, native PBR and photographic variants used the same exported model. The preview runs from a loopback static server and requires no production bundling, Sculta runtime or new npm dependency.
