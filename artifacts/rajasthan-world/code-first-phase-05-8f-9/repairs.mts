import {beds} from './bed.mts'
// Isolated build adapters. Fail on source drift instead of silently skipping a repair.
export function repair(src:string,id:string){
  const patch=(a:string,b:string)=>{
    if(!src.includes(a)) throw Error('Unmatched F7 repair '+id+' '+a)
    src=src.replace(a,b)
  }
  if(/05-6b\/(site|fortifications|environment)\.ts$/.test(id))
    src="import {access,templeLinks,grade} from '../code-first-phase-05-8f-9/circulation'\n"+src
  if(id.endsWith('/code-first-phase-05-6b/environment.ts'))
    patch('if(walls.some(line=>', 'if([access,...templeLinks].some(path=>grade(x,z,path).distance<s+5)||walls.some(line=>')
  if(id.endsWith('/code-first-phase-05-6b/environment.ts'))
    patch('if(nearest(x,z,walls[0])', 'if(!clearOfArchitecture(x,z,3.2)||nearest(x,z,walls[0])')
  if(id.endsWith('/code-first-phase-05-6b/environment.ts')){
    for(const depth of ['.30','.35']){
      const token='ledges.push({x,z,y:surface(x,z)-r*'+depth
      patch(token,'if(grade(x,z,access).distance>r+4)'+token)
    }
  }
  if(id.endsWith('/junagarh/junagarh-realism.ts')) patch("isV4 ? '#f7ece6'", "isV4 ? '#9b9187'")
  if(id.endsWith('/junagarh/junagarh-v4-data.ts')){
    // R02 small adjoining ranges. Heights, bays and roof detailing are interpretations.
    patch('V4_PALACE_WINGS: readonly PalaceWingSpec[] = [',`V4_PALACE_WINGS: readonly PalaceWingSpec[] = [
      ...[
        [803857334,-8.85,-5.08,13.83,14.31],
        [803857340,2.03,3.08,15.75,18.14],
        [803857353,.30,1.02,-7.53,-6.39],
        [803857354,1.33,3.07,-7.90,-7.43],
      ].map(([way,x0,x1,z0,z1]):PalaceWingSpec=>({
        id:'r02_'+way,x0,x1,z0,z1,baseY:0,source:'VERIFIED-OSM',
        storeys:[{height:.78,inset:0,material:'red',bays:{side:x1-x0>z1-z0?'N':'E',pitch:.87},chhajja:true,brackets:true}],
        roofParapet:'balustrade'
      })),`)
  }
  if(id.endsWith('/code-first-phase-05-3c/ground.ts')){
    patch('soil * (1.0 - surface.b',`soil * vec3(1.09,.705,.356)
      * (.91+.18*texture2D(map,vMapUv*4.73+vec2(.54,.12)).r) * (1.0 - surface.b`)
  }
  if(id.endsWith('/code-first-phase-05-4d/site.ts')){
    // Interpreted grading only. Keep the internal gate stations and gate indices unchanged.
    patch('export function rockHeight(x: number, z: number) {',`
      export const landings:Level[][]=[
        [[155,70,.66],[176,65,.4],[195,51,.52],[214,34,5],[231,14,11],[240,-9,18],[236,-32,26],bridge[0]],
        [[-48,-320,.72],[-25,-319,.68],[-5,-314,.5],[27,-303,9],[65,-298,16],[111,-294,23],[154,-278,34],[181,-251,46],[185,-224,57],[172,-204,68],[151,-192,77],lowerApproach[0]]
      ]
      export function rockHeight(x:number,z:number){`)
    patch('return height * (1-smooth(.83,1.02,margin)) + .35;',`
      let grade=height * (1-smooth(.83,1.02,margin)) + .35
      if((x>150&&z>-93&&z<96)||(z< -150&&x> -91)){
        const path=nearest(landings[z< -150?1:0],x,z)
        const reach=z< -150?5:8
        const shoulder=path.y-1.2-Math.max(0,path.distance-reach)*.67
        const bank=(1-smooth(reach,reach+58,path.distance))*(z< -150?smooth(150,182,-z):1)
        const beds=(field(x,z,13)-.5)*13+Math.sin(.72*(x*.47+z+path.y)) * 1.5
        grade+=(Math.max(.32,shoulder+smooth(reach,reach+12,path.distance)*beds)-grade)*bank
      }
      return grade;`)
  }
  if(id.endsWith('/code-first-phase-05-4d/architecture.ts')){
    patch('return Math.min(y-height,rockHeight(x,z)-3.2);',`return Math.min(y-height,...[-2.1,0,defense?5.8:3.2].map(w=>{
      const p=sample(t,w,0);return rockHeight(p[0],p[2])-4
    }));`)
    patch('batch.box(stone,x,(a[2]+b[2])/2+y,z,w,h,d,angle);',`
      const section=(t:number,level:number)=>[-1,1].flatMap(side=>[-1,1].map(up=>
        sample(t,outward+side*d/2,level+y+up*h/2)))
      const A=section(0,a[2]), B=section(1,b[2])
      for(const [j,k] of [[0,1],[1,3],[3,2],[2,0]])
        batch.face(stone,[A[j],B[j],B[k],A[k]],offset,length)
      if(!closed && !i)batch.face(stone,[A[0],A[1],A[3],A[2]],0,d)
      if(!closed && i===amount-1)batch.face(stone,[B[2],B[3],B[1],B[0]],0,d)
      ;(globalThis.__rails??=[]).push([a[2],A[0][1],b[2],B[0][1],y-h/2])`)
    patch('import { crest, distance','import { landings, crest, distance')
    patch('const edge = chain.map',`
      if(chain===lowerApproach||chain[0][0]===221){
        const way=landings[chain===lowerApproach?1:0]
        chain=[...way.slice(0,-1),...chain]
      }
      const edge = chain.map`)
  }
  if(id.endsWith('/code-first-phase-05-4d/reconstruction.ts')){
    patch('wall(frontage,southReturn,','wall(frontage,[...southReturn,[53,49,98],[39,48,102]],')
    patch('wall(frontage,northReturn,','wall(frontage,[[76,-124,88],...northReturn],')
    patch('wall(frontage,eastShelf,','wall(frontage,[...eastShelf,[47,32,106]],')
  }
  if(id.endsWith('/code-first-phase-05-6b/site.ts')){
    // Support the interpreted road on the cut hillside. Fade to the untouched valley
    // outside the designed embankment, with a narrow rock shoulder below the paving.
    patch('  return y;',`
      if(x>93&&x<330&&z>115&&z<278){
        for(const line of [access,...templeLinks]){
          const r=grade(x,z,line)
          const w=1-smooth(clamp((r.distance-4.8)/17))
          y+=(r.y-.72-y)*w
        }
        if(v>4&&v<58){
          const w=(1-smooth(clamp((Math.abs(u)-5)/12)))*smooth(clamp((v-4)/3))*(1-smooth(clamp((v-49)/9)))
          y+=(84.1-(v-5.4)*.423-y)*w
        }
      }
      return y;`)
  }
  if(id.endsWith('/code-first-phase-05-6b/site.ts'))
    patch('      return y;',`
      // Excavate the rear threshold, where the old relief stood above the first riser.
      if(v<3&&v>-24&&Math.abs(u)<13){
        const w=(1-smooth(clamp((Math.abs(u+1)-4)/8)))*smooth(clamp((v+24)/4))*(1-smooth(clamp(v/3)))
        y+=(84.35+10*clamp((-v-6)/14.6)-y)*w
      }
      return y;`)
  if(id.endsWith('/code-first-phase-05-6b/fortifications.ts')){
    // Preserve the lower road independently of the hidden alternative Ram Pol assembly.
    patch("documented.add(lowerRoad.finish(materials,'Documented winding approach'),",`g.add(lowerRoad.finish(materials,'Documented winding approach'));
    documented.add(`)
    patch('const lower=line.slice(0,split+1)',`const lower=line.filter(p=>p.z>=232.9 && p.x<=119.1)`)
    patch('p.z>195 && p.z<300','p.z>233 && p.z<300')
    patch('  const upper=[',`
    for(const route of [access,...templeLinks]){
      const half=route===access?2.85:2.1
      const path=section(route.map(([x,z])=>[x,z]),.2,.85,half)
      for(const p of path){
        p.y=grade(p.x,p.z,route).y
        p.base=Math.min(p.base,p.y-2.4)
      }
      strip(roads,'rubble','paving',path,half,.3)
      if(route===access){
        for(const side of [-1,1]){
          const edge=path.filter(p=>p.distance>5&&p.distance<path.at(-1).distance-4)
            .map(p=>({...p,x:p.x+p.nx*side*2.66,z:p.z+p.nz*side*2.66,base:p.y-.24,y:p.y+.46}))
          strip(roads,'dressed','trim',edge,.22,.04)
        }
        const apron=new Batch()
        apron.box('rubble',0,64.21,0,8.6,4.4,6.2)
        apron.box('paving',0,66.49,0,8.65,.20,6.2)
        roads.place(apron,158+52.1*Math.sin(.72),0,188+52.1*Math.cos(.72),.72)
      }
    }
    const upper=[`)
    patch("}else strip(roads,'rubble','paving',line,3.35,.05);",`
      }else {
        for(const p of line){
          const branch=templeLinks.find(b=>Math.hypot(b[0][0]-p.x,b[0][1]-p.z)<6)
          p.y=Math.max(p.y,height(p.x+p.nx*3,p.z+p.nz*3)+.26,height(p.x-p.nx*3,p.z-p.nz*3)+.26)
          if(branch)p.y=branch[0][2]
        }
        strip(roads,'rubble','paving',line,3.35,.05)
      }`)
    patch('points:eastWall','points:[[174,183],...eastWall]')
  }
  if(id.endsWith('/code-first-phase-05-6b/forecourt.ts')){
    patch('for(let i=0;i<64;i++){',`
      for(const side of [-1,1]){
        const end=side<0?[110,171]:[192,149]
        const dx=end[0]-158,dz=end[1]-188
        const u=dx*Math.cos(.72)-dz*Math.sin(.72),v=dx*Math.sin(.72)+dz*Math.cos(.72)
        const x=side*51,z=-9.5,length=Math.hypot(u-x,v-z),a=-Math.atan2(v-z,u-x)
        const run=new Batch()
        const h=height(...end)+4.6-85
        const count=Math.ceil(length/1.45)
        for(let j=0;j<count;j++){
          const t=(j+.5)/count,head=10.1+(h-10.1)*t
          run.box('rubble',length*t,(head-34)/2,0,length/count+.04,head+34,4.1)
          run.box('dressed',length*t,head,0,length/count+.05,.42,4.25)
          run.box('trim',length*t,head+.52,1.7,.92,.74,.66)
        }
        entrance.place(run,x,0,z,a)
      }
      for(let i=0;i<64;i++){`)
    patch('const bottom=-28;',`const bottom=Math.min(-28,...[-4,4].map(u=>height(158+u*Math.cos(.72)+z*Math.sin(.72),188-u*Math.sin(.72)+z*Math.cos(.72))-gateFloor-2));`)
    patch("b.box('rubble',0,top-4.1,0,p.w,8.5,p.d);",`const base=Math.min(top-8,...[-1,1].flatMap(s=>[-1,1].map(t=>{
       const u=p.u+s*p.w/2,v=p.v+t*p.d/2
       return height(158+u*Math.cos(.72)+v*Math.sin(.72),188-u*Math.sin(.72)+v*Math.cos(.72))-3
    })))
    b.box('rubble',0,(top+base-.32)/2,0,p.w,top-base-.32,p.d);`)
    patch("b.box('paving',prev.u-p.u,y-1.1,z,5.5,2.2,.70);",`const base=prev.y-3
        b.box('rubble',prev.u-p.u,(base+y-.24)/2,z,5.48,y-base-.24,.67)
        b.box('paving',prev.u-p.u,y-.12,z,5.5,.24,.70);`)
  }
  if(id.endsWith('/code-first-phase-05-6b/environment.ts'))patch("document.createElement('canvas')",'new OffscreenCanvas(256,256)')
  if(id.endsWith('/code-first-phase-05-8d/terrain.ts')){
    patch('const compass = new T.Color();', 'export {noise as terrainNoise}; const compass = new T.Color();')
    patch('arm:T.Texture}|null) {','arm:T.Texture}|null,prepared?:T.BufferGeometry) {')
    patch('  const verts:number[] = [], uv:number[] = [], colors:number[] = [], indices:number[] = [], rockBlend:number[]=[];',`
    const geometry=prepared??buildRelief(photo)
    const indices=geometry.index!.array`)
    const begin=src.indexOf('  const [minX,minN]=DEM.origin, density=2.5;')
    const end=src.indexOf('  // Keep the terrain',begin)
    if(begin<0||end<begin)throw Error('Amber terrain drift')
    const body=src.slice(begin,end)
    src=src.slice(0,begin)+src.slice(end)+'\nexport function buildRelief(photo:boolean){const verts=[],uv=[],colors=[],indices=[],rockBlend=[];\n'+body+'return geometry;}'
  }
  if(id.endsWith('/code-first-phase-05-1/foundation/terrain.ts')){
    patch('texture.onUpdate = () => bitmap.close();','// Keep the source for context restoration until disposal.')
    patch('const response = await fetch(url, { signal });',`
      const small=/\\.(jpg|bin)$|vegetation-ground-/.test(url)
      const response=await fetch(small?url.replace('/assets/','/regional/'):url,{signal})
      if(response.ok&&url.endsWith('.bin')){
        const bytes=new Uint8Array(await response.arrayBuffer()),n=bytes.length/4
        const words=new Uint32Array(n)
        for(let i=0;i<n;i++)words[i]=bytes[i]|bytes[n+i]<<8|bytes[2*n+i]<<16|bytes[3*n+i]<<24
        const rock=url.includes('aravalli-'),count=words[rock?2:1],end=21+3*count
        for(let i=24;i<end;i++)words[i]+=words[i-3]
        for(let i=end+(rock?2*count:0)+1;i<n;i++)words[i]+=words[i-1]
        return new Response(words.buffer)
      }`)
  }
  return beds(src,id)
}
