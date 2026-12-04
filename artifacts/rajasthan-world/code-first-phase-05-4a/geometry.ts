import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry,
  InstancedMesh, Matrix4, Mesh, Object3D, PlaneGeometry, Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Materials, Resource } from './materials';
import { field, noise, rockHeight } from './site';

export type Stone = 'defense' | 'palace' | 'trim' | 'pavement' | 'recess' | 'pale' | 'carving' | 'tile';
export type Point = readonly [number, number, number];

export class Masonry {
  private parts = new Map<Stone, BufferGeometry[]>();

  add(stone: Stone, geometry: BufferGeometry) {
    const existing = this.parts.get(stone);
    if (existing) existing.push(geometry);
    else this.parts.set(stone, [geometry]);
  }

  face(stone: Stone, points: [Point, Point, Point, Point], u: number, span: number, top = false) {
    const vertices = points.flatMap((point) => [...point]);
    const uv = top ? points.flatMap(([x,,z]) => [x / 4,z / 4])
      : [u / 4, points[0][1] / 4, (u+span) / 4, points[1][1] / 4,
        (u+span) / 4, points[2][1] / 4, u / 4, points[3][1] / 4];
    const geometry = new BufferGeometry();
    geometry.setIndex([0,1,2,0,2,3]);
    geometry.setAttribute('position', new Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv', new Float32BufferAttribute(uv,2));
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
      if (i < (sides+1)*2) uv.setXY(i,uv.getX(i)*radius*2*Math.PI/4,(pos.getY(i)+(bottom+top)/2)/4);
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
  const columns=213, rows=214, step=3.35;
  const sand = new Color(0x9a8a6e), cliff = new Color(0xad9a8e), dark = new Color(0x65584f);
  const lichen = new Color(0x71684a);
  const colour = new Color();
  for (let j=0;j<rows;j++) {
    for (let i=0;i<columns;i++) {
      const x = -451+i*step + (noise(i,j)-.5)*step*.70;
      const z = -346+j*step + (noise(j,i+4)-.5)*step*.70;
      const y = rockHeight(x,z);
      position.push(x,y,z);
      const slope = Math.hypot(rockHeight(x+1.7,z)-y,rockHeight(x,z+1.7)-y);
      const seam = Math.min(1, field(x,z,11)*.59 + field(x+35,z-40,3)*.41);
      const biome = field(x,z,22)*.63+field(x,z,6)*.37;
      const mineral=Math.min(1,(slope*.31 + y*.010)*(1.25-seam*.43));
      colour.copy(sand).lerp(cliff,mineral).lerp(dark,seam*seam*.9);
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
  mesh.receiveShadow = true;
  const horizon = own(new PlaneGeometry(3600,3600));
  horizon.rotateX(-Math.PI/2).translate(-30,-.6,0);
  const horizonUV = horizon.attributes.uv;
  for (let i=0;i<horizonUV.count;i++) horizonUV.setXY(i,horizonUV.getX(i)*120,horizonUV.getY(i)*120);
  horizon.setAttribute('color',new Float32BufferAttribute(Array.from({length:4},()=>sand.toArray()).flat(),3));
  const plains = new Mesh(horizon,material.terrain);
  return [plains,mesh];
}


// Each visible ledge is sunk into the continuous heightfield and follows a mapped cliff sector.
export function outcrops(material: Materials, own: <T extends Resource>(item: T) => T) {
  const sectors = [
    [94,-139,23,7,5,-.26], [87,-121,17,7,3,.22], [91,-94,19,7,5,.28], [92,-72,22,9,7,-.19],
    [80,-44,22,6,6,-.13], [75,-10,32,11,7,.33], [68,18,24,8,6,.53], [66,42,21,9,7,.81],
    [38,76,27,12,6,1.12], [13,100,29,11,7,1.03], [-17,119,31,10,6,1.14],
    [-55,145,26,8,6,1.21], [-92,172,30,11,7,1.28], [-141,177,21,9,6,1.51],
    [-180,175,24,9,6,1.55], [-218,157,15,9,5,.43], [-178,102,25,9,5,.70],
    [-129,73,22,7,6,.57], [-104,56,21,9,5,.46], [-72,25,19,7,6,.43],
    [-54,-4,26,8,7,.36], [-48,-39,16,9,6,.18], [-30,-77,20,8,6,.32],
  ];
  const position: number[] = [], color: number[] = [], uv: number[] = [];
  for (const [k,[x,z,length,width,height,angle]] of sectors.entries()) {
    const local=frame(x,z,angle);
    for (let j=0;j<3;j++) {
      const section = length*(.24 + noise(k,41+j)*.095);
      const along = (j-1)*length*.32 + (noise(k,j)-.5)*width;
      const offset = (noise(k,j+12)-.5)*width*.46;
      const profile = [[-.52,-.32],[-.23,-.58],[.40,-.42],[.52,-.04],[.33,.44],[-.26,.48]];
      const top: Point[] = [], footing: Point[] = [];
      const baseTone = new Color(j%2 ? 0x917b6c : 0xa6927f);
      for (const [i,[dx,dz]] of profile.entries()) {
        const [px,,pz]=local(along+dx*section,0,offset+dz*width);
        const y = rockHeight(px,pz);
        const terrace = height*(.22+noise(i+k,j)*.72);
        top.push([px,y+terrace,pz]);
        const [bx,,bz]=local(along+dx*section*1.31,0,offset+dz*width*1.44);
        footing.push([bx,rockHeight(bx,bz)-1.3,bz]);
      }
      const [cx,,cz]=local(along,0,offset);
      const center: Point = [cx,rockHeight(cx,cz)+height*.50,cz];
      const emit=(points: Point[],value: number) => {
        const pigment=baseTone.clone().multiplyScalar(value);
        for (const point of points) {
          position.push(...point);
          color.push(pigment.r,pigment.g,pigment.b);
          uv.push(point[0]/6,point[2]/6);
        }
      };
      for (let i=0;i<top.length;i++) {
        const n=(i+1)%top.length;
        emit([center,top[n],top[i]],1.08);
        const shade=.69+noise(k*5+i,j+6)*.38;
        emit([top[i],top[n],footing[i]],shade);
        emit([footing[i],top[n],footing[n]],shade*.95);
      }
    }
  }
  const geometry=own(new BufferGeometry());
  geometry.setAttribute('position',new Float32BufferAttribute(position,3));
  geometry.setAttribute('color',new Float32BufferAttribute(color,3));
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const stone=new Mesh(geometry,material.terrain);
  stone.castShadow=stone.receiveShadow=true;
  return stone;
}

export function scrub(material: Materials, own: <T extends Resource>(item: T) => T) {
  const plants: { matrix: Matrix4; color: Color }[] = [];
  const dummy = new Object3D();
  const colours = [0x42442b,0x4e4d2e,0x5c593b,0x6b6341,0x78714b].map((c) => new Color(c));
  for (let i=0;i<5000;i++) {
    const x = -388 + noise(i,19)*603, z = -288 + noise(i,6)*567;
    const height = rockHeight(x,z);
    const patch = field(x,z,24)*.72 + field(x,z,7)*.28;
    if (height > 87 || patch < .53 ||
        Math.hypot(rockHeight(x+1,z)-height,rockHeight(x,z+1)-height) > 1.2) continue;
    const size = .38 + noise(i,18)**2 * 3.2;
    for (let j=0;j<3;j++) {
      const offset = size*.86*j;
      const angle = noise(i,j)*Math.PI*2;
      const bx=x+Math.cos(angle)*offset, bz=z+Math.sin(angle)*offset;
      dummy.position.set(bx,rockHeight(bx,bz) + size*.38,bz);
      dummy.rotation.set(.19,angle,.13);
      dummy.scale.set(size*(.75+noise(j,i)*.63),size*(.41+noise(i,j+7)*.39),size);
      dummy.updateMatrix();
      plants.push({matrix: dummy.matrix.clone(), color: colours[Math.floor(noise(i,j+81)*colours.length)]});
    }
  }
  const bushes = own(new InstancedMesh(own(new IcosahedronGeometry(1,1)),material.plant,plants.length));
  plants.forEach(({ matrix, color },i) => {
    bushes.setMatrixAt(i,matrix);
    bushes.setColorAt(i,color);
  });
  bushes.castShadow = bushes.receiveShadow = true;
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
  width: number, height: number, base: number, thickness: number, front: number, depth: number, segments = 10) {
  const inside = [new Vector2(-width/2,0), ...archCurve(width,height,segments), new Vector2(width/2,0)];
  const outside = [new Vector2(-width/2-thickness,0), ...archCurve(width+2*thickness,height+thickness,segments),
    new Vector2(width/2+thickness,0)];
  const point = (p: Vector2,z: number) => transform(p.x,p.y+base,z);
  for (let i=1;i<inside.length;i++) {
    const a=inside[i-1], b=inside[i], c=outside[i], d=outside[i-1];
    const u = (a.x+a.y)*.7;
    const span = new Vector2().subVectors(b,a).length();
    batch.face(stone,[point(b,front),point(a,front),point(d,front),point(c,front)],u,span);
    batch.face(stone,[point(a,front-depth),point(b,front-depth),point(c,front-depth),point(d,front-depth)],u,span);
    batch.face(stone,[point(a,front),point(b,front),point(b,front-depth),point(a,front-depth)],u,span);
    batch.face(stone,[point(d,front-depth),point(c,front-depth),point(c,front),point(d,front)],u,span);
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

