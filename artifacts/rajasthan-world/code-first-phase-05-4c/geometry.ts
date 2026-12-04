import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  InstancedMesh, Matrix4, Mesh, Object3D, PlaneGeometry, Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Materials, Resource } from './materials';
import { crest, field, garden, gardenApproach, lowerApproach, bridge, nearest, noise, rockHeight } from './site';

export type Stone = 'defense' | 'palace' | 'trim' | 'pavement' | 'recess' | 'pale' | 'carving' | 'tile' | 'weathered' | 'timber' | 'iron';
export type Point = readonly [number, number, number];

export class Masonry {
  private parts = new Map<Stone, BufferGeometry[]>();

  add(stone: Stone, geometry: BufferGeometry) {
    const existing = this.parts.get(stone);
    if (existing) existing.push(geometry);
    else this.parts.set(stone, [geometry]);
  }

  face(stone: Stone, points: [Point, Point, Point, Point], u: number, span: number, top = false, surfaceUV?: number[]) {
    const vertices = points.flatMap((point) => [...point]);
    const uv = top ? points.flatMap(([x,,z]) => [x / 4,z / 4])
      : [u / 4, points[0][1] / 4, (u+span) / 4, points[1][1] / 4,
        (u+span) / 4, points[2][1] / 4, u / 4, points[3][1] / 4];
    const geometry = new BufferGeometry();
    geometry.setIndex([0,1,2,0,2,3]);
    geometry.setAttribute('position', new Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv', new Float32BufferAttribute(surfaceUV ?? uv,2));
    geometry.computeVertexNormals();
    this.add(stone, geometry);
  }

  box(stone: Stone, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    const geometry = new BoxGeometry(w,h,d);
    const uv = geometry.attributes.uv;
    const widths = [d,d,w,w,w,w], heights = [h,h,d,d,h,h];
    for (let i=0; i<uv.count; i++) {
      const face = Math.floor(i/4);
      uv.setXY(i,(uv.getX(i)*widths[face] + x + z*.21)/4,
        (uv.getY(i)*heights[face] + (face === 2 || face === 3 ? z : y - h/2))/4);
    }
    geometry.rotateY(angle).translate(x,y,z);
    this.add(stone, geometry);
  }

  drum(stone: Stone, x: number, z: number, bottom: number, top: number, radius: number, taper = 1.15, sides = 32) {
    const body = new CylinderGeometry(radius,radius*taper,top-bottom,sides,1,false);
    const uv = body.attributes.uv, pos = body.attributes.position;
    for (let i=0; i<uv.count; i++) {
      if (i < (sides+1)*2) uv.setXY(i,(uv.getX(i)*radius*(1+taper)*Math.PI+x*.37+z*.11)/4,(pos.getY(i)+(bottom+top)/2)/4);
      else uv.setXY(i,(pos.getX(i)+x)/4,(pos.getZ(i)+z)/4);
    }
    this.add(stone, body.translate(x,(bottom+top)/2,z));
  }

  finish(material: Materials, own: <T extends Resource>(item: T) => T) {
    const meshes = [];
    for (const [stone, parts] of this.parts) {
      const joined = mergeGeometries(parts);
      parts.forEach((part) => part.dispose());
      if (!joined) throw new Error(`Could not batch ${stone}`);
      const mesh = new Mesh(own(joined),material[stone]);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = stone;
      meshes.push(mesh);
    }
    this.parts.clear();
    return meshes;
  }
}

export function terrain(material: Materials, own: <T extends Resource>(item: T) => T) {
  const geometry = own(new BufferGeometry());
  const position: number[] = [], colours: number[] = [], uv: number[] = [], index: number[] = [];
  const columns=259, rows=251;
  const sand = new Color(0x7c7058), cliff = new Color(0x795f52), dark = new Color(0x423933);
  const lichen = new Color(0x484736);
  const coord = (i: number, size: number, middle: number, seed: number) => {
    const t = (i+seed)/(size-1)*2-1;
    return middle + 356*(.63*t+.37*t*t*t);
  };
  const colour = new Color();
  for (let j=0;j<rows;j++) {
    for (let i=0;i<columns;i++) {
      const x = coord(i,columns,-95,(noise(i,j)-.5)*.44);
      const z = coord(j,rows,10,(noise(j,i+4)-.5)*.44);
      const y = rockHeight(x,z);
      position.push(x,y,z);
      const slope = Math.hypot(rockHeight(x+1.7,z)-y,rockHeight(x,z+1.7)-y);
      const seam = Math.min(1, field(x,z,11)*.63 + field(x+35,z-40,3)*.37);
      const biome = field(x,z,22)*.63+field(x,z,6)*.37;
      const mineral=Math.min(1,(slope*.31 + y*.010)*(1.25-seam*.43));
      colour.copy(sand).lerp(cliff,mineral).lerp(dark,Math.min(1,seam*(.24 + .54*mineral)));
      if (y<85 && slope<2.3) colour.lerp(lichen,Math.max(0,biome-.41)*1.7);
      const edge=Math.max(Math.abs(x+95)/332,Math.abs(z-10)/337);
      colour.lerp(sand,Math.max(0,Math.min(1,(edge-.78)*4.6)));
      colour.toArray(colours,colours.length);
      uv.push((x+0.21*y)/7,(z+0.72*y)/7);
      if (j && i) {
        const a=j*columns+i;
        if ((i+j)%2) index.push(a-columns-1,a-1,a,a-columns-1,a,a-columns);
        else index.push(a-columns-1,a-1,a-columns,a-1,a,a-columns);
      }
    }
  }
  geometry.setIndex(index);
  geometry.setAttribute('position',new Float32BufferAttribute(position,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colours,3));
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry,material.terrain);
  mesh.castShadow = mesh.receiveShadow = true;
  const horizon = own(new PlaneGeometry(3600,3600));
  horizon.rotateX(-Math.PI/2).translate(-30,-.6,0);
  const horizonUV = horizon.attributes.uv;
  for (let i=0;i<horizonUV.count;i++) horizonUV.setXY(i,horizonUV.getX(i)*120,horizonUV.getY(i)*120);
  horizon.setAttribute('color',new Float32BufferAttribute(Array.from({length:4},()=>sand.toArray()).flat(),3));
  const plains = new Mesh(horizon,material.terrain);
  return [plains,mesh];
}


