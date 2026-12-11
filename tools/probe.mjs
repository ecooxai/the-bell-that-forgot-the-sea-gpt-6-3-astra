import {browser} from './chromium.mjs'
for (const profile of ['mixed','intel','nvidia','auto','cpu']) {
 let b
 try {
  b=await browser(profile)
  const p=await b.newPage()
  await p.goto('http://127.0.0.1:5173/')
  const data=await Promise.race([p.evaluate(async()=>{
    const gl=document.createElement('canvas').getContext('webgl2')
    const info=gl?.getExtension('WEBGL_debug_renderer_info')
    const adapter=await navigator.gpu?.requestAdapter()
    const device=await adapter?.requestDevice()
    device?.destroy()
    return {gl:info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL),gpu:adapter&&[adapter.info.vendor,adapter.info.architecture,adapter.info.isFallbackAdapter]}
  }),new Promise((_,bad)=>setTimeout(()=>bad('adapter timeout'),8000).unref())])
  console.log(profile,JSON.stringify(data))
 } catch(e){console.log(profile,'failed',String(e).slice(0,240))}finally{await b?.close()}
}
