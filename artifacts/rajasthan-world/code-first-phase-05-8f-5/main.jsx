import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {regional,sites} from './map'
import {info,measure,release,tick} from './metrics'
import './style.css'
const params=new URLSearchParams(location.search)
const quality=params.get('q')||(innerWidth<700?'mobile':'desktop')
const names=sites.map(s=>s.fort.replace(' Fort',''))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function Atlas(){
 const canvas=useRef(),host=useRef(),[selected,setSelected]=useState(-1),[status,setStatus]=useState('Preparing the relief…'),[failed,setFailed]=useState(false),[ready,setReady]=useState(false)
 useEffect(()=>{
  let rig,frame,active=-1,focus=-1,token=0,controller,recovery=false
  const lifetime=new AbortController(),{signal}=lifetime
  const history=[]
  function layout(index=focus){
   if(!rig)return
   focus=index
   const points=rig.fit(index)
   document.querySelectorAll('.site').forEach((button,i)=>{
    const [x,y]=points[i]
    button.style.left=(x+1)*50+'%';button.style.top=(1-y)*50+'%'
    button.classList.toggle('large',index===i)
    button.hidden=index!==-1&&index!==i
   })
   rig.draw()
  }
  function remove(){
   controller?.abort()
   if(frame){
    const counts=frame.contentWindow?.study?.close()
    history.push(counts||{id:active,cancelled:true})
    if(history.length>32)history.shift()
    frame.remove();frame=null
   }
  }
  async function select(id,regionalOnly=false){
   const current=++token
   remove();setSelected(id);active=id;setReady(false)
   if(!rig){setStatus(id<0?'Select a fort to inspect its regional silhouette.':names[id]+' · '+sites[id].title);return}
   layout(id)
   if(id<0||regionalOnly){setStatus('');return}
   const start=performance.now()
   setStatus('Loading '+names[id]+'…')
   controller=new AbortController()
   const abort=controller.signal
   const f=document.createElement('iframe')
   frame=f;f.title=names[id]+' exterior';f.allow='none'
   f.src='/detail.html?id='+id+'&q='+quality+'&view=hero&review=1'
   host.current.append(f)
   try{
    while(!f.contentWindow?.study){
     await tick();abort.throwIfAborted()
     const doc=f.contentDocument
     if(doc?.body?.dataset.state==='error'||performance.now()-start>40000)throw Error(doc?.querySelector('#status')?.textContent||'Loading timed out')
    }
    const study=f.contentWindow.study
    if(!reduced.matches){
     study.distance(1.48)
     f.classList.add('visible')
     const began=performance.now()
     for(let t=0;t<1;){
      await tick();abort.throwIfAborted()
      t=Math.min(1,(performance.now()-began)/650)
      study.distance(1+.48*(1-t)**2)
     }
    }else f.classList.add('visible')
    if(current!==token)return
    setReady(true);setStatus('')
    return performance.now()-start
   }catch(e){
    if(abort.aborted)return
    remove();setStatus('Detail unavailable. Select another fort or retry.');console.error(e)
   }
  }
  function teardown(){
   remove();lifetime.abort()
   if(!rig)return
   const before={...rig.renderer.info.memory}
   release(rig.scene,rig.extra);rig.renderer.dispose();rig.renderer.forceContextLoss()
   return {before,after:{...rig.renderer.info.memory}}
  }
  window.atlas={select,history,layout,teardown,detail:()=>frame?.contentWindow?.study,
    info:()=>({...info(rig),quality,ready:window.mapReady,reduced:reduced.matches}),measure:(mode,n)=>measure(rig,mode,n),
    lose(){const e=rig.renderer.getContext().getExtension('WEBGL_lose_context');e.loseContext();setTimeout(()=>e.restoreContext(),350)}}
  const target=canvas.current
  async function start(){
   try{
    if(!target.getContext('webgl2',{antialias:true,powerPreference:'high-performance'}))throw Error('WebGL 2 unavailable')
    rig=await regional(target,signal,quality)
    layout()
    await tick();await tick()
    window.mapReady=performance.now();setStatus('');document.body.dataset.state='ready'
    window.addEventListener('resize',()=>layout(),{signal})
    target.addEventListener('webglcontextlost',e=>{e.preventDefault();recovery=true;setStatus('Restoring terrain…');document.body.dataset.state='lost'},{signal})
    target.addEventListener('webglcontextrestored',()=>{if(recovery){layout();setStatus('');document.body.dataset.state='ready';recovery=false}},{signal})
   }catch(e){setFailed(true);setStatus('3D unavailable · Select a fort to inspect its silhouette.');document.body.dataset.state='fallback'}
  }
  start()
  window.addEventListener('pagehide',e=>{if(!e.persisted)teardown()},{signal})
  return teardown
 },[])
 return <main className={failed?'fallback':''}>
  <header><div><strong>The Living Signal</strong> <span> / Rajasthan</span></div>
   <nav aria-label="Exterior selection">{['Map',...names].map((label,i)=><button key={label} aria-pressed={selected===i-1} onClick={()=>window.atlas.select(i-1)}>{label}</button>)}</nav></header>
  <section ref={host} aria-label="Rajasthan relief and fort study">
   <canvas ref={canvas} aria-label="Rajasthan relief"/>
   {sites.map((s,i)=><button key={s.fort} className="site" aria-label={s.fort} onClick={()=>window.atlas.select(i)}><img alt="" src={'/markers/'+i+'.webp'}/><span>{names[i]}</span></button>)}
   {failed&&selected>=0&&<img className="still" src={'/markers/'+selected+'.webp'} alt={names[selected]+' silhouette'}/>}
  </section>
  <footer><span role="status">{status||(ready?'Drag to orbit · Scroll or pinch to zoom':selected<0?'Choose a fort':'Regional silhouette')}</span>
  {ready&&<nav><button onClick={()=>window.atlas.select(selected,true)}>Regional</button><button onClick={()=>window.atlas.detail().distance(1.48)}>Approach</button><button onClick={()=>window.atlas.detail().distance(1)}>Detail</button>{selected===3&&<button onClick={()=>window.atlas.detail().view('kyari')}>Kesar Kyari</button>}</nav>}
  <small>© OpenStreetMap contributors · Natural Earth · Copernicus DEM</small></footer>
 </main>
}
createRoot(document.getElementById('root')).render(<Atlas/>)
