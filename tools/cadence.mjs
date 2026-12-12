/** Real loop timing on an unmodified production build. Excludes boot, settings and warm-up.
 * Each paired 10s sample follows the same path with ordinary keyboard events.
 * Run on the same host + driver profile. This measures requestAnimationFrame, not scanout.
 */
import {browser} from './chromium.mjs'
import {strict as check} from 'node:assert'
import {appendFileSync} from 'node:fs'
const [backend='webgpu',size='900',repeats='3',label='r04']=process.argv.slice(2)
const profile=process.env.GPU||'intel'
const url=process.env.URL||'http://127.0.0.1:4291/'
const b=await browser(profile),errors=[]
try{
  const p=await b.newPage({viewport:{width:900,height:1200}})
  p.setDefaultTimeout(32000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,100))})
  // Record only which graphics context and driver the game itself obtained.
  await p.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...rest){
      const ctx=original.call(this,type,...rest)
      if(ctx && type==='webgl2'){
        const debug=ctx.getExtension('WEBGL_debug_renderer_info')
        window.deviceSeen=debug?ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL):'WebGL 2'
      }
      return ctx
    }
    if(navigator.gpu){
      const adapter=navigator.gpu.requestAdapter.bind(navigator.gpu)
      navigator.gpu.requestAdapter=async (...opts)=>{
        const a=await adapter(...opts)
        if(a)window.deviceSeen=[a.info?.vendor,a.info?.architecture,a.info?.isFallbackAdapter?'software':'hardware'].join(' ')
        return a
      }
    }
  })
  await p.goto(url)
  await p.click('#options')
  await p.selectOption('#backend',backend)
  await p.selectOption('#size',size==='900'?'1':'0')
  if(process.env.AA==='off')await p.uncheck('#antialias')
  await p.click('#apply')
  await p.locator('#play').waitFor()
  await p.reload()
  if(process.env.AA==='off'){
    await p.click('#options')
    check.equal(await p.isChecked('#antialias'),false,'AA preference did not survive restart')
    await p.click('#back')
  }
  await p.click('#play')
  await p.locator('.ao-hud:visible').waitFor()
  await p.waitForTimeout(1600)
  const details=await p.evaluate(()=>({driver:window.deviceSeen,width:document.querySelector('canvas').width,height:document.querySelector('canvas').height}))
  check.equal(details.width,+size)
  const sample=async kind=>{
    const result=p.evaluate(()=>new Promise(resolve=>{
      const intervals=[]
      let start=0,last=0
      requestAnimationFrame(function tick(t){
        if(!start)start=t
        if(last)intervals.push(t-last)
        last=t
        if(t-start<5000)return requestAnimationFrame(tick)
        intervals.sort((a,b)=>a-b)
        const q=f=>+intervals[Math.floor(f*intervals.length)].toFixed(2)
        resolve({frames:intervals.length,elapsedMs:+(t-start).toFixed(1),fps:+(intervals.length*1000/(t-start)).toFixed(1),
          medianMs:q(.5),p95Ms:q(.95),over100:intervals.filter(x=>x>=100).length})
      })
    }))
    if(kind==='moving'){
      for(const k of ['s','a','w','d','a','d']){
        await p.keyboard.down(k);await p.waitForTimeout(700);await p.keyboard.up(k)
      }
    }
    return await result
  }
  for(let i=0;i<+repeats;i++){
    const idle=await sample('idle'),moving=await sample('moving')
    const row={label,aa:process.env.AA||'default',utc:new Date().toISOString(),backend,profile,...details,trial:i+1,idle,moving}
    console.log(JSON.stringify(row))
    appendFileSync('tmp/cadence.jsonl',JSON.stringify(row)+'\n')
  }
  check.deepEqual(errors,[])
}finally{await b.close()}
