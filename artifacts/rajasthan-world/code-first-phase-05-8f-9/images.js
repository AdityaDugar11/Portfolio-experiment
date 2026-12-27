import { Texture } from 'three'
import lists from './prefetch.json'
// Decoded bitmaps stay valid through a WebGL restore and close on departure.
// Reuse only the common Kumbhalgarh / Amber subset with a hard decoded byte cap.
const shared = new Map(), limit = 16 * 1024 * 1024
let resident = 0
const reusable = new Set(lists[2].filter((x) => lists[3].includes(x)))
export function prefetch(id, signal, marks) {
  const images = new Map(), owned = new Set(), base = performance.now()
  marks.images = []
  let disposed=false
  async function read(url, name) {
    if(shared.has(name)){
      marks.images.push({name,cache:true})
      return shared.get(name)
    }
    const response=await fetch(url,{signal,priority:'low'})
    if(!response.ok)throw Error('Texture '+response.status+' '+name)
    const blob=await response.blob(),begin=performance.now()
    const image=await createImageBitmap(blob,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
    if(signal.aborted||disposed){
      image.close()
      throw signal.reason??new DOMException('Superseded','AbortError')
    }
    marks.images.push({name,ready:performance.now()-base,decode:performance.now()-begin})
    const bytes=image.width*image.height*4
    if(reusable.has(name)&&!shared.has(name)&&resident+bytes<=limit){
      shared.set(name,image)
      resident+=bytes
    }else owned.add(image)
    marks.sharedBytes=resident
    return image
  }
  function request(url,name){
    if(!images.has(name)){
      const task=read(url,name)
      task.catch(()=>{})
      images.set(name,task)
    }
    return images.get(name)
  }
  for(const name of lists[id])request('/assets/'+name,name)
  async function reader(url){
    const name=url.split('/').pop()
    const image=await request(url,name)
    signal.throwIfAborted()
    const t=new Texture(image)
    t.name=name
    t.needsUpdate=true
    return t
  }
  reader.dispose=()=>{
    disposed=true
    for(const image of owned)image.close()
    owned.clear()
    images.clear()
  }
  return reader
}
export function clearImages(){
  for(const image of shared.values())image.close()
  shared.clear()
  resident=0
}
