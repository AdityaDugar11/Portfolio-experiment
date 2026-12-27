// Cache only expensive deterministic samples of the original local relief.
// The renderer still constructs the original topology, UVs, colours and normals.
export function grid(source:string,id:string) {
  const replace=(a:string,b:string)=>{
    if(!source.includes(a))throw Error('Height sample adapter drift: '+id)
    source=source.replace(a,b)
  }
  const prefix='const cache=globalThis.__grid, offset=2*('
  if(id.endsWith('/code-first-phase-05-4d/geometry.ts')){
    replace('const y = rockHeight(x,z);',prefix+'j*columns+i);const y = cache?cache[offset]:rockHeight(x,z);')
    replace('const slope = Math.hypot(rockHeight(x+1.7,z)-y,rockHeight(x,z+1.7)-y);',
            'const slope = cache?cache[offset+1]:Math.hypot(rockHeight(x+1.7,z)-y,rockHeight(x,z+1.7)-y);globalThis.__capture?.push(y,slope);')
  }
  if(id.endsWith('/code-first-phase-05-6b/environment.ts')){
    replace('const y=height(x,z);',prefix+'j*xs.length+i);const y=cache?cache[offset]:height(x,z);')
    replace('const slope=Math.hypot(height(x+2,z)-y,height(x,z+2)-y)*.5;',
            'const slope=cache?cache[offset+1]:Math.hypot(height(x+2,z)-y,height(x,z+2)-y)*.5;globalThis.__capture?.push(y,slope);')
  }
  if(id.endsWith('/code-first-phase-05-8d/terrain.ts')){
    replace('const x=minX+i*density,n=minN+j*density,h=height(x,n);',
            prefix+'j*cols+i);const x=minX+i*density,n=minN+j*density,h=cache?cache[offset]:height(x,n);')
    replace('const grad=Math.abs(height(x+2.5,n)-h)+Math.abs(height(x,n+2.5)-h);',
            'const grad=cache?cache[offset+1]:Math.abs(height(x+2.5,n)-h)+Math.abs(height(x,n+2.5)-h);globalThis.__capture?.push(h,grad);')
  }
  return source
}
