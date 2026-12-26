import {environment} from '../code-first-phase-05-8d/terrain';
import {writeFileSync} from 'node:fs';
const t=environment(false,null);
const pos=(t.group.children[0] as import("three").Mesh).geometry.attributes.position;
writeFileSync('private-review/grid.bin',pos.array);
