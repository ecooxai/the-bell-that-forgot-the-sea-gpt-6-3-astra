import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {browser} from './chromium.mjs'
const b=await browser()
mkdirSync('tmp/distant',{recursive:true})
try{
 const p=await b.newPage({viewport:{width:900,height:1200},hasTouch:true})
 await p.goto('http://127.0.0.1:5173/?debug=1&backend='+(process.env.BACKEND||'webgpu')+'&play=1')
 await p.waitForFunction(()=>window.aoi?.ready)
 await p.evaluate(()=>{
  const a=window.aoi,g=a.game
  a.manual=true
  g.move({x:0,z:-6})
  for(let j=0;j<450&&!g.state.paused;j++)g.advance(1/30)
  if(!g.state.paused||!g.state.combat)throw Error('First contact not reached')
  a.rig.update(g.state,.1,false,true)
  a.rig.zoom(-1200)
  a.rig.pan(1350,0)
 })
 for(const [width,height] of [[900,1200],[390,844],[844,390],[320,568]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(80)
   await p.evaluate(()=>{const a=window.aoi;a.rig.update(a.game.state,.1,false,true);a.frame(.04);a.frame(.04)})
   console.log(width,await p.evaluate(()=>{
     const a=window.aoi
     return a.game.enemies(true).map(u=>[u.id,a.rig.project(u,1)])
   }))
   const hint=p.locator('.ao-distant')
   await hint.waitFor({timeout:3000})
   const bounds=await hint.boundingBox()
   assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=height+1)
   await p.screenshot({path:'tmp/distant/paused-'+width+'.png'})
   console.log(width,await hint.innerText())
   await hint.tap()
   const selected=p.locator('[data-act="targetOrder:q2"]')
   assert.match(await selected.innerText(),/Salt husk B/)
   await selected.tap()
   assert.equal(await p.evaluate(()=>window.aoi.game.state.target),'q2')
   await p.evaluate(()=>{const a=window.aoi;a.game.selectAll();a.frame(.04);a.frame(.04)})
 }
}finally{await b.close()}
