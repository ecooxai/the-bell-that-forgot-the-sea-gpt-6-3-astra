/** Reproduce the southern skiff crossing a close ferry orbit.
 * Uses a fixed clock only to sample the same moving hull each time. */
import {browser} from './chromium.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='tmp/ferry-orbit'
mkdirSync(dir,{recursive:true})
const b=await browser()
try{
  const p=await b.newPage({viewport:{width:900,height:1200}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto((process.env.URL||'http://127.0.0.1:5173/')+'?debug=1&play=1&backend='+(process.env.BACKEND||'webgpu'))
  await p.waitForFunction(()=>window.aoi?.ready)
  const shot=async tag=>{await p.waitForTimeout(65);await p.screenshot({path:dir+'/'+tag+'.jpg',quality:92})}
  await p.evaluate(()=>{
    const a=window.aoi,g=a.game
    a.manual=true;g.selectAll();g.use('lastBoat')
    for(let i=0;i<600&&!g.state.dialogue;i++)g.advance(1/30)
    if(g.state.dialogue?.key!=='lastBoat')throw Error('Did not reach the lower deck')
    g.choose(1)
    for(let i=0;i<16;i++)a.frame(.05)
  })
  await shot('ordinary')
  await p.evaluate(()=>{aoi.rig.zoom(-650);aoi.rig.rotate(-345*3)})
  for(const [tag,dx] of [['west',0],['left',65],['right',-130],['reverse',455]]){
    const {yaw,visible}=await p.evaluate(offset=>{
      const a=window.aoi
      a.rig.rotate(offset)
      for(let i=0;i<18;i++)a.frame(.05)
      return {yaw:a.rig.facing(),visible:a.world.island.horizon.boats[3].visible}
    },dx)
    assert.equal(visible,false,tag)
    if(tag==='west')assert(Math.abs(yaw-4.945)<.003)
    await shot(tag)
    console.log(tag,yaw)
  }
  await p.evaluate(()=>{const a=window.aoi;a.game.travel(2);for(let i=0;i<12;i++)a.frame(.05)})
  await shot('belfry')
  assert.deepEqual(errors,[])
  console.log('PASS ferry, zoom -650, four orbit bearings, Belfry')
}finally{await b.close()}
