/** Repeat region and renderer lifecycles on actual devices. Observe release
 * of per-map resources. Heap samples are diagnostics, not pass thresholds. */
import {browser} from './chromium.mjs'
import {strict as check} from 'node:assert'
const b=await browser(),p=await b.newPage({viewport:{width:900,height:1200}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
p.setDefaultTimeout(25000)
const cdp=await p.context().newCDPSession(p)
const play=()=>p.waitForFunction(()=>window.aoi?.ready&&window.aoi.mode==='play')
const sample=async()=>{
  await cdp.send('HeapProfiler.collectGarbage')
  const heap=await cdp.send('Runtime.getHeapUsage')
  const data=await p.evaluate(()=>{
    const a=window.aoi,mem=a.renderer.info.memory
    return {backend:a.backend,area:a.game.state.area,objects:a.scene.children.length,canvases:document.querySelectorAll('#view').length,
      geos:mem.geometries,textures:mem.textures,frameCalls:a.renderer.info.render.calls,closeups:a.rig.conversation.enabled,
      reduced:a.game.state.reducedMotion,arrival:!document.querySelector('#arrival').hidden}
  })
  check.equal(data.canvases,1)
  check.equal(data.objects,1)
  console.log(JSON.stringify({...data,heapMiB:+(heap.usedSize/1048576).toFixed(2),bufferMiB:+(heap.backingStorageSize/1048576).toFixed(2)}))
}
try{
  await p.goto('http://127.0.0.1:5173/?debug=1&play=1')
  await play()
  await p.evaluate(()=>window.aoi.game.travel(1))
  await p.locator('#arrival').waitFor({state:'visible'})
  await p.screenshot({path:'tmp/arrival.png'})
  await p.locator('#arrival').waitFor({state:'hidden'})
  await sample()
  for(const [backend,aa] of [['webgl',false],['webgpu',true],['webgpu',false],['webgpu',true]]){
    await p.evaluate(()=>window.aoi.hud.hooks.openSettings())
    await p.selectOption('#backend',backend)
    await p.locator('#antialias').setChecked(aa)
    await p.uncheck('#motion')
    await p.uncheck('#closeups')
    await p.click('#apply')
    await play()
    const seen=await p.evaluate(()=>{
      const a=window.aoi,stats=[]
      a.manual=true
      for(const area of [3,2,0,1]){
        a.game.travel(area)
        a.frame(.016)
        stats.push([a.renderer.info.memory.geometries,a.renderer.info.memory.textures])
      }
      a.manual=false
      return stats
    })
    console.log('regions 3/2/0/1',JSON.stringify(seen))
    await p.waitForTimeout(180)
    await sample()
    check.equal(await p.evaluate(()=>window.aoi.backend),backend)
    check.ok(await p.evaluate(()=>window.aoi.game.state.reducedMotion&&!window.aoi.rig.conversation.enabled))
    await p.evaluate(()=>window.aoi.game.travel(0))
    await p.waitForTimeout(160)
    check.equal(await p.locator('#arrival').isVisible(),false)
  }
  check.deepEqual(errors,[])
  console.log('PASS single stage, graphics transitions, region returns and reduced motion')
}catch(e){
  console.log('errors',errors.slice(0,4))
  throw e
}finally{await b.close()}
