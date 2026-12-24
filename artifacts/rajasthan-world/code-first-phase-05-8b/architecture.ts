import * as T from 'three';
import { Batch } from '../code-first-phase-05-6b/geometry';
import type { Materials } from '../code-first-phase-05-6c/materials';
import { arch,chhatri,column,course,crenels,dome,jharokha,stair } from './masonry';
import { courts,height,road,steps,westRoad } from './site';
import { fortifications } from './connections';

const east=Math.PI/2,west=-Math.PI/2,north=Math.PI;
function foundation(b:Batch,x:number,z:number,w:number,d:number,top:number){
  const ground=Math.min(...[-1,0,1].flatMap(a=>[-1,0,1].map(v=>height(x+a*w/2,z+v*d/2))));
  const foot=Math.min(top-1.05,ground-2.40);
  b.box('rubble',x,(top+foot)/2,z,w,top-foot,d);
  return {center:[x,z],top,foot,ground,burial:ground-foot};
}
function platform(b:Batch,deck:(typeof courts)[number]){
  const {x,z,w,d,y}=deck;
  const base=foundation(b,x,z,w,d,y-.40);
  course(b,x,y-.21,z,w+.06,d+.06,.42,'paving');
  return base;
}
function screen(b:Batch,x:number,y:number,z:number,w:number,h:number){
  for(let j=0;j<7;j++)b.box('trim',x+(j-3)*w/7,y,z,.065,h,.19);
  for(let j=0;j<4;j++)b.box('dressed',x,y+(j-1.5)*h/4,z,w,.062,.21);
}
function window(b:Batch,x:number,y:number,z:number,w:number,h:number){
  arch(b,{x,y,z,width:w+.38,opening:w*.63,spring:h*.45,rise:h*.29,h,depth:.76,frame:.12,blind:true});
  course(b,x,y-.04,z+.30,w+.66,.77,.17);
}
function tower(b:Batch,x:number,z:number,foot:number,top:number,r:number,pavilion=true){
  b.cylinder('rubble',x,z,foot,foot+4.44,r*1.26,r*1.16,12);
  b.cylinder('plaster',x,z,foot+4.29,top-1.02,r*1.16,r,12);
  for(const y of [foot+4.59,top-5.0,top-1.12])b.cylinder('dressed',x,z,y,y+.27,r*1.04,r*1.06,12);
  b.cylinder('trim',x,z,top-1.08,top-.70,r*1.10,r*1.14,12);
  b.cylinder('dressed',x,z,top-.72,top,r*1.04,r*1.02,12);
  if(pavilion)chhatri(b,x,top+.08,z,r*1.69,true);
}
function surajPol(){
  const b=new Batch();
  arch(b,{x:0,y:0,z:0,width:19.8,opening:7.8,spring:5.9,rise:3.2,h:12.9,depth:9,frame:.63,surface:'plaster'});
  for(const s of [-1,1]){
    const x=s*10.36;
    tower(b,x,1.78,-16.8,16.9,4.22);
    window(b,x,8.0,5.40,1.55,2.1);
    window(b,x,11.5,5.09,2.0,2.45);
    b.box('dressed',s*5.98,4.95,4.70,.53,9.4,.66);
    b.box('trim',s*5.98,9.63,4.66,.85,.32,.87);
    arch(b,{x:s*7.64,y:1.02,z:4.83,width:1.83,opening:1.05,spring:1.45,rise:.54,h:2.35,depth:.53,blind:true});
  }
  course(b,0,10.55,4.50,22.0,1.05,.36,'dressed');
  jharokha(b,0,11.12,4.46,8.45,3);
  for(const x of [-6.6,6.6])window(b,x,11.68,4.62,2.24,2.08);
  b.box('plaster',0,14.1,-.63,19.5,4.0,6.96);
  course(b,0,16.49,0,21.1,10.33,.45,'paving');
  crenels(b,0,16.80,4.45,17.0,1.42);
  return b;
}
function chandPol(){
  const b=new Batch();
  arch(b,{x:0,y:0,z:0,width:16.5,opening:6.4,spring:4.55,rise:2.26,h:10.05,depth:6.1,frame:.45,surface:'plaster'});
  for(const s of [-1,1]){
    b.box('rubble',s*8.6,2.1,-.20,3.2,8.1,7.0);
    b.box('plaster',s*8.60,6.0,0,2.7,7.85,6.20);
    course(b,s*8.60,4.32,2.7,3.61,.80,.28,'dressed');
    window(b,s*5.8,5.9,3.06,1.52,2.15);
  }
  course(b,0,9.15,2.99,20.8,1.06,.32);
  course(b,0,10.19,0,20.8,7.30,.48,'paving');
  crenels(b,0,10.44,3.09,20.2);
  return b;
}
function jalebRanges(b:Batch){
  const y=49.03;
  for(const [x,z,width,depth] of [[-35,-140,40,10],[16,-140,58,11],[-50,-84,38,9]]){
    const block=new Batch();
    block.box('rubble',0,-2.45,-.33,width,4.6,depth);
    block.box('plaster',0,3.37,-.90,width,6.7,depth-1.8);
    for(let k=-2;k<=2;k++){
      const u=k*width*.166;
      arch(block,{x:u,y:.26,z:depth*.5-.25,width:width*.17,opening:width*.114,spring:2.05,rise:.86,h:3.42,depth:1.6,blind:true,surface:'plaster'});
      if(k%2===0)window(block,u,4.72,depth*.50-.58,1.24,1.66);
    }
    course(block,0,3.78,depth*.52,width+.32,.97,.23,'dressed');
    course(block,0,7.42,0,width+.37,depth+.40,.33,'paving');
    crenels(block,0,7.64,depth*.47,width);
    b.place(block,x,y,z,x===-50?east:0);
  }
  b.place(surajPol(),55,y,-105,east);
  b.place(chandPol(),-56,y,-107,west);
  // Open forecourt wings bisect the façade into gate, lower service range and the higher stair enclosure.
  for(const [start,end] of [[-145,-119],[-92,-58]]){
    const wing=new Batch(),w=end-start;
    wing.box('plaster',0,4.77,-1.0,w,10.0,9.9);
    wing.box('rubble',0,-5.5,-.6,w,11,11.6);
    for(const u of [-.32,0,.31]){
      arch(wing,{x:u*w,y:2.28,z:4.3,width:w*.30,opening:w*.18,spring:3.45,rise:1.42,h:5.73,depth:1.6,blind:true,surface:'plaster',frame:.18});
    }
    jharokha(wing,-w*.12,8.62,4.73,5.35,3);
    course(wing,0,9.80,4.42,w+.61,1.52,.41);
    course(wing,0,10.31,-.35,w+.43,10.43,.34,'paving');
    crenels(wing,0,10.44,4.76,w,1.36);
    b.place(wing,54,y,(start+end)/2,east);
  }
  for(const [x,z,s] of [[28,-122,4],[-29,-116,4],[-19,-76,3]]){
    b.cylinder('dressed',x,z,48.98,49.34,s,s,18);
    b.cylinder('garden',x,z,49.33,49.41,s*.88,s*.89,18);
  }
  course(b,-5,49.06,-103,93,4,.12,'trim');
}
function singhPol(b:Batch){
  const first=new Batch();
  arch(first,{x:0,y:0,z:0,width:17.8,opening:6.4,spring:4.44,rise:2.66,h:10.4,depth:6.7,frame:.42,surface:'plaster'});
  for(const s of [-1,1]){
    tower(first,s*10.2,1.3,-6.32,12.13,3.06);
    window(first,s*6.33,5.36,3.37,1.4,2.05);
  }
  course(first,0,9.48,3.25,20.88,1.4,.37,'dressed');
  crenels(first,0,10.51,3.08,17.2);
  b.place(first,-10,55.6,-70,north);
  const second=new Batch();
  arch(second,{x:0,y:0,z:0,width:14.9,opening:6.15,spring:4.25,rise:2.24,h:8.77,depth:4.8,frame:.33,surface:'dressed'});
  crenels(second,0,8.85,2.12,15.0);
  b.place(second,-10,61.54,-58.2,north);
  for(const x of [-35,20])b.box('plaster',x,58.14,-62.1,x<0?29:40,9.32,5.2);
  stair(b,steps.singh,5.34);
}
function diwan(b:Batch){
  const podium=new Batch();
  course(podium,0,.27,0,31.8,12.6,.55,'dressed');
  course(podium,0,.69,.18,30.5,11.1,.36);
  for(const z of [-4.60,-1.80,1.24,4.35]){
    for(let j=0;j<7;j++)column(podium,(j-3)*4.44,.87,z,5.1,.35);
  }
  for(const x of [-12.6,12.6])for(const z of [-2.8,2.8])column(podium,x,.87,z,5.1,.36);
  course(podium,0,5.99,0,32.1,11.6,.43,'dressed');
  course(podium,0,6.33,0,32.6,12.0,.24);
  course(podium,0,6.67,0,32.1,11.64,.40,'paving');
  for(const z of [-5.56,5.56])course(podium,0,7.14,z,31.2,.42,.57,'plaster');
  b.place(podium,29,61.5,-29,west);
  for(const [x,z,w,l] of [[-44,-39,13,36],[-43,-6,14,24]]){
    b.box('plaster',x,65.7,z,w,8.4,l);
    course(b,x,70.0,z,w+.4,l+.55,.38,'paving');
    const veranda=new Batch();
    const n=Math.floor(l/4.6);
    for(let i=0;i<n;i++)arch(veranda,{x:(i+.5-n/2)*l/n,y:0,z:0,width:l/n,
      opening:l/n*.69,spring:2.46,rise:1.17,h:4.05,depth:1.58,surface:'plaster',blind:true});
    b.place(veranda,x+w/2+.72,61.63,z,east);
  }
}
function ganeshPol(b:Batch){
  const gate=new Batch();
  arch(gate,{x:0,y:0,z:0,width:27.5,opening:6.75,spring:5.26,rise:3.14,h:11.84,depth:7.5,frame:.65,scallops:7,surface:'plaster'});
  const surround=new Batch();
  arch(surround,{x:0,y:0,z:0,width:11.23,opening:8.53,spring:6.16,rise:3.22,h:10.89,depth:.20,frame:.28,surface:'iron'});
  gate.place(surround,0,.03,3.85);
  for(const s of [-1,1]){
    for(const u of [0,1,2]){
      const x=s*(6.36+u*2.52),z=3.79;
      arch(gate,{x,y:.54,z:z+.13,width:2.26,opening:1.25,spring:2.0,rise:.79,h:3.24,
        depth:.48,frame:.15,scallops:5,blind:true,surface:'plaster'});
      gate.box('trim',x,6.52,z+.15,1.64,3.71,.28);
      gate.box('iron',x,6.52,z+.335,1.32,3.33,.10);
      gate.box('iron',x,10.02,z+.148,1.87,.88,.22);
      course(gate,x,10.56,z+.27,2.00,.36,.13);
      gate.box('iron',x,.38,z+.165,1.88,.69,.22);
    }
    gate.box('dressed',s*5.47,5.48,3.99,.42,10.66,.41);
  }
  course(gate,0,10.94,3.82,28.1,.86,.31);
  gate.box('plaster',0,13.65,-1.2,27.6,3.8,5.10);
  for(const x of [-10.2,-6,0,6,10.2]){
    arch(gate,{x,y:11.69,z:3.37,width:x===0?6.3:3.65,opening:x===0?4.6:2.54,
      spring:1.99,rise:.90,h:3.62,depth:1.37,frame:.19,scallops:7,surface:'plaster',blind:true});
    screen(gate,x,12.77,4.08,x===0?4.3:2.38,2.06);
  }
  course(gate,0,15.56,.95,29.52,8.68,.34);
  course(gate,0,16.00,.46,28.7,7.24,.37,'dressed');
  for(const x of [-11.1,11.1]){
    gate.cylinder('plaster',x,1.62,15.13,16.70,2.68,2.51,8);
    gate.cylinder('trim',x,1.62,16.65,16.98,2.82,2.68,8);
    dome(gate,x,16.91,1.62,2.39,1,.66);
  }
  gate.box('plaster',0,16.62,.18,11.0,1.27,5.52);
  dome(gate,0,16.94,.44,2.62,2.10,.63);
  b.place(gate,3,65.98,15.55,north);
  for(const x of [-11.35,17.8])b.box('plaster',x,66.13,15.55,2.63,9.26,6.96);
  for(const [x,w] of [[-31,38],[38,38]]){
    const wing=new Batch();
    wing.box('plaster',0,5.52,-1.2,w,11.06,7.8);
    for(let i=0;i<6;i++){
      const X=(i-2.5)*w/6;
      arch(wing,{x:X,y:.46,z:3.44,width:w/6,opening:w/6*.68,spring:2.24,rise:1.19,h:3.98,
        depth:1.17,blind:true,frame:.19});
      if(i%2===1)jharokha(wing,X,6.34,3.65,w/6*.75,3);
      else window(wing,X,7.14,3.46,2.06,2.62);
    }
    course(wing,0,5.16,3.69,w+.21,.77,.29);
    course(wing,0,11.21,0,w+.51,11.07,.39,'paving');
    b.place(wing,x,61.48,15.55,north);
  }
  stair(b,steps.ganesh,7.7,false);
}

