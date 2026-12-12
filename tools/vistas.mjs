/** Use the player's actual View island controls, including the lowest
 * orbit at each cardinal angle, to inspect cutaways and support geometry. */
import {browser} from './chromium.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='tmp/atelier/'+(process.argv[2]||'vistas')
mkdirSync(dir,{recursive:true})
const cameraAngles=[.51,-.61,.34,-.39]
const areas=(process.env.AREAS||'0,1,2,3').split(',').map(Number)
const b=await browser()
try{
  const p=await b.newPage({viewport:{width:900,height:1200}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:5173/?debug=1&play=1&backend='+(process.env.BACKEND||'webgpu'))
  await p.waitForFunction(()=>window.aoi?.ready)
  await p.evaluate(()=>{const a=window.aoi;a.manual=true;a.game.pause(true);a.frame(.016)})
  const step=()=>p.evaluate(()=>{for(let j=0;j<3;j++)aoi.frame(.033)})
  for(const region of areas){
    await p.evaluate(n=>{aoi.game.travel(n);aoi.frame(.033)},region)
    await p.keyboard.press('v');await step()
    const area=await p.locator('#panorama').boundingBox()
    const photo=async id=>{
      await p.screenshot({path:dir+'/'+String(region*5+id).padStart(2,'0')+'.png'})
      console.log(region,id,await p.evaluate(()=>aoi.renderer.info.render.triangles))
    }
    await photo(0)
    let previous=cameraAngles[region]+.005
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2,dx=(a-previous)*area.width/4.2
      const before={x:area.x+area.width*.5+dx*.5,y:area.y+area.height*.54}
      await p.mouse.move(before.x,before.y)
      await p.mouse.down()
      await p.mouse.move(before.x-dx,before.y-(j===0?.372:0)*area.height,{steps:3})
      await p.mouse.up()
      await step()
      await photo(j+1)
      previous=a
    }
    await p.keyboard.press('Escape')
    assert.equal(await p.evaluate(()=>aoi.mode),'play')
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
