import * as T from 'three'
import { rim, sites, shores, road } from './layout.js'
import { monuments } from './monuments.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// 11 km per native km fits the long axis south of the other approved sites.
// The anchor is the crest datum. A skirt reaches below the unmodified roof.
export const scale=.011, datum=-180
export const view=[[-306,64,138],[-218,4,-19],40]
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
  polygon(rim,0,0x858049)
  for(const [k,outline] of Object.entries(shores))polygon(outline,.28,0x384f3e)
  function edge([x,z,y=0],[u,v,h=0],w,top,bottom,color){
    const d=Math.hypot(u-x,v-z)
    const g=new T.BoxGeometry(d+.37,top-bottom,w)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+(p.getX(i)>0?h:y))
    add(g.rotateY(-Math.atan2(v-z,u-x)).translate((x+u)/2,(top+bottom)/2,(z+v)/2),color)
  }
  rim.forEach((p,i)=>{
    const q=rim[(i+1)%rim.length]
    edge(p,q,3.4,6.9,-1,0xab8863)
    const g=new T.PlaneGeometry(1,1,1,3),a=g.attributes.position
    const len=Math.hypot(q[0]-p[0],q[1]-p[1])
    for(let j=0;j<8;j++){
      const k=j>>1,r=[0,34,126,188][k],point=j%2?q:p
      a.setXYZ(j,point[0]+(q[1]-p[1])*r/len,[0,-60,-155,-410][k],point[1]-(q[0]-p[0])*r/len)
    }
    add(g,0x766040)
  })
  for(let i=1;i<road.length;i++)edge(road[i-1],road[i],6,.3,-8,0xbf9a73)
  const root=new T.Group()
  const palette={stone:0x977255,trim:0xd6af7f,pale:0xe3c49c,plaster:0xebe3d1,rose:0xc18a63,roof:0x84624c,dark:0x3c2b1c,timbers:0x51371e}
  monuments(root,sites,palette,lod===2?0:1)
  root.updateMatrixWorld(true)
  root.traverse(o=>{if(o.isMesh)add(o.geometry.applyMatrix4(o.matrixWorld),o.material)})
  for(const g of parts){g.deleteAttribute('normal');g.deleteAttribute('uv')}
  const g=mergeGeometries(parts)
  g.computeVertexNormals()
  const result=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide}))
  result.name='Chittorgarh · summit and escarpment'
  result.userData.parse=performance.now()-start
  return result
}
