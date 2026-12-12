import {browser} from './chromium.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await browser()
const dir='tmp/atelier/skywell-mobile'
mkdirSync(dir,{recursive:true})
try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:5173/?debug=1&play=1&backend='+(process.env.BACKEND||'webgpu'))
  await p.waitForFunction(()=>window.aoi?.ready)
  await p.evaluate(()=>{aoi.manual=true;aoi.game.travel(3);aoi.frame(.033)})
  await p.waitForTimeout(550)
  for(const [name,zoom,yaw] of [['entry',0,0],['high',1200,0],['low',-1800,0],['side',-700,161],['reverse',810,-351]]){
    await p.evaluate(([z,x])=>{
      const {game,rig}=window.aoi
      rig.resetCamera()
      rig.zoom(z);rig.rotate(x)
      for(let j=0;j<47;j++)rig.update(game.state,1/30,false)
      aoi.frame(.033)
    },[zoom,yaw])
    await p.locator('#stage').screenshot({path:dir+'/'+name+'.png'})
    console.log(name,await p.evaluate(()=>aoi.camera.position.toArray().map(n=>n.toFixed(2))))
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