// A single instanced mesh places sparse asymmetric, two-sided leaf sprays.
function canopy() {
  const geometry = new BufferGeometry();
  const positions: number[] = [], colours: number[] = [];
  const stemTone = new Color(0x4b3d2c);
  const stem = (x: number,y: number,z: number,w: number) => {
    const ring = [[-w,0,-w],[w,0,-w],[w,0,w],[-w,0,w]];
    for (let i=0;i<4;i++) {
      for (const p of [ring[i],ring[(i+1)%4],[x,y,z]]) {
        positions.push(...p);
        colours.push(stemTone.r,stemTone.g,stemTone.b);
      }
    }
  };
  stem(.03,1.18,-.02,.059);
  const tones = [0x717130,0x81803d,0x556036,0x54522a,0x647140].map((c)=>new Color(c));
  for (let branch=0;branch<9;branch++) {
    const angle = branch*2.399963;
    const spread = branch < 3 ? .34 : .70+noise(branch,3)*.21;
    const baseX=Math.cos(angle)*spread, baseZ=Math.sin(angle)*spread;
    stem(baseX*.84,branch<3?1.51:.97,baseZ*.84,.009+.007*noise(branch,8));
    for (let leaf=0;leaf<9;leaf++) {
      const a=(leaf*2.39996 + angle), r=.05+noise(branch,leaf)*.38;
      const x=baseX+Math.cos(a)*r, z=baseZ+Math.sin(a)*r;
      const y=(branch<3 ? 1.41 : .74)+noise(leaf,branch+4)*.56 - r*.46;
      const length=.135+noise(leaf,branch+3)*.255, width=length*.48;
      const leafTone=tones[Math.floor(noise(branch+12,leaf)*tones.length)];
      const head=[x+Math.cos(a)*length,y+length*.39,z+Math.sin(a)*length];
      const tip=[x-Math.cos(a)*length*.68,y-length*.26,z-Math.sin(a)*length*.68];
      const left=[x-Math.sin(a)*width,y,z+Math.cos(a)*width];
      const right=[x+Math.sin(a)*width,y,z-Math.cos(a)*width];
      for (const p of [tip,left,head,head,right,tip]) {
        positions.push(...p);
        colours.push(leafTone.r,leafTone.g,leafTone.b);
      }
    }
  }
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colours,3));
  geometry.computeVertexNormals();
  return geometry;
}

