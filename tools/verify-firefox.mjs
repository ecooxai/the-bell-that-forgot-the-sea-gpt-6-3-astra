/** Run with Xvfb and Playwright Firefox. No debug API or simulated clock. */
import {firefox} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('tmp/firefox',{recursive:true})
const b=await firefox.launch({headless:false,firefoxUserPrefs:{'dom.webgpu.enabled':false,'webgl.force-enabled':true,'webgl.disabled':false}})
const p=await b.newPage({viewport:{width:900,height:900}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message.slice(0,320)))
p.on('console',m=>{if(m.type()==='error')console.log('Console',m.text().slice(0,240))})
p.setDefaultTimeout(24000)
try {
 await p.addInitScript(()=>{
   window.requests=0
   const original=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(name,...args){
     if(name.startsWith('webgl'))window.requests++
     return original.call(this,name,...args)
   }
 })
 const press=key=>p.keyboard.press(key)
 const click=act=>p.locator('[data-act="'+act+'"]').first().click()
 const mode=w=>p.waitForFunction(x=>document.querySelector('#stage')?.dataset.mode===x,w)
 await p.goto(process.env.URL||'http://127.0.0.1:4294/')
 await mode('error')
 assert.equal(await p.evaluate(()=>window.requests),0)
 await p.click('#switch')
 await mode('title')
 assert.ok(await p.evaluate(()=>window.requests>0))
 const model=await p.evaluate(()=>{
   const gl=document.querySelector('canvas').getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)
 })
 console.log('PASS Firefox',b.version(),'consent first, then WebGL2',model)
 await p.click('#options');await p.check('#motion');await p.selectOption('#size','0')
 await p.click('#apply');await mode('title')
 await p.click('#play');await mode('play')
 await press('m');await click('route:itsuki')
 await p.waitForSelector('.ao-dialogue')
 await p.waitForTimeout(900)
 await p.screenshot({path:'tmp/firefox/itsuki.png'})
 for(let i=0;i<7&&await p.locator('.ao-dialogue').count();i++)await click('choose:0')
 await p.waitForSelector('.ao-dialogue',{state:'hidden'})
 console.log('PASS map movement and normal dialogue completion')
 await p.keyboard.down('w')
 try{await p.waitForSelector('.ao-lesson')}finally{await p.keyboard.up('w')}
 await press('1');await press('q');await press('k');await click('targetOrder:q2')
 await p.screenshot({path:'tmp/firefox/contact.png'})
 await press('Enter');await click('panel:save');await click('saveNow')
 await p.waitForFunction(()=>localStorage.getItem('aoi-bell-v1-manual'))
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('aoi-bell-v1-manual')))
 assert.equal(saved.state.combat,true)
 assert.equal(saved.state.units.find(u=>u.id==='nagi').orders[0].spell,'thread')
 assert.deepEqual(errors,[])
 console.log('PASS first contact, order Red Thread, open menu and persist manual combat save')
} catch(e) {
 console.error('Error',e.message.slice(0,480),'Body', (await p.locator('body').innerText().catch(()=>'' )).slice(0,600),errors)
 await p.screenshot({path:'tmp/firefox/failure.png'}).catch(()=>{})
 process.exitCode=1
} finally{await b.close()}
