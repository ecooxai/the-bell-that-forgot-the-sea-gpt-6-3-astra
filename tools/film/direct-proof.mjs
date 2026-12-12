import {browser} from '../chromium.mjs'
import {captureDirect,setupDirect} from './direct.mjs'
const b=await browser()
const p=await b.newPage({viewport:{width:1600,height:1000}})
const dir='tmp/reel/direct-test'
await setupDirect(p,dir)
try{
  const backend=process.env.BACKEND||'webgpu'
  await p.goto('http://127.0.0.1:5173/?debug=1&backend='+backend+'&width=1600&height=1000')
  await p.waitForFunction(()=>window.aoi?.ready,null,{timeout:24000})
  await p.evaluate(()=>{
    const a=window.aoi
    a.manual=true
    a.camera.clearViewOffset()
    window.take=i=>{
      const angle=-.31+i*.016
      a.camera.position.set(8.75*Math.sin(angle),2.29,10.63+8.75*Math.cos(angle))
      a.camera.lookAt(0,1,10.63)
      a.camera.updateMatrixWorld(true)
      a.demo.state.time+=1/24
      for(const u of a.demo.state.units)u.animTime+=1/24
      a.render(1/24)
    }
    window.take(0)
  })
  await p.waitForTimeout(280)
  for(const method of ['jpeg','record','ivf']){
    const count=method==='jpeg'?12:42
    try{console.log(await p.evaluate(captureDirect,{method,count,name:backend+'-'+method}))}
    catch(e){console.error(String(e).slice(0,350));process.exitCode=1}
  }
}finally{await b.close()}
