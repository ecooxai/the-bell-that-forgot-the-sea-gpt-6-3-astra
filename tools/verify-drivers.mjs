/** Exercise failure paths without changing the site. Only the selected test
 * device operation is disabled. Count all graphics requests before consent. */
import {strict as check} from 'node:assert'
import {browser} from './chromium.mjs'
import {mkdirSync} from 'node:fs'
const b=await browser()
const url=process.env.URL||'http://127.0.0.1:5173/'
const directory='tmp/drivers'
mkdirSync(directory,{recursive:true})
try{
  for(const fault of ['missing','null-adapter','rejected-device','blocked-webgl']){
    const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
    p.setDefaultTimeout(30000)
    const uncaught=[]
    p.on('pageerror',e=>uncaught.push(String(e)))
    await p.addInitScript(mode=>{
      const count=window.graphicRequests={webgl:0,adapter:0,device:0}
      const context=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        if(kind.startsWith('webgl')){
          count.webgl++
          if(mode==='blocked-webgl')return null
        }
        return context.call(this,kind,...args)
      }
      if(mode==='missing'){delete Navigator.prototype.gpu;return}
      if(mode==='blocked-webgl')localStorage.setItem('aoi.settings.v1',JSON.stringify({backend:'webgl'}))
      const request=navigator.gpu.requestAdapter.bind(navigator.gpu)
      navigator.gpu.requestAdapter=async(...opts)=>{
        count.adapter++
        if(mode==='null-adapter')return null
        const adapter=await request(...opts)
        if(adapter&&mode==='rejected-device'){
          adapter.requestDevice=async()=>{count.device++;throw new Error('Device unavailable for this test')}
        }
        return adapter
      }
    },fault)
    try{
      await p.goto(url)
      await p.locator('#switch').waitFor()
      await p.waitForTimeout(320)
      const before=await p.evaluate(()=>window.graphicRequests)
      if(fault==='blocked-webgl'){
        check.ok(before.webgl>0)
        check.equal(before.adapter,0,'No GPU adapter request without consent')
        check.match(await p.innerText('#switch'),/WebGPU/)
      }else{
        check.equal(before.webgl,0,'WebGL context requested without consent')
        if(fault!=='missing')check.ok(before.adapter>0,'The requested adapter path was not reached')
        if(fault==='rejected-device')check.ok(before.device>0,'The requested device path was not reached')
        check.match(await p.innerText('#switch'),/WebGL/)
      }
      await p.screenshot({path:directory+'/'+fault+'.png'})
      await p.tap('#switch')
      await p.locator('#play').waitFor()
      const after=await p.evaluate(()=>window.graphicRequests)
      check.ok(fault==='blocked-webgl'?after.adapter>0:after.webgl>0)
      check.deepEqual(uncaught,[])
      console.log('PASS',fault,'before',JSON.stringify(before),'after',JSON.stringify(after))
    }catch(e){
      console.error(fault,await p.locator('#shell').innerText().catch(()=>''),uncaught)
      throw e
    }finally{await p.close()}
  }
}finally{await b.close()}
