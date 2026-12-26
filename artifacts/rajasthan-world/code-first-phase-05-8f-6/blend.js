import * as T from 'three'
// Short same-pose framebuffer dissolve. The map and every inspection tier are live meshes.
export async function dissolve(renderer, draw, change, signal, instant) {
  if (instant) {
    change()
    draw()
    return
  }
  const { width, height } = renderer.domElement
  const frame = new T.FramebufferTexture(width, height)
  draw()
  renderer.copyFramebufferToTexture(frame)
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { frame: { value: frame }, amount: { value: 1 } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'varying vec2 v;uniform sampler2D frame;uniform float amount;void main(){gl_FragColor=vec4(texture2D(frame,v).rgb,amount);}',
    }),
  )
  quad.frustumCulled = false
  const camera = new T.Camera()
  try {
    change()
    draw()
    const start = performance.now()
    while (!signal.aborted) {
      const t = (performance.now() - start) / 210
      draw()
      if (t >= 1) break
      quad.material.uniforms.amount.value = 1 - t
      renderer.autoClear = false
      renderer.render(quad, camera)
      renderer.autoClear = true
      await new Promise(requestAnimationFrame)
    }
  } finally {
    renderer.autoClear = true
    frame.dispose()
    quad.geometry.dispose()
    quad.material.dispose()
  }
}
