import { clamp, field, height as originalHeight, ram } from '../code-first-phase-05-6a/site';
export * from '../code-first-phase-05-6a/site';

// Cinematic assembly uses the palace-to-gate sightline. Site coordinates and F1 remain native.
export const forecourtAngle=.72;
export const documentedHeight=originalHeight;
const s=Math.sin(forecourtAngle),c=Math.cos(forecourtAngle);
export const forward=(u:number,v:number):[number,number]=>[ram[0]+u*c+v*s,ram[1]-u*s+v*c];
export const local=(x:number,z:number):[number,number]=>[(x-ram[0])*c-(z-ram[1])*s,(x-ram[0])*s+(z-ram[1])*c];

export const terraces=[
  {u:-12,v:-38,w:61,d:36,y:95},
  {u:6,v:-78,w:69,d:41,y:108},
  {u:-11,v:-121,w:61,d:38,y:121},
  {u:3,v:-167,w:50,d:39,y:138},
];

const smooth=(v:number)=>v*v*(3-2*v);
export function height(x:number,z:number) {
  let y=originalHeight(x,z);
  const [u,v]=local(x,z);
  const exposed=smooth(clamp((v+1)/19))*smooth(clamp((77-v)/30))*smooth(clamp((54-Math.abs(u))/25));
  y-=exposed*(23+field(x,z,17)*7);
  const near=1-smooth(clamp((Math.hypot(x-102,z-85)-315)/310));
  const shelves=field(x+z*.61,z*.66-x*.26,29);
  const bedding=Math.sin((z+x*.51+y*.36)*1.08 + field(x,z,11)*3.5);
  y+=near*(shelves-.44)*bedding*1.43+near*(field(x+z*.26,z-x*.49,11)-.5)*2.8;
  for(const court of terraces){
    const d=Math.hypot(Math.max(0,Math.abs(u-court.u)-court.w/2),Math.max(0,Math.abs(v-court.v)-court.d/2));
    const blend=smooth(clamp(1-d/17));
    y+=(court.y-.45-y)*blend;
  }
  return y;
}
