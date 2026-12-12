/**
 * Integration checks exercise the real application, including explicit fallback.
 * npm run dev in a second terminal, then npm test. Set URL for a built preview.
 */
import {strict as check} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {browser} from './chromium.mjs'
const base=process.env.URL||'http://127.0.0.1:5173/'
const built=!!process.env.URL
const b=await browser()
const errors=[]
const dir='tmp/smoke'
mkdirSync(dir,{recursive:true})
const appUrl=base+(built?'':'?debug=1')
const byMode=(p,want,timeout=26000)=>p.waitForFunction(m=>document.getElementById('stage')?.dataset.mode===m,want,{timeout})
const checkLayout=async(p,w,h)=>{
  const box=await p.evaluate(()=>{
    const view=document.querySelector('canvas'),r=view.getBoundingClientRect()
    const root=document.getElementById('stage').getBoundingClientRect()
    return {dimensions:[view.width,view.height],css:[r.width,r.height],visible:[root.width,root.height],screen:[innerWidth,innerHeight]}
  })
  const k=box.screen[0]<900?.5:1
  check.deepEqual(box.dimensions,[w,h])
  check.deepEqual(box.css,[w*k,h*k])
  check.deepEqual(box.visible,box.css.map((x,i)=>Math.min(x,box.screen[i])))
}
const setup=async(name,width=900,height=1200,mobile=false)=>{
  const p=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  p.setDefaultTimeout(16000)
  p.on('pageerror',error=>{errors.push(name+' '+String(error.stack).slice(0,400))})
  p.on('console',m=>{if(m.type()==='error')errors.push(name+' '+m.text().slice(0,200))})
  p.on('response',r=>{if(r.status()>=400)errors.push(name+' '+r.status()+' '+r.url())})
  return p
}
async function fallback(){
  const p=await setup('fallback',390,844,true)
  await p.addInitScript(()=>{
    delete Navigator.prototype.gpu
    window.webglRequests=0
    const context=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,...rest){
      if(kind.startsWith('webgl'))window.webglRequests++
      return context.call(this,kind,...rest)
    }
  })
  await p.goto(built?base+'?preview=1&debug=1':appUrl)
  await byMode(p,'error')
  const badge=await p.locator('#iteration').innerText()
  check.match(badge,/Iteration [0-9]+.*[0-9]+\/100/)
  if(built)check.equal(await p.evaluate(()=>window.aoi),undefined)
  const offsets=await p.evaluate(()=>{
    const rect=id=>document.getElementById(id).getBoundingClientRect()
    return [rect('stage').right-rect('iteration').right,rect('stage').bottom-rect('iteration').bottom]
  })
  check.ok(offsets.every(v=>v>=0&&v<=5))
  console.log('PASS lower-right review label',badge)
  check.equal(await p.evaluate(()=>window.webglRequests),0,'must not auto-fallback')
  check.match(await p.locator('#switch').innerText(),/WebGL/i)
  await p.tap('#switch')
  await byMode(p,'title')
  check.ok(await p.evaluate(()=>window.webglRequests)>0)
  await checkLayout(p,900,1200)
  await p.tap('#options')
  await p.selectOption('#size','0')
  await p.selectOption('#orientation','landscape')
  await p.tap('#apply')
  await byMode(p,'title')
  await checkLayout(p,640,480)
  await p.tap('#options')
  await p.selectOption('#size','2')
  await p.tap('#apply')
  await checkLayout(p,1440,1080)
  await p.tap('#play')
  await byMode(p,'play')
  if(!built)check.equal(await p.evaluate(()=>window.aoi.backend),'webgl')
  console.log('PASS missing WebGPU prompts first, explicit WebGL 2 works, touch settings and two landscape resolutions')
  await p.close()
}
async function primary(){
  const p=await setup('primary')
  await p.goto(appUrl)
  await byMode(p,'title')
  await checkLayout(p,900,1200)
  check.equal(await p.locator('#iteration').count(),built?0:1)
  if(!built)check.equal(await p.evaluate(()=>window.aoi.backend),'webgpu')
  else check.equal(await p.evaluate(()=>window.aoi===undefined),true)
  await p.click('#options')
  await p.check('#motion')
  await p.selectOption('#size','5')
  check.match(await p.locator('#pixels').innerText(),/2880 × 3840/)
  await p.keyboard.press('Escape')
  await byMode(p,'title')
  await checkLayout(p,900,1200)
  await p.click('#play')
  await byMode(p,'play')
  check.ok(await p.locator('#hud').isVisible())
  for(const [width,height] of [[1366,768],[899,768],[390,844],[900,1200]]){
    await p.setViewportSize({width,height})
    await p.waitForTimeout(180)
    await checkLayout(p,900,1200)
    if(!built){
      const max=await p.evaluate(()=>{
        const a=window.aoi
        return Math.max(...a.game.state.units.map(u=>{
          const z=a.rig.project(u,0)
          if(!z)return 0
          const w=a.rig.unproject(z.x,z.z)
          return Math.hypot(w.x-u.x,w.z-u.z)
        }))
      })
      check.ok(max<1e-4,'world-to-CSS picking and inverse must match')
    }
  }
  if(!built){
    await p.evaluate(()=>window.aoi.hud.hooks.openSettings())
    await p.selectOption('#backend','webgl')
    await p.click('#apply')
    await byMode(p,'play')
    check.equal(await p.evaluate(()=>window.aoi.backend),'webgl')
    await p.evaluate(()=>window.aoi.hud.hooks.openSettings())
    await p.selectOption('#backend','webgpu')
    await p.click('#apply')
    await byMode(p,'play')
    check.equal(await p.evaluate(()=>window.aoi.backend),'webgpu')
  }
  console.log('PASS WebGPU, display dimensions, keyboard cancel, begin voyage, desktop/narrow/mobile sizing'+(built?'':', picking, live backend swaps'))
  await p.close()
}
try {
  await primary()
  await fallback()
  check.deepEqual(errors,[])
} catch(err) {
  console.error('FAIL',String(err.stack).slice(0,1250),errors.slice(0,3))
  const p=b.contexts().at(-1)?.pages()[0]
  if(p){
    console.log((await p.locator('body').innerText({timeout:1500}).catch(()=>'' )).slice(0,300))
    await p.screenshot({path:dir+'/failure.png',timeout:4000}).catch(()=>{})
  }
  process.exitCode=1
} finally{await b.close()}
