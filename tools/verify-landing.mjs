/** A normal tap on the top deck, the ramp and the boat. The renderer and
 * hit targets are the real application. Only the clock advances on demand. */
import {browser} from './chromium.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
const dir='tmp/landing'
mkdirSync(dir,{recursive:true})
const b=await browser()
try{
  const p=await b.newPage({viewport:{width:900,height:1200},hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto((process.env.URL||'http://127.0.0.1:5173/')+'?debug=1&backend=webgpu&play=1')
  await p.waitForFunction(()=>window.aoi?.ready,null,{timeout:20000})
  await p.evaluate(()=>{window.aoi.manual=true})
  const step=async(ticks=0)=>p.evaluate(n=>{
    const a=window.aoi
    for(let i=0;i<n;i++)a.game.advance(1/24)
    for(let i=0;i<5;i++)a.frame(.1)
    return a.game.party().map(u=>[u.id,+u.x.toFixed(2),+u.z.toFixed(2)])
  },ticks)
  const spot=async(x,z,height=0)=>p.evaluate(([x,z,y])=>{
    const a=window.aoi,r=document.getElementById('hud').getBoundingClientRect()
    const point=a.rig.project({x,z},y)
    if(!point)return null
    const world=a.rig.unproject(point.x,point.z)
    const target=document.elementFromPoint(r.left+point.x,r.top+point.z)
    return {x:r.left+point.x,y:r.top+point.z,act:target?.closest('[data-act]')?.dataset.act,world,
      visible:point.x>0&&point.z>0&&point.x<r.width&&point.z<r.height}
  },[x,z,height])
  const shot=tag=>p.screenshot({path:dir+'/'+tag+'.png'})
  const tap=async(x,z,tag)=>{
    const q=await spot(x,z)
    assert.ok(q?.world&&q.visible,'Offscreen '+tag+' '+JSON.stringify(q))
    assert.ok(Math.hypot(q.world.x-x,q.world.z-z)<1e-5,'Bad ray at '+tag)
    if(q.act)await shot(tag+'-blocked')
    assert.equal(q.act,undefined,'Blocked '+tag+' by '+q.act)
    await p.touchscreen.tap(q.x,q.y)
    // At 390 CSS pixels this point is 7.6px above the boat's label.
    // Chromium may retarget the synthetic click to the label after touchend.
    if(tag==='ferry')assert.equal(await p.evaluate(()=>aoi.game.unit('nagi').orders[0]?.kind),'move')
    const result=await step(120)
    console.log(tag,JSON.stringify(result))
    assert.ok(Math.hypot(result[0][1]-x,result[0][2]-z)<.35,'Could not arrive at '+tag)
    await shot(tag)
  }
  const matrix=()=>p.evaluate(()=>aoi.camera.matrixWorld.toArray())
  await p.keyboard.press('1');await step()
  await tap(-5.15,14,'upper')
  await tap(-5.15,18.8,'gangway')
  await tap(-3.77,21.3,'bend')
  await tap(.2,21.3,'ramp')
  await p.keyboard.press('Space');await step()
  const held=await matrix()
  await p.keyboard.press('2');await step()
  assert.deepEqual(await matrix(),held,'Changing character while paused moved the vertical camera')
  await p.keyboard.press('1');await p.keyboard.press('Space');await step()
  for(const [width,height] of [[390,844],[844,390],[320,568],[900,1200]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(120);await step()
    const q=await spot(3.5,21.3)
    assert.ok(q?.world&&q.visible)
    assert.ok(Math.hypot(q.world.x-3.5,q.world.z-21.3)<1e-5)
    await shot('slope-'+width)
  }
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(150);await step()
  await tap(3.75,21.3,'slope-touch')
  await tap(7.2,21.6,'lower')
  await tap(10.4,22.5,'ferry')
  assert.equal(await p.evaluate(()=>!!aoi.game.state.dialogue),false)
  const name=p.locator('button.ao-label[data-act="unit:lastBoat"]')
  await name.waitFor({timeout:1600})
  await name.tap();await step(120);assert.equal(await p.evaluate(()=>aoi.game.state.dialogue?.key),'lastBoat');await shot('mooring')
  for(const [width,height] of [[900,1200],[844,390],[320,568],[390,844]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(115);await step()
    await shot('letter-'+width)
  }
  console.log('Mooring', (await p.locator('body').innerText()).slice(-340))
  await p.locator('[data-act="choose:0"]').tap();await step();await shot('reply')
  await p.locator('[data-act="choose:0"]').tap();await step()
  assert.equal(await p.evaluate(()=>aoi.game.state.story.flags.boatNote),true)
  for(const method of ['keyboard','mouse']){
    await name.waitFor({timeout:3500})
    if(method==='keyboard'){
      await name.focus()
      assert.equal(await p.evaluate(()=>document.activeElement?.dataset.act),'unit:lastBoat')
      await p.keyboard.press('Enter')
    }else await name.click()
    await step(36)
    assert.equal(await p.evaluate(()=>aoi.game.state.dialogue?.key),'lastBoat')
    assert.match(await p.locator('.ao-dialogue').innerText(),/Your handwriting/)
    console.log('PASS deliberate',method,'activation reopens the original handwritten note')
    await p.keyboard.press('1');await step()
  }
  await tap(7.5,21.5,'back-up')
  await tap(4.4,21.3,'climb')
  await tap(1.6,21.3,'climb2')
  await tap(-1.5,21.3,'climb3')
  await tap(-4.8,21.3,'back-bend')
  await tap(-5,17.5,'back-deck')
  await tap(-5,13.75,'mainland')
  assert.deepEqual(errors,[])
  console.log('PASS real pointer orders across all elevations and mobile mooring label')
} catch(e){
 const p=b.contexts().at(-1)?.pages()[0]
 await p?.screenshot({path:dir+'/failure.png'}).catch(()=>{})
 throw e
}finally{await b.close()}
