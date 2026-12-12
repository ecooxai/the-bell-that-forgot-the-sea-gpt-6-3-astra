import * as T from 'three/webgpu'

export type Backend = 'webgpu' | 'webgl'

export async function createRenderer(canvas: HTMLCanvasElement, backend: Backend, antialias=true) {
  if (backend === 'webgpu' && !('gpu' in navigator)) {
    throw new Error('WebGPU is unavailable in this browser. Choose WebGL 2 to continue.')
  }
  const renderer = new T.WebGPURenderer({
    canvas, forceWebGL: backend === 'webgl', antialias, alpha: false,
    powerPreference: 'high-performance', outputBufferType: T.UnsignedByteType
  })

  // Three r187 enables an implicit WebGL fallback. Backend choice here belongs
  // to the player. Let initialization reject so the UI can offer a choice.
  Object.assign(renderer, { _getFallback: null })
  await renderer.init()
  const actual: Backend = 'isWebGPUBackend' in renderer.backend ? 'webgpu' : 'webgl'
  if (actual !== backend) {
    renderer.dispose()
    throw new Error('Requested graphics backend did not initialize.')
  }
  renderer.setClearColor('#add8e6')
  renderer.setPixelRatio(1)
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.NoToneMapping
  return {renderer, actual}
}
