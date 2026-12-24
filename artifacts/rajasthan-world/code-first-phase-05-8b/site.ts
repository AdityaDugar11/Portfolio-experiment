import { MathUtils } from 'three';
import registry from '../code-first-phase-05-1/foundation/data/anchors.json';

export const amber=registry.chapters.find(row=>row.chapter===4&&row.fort==='Amber Fort')!;
export type Pt=[number,number];
export const courts=[
  {name:'Jaleb Chowk',x:-1,z:-103,w:112,d:86,y:49},
  {name:'Diwan-i-Aam',x:2,z:-23,w:106,d:74,y:61.5},
  {name:'Private audience court',x:0,z:56,w:104,d:82,y:69},
  {name:'Man Singh Mahal and Zenana',x:-3,z:122,w:100,d:58,y:77},
];
export const road=[
  [223,-155,6.6],[187,-140,9.8],[165,-127,14.4],[148,-143,20.6],
  [127,-163,28.2],[101,-164,33.8],[89,-142,38.4],[98,-125,42.3],[95,-105,44.3],[63,-105,49.04],[47,-105,49.04],
];
export const westRoad=[[-137,-139,33],[-110,-139,37],[-84,-130,43],[-69,-107,47.7],[-49,-107,49.04]];
export const steps={
  singh:[[-10,-85,49.08],[-10,-60,61.54],[-10,-49,61.54]],
  ganesh:[[3,-11,61.54],[3,15,69.04],[3,23,69.04]],
  zenana:[[-13,80,69.04],[-13,93,76.97],[-13,103,77.04]],
};
export const sockets={
  westPalace:{point:[-52,145] as Pt, deck:81.1,kind:'palace return'},
  ridgeEast:{point:[-106,153] as Pt,kind:'bastion'},
  ridgeWest:{point:[-206,226] as Pt,kind:'bastion'},
  ridgeTerminus:{point:[-295,181] as Pt,kind:'roofed watchtower'},
  northPalace:{point:[-55,-144] as Pt,deck:53.8,kind:'palace return'},
  northRidge:{point:[-133,-190] as Pt,kind:'bastion'},
  northTerminus:{point:[-221,-210] as Pt,kind:'roofed watchtower'},
  eastPalace:{point:[54,141] as Pt,deck:80.2,kind:'palace return'},
  lakeTurn:{point:[97,110] as Pt,kind:'bastion'},
  lakeSaddle:{point:[128,23] as Pt,kind:'bastion'},
  roadSouth:{point:[95,-99.5] as Pt,deck:45.5,kind:'approach parapet'},
  roadNorth:{point:[95,-110.5] as Pt,deck:45.5,kind:'approach parapet'},
  northEast:{point:[52,-142] as Pt,deck:54.5,kind:'palace return'},
};
export type SocketId=keyof typeof sockets;
export const curtains:{from:SocketId;to:SocketId;via:Pt[]}[]=[
  {from:'westPalace',to:'ridgeEast',via:[[-74,153],[-88,148]]},
  {from:'ridgeEast',to:'ridgeWest',via:[[-135,173],[-158,203],[-183,222]]},
  {from:'ridgeWest',to:'ridgeTerminus',via:[[-235,224],[-264,210],[-279,190]]},
  {from:'northPalace',to:'northRidge',via:[[-80,-150],[-95,-163],[-120,-169]]},
  {from:'northRidge',to:'northTerminus',via:[[-166,-202],[-192,-208]]},
  {from:'eastPalace',to:'lakeTurn',via:[[68,147],[79,138],[87,123]]},
  {from:'lakeTurn',to:'lakeSaddle',via:[[103,84],[115,72],[121,56],[120,35]]},
  {from:'lakeSaddle',to:'roadSouth',via:[[130,-13],[130,-37],[119,-63],[109,-80]]},
  {from:'roadNorth',to:'northEast',via:[[104,-118],[89,-126],[71,-137]]},
];
export const wallPaths=curtains.map(c=>[sockets[c.from].point,...c.via,sockets[c.to].point]);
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

