import * as T from 'three';
import { Batch, portal } from '../code-first-phase-05-6b/geometry';
import { merlon } from '../code-first-phase-05-6b/fortifications';
import type { Surface } from '../code-first-phase-05-6b/materials';
import type { Materials } from '../code-first-phase-05-6c/materials';
import { courts,height,lakeWall,northWall,ridgeWall,road,westRoad,type Pt } from './site';

function band(b:Batch,x:number,y:number,z:number,w:number,d:number,surface:Surface='trim',h=.24){
  b.box(surface,x,y,z,w,h,d);
}
function dome(b:Batch,x:number,y:number,z:number,r:number){
  const profile=[[.98,0],[1.04,.12],[1.07,.25],[1.01,.39],[.89,.55],[.69,.71],
    [.47,.84],[.25,.92],[.126,.94],[.10,1.05],[.16,1.09],[.11,1.17],[.02,1.30]];
  const g=new T.LatheGeometry(profile.map(([u,v])=>new T.Vector2(u*r,v*r)),26);
  const uv=g.attributes.uv,position=g.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*r*Math.PI/3,position.getY(i)/6);
  b.add('dressed',g.translate(x,y,z));
}
function pavilion(b:Batch,x:number,y:number,z:number,w:number){
  band(b,x,y,z,w*1.20,w*1.20,'dressed',.48);
  for(const u of [-1,1])for(const v of [-1,1]){
    const X=x+u*w*.36,Z=z+v*w*.36;
    b.box('trim',X,y+.24,Z,.44,.48,.44);
    b.cylinder('dressed',X,Z,y+.42,y+w*.56,.20,.17,10);
    b.box('trim',X,y+w*.56,Z,.48,.26,.48);
  }
  const cornice=y+w*.60;
  band(b,x,cornice,z,w*1.21,w*1.21,'trim',.22);
  band(b,x,cornice+.28,z,w*1.03,w*1.03,'dressed',.37);
  dome(b,x,cornice+.40,z,w*.47);
}
function balcony(b:Batch,x:number,y:number,z:number,w:number){
  const sill=z+.77;
  band(b,x,y+.14,sill,w+.82,1.85,'dressed',.34);
  for(let i=0;i<5;i++){
    const X=x+(i-2)*w*.22;
    b.box('dressed',X,y-.42,sill-.04,.22,1.23,.40,-.04);
    b.box('trim',X,y-.61,sill-.22,.29,.23,.62);
  }
  band(b,x,y+.32,sill,w+.77,1.82,'trim',.14);
  band(b,x,y+.91,sill+.75,w+.73,.14,'trim',.14);
  for(let i=0;i<10;i++)b.box('trim',x+(i-4.5)*(w+.50)/10,y+.61,sill+.74,.11,.57,.21);
  for(const side of [-1,1])b.box('dressed',x+side*(w+.58)/2,y+.61,sill,.18,.58,1.47);
  const aperture=new Batch();
  portal(aperture,'dressed',w*.53,1.27,1.83,w+.44,2.17,.52);
  b.place(aperture,x,y+.37,z+.29);
  b.box('timber',x,y+1.18,z-.05,w*.57,1.55,.14);
  for(let i=0;i<7;i++)b.box('trim',x+(i-3)*w*.074,y+1.05,z+.09,.07,1.40,.05);
  band(b,x,y+2.56,sill,w+1.11,2.24,'trim',.20);
  b.box('dressed',x,y+2.79,z+.54,w+.74,.27,1.30);
}
function arcade(b:Batch,width:number,count:number,y:number,z:number,deep=1.4){
  const pitch=width/count;
  for(let i=0;i<count;i++){
    const X=(i+.5)*pitch-width/2;
    const opening=new Batch();
    portal(opening,'dressed',pitch*.71,2.15,3.14,pitch,3.5,.54);
    b.place(opening,X,y+.22,z);
    b.box('trim',X-pitch*.46,y+.42,z+.23,.36,.78,.53);
    b.box('trim',X-pitch*.48,y+2.50,z+.26,.44,.24,.64);
  }
  band(b,0,y+3.8,z,width+.43,deep,'trim',.24);
}
function plinthDeck(b:Batch,p:(typeof courts)[number]){
  const bottom=p.y-10.5;
  b.box('rubble',p.x,(p.y+bottom)/2-.26,p.z,p.w, p.y-bottom-.50,p.d);
  b.box('paving',p.x,p.y-.21,p.z,p.w+.08,.42,p.d+.10);
  for(const side of [-1,1]){
    b.box('dressed',p.x+side*p.w*.497,p.y-.32,p.z,.34,.31,p.d+.3);
  }
}
function facadeRoof(b:Batch,width:number,y:number,z:number){
  band(b,0,y,z,width+.57,1.35,'dressed',.40);
  const n=Math.floor(width/1.55);
  for(let i=0;i<n;i++)merlon(b,(i+.5)*width/n-width*.5,y+.18,z,0,.87,.79);
}
function range(b:Batch,w:number,d:number,h:number,bays:number,formal:boolean){
  b.box('rubble',0,-2.3,0,w,4.4,d);
  band(b,0,.03,0,w+.3,d+.16,'dressed',.30);
  const pitch=w/bays,front=d/2;
  // Courtyard room backs sit behind the outer openings and their deep shadow line.
  b.box('plaster',0,h*.49,-.76,w,h*.98,d-1.53);
  for(let i=0;i<bays;i++){
    const x=(i+.5)*pitch-w*.5;
    const bay=new Batch();
    portal(bay,'plaster',pitch*(formal?.32:.27),1.75,2.42,pitch,3.45,.68);
    b.place(bay,x,.56,front-.30);
    b.box('interior',x,1.86,front-.73,pitch*.34,2.48,.12);
    b.box('dressed',x+pitch*.48,h*.47,front-.08,.31,h*.94,.41);
    if(formal&&i%2===0)balcony(b,x,h-.16,front-.08,pitch*.56);
    else {
      const upper=new Batch();
      portal(upper,'plaster',pitch*.23,1.07,1.63,pitch,2.39,.50);
      b.place(upper,x,h-2.25,front-.19);
      b.box('interior',x,h-1.49,front-.58,pitch*.24,1.48,.09);
      band(b,x,h-.41,front+.22,pitch*.46,.48,'trim',.16);
    }
    b.box('dressed',x, (4.01+h-2.25)/2,front-.35,pitch, h-6.26,.66);
  }
  band(b,0,4.10,front,w+.23,.71,'dressed',.19);
  band(b,0,h+.01,.07,w+.46,d+.58,'paving',.28);
  facadeRoof(b,w,h+.47,front+.04);
  band(b,0,h+.48,-front,w+.2,.34,'dressed',.48);
  for(const side of [-1,1])b.box('dressed',side*(w/2-.14),h+.43,0,.28,.70,d+.02);
}
function gate(b:Batch,w:number,d:number,ornate:boolean,roofed:boolean){
  if(roofed){
    // Set the outer wings beside the open portal, above the forecourt retaining courses.
    for(const side of [-1,1]){
      const x=side*(w*.58);
      b.box('plaster',x,5.25,0,w*.30,10.5,d-.8);
      band(b,x,1.10,0,w*.32,d+.05,'dressed',.28);
      band(b,x,9.6,0,w*.32,d+.05,'trim',.28);
      b.box('dressed',x,5.65,d*.5-.25,.42,7.5,.56);
      for(const y of [3.02,6.32]){
        b.box('trim',x,y,d*.5-.12,1.30,1.43,.41);
        b.box('interior',x,y,d*.5+.10,.65,.94,.06);
      }
      b.box('rubble',side*(w*.64),-4.3,0,w*.41,8.6,d+3.3);
    }
  }
  const aperture=w*(ornate?.38:.44);
  portal(b,'plaster',aperture,5.15,8.42,w,10.55,d);
  for(const side of [-1,1]){
    const x=side*(aperture*.5+.92);
    b.box('trim',x,4.92,d*.5+.28,.45,9.8,.48);
    b.box('dressed',x,.48,d*.5+.30,.68,.93,.63);
    if(ornate){
      for(let i=0;i<15;i++){
        const y=.9+i*.51;
        b.box('trim',x,y,d*.5+.55,.30,.19,.07,0);
        const leavesY=y+.13;
        b.box('iron',x-.45,leavesY,d*.5+.25,.095,.26,.088,0);
        b.box('iron',x+.45,leavesY,d*.5+.25,.095,.26,.088,0);
      }
      const niche=new Batch();
      portal(niche,'trim',.88,1.05,1.47,1.45,1.79,.29);
      b.place(niche,side*(w/2-1.83),2.32,d*.5+.66);
      b.box('interior',side*(w/2-1.83),2.94,d*.5+.46,1,1.23,.10);
      for(const offset of [-2.6,-.72,.72,2.6]){
        const X=side*(aperture*.5+3.36)+offset,Y=6.65;
        b.box('trim',X,Y,d*.5+.18,1.26,2.67,.34);
        b.box('plaster',X,Y,d*.5+.38,1.02,2.48,.19);
        b.box('iron',X,Y,d*.5+.50,.074,1.70,.055);
        for(let i=0;i<4;i++){
          b.box('iron',X-.18,Y-.65+i*.38,d*.5+.50,.24,.084,.059,.4);
          b.box('trim',X+.18,Y-.56+i*.38,d*.5+.51,.24,.097,.061,-.4);
        }
      }
    }
  }
  band(b,0,9.64,d*.5+.18,w+.18,.5,'dressed',.16);
  band(b,0,10.58,0,w+.62,d+.64,'trim',.38);
  if(roofed||ornate){
    b.box('plaster',0,12.14,-.74,w,3.05,d-1.25);
    arcade(b,w*.77,ornate?5:4,10.75,d*.5+.09);
    band(b,0,14.48,0,w+1.03,d+.91,'paving',.34);
    facadeRoof(b,w,14.86,d*.5+.23);
    for(const side of [-1,1])pavilion(b,side*(w*.5-.80),14.65,d*.20,ornate?3.78:4.40);
    if(ornate){
      balcony(b,0,11.02,d*.5+.24,4.35);
      dome(b,0,15.03,d*.11,2.31);
    }
  }else facadeRoof(b,w,10.85,d*.5+.14);
}
function columns(b:Batch,w:number,d:number){
  for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      const x=(i-3.5)*w/8;
      for(const z of [side*d*.38,side*d*.19]){
        b.box('trim',x,.27,z,.69,.54,.69);
        b.cylinder('dressed',x,z,.49,3.26,.31,.25,10);
        b.box('trim',x,3.21,z,.62,.44,.58);
        b.box('dressed',x,3.58,z,.92,.28,.80);
      }
    }
  }
}
function route(b:Batch,points:number[][],w:number,stairs:boolean){
  if(!stairs)for(const [x,z,y] of points.slice(1,-1)){
    const ground=height(x,z)-.73;
    b.cylinder('rubble',x,z,ground,y-.15,w*.47,w*.49,16);
    b.cylinder('paving',x,z,y-.28,y+.04,w*.48,w*.50,16);
  }
  for(let i=1;i<points.length;i++){
    const [x,z,y]=points[i-1],[X,Z,Y]=points[i];
    const d=Math.hypot(X-x,Z-z),ang=Math.atan2(X-x,Z-z);
    const n=Math.ceil(d/(stairs?.43:1.67));
    const section=new Batch();
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,Yj=T.MathUtils.lerp(y,Y,t),v=(j+.5)*d/n;
      const ty=T.MathUtils.lerp(y,Y,j/n);
      const U=x+Math.sin(ang)*v,V=z+Math.cos(ang)*v;
      const low=Math.min(height(U,V)-.65,Yj-.43);
      section.box('rubble',0,(low+ty)/2-.17,v,w,ty-low+.11,d/n+.07);
      section.box('paving',0,ty-.12,v,w+.02,.25,d/n+.08);
      if(stairs)section.box('trim',0,ty-.09,v-d/n*.5,w+.04,.18,.09);
      else for(const s of [-1,1]){
        section.box('dressed',s*(w*.5+.08),Yj+.40,v,.41,.97,d/n+.07);
        section.box('trim',s*(w*.5+.08),Yj+.97,v,.50,.18,d/n+.09);
      }
    }
    b.place(section,x,0,z,ang);
  }
}
function curtain(b:Batch,points:Pt[],h=5.5){
  const stops:Pt[]=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],c=points[i],n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/2.5);
    for(let j=0;j<n;j++)stops.push([T.MathUtils.lerp(a[0],c[0],j/n),T.MathUtils.lerp(a[1],c[1],j/n)]);
  }
  stops.push(points.at(-1)!);
  let run=0;
  for(let i=1;i<stops.length;i++){
    const [x,z]=stops[i-1],[X,Z]=stops[i],dx=X-x,dz=Z-z,d=Math.hypot(dx,dz),a=-Math.atan2(dz,dx);
    const nx=-dz/d,nz=dx/d;
    const A=height(x,z)+h,B=height(X,Z)+h,top=(A+B)*.5;
    const vertex=(x:number,z:number,w:number,y:number):[number,number,number]=>[x+nx*w,y,z+nz*w];
    const foot=(x:number,z:number,w:number)=>height(x+nx*w,z+nz*w)-1.6;
    b.quad('rubble',[vertex(x,z,1.75,foot(x,z,1.75)),vertex(X,Z,1.75,foot(X,Z,1.75)),vertex(X,Z,1.20,B),vertex(x,z,1.20,A)],run,run+d);
    b.quad('rubble',[vertex(X,Z,-1.75,foot(X,Z,-1.75)),vertex(x,z,-1.75,foot(x,z,-1.75)),vertex(x,z,-1.20,A),vertex(X,Z,-1.20,B)],-run-d,-run);
    b.quad('paving',[vertex(x,z,1.20,A),vertex(X,Z,1.20,B),vertex(X,Z,-1.20,B),vertex(x,z,-1.20,A)],0,0,true);
    const cx=(x+X)*.5,cz=(z+Z)*.5;
    for(const s of [-1,1]){
      b.box('dressed',cx+nx*s,top+.22,cz+nz*s,d+.08,.64,.39,a);
      merlon(b,cx+nx*s,top+.48,cz+nz*s,a,1.12,.72);
    }
    run+=d;
  }
  for(const [i,[x,z]] of points.entries()){
    const y=height(x,z)+h+.45,r=i%3===1?3.8:3;
    b.cylinder('rubble',x,z,height(x,z)-3.5,y,r*1.20,r,18);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      merlon(b,x+Math.sin(a)*(r-.19),y,z+Math.cos(a)*(r-.19),a,1.0,.72);
    }
  }
}
export function buildPalace(materials:Materials){
  const root=new T.Group();
  const add=(batch:Batch,name:string)=>root.add(batch.finish(materials,name));
  const terraces=new Batch();
  courts.forEach(p=>plinthDeck(terraces,p));
  add(terraces,'Four documented-order interpretive terrace levels');

  const jaleb=new Batch();
  for(const [x,z,w,h,bays] of [[-47,-102,78,7.0,11],[44,-76,29,7.1,5],[32,-137,35,8.2,6],[46,-128,17,8.0,2]]){
    const building=new Batch();
    range(building,w,6.8,h,bays,x>0);
    jaleb.place(building,x,49,z,x<0?Math.PI/2:x>40?Math.PI/2:Math.PI);
  }
  const sun=new Batch(),moon=new Batch(),lion=new Batch();
  gate(sun,18.3,6.8,false,true); gate(moon,13.8,6.2,false,false); gate(lion,14.5,6.9,false,false);
  jaleb.place(sun,52.2,49.05,-105,Math.PI/2);
  jaleb.place(moon,-53,49.05,-107,-Math.PI/2);
  jaleb.place(lion,-12,53.9,-65.4,Math.PI);
  const inner=new Batch();
  gate(inner,15.6,3.8,false,false);
  jaleb.place(inner,-12,56.78,-57.2,Math.PI);
  for(const x of [-22.4,-1.6]){
    jaleb.cylinder('dressed',x,-66.7,48.7,62.7,2.64,2.39,12);
    pavilion(jaleb,x,62.78,-66.7,3.68);
  }
  for(const x of [34,-35]){
    jaleb.box('dressed',x,51.9,-61,33,5.6,4);
    facadeRoof(jaleb,25,54.82,-63);
  }
  route(jaleb,[[-12,-81,49.03],[-12,-59,56.84],[-12,-51,56.84]],6.6,true);
  add(jaleb,'Jaleb Chowk · Suraj Pol, Chand Pol and Singh Pol');

  const publicCourt=new Batch();
  const hall=new Batch();
  columns(hall,34,8.3);
  band(hall,0,.11,1.15,35,8.6,'trim',.22);
  band(hall,0,3.89,1.15,35,8.8,'dressed',.38);
  band(hall,0,4.31,1.15,35,9.2,'paving',.46);
  band(hall,0,4.74,1.15,34,8.63,'dressed',.41);
  for(const x of [-11.8,11.8])pavilion(hall,x,5.12,1.3,3.4);
  publicCourt.place(hall,30,57.16,-29,-Math.PI/2);
  const market=new Batch();
  range(market,67,9.2,8.5,10,false);
  publicCourt.place(market,-47,56.83,-20,Math.PI/2);
  const ganesh=new Batch();
  gate(ganesh,28,7.1,true,false);
  publicCourt.place(ganesh,2,59.1,14.6,Math.PI);
  route(publicCourt,[[2,-11,56.86],[2,15.4,62.24],[2,22,62.24]],7.7,true);
  for(const [x,w] of [[-30,33],[35,36]]){
    const wing=new Batch();
    range(wing,w,7.4,8.23,6,false);
    publicCourt.place(wing,x,57.30,15.1,Math.PI);
  }
  add(publicCourt,'Public audience court · Diwan-i-Aam and ceremonial Ganesh Pol');

  const privateCourt=new Batch();
  for(const [x,w,d,h,bays] of [[35,61,23,10.4,10],[-34,60,19.6,8.7,8]]){
    const building=new Batch();
    range(building,w,d,h,bays,true);
    const loggia=new Batch();
    arcade(loggia,w*.76,7,0,1.1,4.1);
    band(loggia,0,3.84,.34,w*.79,4.5,'paving',.26);
    building.place(loggia,0,.12,-d*.55,Math.PI);
    for(const z of [-d*.32,d*.37])for(const u of [-w*.41,w*.41])pavilion(building,u,h+.31,z,4.55);
    privateCourt.place(building,x,62.4,53,x>0?Math.PI/2:-Math.PI/2);
  }
  band(privateCourt,0,62.41,53,30,31,'dressed',.31);
  band(privateCourt,0,62.61,53,2.1,30.5,'trim',.18);
  band(privateCourt,0,62.70,53,.66,27.2,'water',.06);
  privateCourt.cylinder('trim',0,53,62.69,63.07,1.84,1.86,24);
  privateCourt.cylinder('water',0,53,63.06,63.095,1.43,1.43,24);
  for(const x of [-7.4,7.4])for(const z of [45.1,60.9]){
    band(privateCourt,x,62.58,z,13.9,14.7,'trim',.17);
    band(privateCourt,x,62.69,z,12.7,13.6,'garden',.16);
    for(const s of [-1,1])for(const t of [-1,1])band(privateCourt,x+s*3.05,62.82,z+t*3.2,4.1,3.7,'garden',.18);
  }
  add(privateCourt,'Private court · Sheesh Mahal range, Sukh Niwas and garden');

  const zenana=new Batch();
  for(const [x,z,w,d,angle] of [[-5,144,94,7,0],[-48,118,43,7,Math.PI/2],
    [39,118,46,9,Math.PI/2],[-23,117,42,4,-Math.PI/2],[16,118,40,4,Math.PI/2]]){
    const wing=new Batch();
    range(wing,w,d,8.6,Math.round(w/7),true);
    zenana.place(wing,x,69.34,z,angle);
  }
  pavilion(zenana,-5,69.55,123,6.7);
  for(const x of [-43,39])pavilion(zenana,x,78.08,144,5.50);
  route(zenana,[[-7,77,62.28],[-7,89.4,69.26],[-7,97,69.26]],6.5,true);
  add(zenana,'Southern court · Man Singh Mahal and Zenana ranges');

  const fronts=new Batch();
  for(const p of courts.slice(1)){
    const wall=new Batch();
    range(wall,p.d-5,7.8,p.name.startsWith('Man')?8.2:10.6,Math.round(p.d/7),true);
    const x=p.x+p.w/2-.6,w=p.d-5;
    band(wall,0,-3.68,2.15,w+.7,4.8,'rubble',7.6);
    band(wall,0,-4.45,4.68,w+.82,.40,'dressed',.41);
    band(wall,0,-.24,4.05,w+.92,.72,'trim',.36);
    for(const u of [-w*.45,w*.45]){
      const wallBase=p.y-8.7;
      wall.cylinder('rubble',u,2.9,wallBase-p.y-1.7,-2.1,3.05,2.55,14);
      wall.cylinder('dressed',u,2.9,-2.11,10.6,2.55,2.13,14);
      pavilion(wall,u,10.85,3.1,3.60);
    }
    fronts.place(wall,x,p.y,p.z,Math.PI/2);
  }
  add(fronts,'Lake-facing palace elevation · jharokhas and chhatris');

  const trail=new Batch();
  route(trail,road,6.4,false);
  route(trail,westRoad,5.8,false);
  const lower=new Batch();
  gate(lower,11,4.7,false,false);
  trail.place(lower,143,20.7,-159,.99);
  add(trail,'Maota ascent, lower gate and western approach');
  const walls=new Batch();
  curtain(walls,ridgeWall,5.8);curtain(walls,lakeWall,4.8);curtain(walls,northWall,5.5);
  add(walls,'Aravalli contour fortifications and lakeside bastions');
  return root;
}
