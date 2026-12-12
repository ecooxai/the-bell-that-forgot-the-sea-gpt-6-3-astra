/** Sample only the project browser worker and renderer page. Do not attach to desktop Chromium. */
import {browser} from './chromium.mjs'
import {writeFileSync} from 'node:fs'
const b=await browser()
const p=await b.newPage({viewport:{width:900,height:1200}})
const session=await p.context().newCDPSession(p)
const backend=process.env.BACKEND||'webgpu'
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const stats=[]
try{
  await p.goto('http://127.0.0.1:5173/?debug=1&play=1&backend='+backend)
  await p.waitForFunction(()=>window.aoi?.ready,null,{timeout:26000})
  await p.evaluate(()=>window.aoi.manual=true)
  await session.send('Profiler.enable')
  await session.send('Profiler.setSamplingInterval',{interval:1600})
  for(const area of [0,1,3,2]){
    const setup=await p.evaluate(zone=>{
      const a=window.aoi
      const start=performance.now()
      if(zone)a.game.travel(zone)
      a.frame(1/50)
      return {ms:Math.round(performance.now()-start),draws:a.renderer.info.render.drawCalls,tris:a.renderer.info.render.triangles,
        geos:a.renderer.info.memory.geometries,tex:a.renderer.info.memory.textures}
    },area)
    await p.evaluate(async()=>{for(let i=0;i<12;i++){await new Promise(r=>requestAnimationFrame(r));window.aoi.frame(1/50)}})
    await session.send('Profiler.start')
    const summary=await p.evaluate(async()=>{
      const a=window.aoi,ticks=[],cost=[]
      let last=performance.now(),start=last
      while(performance.now()-start<4200){
        await new Promise(r=>requestAnimationFrame(r))
        const now=performance.now(),dt=now-last
        last=now;ticks.push(dt)
        a.rig.rotate(1)
        a.frame(Math.min(dt/1000,.1))
        cost.push(performance.now()-now)
      }
      const percentile=(arr,f)=>+arr.sort((a,b)=>a-b)[Math.floor(arr.length*f)].toFixed(2)
      return {fps:+(ticks.length*1000/(last-start)).toFixed(1),p95:percentile(ticks,.95),drawMedian:percentile(cost,.5),drawP95:percentile(cost,.95)}
    })
    const {profile}=await session.send('Profiler.stop')
    const hits={}
    let total=0
    for(const node of profile.nodes)if(node.hitCount){
      const frame=node.callFrame
      const k=(frame.functionName||'anonymous')+' @ '+(frame.url.split('/').at(-1)||'native').split('?')[0]
      hits[k]=(hits[k]||0)+node.hitCount
      total+=node.hitCount
    }
    const hottest=Object.entries(hits).sort((a,b)=>b[1]-a[1]).slice(0,18).map(([fn,count])=>[fn,+(100*count/total).toFixed(2)])
    const row={backend,area,setup,...summary,hottest}
    stats.push(row)
    console.log(JSON.stringify({...row,hottest:hottest.slice(0,4)}))
  }
  await session.send('Profiler.disable')
  writeFileSync('tmp/cpu-profile-'+backend+'.json',JSON.stringify(stats,null,2))
  if(errors.length)throw new Error(errors.slice(0,3).join('\n'))
}finally{await b.close()}
