import {environment} from '../code-first-phase-05-8d/terrain';
import {bank} from '../code-first-phase-05-8f-2/lake';
import {writeFileSync} from 'node:fs';
import * as T from 'three';
const env=environment(false,null);
const g=(env.group.children[0] as T.Mesh).geometry;
// Only the distance atlas needs a DOM. Stop after the real contour has been triangulated.
const stop=new Error('atlas');
Object.assign(globalThis,{document:{createElement(){throw stop}}});
try{bank(g,env.water)}catch(e){if(e!==stop)throw e}
writeFileSync('private-review/grid.bin',g.attributes.position.array);
writeFileSync('private-review/water.bin',env.water.geometry.toNonIndexed().attributes.position.array);