export function scrub(material: Materials, own: <T extends Resource>(item: T) => T) {
  const plants: {matrix: Matrix4; color: Color}[] = [];
  const dummy = new Object3D();
  const place = (x: number,z: number,size: number,index: number) => {
    dummy.position.set(x,rockHeight(x,z)-size*.26,z);
    dummy.rotation.set(0,noise(index,3)*Math.PI*2,0);
    dummy.scale.set(size,size*(.67+noise(index,11)*.35),size);
    dummy.updateMatrix();
    const tint = .71 + noise(index,12)*.29;
    plants.push({matrix:dummy.matrix.clone(),color:new Color(tint,tint,tint)});
  };
  for (let i=0;i<2110;i++) {
    const x=-372+noise(i,19)*601, z=-285+noise(i,6)*557;
    const y=rockHeight(x,z);
    const patch=field(x,z,29)*.76 + field(x,z,8)*.24;
    if (y>87 || patch<.47 ||
        Math.hypot(rockHeight(x+1,z)-y,rockHeight(x,z+1)-y)>1.42 ||
        nearest(bridge,x,z).distance<8 || nearest(lowerApproach,x,z).distance<6.1 || nearest(gardenApproach,x,z).distance<5.1 ||
        nearest(crest,x,z,true).distance<7 || nearest(garden,x,z,true).distance<4) continue;
    const size=.58+noise(i,18)**1.6*2.35;
    place(x,z,size,i);
    if (patch>.65) {
      const nx=x+noise(i,23)*4-2, nz=z+noise(i,44)*4-2;
      place(nx,nz,size*.62,i+2000);
    }
  }
  // Thicker growth is confined to the shoulders beside the new stone works.
  for (let i=0;i<97;i++) {
    const x=103+noise(i,48)*62, z=-115+noise(i,54)*141;
    const height=rockHeight(x,z);
    if (height>40 && height<72 && nearest(bridge,x,z).distance>15 &&
        field(x,z,12)>.52 && Math.hypot(rockHeight(x+1,z)-height,rockHeight(x,z+1)-height)<1.30) {
      place(x,z,1.7+noise(i,18)*2.5,i+3500);
    }
  }
  for (const [i,[x,z,size]] of [
    [127,-88,3.7],[145,-77,3.8],[136,-112,3.1],[120,-16,4.2],[154,-21,3.7],
    [111,25,4.3],[88,40,3.8],[105,-138,4.5],[113,-137,3.7],[159,-69,3.8],
    [78,31,4.1],[128,36,3.6],[143,10,3.9],
  ].entries()) {
    place(x,z,size,i+5000);
    place(x+size*.61,z-size*.44,size*.57,i+5100);
  }
  // Chokhelao is a landscaped enclosure. Keep the higher palace courts open.
  for (let i=0;i<105;i++) {
    const x=-221+noise(i,31)*124, z=-119+noise(i,37)*111;
    const verge=nearest(garden,x,z,true);
    if (verge.inside && verge.distance>7 && Math.hypot(x+121,z+50)>21 &&
        nearest(gardenApproach,x,z).distance>7) place(x,z,1.9+noise(i,42)*2.6,i+4000);
  }
  material.plant.side=DoubleSide;
  material.plant.vertexColors=true;
  const bushes=own(new InstancedMesh(own(canopy()),material.plant,plants.length));
  plants.forEach(({matrix,color},i)=>{
    bushes.setMatrixAt(i,matrix);
    bushes.setColorAt(i,color);
  });
  bushes.castShadow=bushes.receiveShadow=true;
  return bushes;
}

