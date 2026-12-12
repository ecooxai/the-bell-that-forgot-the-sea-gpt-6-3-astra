import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {browser} from './chromium.mjs'
const b=await browser()
const folder='tmp/panorama'
mkdirSync(folder,{recursive:true})
try{
 const p=await b.newPage({viewport:{width:900,height:1200},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:5173/?debug=1&play=1&backend='+(process.env.BACKEND||'webgpu'))
 await p.waitForFunction(()=>window.aoi?.ready)
 await p.evaluate(()=>{const a=window.aoi;a.manual=true;a.game.pause(true);a.game.move({x:1,z:9});a.frame(.03)})
 const key=k=>p.keyboard.press(k)
 const snapshot=()=>p.evaluate(()=>{
   const a=window.aoi,s=a.game.state
   return {time:s.time,paused:s.paused,selected:s.selected,orders:a.game.party().map(u=>u.orders),pos:a.camera.position.toArray(),rotation:a.camera.quaternion.toArray()}
 })
 const step=()=>p.evaluate(()=>{for(let i=0;i<4;i++)window.aoi.frame(.04)})
 const shot=name=>p.screenshot({path:folder+'/'+name+'.png'})
 const original=await snapshot()
 assert.ok(original.paused)
 await key('v');await step()
 await shot('quay')
 await p.mouse.move(180,260);await p.mouse.down();await p.mouse.move(488,434,{steps:8});await p.mouse.up()
 await step()
 assert.equal(await p.evaluate(()=>window.aoi.mode),'panorama')
 await shot('orbit')
 await key('Escape')
 assert.equal(await p.evaluate(()=>window.aoi.mode),'play')
 assert.deepEqual(await snapshot(),original)
 await key('Escape')
 await p.locator('[data-act="vista"]').tap()
 await step()
 await p.touchscreen.tap(360,460)
 assert.deepEqual(await snapshot(),original)
 assert.equal(await p.evaluate(()=>window.aoi.mode),'play')
 for(const [index,label] of ['quay','walk','bell','post'].entries()){
   await p.setViewportSize({width:900,height:1200})
   await p.waitForTimeout(80)
   await p.evaluate(n=>{const a=window.aoi;a.game.travel(n);a.frame(.03)},index)
   const initial=await snapshot()
   await key('v');await step();await shot(label)
   await p.setViewportSize({width:844,height:390});await p.waitForTimeout(85)
   await step();await shot(label+'844')
   await p.setViewportSize({width:390,height:844});await p.waitForTimeout(85)
   await step();await shot(label+'390')
   await p.locator('#panorama button').tap()
   assert.deepEqual(await snapshot(),initial)
   console.log(index,label,'one camera, saved selection, paused state and orders unchanged')
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
