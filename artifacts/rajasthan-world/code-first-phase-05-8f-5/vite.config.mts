import {defineConfig} from 'vite'
import {resolve} from 'node:path'
const root=import.meta.dirname
// The F.4 viewer closes over its scene. Expose only the review handles in the isolated bundle.
export default defineConfig({root,publicDir:false,cacheDir:resolve(root,'dist/cache'),
 build:{assetsInlineLimit:0,emptyOutDir:false,rollupOptions:{input:{index:resolve(root,'index.html'),detail:resolve(root,'detail.html')}}},
 plugins:[{name:'amber-review-adapter',enforce:'pre',transform(source,id){
  if(!id.endsWith('/code-first-phase-05-8f-4/preview.ts'))return
  function insert(find:string,replacement:string){
    if(!source.includes(find))throw Error('F.4 source changed: '+find)
    source=source.replace(find,replacement)
  }
  insert('const source=await new GLTFLoader().loadAsync(file);',`
    const response=await fetch(file,{signal:window.lifetime.signal});
    if(!response.ok)throw Error('Amber asset '+response.status);
    const bytes=await response.arrayBuffer(),parseStart=performance.now();
    const source=await new GLTFLoader().parseAsync(bytes,'');
    window.parseMs=performance.now()-parseStart;`)
  insert('sun.shadow.mapSize.setScalar(mobile?1024:2048)','sun.shadow.mapSize.setScalar(window.shadowSize)')
  insert('renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<760?1:1.35))','renderer.setPixelRatio(window.resolution)')
  insert('configure({view:config.view});\n  draw();',`configure({view:config.view});
    if(lake)env.water.getRenderTarget().setSize(...window.reflection);
    window.rig={renderer,scene,camera,sun,controls,architecture,draw,dispose:()=>dispose(),
      water:env.water,lake,nearDetails,config,configure,extra:[noise,local?.texture,atlas?.texture,shore?.texture,...(current?.textures||[])]};
    draw();`)
  insert('if(lost)return;\n    requested=false;', 'if(lost)return;\n    window.updateTier?.(); requested=false;')
  insert("config.details==='full'||camera.position.distanceTo(controls.target)<modelDiameter","config.details==='full'")
  insert('const file=prior?', 'const file=prior?') // Keep the full-quality control unchanged.
  source=source.replace(/^const file=prior\?.*$/m,"const file=new URL('./assets/proof.glb',import.meta.url).href;")
  return source
 }}]})
