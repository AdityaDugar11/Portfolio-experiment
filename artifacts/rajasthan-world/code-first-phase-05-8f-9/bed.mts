// Adapters run in both the bake and worker. Keep station coordinates and
// heights in the historical sources. Reconstruct only the contact geometry.
export function beds(src:string,id:string) {
  function patch(from:string,to:string) {
    if (!src.includes(from)) throw Error('Footing adapter drift '+id+' '+from)
    src=src.replace(from,to)
  }
  if(id.endsWith('/code-first-phase-05-4d/geometry.ts')){
    patch('import { crest, field','import { landings, crest, field')
    patch('nearest(bridge,x,z).distance<8','landings.some(line=>nearest(line,x,z).distance<8)||nearest(bridge,x,z).distance<8')
  }
  if(id.endsWith('/code-first-phase-05-4d/architecture.ts')){
    patch('wall(approaches,[[121,-195,86],[102,-196,86],[86,-195,87],[75,-196,88]],6,false,false);','')
    patch('wall(approaches,[[75,-187,91],[87,-185,91],[106,-185,89],[121,-184,88]],7,false,false);','')
    patch('if(chain===lowerApproach||','const east=chain===lowerApproach, entry=landings[1].length-1; if(east||')
    patch('    for (const [a,b] of [[left,forwardLeft],[forwardRight,right]]) {',`
    // Use exactly the same mitres as the paving. The historic gate positions
    // remain on the original centerline. Widen the coping into two wings.
    if(east && i<=entry+2){
      for(const sign of [-1,1]){
        const section=(station:number)=>{
          const [offset]=edge[station], inside=offset(sign)
          const rise=Math.min(1,Math.max(0,(station-entry+2)/2))
          const outside=offset(sign*(1+2*(.47+rise*.96)/width))
          const top=inside[1]+.48+rise*(sign<0?1.52:3.24)
          return [inside,pointAbove(inside,top),pointAbove(outside,top),outside]
        }
        const a=section(i-1),b=section(i)
        const span=Math.hypot(a[0][0]-b[0][0],a[0][2]-b[0][2])
        let floor=Math.min(a[0][1],b[0][1])-2
        for(let j=0;j<=Math.ceil(span);j++)for(const k of [0,3]){
          const t=j/Math.ceil(span)
          floor=Math.min(floor,rockHeight(a[k][0]*(1-t)+b[k][0]*t,a[k][2]*(1-t)+b[k][2]*t)-3)
        }
        a[3]=pointAbove(a[3],floor);b[3]=pointAbove(b[3],floor)
        for(let k=0;k<3;k++){
          const face=[a[k],b[k],b[k+1],a[k+1]]
          batch.face(k===1?'trim':'defense',sign<0?face.reverse():face,0,span,k===1)
        }
        // Close the two abutments, including the tapered first cap.
        if(i===1)batch.face('defense',[pointAbove(a[0],floor),a[1],a[2],a[3]],0,1.43)
        if(i===entry+2)batch.face('defense',[b[3],b[2],b[1],pointAbove(b[0],floor)],0,1.43)
      }
      continue
    }
    for (const [a,b] of [[left,forwardLeft],[forwardRight,right]]) {`)
    patch('const foot=(p: Point) => pointAbove(p,Math.min(p[1]-1.3,rockHeight(p[0],p[2])-2));',`
      const steps=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2]))
      let bottom=Math.min(a[1],b[1])-2
      for(let j=0;j<=steps;j++){
        const t=j/steps
        bottom=Math.min(bottom,rockHeight(a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t)-3)
      }
      const foot=(p:Point)=>pointAbove(p,bottom);`)
  }
  if(id.endsWith('/code-first-phase-05-6b/fortifications.ts')){
    // Turn into the Vijay arch along its normal. The centre and rotation of the
    // gate are unchanged. The two short returns overlap its outer stone piers.
    patch('points:[[174,183],...eastWall]', 'points:[[174,183],...eastWall,[483.8,351.16]]')
    patch('points:perimeter,', 'points:[[494.2,356.84],...perimeter],')
    patch('of [approach,templeWalk].entries()', 'of [approach,[...templeWalk.slice(0,-1),[464,322],[480,335],[492,341],[493.8,345.22],[489,354],[487.56,356.63]]].entries()')
    patch('type Sample=', 'let builtSurface=height; const roadLevels=new Map<string,number>(); type Sample=')
    patch('const b=new Batch(),roads=', 'roadLevels.clear();const b=new Batch(),roads=')
    patch('const y=height(p.point[0],p.point[1]);', "const y=(roadLevels.get(p.point.join(','))??height(p.point[0],p.point[1])+.3)-.08;")
    patch('p.z>233 && p.z<300).map(p=>({...p,y:Math.max(p.y,documentedHeight(p.x,p.z)+.32)}))', "p.z>233 && p.z<300).map(p=>({...p,y:roadLevels.get(p.x+','+p.z)??p.y}))")
    patch('strip(lowerRoad,', 'lower.at(-1)!.y=access[0][2];strip(lowerRoad,')
    patch('  const main=new Batch()', '  builtSurface=surface; const main=new Batch()')
    patch('for(let i=0;i<12;i++){\n    const a=i*Math.PI/6;',`
    for(let r=radius;r>0;r-=1)for(let i=0;i<Math.ceil(2*Math.PI*r);i++){
      const a=i*2*Math.PI/Math.ceil(2*Math.PI*r);`)
    patch('y=Math.min(y,surface(x+Math.cos(a)*radius,z+Math.sin(a)*radius));','y=Math.min(y,builtSurface(x+Math.cos(a)*r,z+Math.sin(a)*r));')
    patch("batch.cylinder('rubble',x,z,bottom,", `globalThis.__witness?.drums.push([x,z,bottom,radius*1.27,detail?34:12])
    batch.cylinder('rubble',x,z,bottom,`)
    patch('  return y-2.6;', '  return y-3.25;')
    patch('half:number, batter:number){',`half:number, batter:number){
    // Grade the entire swept footprint against the exact triangulation.
    // Share the lower of the two adjacent cut levels at each joint.
    if(surface==='rubble'){
      const width=half+batter, cross=Math.ceil(width*2/.68)
      const lift=line.map(()=>0)
      for(let i=1;i<line.length;i++){
        const a=line[i-1],b=line[i]
        const n=Math.max(2,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.9))
        let foot=Infinity,clear=0
        for(let j=0;j<=n;j++){
          const t=j/n
          for(let k=0;k<=cross;k++){
            const d=(2*k/cross-1)*width
            const x=(a.x+d*a.nx)*(1-t)+(b.x+d*b.nx)*t
            const z=(a.z+d*a.nz)*(1-t)+(b.z+d*b.nz)*t
            const h=builtSurface(x,z)
            foot=Math.min(foot,h-2.8)
            // Evaluate the actual diagonal of the paving quad, also at bends.
            const q=k/cross, u=half*(1-t-2*Math.max(0,q-t)),v=half*(t-2*Math.min(t,q))
            const crown=builtSurface((1-t)*a.x+t*b.x+u*a.nx+v*b.nx,(1-t)*a.z+t*b.z+u*a.nz+v*b.nz)
            clear=Math.max(clear,crown+(batter===.05?.28:.12)-(a.y*(1-t)+b.y*t))
          }
        }
        a.base=Math.min(a.base,foot);b.base=Math.min(b.base,foot)
        lift[i-1]=Math.max(lift[i-1],clear)
        lift[i]=Math.max(lift[i],clear)
      }
      // Taper cuts over neighbouring sections without stair-stepping the deck.
      for(let i=1;i<line.length;i++)lift[i]=Math.max(lift[i],lift[i-1]-.23*(line[i].distance-line[i-1].distance))
      for(let i=line.length-2;i>=0;i--)lift[i]=Math.max(lift[i],lift[i+1]-.23*(line[i+1].distance-line[i].distance))
      for(let i=0;i<line.length;i++){
        line[i].y+=lift[i]
        if(batter===.05)roadLevels.set(line[i].x+','+line[i].z,line[i].y)
      }
      globalThis.__witness?.runs.push({half,batter,line:line.map(({x,z,nx,nz,y,base})=>[x,z,nx,nz,y,base])})
    }`)
  }
  return src
}
