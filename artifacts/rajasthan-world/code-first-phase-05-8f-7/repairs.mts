// Isolated build adapters. Fail on source drift instead of silently skipping a repair.
export function repair(src:string,id:string){
  const patch=(a:string,b:string)=>{
    if(!src.includes(a)) throw Error('Unmatched F7 repair '+id+' '+a)
    src=src.replace(a,b)
  }
  if(id.endsWith('/junagarh/junagarh-realism.ts')) patch("isV4 ? '#f7ece6'", "isV4 ? '#ad877a'")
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
        [[195,51,.52],[214,34,5],[231,14,11],[240,-9,18],[236,-32,26],bridge[0]],
        [[-5,-314,.5],[27,-303,9],[65,-298,16],[111,-294,23],[154,-278,34],[181,-251,46],[185,-224,57],[172,-204,68],[151,-192,77],lowerApproach[0]]
      ]
      export function rockHeight(x:number,z:number){`)
    patch('return height * (1-smooth(.83,1.02,margin)) + .35;',`
      let grade=height * (1-smooth(.83,1.02,margin)) + .35
      if((x>150&&z>-93&&z<96)||(z< -150&&x> -42)){
        const path=nearest(landings[z< -150?1:0],x,z)
        const reach=z< -150?5:8
        const shoulder=path.y-1.2-Math.max(0,path.distance-reach)*.85
        const bank=(1-smooth(reach,reach+32,path.distance))*(z< -150?smooth(150,182,-z):1)
        grade+=(Math.max(.32,shoulder)-grade)*bank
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
      if(x>80&&x<234&&z>177&&z<284){
        const distance=Math.hypot
        const line=[[119,233,76.05],[123,232,75.6],[139,228,73.8],[157,234,71.9],
          [178,240,69.6],[195,231,67.4],[190.46,225,66.6]]
        let best=Infinity,deck=0
        for(let i=1;i<line.length;i++){
          const [a,b,h]=line[i-1],[c,d,k]=line[i],dx=c-a,dz=d-b
          const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
          const r=distance(x-a-dx*t,z-b-dz*t)
          if(r<best){best=r;deck=h+t*(k-h)}
        }
        const apron=deck-2.4-Math.max(0,best-3)*1.08
        const slope=1-smooth(clamp((best-4)/32))
        y+=Math.max(0,apron-y)*slope
        if(v>6&&v<65){
          const flank=1-smooth(clamp((Math.abs(u)-4)/17))
          const along=smooth(clamp((v-6)/13))*(1-smooth(clamp((v-49)/16)))
          y+=Math.max(0,82-(v-5.4)*.424-Math.max(0,Math.abs(u)-4)*1.35-y)*flank*along
        }
      }
      return y;`)
  }
  if(id.endsWith('/code-first-phase-05-6b/fortifications.ts')){
    // Preserve the lower road independently of the hidden alternative Ram Pol assembly.
    patch("documented.add(lowerRoad.finish(materials,'Documented winding approach'),",`g.add(lowerRoad.finish(materials,'Documented winding approach'));
    documented.add(`)
    patch('const lower=line.slice(0,split+1)',`const lower=line.filter(p=>p.z>=232.9 && p.x<=119.1)`)
    patch('p.z>195 && p.z<300','p.z>233 && p.z<300')
    patch('  const upper=[',`
    // Turn from Hanuman through the valley to the actual rotated stair toe.
    const toe=[158+49.22*Math.sin(.72),188+49.22*Math.cos(.72)]
    const path=section([hanuman,[123,232],[139,228],[157,234],[178,240],[195,231],toe],.25,1.1,2.8)
    for(const p of path){
      const t=p.distance/path.at(-1).distance
      p.y=Math.max(p.y,76.05+(66.6-76.05)*t)
      p.base=Math.min(p.base,p.y-2)
    }
    strip(roads,'rubble','paving',path,2.8,.5)
    const upper=[`)
    patch('points:eastWall','points:[[174,183],...eastWall]')
  }
  if(id.endsWith('/code-first-phase-05-6b/forecourt.ts')){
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
  return src
}
