/** Platform test only. No simulation access, scene edits or artificial time.
 * "fallback" deliberately removes navigator.gpu before boot. "webgpu" and
 * "webgl" do not simulate adapter availability. RequestAnimationFrame deltas
 * are a browser cadence measurement, not a display refresh guarantee. */
import {strict as assert} from 'node:assert'
import {browser} from './chromium.mjs'
import {mkdirSync} from 'node:fs'
const url=process.env.URL||'http://127.0.0.1:5173/'
const mode=process.argv[2]||'webgpu'
assert(['fallback','webgl','webgpu'].includes(mode))
const b=await browser(), errors=[]
const dir='tmp/review/platform'
mkdirSync(dir,{recursive:true})
try{
 const p=await b.newPage({viewport:{width:900,height:1200},hasTouch:true})
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,220))})
 if(mode==='fallback')await p.addInitScript(()=>{
   delete Navigator.prototype.gpu
   window.__reviewWebGLRequests=0
   const context=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(kind,...rest){
     if(kind.startsWith('webgl'))window.__reviewWebGLRequests++
     return context.call(this,kind,...rest)
   }
 })
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:25000})
 await p.locator('#play,#switch').first().waitFor({timeout:26000})
 if(mode==='fallback'){
   await p.waitForTimeout(900)
   assert.match(await p.locator('#switch').innerText(),/WebGL/)
   assert.equal(await p.evaluate(()=>window.__reviewWebGLRequests),0)
   await p.screenshot({path:dir+'/fallback.png'})
   await p.tap('#switch')
   await p.locator('#play').waitFor({timeout:26000})
   assert((await p.evaluate(()=>window.__reviewWebGLRequests))>0)
   console.log('PASS no WebGL request before consent when WebGPU deliberately unavailable')
 }else{
   if(await p.locator('#switch').count())await p.tap('#switch')
   await p.locator('#play').waitFor({timeout:26000})
   await p.tap('#options')
   const initial=await p.inputValue('#backend')
   if(mode==='webgpu')assert.equal(initial,'webgpu')
   await p.selectOption('#backend',mode)
   await p.tap('#apply')
   await p.locator('#play').waitFor({timeout:26000})
   console.log(mode,'fresh default',initial)
 }
 await p.tap('#play')
 await p.locator('.ao-hud:visible').waitFor()
 const sample=async(ms,action)=>{
   const frames=p.evaluate(duration=>new Promise(resolve=>{
     const deltas=[]
     let start=0,last=0
     requestAnimationFrame(function frame(t){
       if(!start)start=t
       if(last)deltas.push(t-last)
       last=t
       if(t-start<duration)requestAnimationFrame(frame)
       else {
         const n=deltas.length
         deltas.sort((a,b)=>a-b)
         resolve({n,elapsed:Math.round(t-start),fps:+(1000*n/(t-start)).toFixed(1),medianMS:+deltas[n>>1].toFixed(1),p95MS:+deltas[Math.floor(.95*n)].toFixed(1),over100MS:deltas.filter(x=>x>=100).length})
       }
     })
   }),ms)
   if(action)await action()
   return frames
 }
 await p.waitForTimeout(1200)
 if(mode!=='fallback'){
   console.log('idle',await sample(5000))
   const run=async k=>{await p.keyboard.down(k);await p.waitForTimeout(775);await p.keyboard.up(k)}
   console.log('move',await sample(5000,async()=>{for(const k of ['s','a','w','d','a','d'])await run(k)}))
   await p.keyboard.press('4')
   await p.keyboard.press('m')
   await p.locator('button[data-act="route:itsuki"]:visible').last().click()
   await p.locator('.ao-speaker').waitFor()
   await p.keyboard.press('1');await p.keyboard.press('1');await p.keyboard.press('1');await p.keyboard.press('1')
   assert.match(await p.locator('.ao-goal').innerText(),/ferryman/i)
   console.log('PASS return from quay edge after sustained movement')
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
