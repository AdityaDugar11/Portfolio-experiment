import anchors from '../code-first-phase-05-1/foundation/data/anchors.json';

export type Point = readonly [x: number, z: number];
export const anchor = anchors.chapters.find(({ chapter }) => chapter === 3)!;

const metresPerPixel = 500 / 149;
const map = ([x, z]: Point): Point => [(x - 224) * metresPerPixel, (z - 596) * metresPerPixel];
const trace = (points: Point[]) => points.map(map);

export const ram: Point = [158, 188];
export const hanuman: Point = [119, 233];
export const vedi: Point = [250, 176];
export const neelkanth: Point = [319, 137];
export const vijay: Point = [489, 354];
export const gateFloor = 85;

// The continuous F1 line on nomination PDF p. 127, transcribed from its scale bar.
// The south edge is split at the modeled gateway openings.
const south = trace([[280,653],[289,659],[303,660],[313,671],[332,675],[350,685],[360,691]]);
export const westWall: Point[] = [
  [ram[0]-17,ram[1]],[125,184],[110,171],[83,172],[67,157],[46,152],[33,131],
  [15,121],[-4,125],[-14,107],[-32,97],[-55,95],[-68,77],[-91,75],[-113,60],
  ...trace([[184,600],[188,580],[205,566],[212,551],[210,534],[194,527],[196,511]]),
];
export const eastWall: Point[] = [[ram[0]+17,ram[1]],[188,189],[196,205],[215,204], ...south,
  [vijay[0]-7,vijay[1]-4]];
export const perimeter: Point[] = [
  [vijay[0]+7,vijay[1]+4], ...trace([[385,719],[403,724],[419,738],[430,751],[449,765],
  [458,783],[483,804],[498,809],[527,821],[520,804],[538,787],[575,775],[587,793],
  [584,825],[594,825],[590,800],[609,781],[630,778],[641,762],[646,724],[620,697],
  [624,672],[612,659],[584,651],[555,634],[530,610],[530,597],[542,575],[540,554],
  [557,543],[567,519],[590,521],[598,501],[606,473],[600,454],[615,439],[611,422],
  [619,388],[609,362],[612,337],[602,320],[609,300],[600,284],[577,294],[552,278],
  [546,252],[531,232],[534,201],[515,191],[502,197],[487,179],[480,156],[468,149],
  [455,130],[439,125],[418,137],[402,140],[393,148],[381,124],[371,169],[358,185],
  [335,187],[323,208],[315,219],[322,239],[315,256],[325,277],[313,294],[309,303],
  [278,303],[261,300],[250,282],[226,280],[207,266],[183,276],[168,272],[143,286],
  [146,307],[138,327],[140,348],[127,367],[128,381],[152,385],[170,398],[162,418],
  [151,429],[132,450],[129,472],[145,489],[159,509],[181,511],[196,511]]),
];
export const kartar: Point[] = [
  [114,177],[107,158],[91,147],[88,127],[67,119],[56,98],[57,75],[43,61],
  [47,37],[67,21],[64,1],[52,-16],[22,-26],[-9,-37],[-40,-29],[-49,-4],
  [-58,24],[-46,49],[-29,64],[-20,82],[-3,87],[16,101],[35,110],[47,126],[55,151],
];
export const courtWall: Point[] = [[28,57],[50,63],[67,73],[91,84],[104,104],[121,111],[139,132],[165,143],[192,149],[211,175]];
export const walls = [westWall,eastWall,kartar,courtWall,perimeter];

export const approach: Point[] = [[80,350],[94,302],[109,262],[119,233],[138,228],[151,219],[158,207],[158,188],[158,172],[143,153],[119,149],[98,170],[77,149],[88,122],[73,91],[50,91],[48,68],[66,46],[55,28],[27,21]];
export const templeWalk: Point[] = [[158,169],[216,172],[250,164],[275,160],[319,143],[376,217],[420,274],[489,354]];

export const pads = [
  { x:158,z:187,w:46,d:36,y:85 }, { x:120,z:231,w:22,d:14,y:76 },
  { x:251,z:176,w:30,d:29,y:88 }, { x:319,z:135,w:40,d:35,y:86 },
  { x:5,z:-10,w:40,d:76,y:158 }, { x:10,z:44,w:52,d:33,y:145 },
  { x:36,z:73,w:50,d:25,y:130 }, { x:103,z:115,w:40,d:32,y:107 },
  { x:79,z:154,w:34,d:31,y:94 }, { x:489,z:354,w:19,d:17,y:75 },
];

export const clamp = (x: number) => Math.max(0, Math.min(1,x));
export function noise(x: number, z: number) {
  let n = Math.imul(x|0, 374761393) + Math.imul(z|0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function field(x: number,z: number,s: number) {
  const i=Math.floor(x/s), j=Math.floor(z/s);
  const smooth=(v:number)=>v*v*(3-2*v);
  const u=smooth(x/s-i), v=smooth(z/s-j);
  return (noise(i,j)*(1-u)+noise(i+1,j)*u)*(1-v)+(noise(i,j+1)*(1-u)+noise(i+1,j+1)*u)*v;
}
export function nearest(x:number,z:number,points:Point[]) {
  let best=Infinity;
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1], [bx,bz]=points[i];
    const dx=bx-ax,dz=bz-az, t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz));
    best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t));
  }
  return best;
}

const spurs = [
  {line:[[-54,7],[4,-13],[64,-102],[135,-191]] as Point[], rise:130, width:105},
  {line:[[14,16],[64,73],[107,143],[153,177],[235,172],[337,167],[498,339],[615,420]] as Point[], rise:77,width:109},
  {line:[[-106,-210],[-192,-475],[-139,-755],[27,-926]] as Point[], rise:77,width:144},
  {line:[[181,-349],[371,-558],[507,-800],[542,-1171],[674,-1510]] as Point[], rise:128,width:190},
  {line:[[695,-1251],[858,-1003],[1105,-857],[1244,-534],[1143,-232]] as Point[], rise:116,width:160},
  {line:[[913,-235],[1015,31],[1238,244],[1406,480]] as Point[], rise:86,width:168},
  {line:[[763,663],[946,508],[1031,552],[1325,710]] as Point[], rise:76,width:110},
];
export function height(x:number,z:number){
  const braid=field(x+z*.56,z-x*.27,305);
  const folds=field(x+z*1.4,z-x*.4,127);
  let y = -20+braid*37+folds*28 + (field(x,z,610)-.5)*37;
  const warp=(field(x,z,80)-.5)*36;
  let core=0;
  for(const {line,rise,width} of spurs){
    const dist=nearest(x+warp,z-warp*.45,line);
    const hill=rise/(1+(dist/width)**2.65);
    core=Math.max(core,hill)+Math.min(core,hill)*.12;
  }
  y+=core - 20*Math.exp(-(((x-170)/100)**2+((z-235)/94)**2)) + (field(x+z*.38,z*.6,24)-.5)*(10+core*.08) + (field(x-z*.7,z*.43,8)-.5)*3.2;
  // Thin broken bands follow oblique bedding on exposed shoulders.
  y+=Math.sin((z+x*.44+y*.21)*.51)*Math.max(0,field(x,z,34)-.28)*1.25;
  for(const p of pads){
    const distance=Math.hypot(Math.max(0,Math.abs(x-p.x)-p.w/2),Math.max(0,Math.abs(z-p.z)-p.d/2));
    const weight=clamp(1-distance/(p.y>105?77:37));
    y+=(p.y-y)*weight*weight*(3-2*weight);
  }
  return y;
}
