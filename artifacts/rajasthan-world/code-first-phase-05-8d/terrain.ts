import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import DEM from './assets/amber-relief.json';
import outlines from './assets/osm-outlines.json';
import site from './site.json';

const clamp = T.MathUtils.clamp;
const strata = new T.Color(0x98795c), dry = new T.Color(0xa59471), low = new T.Color(0x586141);
const clay = new T.Color(0xb9ab99);
type Pair = readonly number[];
type Point = readonly number[];
const mix = T.MathUtils.lerp;
const smooth = (x:number) => { const v=clamp(x,0,1); return v*v*(3-2*v); };
export const xyz = ([x,n,h]: readonly [number,number,number]) => new T.Vector3(x,h,-n);

function random(x:number,y:number) {
  const value = Math.sin(x*451.147+y*85.094)*3681.877;
  return value-Math.floor(value);
}
function noise(x:number,y:number,scale:number) {
  x/=scale; y/=scale;
  const i=Math.floor(x), j=Math.floor(y), a=smooth(x-i), b=smooth(y-j);
  return mix(mix(random(i,j),random(i+1,j),a),mix(random(i,j+1),random(i+1,j+1),a),b);
}
export function distance(x:number,y:number,a:Point,b:Point) {
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy || 1),0,1);
  return [Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy),t] as const;
}
function inside(x:number,y:number,polygon:Pair[]) {
  let odd=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[i],b=polygon[j];
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) odd=!odd;
  }
  return odd;
}
function edge(x:number,y:number,points:Pair[]) {
  return Math.min(...points.map((a,i)=>distance(x,y,a,points[(i+1)%points.length])[0]));
}

type RouteSample = { distance:number; h:number; width:number };
function closestRoute(x:number,n:number):RouteSample {
  let best={distance:Infinity,h:0,width:0};
  for(const {points,width} of Object.values(site.routes)){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i], [d,t]=distance(x,n,a,b);
      if(d<best.distance) best={distance:d,h:mix(a[2],b[2],t),width};
    }
  }
  return best;
}

function dem(x:number,y:number) {
  const [x0,y0]=DEM.origin;
  const u=clamp((x-x0)/DEM.step,0,DEM.columns-1.001),v=clamp((y-y0)/DEM.step,0,DEM.rows-1.001);
  const i=Math.floor(u),j=Math.floor(v),p=j*DEM.columns+i;
  const a=DEM.values[p],b=DEM.values[p+1],c=DEM.values[p+DEM.columns],d=DEM.values[p+DEM.columns+1];
  return mix(mix(a,b,u-i),mix(c,d,u-i),v-j)-site.lakeDatum;
}

function exposedRock(x:number,n:number) {
  const gullies=noise(x+n*.57,n-x*.37,35);
  const beds=.49+.51*Math.sin(n*.135+x*.097+noise(x,n,31)*4.2);
  const outcrop=(1-smooth((Math.abs(n-7)-138)/65))*smooth((x-36)/24)*(1-smooth((x-117)/63));
  return outcrop*smooth((gullies-.20)*2.4)*smooth((beds-.39)*2.4);
}
function height(x:number,n:number) {
  const fracture=noise(x+n*.15,n-x*.43,7.5)-.5;
  const formation=exposedRock(x,n);
  let h=dem(x,n)+(noise(x+n*.19,n-x*.12,12)-.5)*1.55+(noise(x,n,4.8)-.5)*.32;
  h+=formation*(2.45+fracture*2.65) + (noise(x+n*.34,n,23)-.5)*.72;
  for(const court of site.courts) {
    if(x<-72||x>62||n< -156||n>180) continue;
    const d=edge(x,n,court.points);
    const on=inside(x,n,court.points);
    if(on) h=Math.min(h,court.floor-.46);
    else if(d<7.0) h=mix(Math.min(h,court.floor-.65),h,smooth(d/7));
  }
  if(x>-123&&x<196&&n>-90&&n<170){
    const course=closestRoute(x,n);
    if(course.distance<course.width+9)
      h=mix(course.h-.45,h,smooth((course.distance-course.width*.47)/9));
  }
  if(x>142){
    const shore=edge(x,n,outlines.lake);
    if(inside(x,n,outlines.lake)) h=mix(-.18,-3.8,smooth(shore/16));
    else if(shore<14) h=mix(-.12,h,smooth(shore/14));
  }
  return h;
}

const compass = new T.Color();
const matrix = new T.Matrix4(), quaternion = new T.Quaternion();
const up = new T.Vector3(0,1,0);