// Transects describe the high edge of the eroded ridge and the foot of its east-facing rock bench.
const rockSections=[
  [-200,28,88,32],[-152,43,103,39],[-98,49,116,39],[-45,54,132,50],
  [0,49,143,58],[52,51,146,64],[104,46,136,66],[148,40,124,62],[200,22,111,44],[252,15,121,30],
];
function rockSection(z:number){
  const index=Math.min(rockSections.length-2,Math.max(0,rockSections.findIndex(row=>row[0]>z)-1));
  const start=z>=252?rockSections.at(-2)!:rockSections[index];
  const end=z>=252?rockSections.at(-1)!:rockSections[index+1];
  const t=MathUtils.clamp((z-start[0])/(end[0]-start[0]),0,1);
  return [1,2,3].map(i=>MathUtils.lerp(start[i],end[i],t));
}
const bedding=[
  [[72,-80],[100,-55],[130,-27]], [[64,-36],[90,-15],[132,24]],
  [[67,12],[93,35],[126,60]], [[64,61],[87,85],[110,112]], [[67,102],[88,124],[103,143]],
];
export function foldedStone(x:number,z:number){
  if(x<62||x>144||z<-88||z>151)return 0;
  let rock=0;
  for(let i=0;i<bedding.length;i++){
    const [a,b,c]=bedding[i];
    const details=nearest(x,z,[a,b,c]);
    const taper=smooth(Math.hypot(x-a[0],z-a[1])/11)*smooth(Math.hypot(x-c[0],z-c[1])/14);
    rock=Math.max(rock,(1-smooth(details.distance/(3.1+(i%3)*.61)))*taper);
  }
  return rock*(.52+noise(x-z*.20,z+x*.17,8.6)*.47);
}
export function geology(x:number,z:number){
  const [edge,foot]=rockSection(z),span=foot-edge;
  const eroded=(x-edge+Math.sin(z*.097)*2.9+(noise(z,x,31)-.5)*7)/span;
  return smooth((eroded+.06)*7)*(1-smooth((eroded-.84)*5))*(1-smooth((Math.abs(z)-152)/96));
}
export function height(x:number,z:number){
  const coarse=noise(x,z,37),drain=noise(x-z*.49,z+x*.18,25);
  let y=5+45*bell(x,z,-35,27,172,242)+72*bell(x,z,-258,157,146,246)
    +65*bell(x,z,-300,-225,151,151)+42*bell(x,z,81,407,170,137)
    +34*bell(x,z,503,-257,151,158)+34*bell(x,z,395,260,83,167)
    +18*bell(x,z,-492,453,152,92)+23*bell(x,z,-645,-458,180,119);
  y+=(coarse-.46)*9+(drain-.53)*5;
  if(x>20&&x<169&&z>-235&&z<248){
    const [edge,foot,ridge]=rockSection(z);
    const fault=Math.sin(z*.080)*3.3+(noise(x*.2,z,36)-.5)*9;
    const u=MathUtils.clamp((x-edge+fault)/(foot-edge),0,1);
    const bench=MathUtils.lerp(ridge,10,Math.min(1,Math.pow(u,.69)));
    const exposed=geology(x,z);
    // Discontinuous strata run obliquely. The large erosion channels interrupt their crest.
    const cross=x+z*.34+(noise(z,x*.57,27)-.5)*23;
    const rib=Math.tanh(Math.sin(cross*.29+drain*3)*1.9);
    const faceDetail=noise(x+z*.65,z-x*.14,5.7)-.42;
    const gully=Math.max(0,.53-noise(z,x*.37,30));
    const shelf=noise(z,x*.51,36)*.78+.22;
    y=MathUtils.lerp(y,bench+rib*(.41+1.47*shelf)+faceDetail*(2.3+exposed*2.5)-gully*15,exposed*.84);
    y+=foldedStone(x,z)*3.6;
  }
  for(const p of courts){
    const distance=Math.hypot(Math.max(0,Math.abs(x-p.x)-p.w*.5+2),Math.max(0,Math.abs(z-p.z)-p.d*.5+2));
    y=MathUtils.lerp(y,p.y-2.4,1-smooth(distance/(x>p.x?11:23)));
  }
  for(const path of [road,westRoad,...Object.values(steps)]){
    const sample=nearest(x,z,path);
    if(sample.distance<13)y=MathUtils.lerp(y,sample.y-.62,1-smooth((sample.distance-3.7)/9));
  }
  if(x>116&&x<331&&z>-136&&z<173){
    const edge=nearest(x,z,lakeEdge).distance;
    if(lake(x,z))y=2.35-smooth(edge/14)*4.4;
    else y=MathUtils.lerp(2.7,y,smooth((edge-1)/17));
  }
  return y;
}
