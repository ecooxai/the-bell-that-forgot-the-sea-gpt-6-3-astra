/** Use regular keyboard events, advancing only the clock from the test host. */
import {strict as assert} from 'node:assert'
import {browser} from './chromium.mjs'
import {mkdirSync} from 'node:fs'
const b=await browser()
const path='tmp/keyboard'
mkdirSync(path,{recursive:true})
try{
 const p=await b.newPage({viewport:{width:900,height:1200},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(4500)
 await p.goto('http://127.0.0.1:5173/?debug=1&play=1&backend='+(process.env.BACKEND||'webgpu'))
 await p.waitForFunction(()=>window.aoi?.ready)
 const press=k=>p.keyboard.press(k)
 const focused=()=>p.evaluate(()=>document.activeElement.dataset.act||document.activeElement.id||document.activeElement.tagName)
 const to=async action=>{
   for(let j=0;j<26;j++){
     if(await focused()===action)return
     await press('Tab')
     assert.ok(await p.evaluate(()=>!!document.activeElement.closest('[role=dialog]')),'Tab escaped a sheet')
   }
   throw Error('Failed to focus '+action+', at '+await focused())
 }
 const step=async() => p.evaluate(()=>{
   const a=window.aoi
   for(let i=0;i<220&&!a.game.state.paused&&!a.game.state.dialogue;i++)a.game.advance(.075)
   a.frame(.04);a.frame(.04)
 })
 await p.evaluate(()=>{window.aoi.manual=true})
 await press('Enter');await to('panel:map')
 await press('Shift+Tab');await press('Tab')
 assert.equal(await focused(),'panel:map')
 await press('Enter')
 await to('route:itsuki')
 await press('Escape')
 assert.equal(await focused(),'panel:map')
 await press('Escape')
 assert.equal(await focused(),'hud')
 await press('Enter');await to('settings');await press('Enter')
 assert.equal(await focused(),'backend')
 await press('Shift+Tab');assert.equal(await focused(),'apply')
 await press('Tab');assert.equal(await focused(),'backend')
 await press('Escape')
 assert.equal(await focused(),'hud')
 await press('m');await to('route:itsuki');await press('Enter')
 await step()
 await to('choose:0')
 await press('Space')
 for(let j=0;j<5&&await p.locator('.ao-dialogue').count();j++)await press('1')
 assert.equal(await p.locator('.ao-dialogue').count(),0)
 console.log('Keyboard focus roundtrip and conversation OK',await focused())
 await p.keyboard.down('w');await step();await p.keyboard.up('w')
 assert.ok(await p.evaluate(()=>window.aoi.game.state.combat&&window.aoi.game.state.paused),'Expected first contact')
 await press('g')
 assert.match(await p.locator('.ao-sheet').innerText(),/Nagi’s Crosswind/)
 await press('Escape')
 await press('3');await press('e');await press('k')
 await to('targetOrder:q2');await press('Enter')
 await press('1');await press('q');await press('k')
 await to('targetOrder:q2');await press('Enter')
 await press('e');await press('k');await to('targetOrder:q2')
 await p.keyboard.down('Shift');await press('Enter');await p.keyboard.up('Shift')
 const orders=await p.evaluate(()=>window.aoi.game.party().map(u=>[u.id,u.orders.map(o=>o.spell||o.kind)]))
 console.log('Orders',JSON.stringify(orders))
 assert.deepEqual(orders[0][1],['thread','gale'])
 assert.deepEqual(orders[2][1],['rain'])
 for(const [width,height] of [[390,844],[844,390],[320,568]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(80)
   await p.evaluate(()=>{window.aoi.frame(.05);window.aoi.frame(.05)})
   await p.screenshot({path:path+'/field-'+width+'.png'})
   await p.locator('.ao-lesson').tap()
   await p.locator('[data-act="back"]').tap()
   await p.locator('[data-act="panel:targets"]').first().tap()
   await p.locator('[data-act="back"]').tap()
 }
 await press('Space')
 assert.ok(await p.evaluate(()=>!window.aoi.game.state.paused))
 assert.deepEqual(errors,[])
 console.log('PASS keyboard-only orders and mobile help/target sheet touch')
}finally{await b.close()}
