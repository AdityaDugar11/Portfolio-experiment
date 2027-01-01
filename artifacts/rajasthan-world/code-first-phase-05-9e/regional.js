import * as T from 'three'
import { rim, sites, shores, road, paths } from './layout.js'
import { monuments } from './monuments.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// One scale applies to every axis. The eastern toe narrows near the state rim.
// Review only. A separate illustration scale applies to the entire site.
const percent=Number(new URLSearchParams(location.search).get('scale'))
export const scale=.0176*([100,102,115,125,135].includes(percent)?percent:102)/100, datum=-180
export const view=[[-287,46,84],[-212,9,-39],39]
export const approach=[[-691,159,-638],[-408,-53,-753],46]
export const panorama=[[-3920,1770,1620],[0,-50,545],43]
export function miniature(lod){
  const start=performance.now(), parts=[]
  function add(g,hex){
    const c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(3*n)
    for(let j=0;j<n;j++) c.toArray(a,j*3)
    g.setAttribute('color',new T.BufferAttribute(a,3))
    parts.push(g)
  }
  function polygon(line,y,color){
    const g=new T.ShapeGeometry(new T.Shape(line.map(([x,z])=>new T.Vector2(x,-z))))
    add(g.rotateX(-Math.PI/2).translate(0,y,0),color)
  }
  polygon(rim,0,0x926334)
  for(const [k,outline] of Object.entries(shores))polygon(outline,.28,0x234e49)
  function edge([x,z,y=0],[u,v,h=0],w,top,bottom,color){
    const d=Math.hypot(u-x,v-z)
    const g=new T.BoxGeometry(d+.37,top-bottom,w)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+(p.getX(i)>0?h:y))
    add(g.rotateY(-Math.atan2(v-z,u-x)).translate((x+u)/2,(top+bottom)/2,(z+v)/2),color)
  }
  const profile=(i,k)=>{
    const [x,z]=rim[i],prev=rim[(i+rim.length-1)%rim.length],next=rim[(i+1)%rim.length]
    const dx=next[0]-prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz)
    const reach=x>210&&z>900?9:132+25*Math.sin(i*4.61)
    const r=reach*[0,.09,.27,.6,1][k]
    return [x+dz*r/len,[0,-44,-86,-155,-340][k],z-dx*r/len]
  }
  rim.forEach((p,i)=>{
    const j=(i+1)%rim.length,q=rim[j]
    edge(p,q,4.8,8,-5,0xffda95)
    for(let k=0;k<4;k++){
      const g=new T.PlaneGeometry(),a=g.attributes.position
      ;[profile(i,k),profile(j,k),profile(i,k+1),profile(j,k+1)].forEach((v,t)=>a.setXYZ(t,...v))
      add(g,[0x804224,0x472a19,0x733c21,0x483221][k])
    }
    const n=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/115)
    for(let b=0;b<n;b++)add(new T.CylinderGeometry(8,11,18,8).translate(p[0]+(q[0]-p[0])*b/n,1,p[1]+(q[1]-p[1])*b/n),0xc09261)
  })
  for(const line of paths)for(let i=1;i<line.length;i++)edge(line[i-1],line[i],4,.55,-1,0xcaa373)
  for(let i=1;i<road.length;i++)edge(road[i-1],road[i],6,.3,-8,0xbf9a73)
  const root=new T.Group()
  const palette={temple:0xf3ca92,carved:0xdaa366,path:0xb49368,retaining:0x836248,stone:0x977255,trim:0xd6af7f,pale:0xe3c49c,plaster:0xebe3d1,rose:0xc18a63,roof:0x84624c,dark:0x3c2b1c,timbers:0x51371e}
  monuments(root,sites,palette,lod===2?0:1)
  root.updateMatrixWorld(true)
  root.traverse(o=>{if(o.isMesh)add(o.geometry.applyMatrix4(o.matrixWorld),o.material)})
  for(const g of parts){g.deleteAttribute('normal');g.deleteAttribute('uv')}
  const g=mergeGeometries(parts)
  g.computeVertexNormals()
  const result=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide}))
  result.material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 sitePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsitePoint=position;')
    s.fragmentShader='varying vec3 sitePoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=sitePoint.xz;
      float dry=sin(p.x*.017+sin(p.y*.022))*cos(p.y*.011)+.48*sin(dot(p,vec2(.041,.036)));
      if(abs(sitePoint.y)<.05)diffuseColor.rgb*=vec3(.94+dry*.35,.98+dry*.29,.84+dry*.11);
      if(sitePoint.y< -1.)diffuseColor.rgb*=.82+.16*sin(sitePoint.y*.18+dry);
    `)
  }
  result.name='Chittorgarh · summit and escarpment'
  result.userData.parse=performance.now()-start
  return result
}
