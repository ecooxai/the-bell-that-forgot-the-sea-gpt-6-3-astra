/** Repeatable check using the unedited first-contact save earned on the
 * regular release06 route, or a user-provided storage state fixture. */
import {browser} from './chromium.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
const source=process.env.FIXTURE||'tmp/review2/release06/end.json'
const dir='tmp/keeper-safe'
const app=process.env.URL||'http://127.0.0.1:5173/'
const storageState=JSON.parse(readFileSync(source))
for(const origin of storageState.origins)origin.origin=new URL(app).origin
mkdirSync(dir,{recursive:true})
const b=await browser()
try{
  const p=await b.newPage({viewport:{width:900,height:1200},storageState,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(6000)
  await p.goto(app+'?debug=1&backend=webgpu')
  await p.waitForFunction(()=>window.aoi?.ready,null,{timeout:24000})
  await p.click("#play")
  await p.evaluate(()=>{const a=window.aoi;a.manual=true;if(!a.game.load('battle'))throw Error('Save unavailable')})
  const step=()=>p.evaluate(()=>{for(let i=0;i<4;i++)aoi.frame(.047)})
  const matrix=()=>p.evaluate(()=>aoi.camera.matrixWorld.toArray())
  const points=()=>p.evaluate(()=>{
    const a=window.aoi,p=a.rig.project,r=document.getElementById('hud').getBoundingClientRect()
    return a.game.state.units.filter(u=>u.hp>0).map(u=>{
      const head=p(u,u.id==='kami'?3.2:u.faction==='party'?1.5:1.45)
      const center=p(u,u.id==='kami'?2.6:u.faction==='party'?.96:1.1)
      const x=r.x+center.x,y=r.y+center.z
      const owner=(v)=>document.elementFromPoint(r.x+v.x,r.y+v.z)?.closest('[data-act]')?.dataset.act||''
      return {id:u.id,x,y,body:owner(center),head:owner(head)}
    })
  })
  for(const [width,height] of [[900,1200],[844,390],[390,844],[320,568]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(145);await step()
    const refs=await points()
    console.log(width,refs.map(u=>[u.id,Math.round(u.x),Math.round(u.y),u.body,u.head]))
    await p.screenshot({path:dir+'/'+width+'.png'})
    for(const target of refs){
      assert.equal(target.head,'',target.id+' head obscured')
      assert.equal(target.body,'',target.id+' body obscured')
    }
    for(const id of ['b1','b2','kami'])assert.equal(await p.locator('.ao-status[data-act="unit:'+id+'"]').count(),1,id+' visible label')
    const locked=await matrix()
    await p.keyboard.press('2');await step()
    assert.deepEqual(await matrix(),locked)
    const b1=refs.find(u=>u.id==='b1')
    await p.keyboard.press('e');await step()
    await p.touchscreen.tap(b1.x,b1.y);await step()
    const order=await p.evaluate(()=>aoi.game.unit('ren').orders[0])
    console.log('Order',width,order?.spell,order?.target)
    assert.equal(order?.target,'b1')
    assert.equal(order?.spell,'clapper')
    assert.deepEqual(await matrix(),locked)
    await p.evaluate(()=>{aoi.game.load('battle')});await step()
  }
  const before=await matrix()
  await p.mouse.move(170,262);await p.mouse.down();await p.mouse.move(242,265,{steps:6});await p.mouse.up();await step()
  assert.notDeepEqual(await matrix(),before,'Manual orbit must override the formation shot')
  assert.deepEqual(errors,[])
  console.log('PASS Keeper and seals, tap targets, paused selection and queued action camera lock')
} finally{await b.close()}