function vegetation() {
  const foliage = new T.IcosahedronGeometry(1,1);
  const positions = foliage.getAttribute('position');
  for(let i=0;i<positions.count;i++){
    const a=positions.getX(i),b=positions.getY(i),c=positions.getZ(i);
    const jagged=.87+.23*random(Math.round(a*1000)+Math.round(c*1000)*3,Math.round(b*1000));
    positions.setXYZ(i,a*jagged,b*jagged,c*jagged);
  }
  foliage.computeVertexNormals();
  const material = new T.MeshStandardMaterial({color:0xffffff,roughness:1});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vCrown;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nvCrown = position;');
    shader.fragmentShader='varying vec3 vCrown;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n'+
      'float leaves=sin(vCrown.x*41.7+sin(vCrown.z*23.3))*sin(vCrown.y*35.1-vCrown.z*39.7);'+
      'diffuseColor.rgb *= 0.90 + 0.22*leaves + 0.12*max(0.0,vCrown.y);'+
      'if(leaves < -0.56 && vCrown.y < 0.44) discard;');
  };
  const mesh = new T.InstancedMesh(foliage,material,4500);
  const trunkMat=new T.MeshStandardMaterial({color:0x64513a,roughness:1});
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.11,.17,1,6),trunkMat,20);
  mesh.name='ridge scrub and court trees';
  let used=0,trunkCount=0;
  const clusters=[[-135,136,63],[-79,-109,70],[91,-85,32],[100,12,39],[72,125,42],
                  [109,-170,44],[-125,16,65],[136,52,29],[-196,-147,75],[57,-206,43],[-173,76,58],[-77,-203,53],[-291,-68,112],[-251,87,70],[-180,269,83]];
  function bush(x:number,n:number,h:number,r:number,p:number,mature=false) {
    const colors=[0x35452c,0x4b6035,0x687447,0x3e5332,0x586742];
    if(mature){
      quaternion.setFromAxisAngle(up,p);
      matrix.compose(new T.Vector3(x,h+r*.63,-n),quaternion,new T.Vector3(r*.69,r*1.27,r*.69));
      trunks.setMatrixAt(trunkCount++,matrix);
    }
    for(let k=0;k<8;k++){
      const turn=p*7.8+k*2.39;
      const size=r*(.24+.24*random(x+k,n-k))*(mature?1.24:1);
      const belt=mature ? .67+.15*Math.sin(k) : .54+.18*Math.sin(k);
      const crownHeight=mature ? r*(1.13+.35*random(n,k)) : r*(.22+.37*random(n,k));
      quaternion.setFromAxisAngle(up,turn);
      matrix.compose(new T.Vector3(x+Math.cos(turn)*r*belt,h+crownHeight,-n+Math.sin(turn)*r*belt),
        quaternion,new T.Vector3(size,size*(.85+.32*p),size*(.93+.33*random(n,k+3))));
      mesh.setMatrixAt(used,matrix);
      mesh.setColorAt(used++,compass.setHex(colors[(k+Math.floor(p*9))%colors.length]));
    }
  }
  for(let g=0;g<clusters.length;g++){
    const [xx,nn,extent]=clusters[g];
    for(let i=0;i<64;i++){
      const theta=random(g,i)*Math.PI*2,d=Math.sqrt(random(i,g+70))*extent;
      const x=xx+Math.cos(theta)*d,n=nn+Math.sin(theta)*d;
      if(site.courts.some(c=>inside(x,n,c.points)||edge(x,n,c.points)<4) || inside(x,n,outlines.lake)) continue;
      if(closestRoute(x,n).distance<5.5) continue;
      const h=height(x,n),slope=Math.abs(height(x+3,n)-h)+Math.abs(height(x,n+3)-h);
      if(h<2.0||slope>5.4||noise(x,n,12)<.28) continue;
      const p=random(i,g+7);
      if(used+8>=4400) break;
      bush(x,n,h,.69+2.26*p,p);
    }
  }
  for(const [x,n,r] of [[-12,131,3.1],[6,112,3.25],[-16,76,2.8],[18,139,2.95],[-32,-33,2.08],[246,15,2.65]]) {
    const courtyard=n>63 ? 45 : n>0 ? 3.67 : 59;
    const h=x>200 ? 3.65 : courtyard;
    bush(x,n,h,r,.43,true);
  }
  mesh.count=used;
  mesh.computeBoundingSphere();
  mesh.receiveShadow=true;
  trunks.count=trunkCount;
  trunks.computeBoundingSphere();
  trunks.receiveShadow=true;
  const plants=new T.Group();
  plants.add(mesh,trunks);
  return plants;
}

