import { grid } from './grid.mts'
import { repair } from './repairs.mts'
import { defineConfig } from 'vite'
import { resolve } from 'node:path'
const root = import.meta.dirname
// Adapt only the isolated build. Retain F.4's material, lake, batching and shadow code.
export default defineConfig({
  root,
  worker:{plugins:()=>[{enforce:'pre',name:'worker-source',transform(code,id){return grid(repair(code,id),id)}}]},
  publicDir: false,
  cacheDir: resolve(root, 'dist/cache'),
  build: { assetsInlineLimit: 0, emptyOutDir: false },
  plugins: [
    {
      name: 'amber-factory',
      enforce: 'pre',
      transform(source, id) {
        source=grid(source,id)
        if (id.endsWith('/code-first-phase-05-1/foundation/desert-material.ts'))
          return source
            .replace(
              'for (const [name, url, label, srgb] of textures) {',
              'await Promise.all(textures.map(async ([name,url,label,srgb]) => {',
            )
            .replace(
              'uniforms[name] = { value: texture };\n  }',
              'uniforms[name] = { value: texture };\n  }))',
            )
        if (id.endsWith('/code-first-phase-05-6b/environment.ts'))
          return repair(source,id)
            .replace(
              '  const cell=(axis:',
              '  return {mesh,surface:sampleGrid(xs,zs,coords)}; } export function sampleGrid(xs:number[],zs:number[],coords:number[]){ const cell=(axis:',
            )
            .replace('return {mesh,surface};', 'return surface;')
            .replace('function leafTexture()', 'export function leafTexture()')
        if (!id.endsWith('/code-first-phase-05-8f-4/preview.ts')) return repair(source,id)
        function edit(find: string | RegExp, replacement: string) {
          const next = source.replace(find, replacement)
          if (next === source) throw Error('Amber adapter mismatch ' + find)
          source = next
        }
        edit(/const query=.*;/, "const query=new URLSearchParams('view=hero&review=1');")
        edit(
          /^const file=prior\?.*$/m,
          "const file=new URL('./assets/proof.glb',import.meta.url).href;",
        )
        edit("environment(photo,maps.get('rock')??null)", "environment(photo,maps.get('rock')??null,land?.[0].geometry)")
        edit('const state=document.body.dataset;', 'const state={state:""};')
        edit(
          'let dispose:()=>void=()=>{};\nexport const previewReady=async()=>{',
          'export async function amber(renderer,signal,marks,land){',
        )
        edit(/  const renderer=new T.WebGLRenderer.*\n/, '')
        edit(
          'document.body.append(canvas);',
          'const innerWidth=canvas.clientWidth,innerHeight=canvas.clientHeight;',
        )
        edit(
          'const source=await new GLTFLoader().loadAsync(file);',
          `
    const res=await fetch(file,{signal}); if(!res.ok)throw Error('Amber '+res.status);
    const bytes=await res.arrayBuffer(),startParse=performance.now()
    const source=await new GLTFLoader().parseAsync(bytes,'')
    marks.parse=performance.now()-startParse;`,
        )
        edit(
          'const controls=new OrbitControls(camera,canvas);',
          'const controls=new OrbitControls(camera);',
        )
        edit(
          'const architecture=new T.Group();',
          'const architecture=new T.Group(); marks.geometryStart=performance.now();',
        )
        edit(
          'scene.add(architecture);',
          'scene.add(architecture); marks.geometry=performance.now()-marks.geometryStart;',
        )
        edit(/  function invalidate\(\).*$/m, '  function invalidate(){}')
        edit(
          /  function resize\(\)[\s\S]*?  dispose=\(\)=>\{/,
          `
    camera.aspect=innerWidth/innerHeight
    configure({view:'hero'})
    const dispose=()=>{`,
        )

        edit(/    selection.removeEventListener[\s\S]*?    const assets=/, '    const assets=')
        edit(
          /    renderer.dispose\(\);[\s\S]*$/,
          `
    }
    return {scene,architecture,camera,controls,sun,water:env.water,lake,draw,dispose,configure,
      ground:env.group.children[0],recover(){atlas?.refresh();local?.refresh();lake?.invalidate()}}
  }`,
        )
        edit("    window.removeEventListener('resize',resize);", '')
        edit('    controls.dispose();', '    controls.enabled=false;')
        edit(/  \/\/ Keep originals only[\s\S]*?  for\(const item of old\)/, '  for(const item of old)')
        // Yield between independent static preparation phases. The shared renderer is never
        // yielded with a render target bound or an override material active.
        for(const token of ['const env=environment(', 'const current=prior?', 'const noise=current&&photo?', 'const waterMat=(env.water', 'const basin=bank(', 'const lakeInView=visibleLake(']){
          edit(token,'await new Promise(requestAnimationFrame); '+token)
        }
        return source
      },
    },
  ],
})
