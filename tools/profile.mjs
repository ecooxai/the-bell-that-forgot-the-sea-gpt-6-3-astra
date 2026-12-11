import {browser} from './chromium.mjs'
const backend=process.env.BACKEND||'webgpu'
const b=await browser()
const p=await b.newPage({viewport:{width:900,height:1200}})
p.on('pageerror',e=>console.log('page error',String(e).slice(0,100)))
try{
  await p.goto('http://127.0.0.1:5173/?debug=1&play=1&backend='+backend)
  await p.waitForFunction(()=>window.aoi?.ready,null,{timeout:30000})
  const data=await p.evaluate(async()=>{
    const a=window.aoi
    a.manual=true
    const results=[]
    const measure=samples=>{
      const sorted=[...samples].sort((a,b)=>a-b)
      const average=samples.reduce((n,v)=>n+v,0)/samples.length
      return [+average.toFixed(2),+sorted[Math.floor(samples.length*.95)].toFixed(2)]
    }
    const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    for(const variant of ['full','no-hud','half-buffer','full-again']){
      const ui=variant!=='no-hud',half=variant==='half-buffer'
      document.getElementById('hud').hidden=!ui
      a.renderer.setSize(half?450:900,half?600:1200,false)
      for(let warm=0;warm<25;warm++){await raf();a.frame(1/60)}
      const frame=[],sim=[],world=[],draw=[],hud=[]
      const start=performance.now()
      let t=start
      while(performance.now()-start<3200){
        await raf()
        const now=performance.now(),delta=now-t
        frame.push(delta)
        t=now
        const dt=Math.min(delta/1000,.1)
        a.game.advance(dt)
        a.rig.update(a.game.state,dt,false)
        const lastSim=performance.now()
        a.world.update(a.game.state,dt,a.camera)
        const lastWorld=performance.now()
        a.renderer.render(a.scene,a.camera)
        const lastRender=performance.now()
        if(ui)a.hud.render(dt)
        sim.push(lastSim-now);world.push(lastWorld-lastSim);draw.push(lastRender-lastWorld);hud.push(performance.now()-lastRender)
      }
      results.push({variant,fps:+(1000/measure(frame)[0]).toFixed(1),frame:measure(frame),sim:measure(sim),world:measure(world),draw:measure(draw),hud:measure(hud)})
    }
    return results
  })
  console.log('mean and p95 ms / '+backend)
  for(const row of data)console.log(JSON.stringify(row))
}finally{await b.close()}
