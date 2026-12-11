import {browser} from './chromium.mjs'
const b=await browser()
const [backend='webgpu',w='900',h='1200',mode='play',area='0']=process.argv.slice(2)
const p=await b.newPage({viewport:{width:+w,height:+h}})
const errs=[]
p.on('pageerror',e=>errs.push(String(e).slice(0,180)))
p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,180))})
try{
  const init=performance.now()
  await p.goto('http://127.0.0.1:5173/?debug=1&backend='+backend+'&width='+w+'&height='+h+(mode==='play'?'&play=1':''))
  await p.waitForFunction(()=>window.aoi?.ready,null,{timeout:24000})
  if(+area)await p.evaluate(n=>window.aoi.game.travel(n),+area)
  const warmup=Math.round(performance.now()-init)
  await p.waitForTimeout(950)
  const results=await p.evaluate(async()=>{
    const a=window.aoi
    a.manual=true
    const r=a.renderer
    const frames=[]
    const start=performance.now()
    let time=start
    let draws=0,tris=0,geos=0,tex=0
    while(performance.now()-start<3800){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      const now=performance.now(),dt=now-time
      frames.push(dt)
      time=now
      a.frame(Math.min(dt/1000,.07))
      draws=Math.max(draws,r.info.render.drawCalls)
      tris=Math.max(tris,r.info.render.triangles)
      geos=Math.max(geos,r.info.memory.geometries)
      tex=Math.max(tex,r.info.memory.textures)
    }
    const elapsed=performance.now()-start
    frames.sort((a,b)=>a-b)
    const ms=x=>+frames[Math.floor(frames.length*x)].toFixed(2)
    return {backend:a.backend,mode:a.mode,draws,tris,geos,tex,fps:+(frames.length*1000/elapsed).toFixed(1),medianMs:ms(.5),p95Ms:ms(.95),count:frames.length,heapMB:Math.round((performance.memory?.usedJSHeapSize||0)/1048576)}
  })
  console.log(JSON.stringify({...results,area:+area,w:+w,h:+h,warmup,errors:errs.slice(0,2)}))
  if(errs.length)process.exitCode=1
}finally{await b.close()}