function sheeshMahal(b:Batch){
  const eastRange=new Batch();
  eastRange.box('plaster',0,6.86,-1.9,51.4,13.56,18.3);
  for(const x of [-19.6,-13.0,-6.5,0,6.5,13.0,19.6]){
    arch(eastRange,{x,y:.75,z:8.15,width:6.7,opening:4.18,spring:2.85,rise:1.99,h:5.43,depth:2.06,
      frame:.24,scallops:7,surface:'plaster'});
    for(const dx of [-2.35,2.35])column(eastRange,x+dx,1.0,9.21,4.33,.25);
  }
  course(eastRange,0,.51,5.89,51.8,9.8,1.03,'paving');
  course(eastRange,0,6.48,7.12,54.0,3.7,.49);
  course(eastRange,0,6.90,6.50,54.1,2.82,.29,'dressed');
  for(const x of [-20.7,-10.3,0,10.3,20.7])jharokha(eastRange,x,9.72,5.90,5.45,3);
  course(eastRange,0,13.74,-.38,53.4,23.9,.48,'paving');
  for(const x of [-21.48,21.48])chhatri(eastRange,x,14.06,6.2,5.0,true);
  eastRange.box('plaster',0,15.21,-3,23,3.18,10.89);
  course(eastRange,0,17.12,-3,24.6,12.15,.54);
  for(const x of [-10.8,10.8])chhatri(eastRange,x,17.53,-3.7,3.3,true);
  b.place(eastRange,34.0,69.03,53.5,west);
}
function sukhNiwas(b:Batch){
  const westRange=new Batch();
  westRange.box('plaster',0,5.25,-3.2,54.9,10.52,14.2);
  for(const x of [-21.2,-12.5,-4.18,4.18,12.5,21.2]){
    arch(westRange,{x,y:.47,z:6.45,width:8.53,opening:5.22,spring:2.96,rise:1.57,h:5.30,depth:1.26,
      frame:.33,scallops:5,surface:'plaster'});
    if(Math.abs(x)>6)screen(westRange,x,2.65,6.87,4.74,3.44);
  }
  course(westRange,0,5.82,5.71,56,2.88,.42);
  for(const x of [-20,-10,10,20])window(westRange,x,7.43,4.77,2.17,2.34);
  course(westRange,0,10.70,-1.82,56.1,20.45,.37,'paving');
  crenels(westRange,0,10.99,6.15,55.9,1.68);
  b.place(westRange,-36.3,69.03,55.3,east);
}
function privateGarden(b:Batch){
  course(b,-1,69.12,57,29.7,44.9,.24,'dressed');
  for(const x of [-8.4,6.6])for(const z of [46.1,67.6]){
    course(b,x,69.32,z,12.3,17.1,.36);
    course(b,x,69.55,z,11.9,16.5,.27,'garden');
    for(const X of [-2.75,2.75])for(const Z of [-3.9,3.9])
      course(b,x+X,69.71,z+Z,3.8,6.41,.17,'garden');
  }
  course(b,-1,69.39,57,1.14,38.1,.17,'trim');
  course(b,-1,69.49,57,.56,35.2,.056,'water');
  b.cylinder('trim',-1,57,69.26,69.81,2.33,2.32,16);
  b.cylinder('water',-1,57,69.815,69.85,1.88,1.85,16);
}
function zenana(b:Batch){
  const front=new Batch(),yin=77.05;
  front.box('plaster',0,8.18,-1,100.5,16.3,10.9);
  for(const x of [-40,-30,-18.3,-8.4,8.4,18.3,30,40]){
    window(front,x,3.73,4.84,2.10,2.94);
    if(Math.abs(x)===30||Math.abs(x)===8.4)jharokha(front,x,10.2,4.66,5.35,3);
    else window(front,x,10.91,4.46,1.90,2.80);
  }
  for(const x of [-44.0,43.0])tower(front,x,3.19,-11.0,17.1,4.12);
  crenels(front,0,16.52,4.6,93,1.68);
  course(front,0,16.34,-.42,101.2,11.33,.37,'paving');
  b.place(front,-2,yin,145.1,north);
  const rear=new Batch();
  rear.box('dressed',0,-4.6,0,97.4,9.3,4.8);
  course(rear,0,-4.7,2.5,98.1,1.19,.28);
  course(rear,0,-.25,2.65,98.1,1.12,.41);
  for(const x of [-42.7,-25.7,27.8,43.3]){
    rear.box('rubble',x,-7.84,1.19,4.96,15.75,5.4);
    rear.box('plaster',x,1.64,2.28,4.85,3.30,3.62);
    course(rear,x,3.38,2.2,5.47,4.18,.43);
  }
  for(const x of [-34.4,-22.6,-8.9,7.1,20.24,35.16]){
    window(rear,x,.90,2.35,2.36,3.26);
    if(Math.abs(x)<24)jharokha(rear,x,6.58,2.72,4.5,3);
  }
  b.place(rear,-2,77.09,150.2);
  for(const sign of [-1,1]){
    const x=sign*(sign<0?47.8:40.1);
    b.box('plaster',x,83.82,118.14,9.35,13.51,49.6);
    course(b,x,90.73,118.14,9.85,50.15,.38,'paving');
    const reveal=new Batch();
    for(let i=0;i<5;i++){
      const X=(i-2)*7.4;
      arch(reveal,{x:X,y:0,z:0,width:7.4,opening:4.48,spring:2.93,rise:1.18,h:4.70,depth:1.13,
        frame:.21,blind:true,surface:'plaster'});
      window(reveal,X,7.12,-.14,1.70,2.34);
    }
    b.place(reveal,x-sign*5.07,yin,119.0,sign>0?west:east);
  }
  for(const x of [-25.8,19.9]){
    b.box('plaster',x,80.29,120.5,5.75,6.5,27.1);
    course(b,x,83.66,120.5,6.02,27.5,.22,'paving');
  }
  const baradari=new Batch();
  for(const x of [-4.5,0,4.5])for(const z of [-3.4,3.4])column(baradari,x,0,z,4.41,.31);
  course(baradari,0,4.61,0,11.0,8.77,.43);
  chhatri(baradari,0,4.95,0,4.32,true);
  b.place(baradari,-3,77.3,123.1);
  stair(b,steps.zenana,5.43);
}

