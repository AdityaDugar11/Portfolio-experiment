import { MathUtils } from 'three';
import registry from '../code-first-phase-05-1/foundation/data/anchors.json';

export const amber=registry.chapters.find(row=>row.chapter===4&&row.fort==='Amber Fort')!;
export type Pt=[number,number];
export const courts=[
  {name:'Jaleb Chowk',x:-1,z:-103,w:105,d:84,y:49},
  {name:'Diwan-i-Aam',x:0,z:-22,w:102,d:74,y:56.8},
  {name:'Private audience court',x:-1,z:53,w:102,d:74,y:62.2},
  {name:'Man Singh Mahal and Zenana',x:-5,z:119,w:94,d:59,y:69.2},
];
export const road=[
  [223,-155,6.6],[188,-141,9.3],[167,-124,12.8],[154,-144,16.8],[138,-171,24],
  [104,-180,30.4],[90,-143,37],[102,-120,42],[91,-105,45.5],[63,-105,48.4],[49,-105,49.04],
];
export const westRoad=[[-137,-139,33],[-110,-139,37],[-84,-131,43],[-70,-107,47.7],[-48,-107,49.04]];
export const ridgeWall:Pt[]=[[-52,141],[-76,151],[-99,134],[-132,154],[-162,199],[-206,227],[-242,230],[-274,192],[-299,170],[-312,115],[-333,80]];
export const lakeWall:Pt[]=[[54,143],[77,150],[104,125],[112,91],[127,67],[129,37],[146,11],[147,-29],[145,-54]];
export const northWall:Pt[]=[[-49,-142],[-73,-145],[-104,-162],[-123,-202],[-162,-221],[-191,-209],[-229,-235]];
export const shoreline:Pt[]=[[136,138],[157,104],[173,70],[181,36],[186,-7],[177,-53],[170,-78],
  [181,-110],[210,-112],[251,-101],[278,-79],[296,-38],[307,3],[293,49],[278,88],
  [245,111],[191,133],[157,147]];

const smooth=(t:number)=>MathUtils.smoothstep(t,0,1);
const bell=(x:number,z:number,cx:number,cz:number,rx:number,rz:number)=>
  Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
function hash(x:number,z:number){
  const n=Math.sin(x*127.1+z*311.7)*43758.5453;
  return n-Math.floor(n);
}
export function noise(x:number,z:number,period:number){
  const a=Math.floor(x/period),b=Math.floor(z/period),u=smooth(x/period-a),v=smooth(z/period-b);
  return MathUtils.lerp(MathUtils.lerp(hash(a,b),hash(a+1,b),u),MathUtils.lerp(hash(a,b+1),hash(a+1,b+1),u),v);
}
export function nearest(x:number,z:number,points:number[][]){
  let distance=Infinity,y=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],u=b[0]-a[0],v=b[1]-a[1];
    const t=MathUtils.clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v),0,1);
    const span=Math.hypot(x-a[0]-t*u,z-a[1]-t*v);
    if(span<distance){distance=span;y=MathUtils.lerp(a[2]??0,b[2]??0,t);}
  }
  return {distance,y};
}
export function lake(x:number,z:number){
  let inside=false;
  for(let i=0,j=shoreline.length-1;i<shoreline.length;j=i++){
    const [a,b]=shoreline[i],[c,d]=shoreline[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}
const lakeEdge=[...shoreline,shoreline[0]];

export function height(x:number,z:number){
  let y=6+48*bell(x,z,-14,40,139,233)+59*bell(x,z,-262,166,134,246)
    +49*bell(x,z,-299,-230,165,131)+33*bell(x,z,81,407,175,121)
    +32*bell(x,z,505,-255,157,180)+25*bell(x,z,401,268,83,158);
  const coarse=noise(x,z,31),bed=noise(x-z*.33,z+x*.27,13);
  const face=bell(x,z,78,6,57,213);
  const seam=Math.sin(x*.31+z*.135+coarse*7+bed*.88);
  y+=(coarse-.45)*8+(bed-.5)*(2+4*coarse+face*5)+seam*(.45+bed*.64+face*1.30);
  y+=17*bell(x,z,-467,449,146,89)+14*bell(x,z,-671,-441,134,124)
    +13*bell(x,z,98,-655,174,107);
  for(const p of courts){
    const distance=Math.hypot(Math.max(0,Math.abs(x-p.x)-p.w*.5+1),Math.max(0,Math.abs(z-p.z)-p.d*.5+1));
    y=MathUtils.lerp(y,p.y-1.65,1-smooth(distance/(x>p.x?29:22)));
  }
  for(const path of [road,westRoad]){
    const sample=nearest(x,z,path);
    y=MathUtils.lerp(y,sample.y-.46,1-smooth((sample.distance-3.6)/13));
  }
  if(x>116&&x<329&&z>-136&&z<171){
    const edge=nearest(x,z,lakeEdge).distance;
    if(lake(x,z))y=1-smooth(edge/17)*3;
    else y=MathUtils.lerp(2.6,y,smooth((edge-1)/13));
  }
  return y;
}
