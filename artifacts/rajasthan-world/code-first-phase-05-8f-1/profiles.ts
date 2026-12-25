// Every isolation profile differs from the committed cinematic control only
// by the named parameter. Values are in Three.js r174's existing light units.
export type Lighting = {
  label:string; neutral:boolean; hemi:number; sun:number; fog:boolean; exposure:number;
  tone:'aces'|'neutral'; brightness:boolean; warmGround:boolean; shadowFit?:boolean; fogDensity?:number;
};
const A:Lighting={label:'A · 05.8D exact',neutral:false,hemi:1.84,sun:3.16,
  fog:true,exposure:1.03,tone:'aces',brightness:true,warmGround:true};
export const profiles:Record<string,Lighting>={
  A, An:{...A,label:'05.8D neutral',neutral:true,hemi:1.82,sun:2.42},
  B:{...A,label:'B · brightness multiplier off',brightness:false},
  C:{...A,label:'C · fog off',fog:false},
  Dh:{...A,label:'D · hemisphere only',hemi:1.02},
  Ds:{...A,label:'D · directional only',sun:2.10},
  D:{...A,label:'D · reduced both lights',hemi:1.02,sun:2.10},
  E:{...A,label:'E · exposure only',exposure:.76},
  N:{...A,label:'E · neutral tone curve only',tone:'neutral'},
  F:{...A,label:'F · combined candidate',hemi:1.10,sun:2.70,exposure:.91,fog:false,brightness:false},
  H:{...A,label:'Shadow footprint only',shadowFit:true},
  K0:{...A,label:'Calibrated cinematic trial',hemi:1.38,fog:false,brightness:false},
  KH:{...A,label:'Calibrated + local shadows',hemi:1.38,fog:false,brightness:false,shadowFit:true},
  Km:{...A,label:'Calibrated + thin haze',hemi:1.38,fog:true,fogDensity:.00045,brightness:false,shadowFit:true},
  K:{...A,label:'Calibrated cinematic',hemi:1.38,fog:true,fogDensity:.00045,brightness:false,shadowFit:true},
  Kn:{...A,label:'Calibrated neutral',neutral:true,hemi:1.38,sun:2.42,fog:true,fogDensity:.00045,brightness:false,shadowFit:true},
};

export const calibration:Record<string,{tint:number;scale:number;normal:number;ao:number;gain:number;vertical?:number}>={
  base:{tint:0xf6c17c,scale:3.0,normal:.76,ao:.52,gain:1.16},
  ochre:{tint:0xe4b06b,scale:2.5,normal:.51,ao:.47,gain:1.0},
  cream:{tint:0xf1dec0,scale:2.1,normal:.36,ao:.35,gain:1.0},
  dressed:{tint:0xf8dfb5,scale:2.0,normal:.67,ao:.39,gain:1.10},
  red:{tint:0xb66e4c,scale:1.65,normal:.54,ao:.36,gain:1.0},
  roof:{tint:0xc5cbd0,scale:2.9,normal:.52,ao:.44,gain:1.45},
  paving:{tint:0xf0dfc8,scale:2.6,normal:.66,ao:.52,gain:1.50},
  wood:{tint:0xf2e8d7,scale:.76,vertical:1.8,normal:.60,ao:0,gain:1.50},
  fresco:{tint:0xd3a56c,scale:1.7,normal:.27,ao:.36,gain:1.0},
  green_inlay:{tint:0x71917d,scale:1.9,normal:.18,ao:.3,gain:1.0},
  rock:{tint:0xcdb59b,scale:3.0,normal:.82,ao:.55,gain:1.0},
};