export function archCurve(width: number, height: number, segments = 22) {
  const curve = [];
  const w = width/2, spring = height-w*.86, rise = height-spring;
  for (let i=0;i<=segments;i++) {
    const t = i/segments;
    const angle = Math.PI*(1-t);
    const x = Math.cos(angle)*w;
    const tip = (1-Math.abs(t*2-1))*.19;
    curve.push(new Vector2(x,spring + ((1-.19)*Math.sin(angle)+tip)*rise));
  }
  return curve;
}

export function frame(x: number, z: number, angle: number) {
  const c=Math.cos(angle), s=Math.sin(angle);
  return (u: number, y: number, v: number): Point => [x+u*c+v*s,y,z-u*s+v*c];
}

export function placeBox(batch: Masonry, stone: Stone, transform: ReturnType<typeof frame>,
  angle: number, u: number, y: number, v: number, w: number, h: number, d: number) {
  const [x,,z] = transform(u,y,v);
  batch.box(stone,x,y,z,w,h,d,angle);
}

export function arch(batch: Masonry, stone: Stone, transform: ReturnType<typeof frame>,
  width: number, height: number, base: number, thickness: number, front: number, depth: number, segments = 10, lobes = 0, shell = true) {
  const profile = (w: number,h: number) => {
    const curve = archCurve(w,h,segments);
    if (lobes) curve.forEach((vertex,i)=>{
      vertex.y += Math.abs(Math.sin(i/segments*Math.PI*lobes)) * width*.026;
    });
    return [new Vector2(-w/2,0), ...curve, new Vector2(w/2,0)];
  };
  const inside = profile(width,height), outside = profile(width+2*thickness,height+thickness);
  const point = (p: Vector2,z: number) => transform(p.x,p.y+base,z);
  let u=0;
  for (let i=1;i<inside.length;i++) {
    const a=inside[i-1], b=inside[i], c=outside[i], d=outside[i-1];
    const span=a.distanceTo(b);
    const flatUV=[b,a,d,c].flatMap((p)=>[p.x/4,(p.y+base)/4]);
    batch.face(stone,[point(b,front),point(a,front),point(d,front),point(c,front)],0,0,false,flatUV);
    if (shell) {
      batch.face(stone,[point(a,front-depth),point(b,front-depth),point(c,front-depth),point(d,front-depth)],
        0,0,false,[a,b,c,d].flatMap((p)=>[p.x/4,(p.y+base)/4]));
      batch.face(stone,[point(d,front-depth),point(c,front-depth),point(c,front),point(d,front)],u,span);
    }
    const soffitUV=[u/4,front/4,(u+span)/4,front/4,(u+span)/4,(front-depth)/4,u/4,(front-depth)/4];
    batch.face(stone,[point(a,front),point(b,front),point(b,front-depth),point(a,front-depth)],0,0,false,soffitUV);
    u+=span;
  }
}

export function opening(batch: Masonry, transform: ReturnType<typeof frame>, base: number,
  width: number, height: number, front: number) {
  const curve = archCurve(width,height,14);
  for (let i=1;i<curve.length;i++) {
    const a=curve[i-1], b=curve[i];
    batch.face('recess',[transform(a.x,base,front),transform(b.x,base,front),
      transform(b.x,b.y+base,front),transform(a.x,a.y+base,front)],0,width);
  }
}

export function pointAbove(a: Point, y: number): Point {
  return [a[0],y,a[2]];
}