export function environment(photo:boolean, rock: {map:T.Texture;normal:T.Texture;arm:T.Texture}|null) {
  const group=new T.Group();
  group.name='Maota and Aravalli terrain';
  const verts:number[] = [], uv:number[] = [], colors:number[] = [], indices:number[] = [], rockBlend:number[]=[];
  const [minX,minN]=DEM.origin, density=2.5;
  const cols=(DEM.columns-1)*2+1,rows=(DEM.rows-1)*2+1;
  const shade=new T.Color();
  for(let j=0;j<rows;j++){
    for(let i=0;i<cols;i++){
      const x=minX+i*density,n=minN+j*density,h=height(x,n);
      verts.push(x,h,-n);
      uv.push(x/8,n/8);
      const grad=Math.abs(height(x+2.5,n)-h)+Math.abs(height(x,n+2.5)-h);
      const vein=exposedRock(x,n);
      const greenery=smooth((noise(x*.83+n*.18,n,22)-.27)*2.2)*(1-smooth(grad/4.7))*(1-vein*.92);
      rockBlend.push(Math.max(vein,smooth((grad-.95)/4.0)));
      shade.copy(clay);
      if(photo){
        shade.copy(dry).lerp(strata,Math.max(vein,smooth(grad/4.0))).lerp(low,greenery*.91);
        shade.multiplyScalar(.70+noise(x+n*.2,n,11)*.43);
      }
      colors.push(shade.r,shade.g,shade.b);
      if(j<rows-1&&i<cols-1){
        const p=j*cols+i;
        indices.push(p,p+1,p+cols,p+1,p+cols+1,p+cols);
      }
    }
  }
  const geometry=new T.BufferGeometry().setIndex(indices);
  geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('rockBlend',new T.Float32BufferAttribute(rockBlend,1));
  geometry.computeVertexNormals();
  // Keep the terrain's geologic colour visible. Rock scan supplies surface relief.
  const hills=new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.94,map:rock?.map??null,normalMap:rock?.normal??null,
    roughnessMap:rock?.arm??null,aoMap:rock?.arm??null,aoMapIntensity:.34,normalScale:new T.Vector2(.62,.62),
  }));
  if(rock) hills.material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float rockBlend; varying float vRock;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvRock = rockBlend;');
    shader.fragmentShader='varying float vRock;\n'+shader.fragmentShader.replace('#include <map_fragment>',
      'vec3 rockRGB = texture2D(map,vMapUv).rgb; float rockGrain = dot(rockRGB,vec3(.22,.70,.08));'+
      'diffuseColor.rgb *= mix(0.90 + 0.17*rockGrain,0.56 + 0.84*rockGrain,vRock);');
  };
  hills.name='resampled relief';
  hills.receiveShadow=true;
  group.add(hills);
  const contour=outlines.lake.map(([x,n])=>new T.Vector2(x,n));
  const island=outlines.island.map(([x,n])=>new T.Vector2(x,n));
  const waterShape=new T.Shape(contour);
  waterShape.holes.push(new T.Path(island));
  const waterGeo=new T.ShapeGeometry(waterShape);
  const reflectorShader=(Reflector as typeof Reflector & {ReflectorShader:{vertexShader:string;fragmentShader:string;uniforms:object}}).ReflectorShader;
  const shader = {...reflectorShader,
    vertexShader:'varying vec2 vWater;\n'+reflectorShader.vertexShader.replace(
      'void main() {','void main() { vWater = position.xy;'),
    fragmentShader:'varying vec2 vWater;\n'+reflectorShader.fragmentShader.replace(
      'vec4 base = texture2DProj( tDiffuse, vUv );',
      'vec4 ripple = vUv; ripple.xy += vec2(sin(vWater.y*1.28+vWater.x*.33),sin(vWater.x*.49+vWater.y*2.17))*.0013*ripple.w;'+
      'vec4 base = texture2DProj(tDiffuse,ripple);').replace(
      'blendOverlay( base.rgb, color )','mix(color,base.rgb,0.23) * (0.98+0.028*sin(vWater.y*3.42+sin(vWater.x*.60))*(1.0-smoothstep(0.22,1.15,fwidth(vWater.y))))'),
  };
  const water=photo
    ? new Reflector(waterGeo,{shader,color:0x66715d,textureWidth:640,textureHeight:480,clipBias:.0015,multisample:0})
    : new T.Mesh(waterGeo,new T.MeshStandardMaterial({color:0xa79f93,roughness:.32}));
  water.position.y=.04;
  water.rotation.x=-Math.PI/2;
  water.name='Maota surface';
  group.add(water);
  if(photo) group.add(vegetation());
  return {group,terrainTriangles:indices.length/3,height,water};
}