function lakeElevation(b:Batch){
  // Broad battered plinths give each palace range a full elevation toward the water.
  for(const [start,end,x,deck,foot] of [[-59,15,56,61.5,32],[15,96,54,69,38],[96,146,49,77,43]]){
    const span=end-start,z=(start+end)*.5;
    foundation(b,x-1.0,z,12.6,span+.34,deck-.76);
    const lower=new Batch();
    const h=deck-foot;
    const pts=[[-span/2,foot,4.93],[span/2,foot,4.93],[span/2,deck,3.22],[-span/2,deck,3.22]] as const;
    lower.quad('plaster',[...pts],0,span);
    lower.box('rubble',0,foot-2.43,2.49,span,5.18,6.27);
    lower.box('plaster',0,deck+2.69,-.86,span,7.24,8.13);
    for(const y of [foot+4.33,deck-6.2,deck-.35,deck+6.57])
      course(lower,0,y,3.47+(deck-y)/h*.56,span+.42,1.16,.34,y>deck?'trim':'dressed');
    const bays=span>70?[-.38,-.27,-.14,0,.145,.26,.38]:[-.32,-.14,.12,.32];
    for(const u of bays){
      const X=u*span;
      arch(lower,{x:X,y:deck-9.08,z:4.79,width:Math.min(7.14,span*.105),opening:2.78,
        spring:start===15?5.66:4.88,rise:1.50,h:7.94,depth:1.28,frame:.21,blind:true,surface:'plaster'});
      if(Math.abs(u)>.2||u===0)jharokha(lower,X,deck+1.27,3.35,5.29,3);
      else window(lower,X,deck+2.06,3.31,1.94,2.45);
      lower.box('dressed',X+3.14,deck-4.98,4.15,.34,9.24,.68);
    }
    course(lower,0,deck+7.0,-.38,span+.77,10.95,.46,'paving');
    crenels(lower,0,deck+7.30,3.30,span,1.54);
    b.place(lower,x,0,z,east);
  }
  for(const [x,z,bottom,top,r] of [[61,-57,28,72.0,5.5],[60,15,41,82.5,4.62],[56,89,39,88,5.12],[54,142,44,91,4.62]])
    tower(b,x,z,bottom,top,r,true);
  for(const [x,z,w] of [[51,-5,5.1],[47,56,4.66],[44,120,4.06]])chhatri(b,x,z<15?70.1:z<96?78.4:85.11,z,w);
}

