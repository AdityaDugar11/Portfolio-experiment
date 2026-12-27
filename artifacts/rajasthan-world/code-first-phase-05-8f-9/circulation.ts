// Interpretive routes in native metres. Shared by paving, grading and planting masks.
export const access = [[119,233,76.05],[120.4,227.4,76.05],[125,223,75.6],[136,222,74.2],
  [152,228,72.4],[170,240,70],[182,244,68],[194,242,67],[198,236,66.65],
  [197,232,66.61],[158+49.22*Math.sin(.72),188+49.22*Math.cos(.72),85-63*.292]]
export const templeLinks = [
  [[222,171,86.4],[230,176,87],[236,176,87.36]],
  [[284,156,86],[294,143,85.4],[301.6,137,85.26]]
]
export function grade(x:number,z:number,points:number[][]){
  let distance=Infinity,y=0
  for(let i=1;i<points.length;i++){
    const [a,b,h]=points[i-1],[c,d,k]=points[i],dx=c-a,dz=d-b
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    const r=Math.hypot(x-a-dx*t,z-b-dz*t)
    if(r<distance){distance=r;y=h+t*(k-h)}
  }
  return {distance,y}
}