export function buildPalace(materials:Materials){
  const root=new T.Group();
  const batch=(name:string,draw:(b:Batch)=>void)=>{
    const b=new Batch();
    draw(b);
    const group=b.finish(materials,name);
    root.add(group);
    return group;
  };
  const bases:ReturnType<typeof foundation>[]=[];
  batch('Terrace plinths and floor decks',b=>courts.forEach(p=>bases.push(platform(b,p))));
  batch('Jaleb Chowk, east Suraj Pol and west Chand Pol',jalebRanges);
  batch('Double Singh Pol and stair between courts',singhPol);
  batch('Diwan-i-Aam and public court verandas',diwan);
  batch('Ganesh Pol, screened upper storey and arcaded wings',ganeshPol);
  batch('Sheesh Mahal east range and chhatri roof',sheeshMahal);
  batch('Sukh Niwas screened veranda and private garden',b=>{sukhNiwas(b);privateGarden(b);});
  batch('Man Singh Mahal and southern Zenana',zenana);
  batch('Layered Maota elevation, battered plinths and projecting towers',lakeElevation);
  batch('Maota ascent and Chand Pol approach',b=>{
    stair(b,road,8.3);stair(b,westRoad,6.2);
    const gate=new Batch();
    arch(gate,{x:0,y:0,z:0,width:12.2,opening:6.3,spring:3.83,rise:1.85,h:7.86,depth:4.8,frame:.27,surface:'plaster'});
    crenels(gate,0,8.01,2.1,11.98,1.46);
    b.place(gate,128,27.9,-162.4,1.14);
  });
  const links=fortifications(materials);
  root.add(links.group);
  return {root,bases,links};
}
