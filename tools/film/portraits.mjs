/** Photograph all four islands with the normal controls. Hide the return
 * button and caption, leaving every water line and cutaway as rendered. */
import {browser} from '../chromium.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='tmp/reel/portraits'
mkdirSync(dir,{recursive:true})
const b=await browser()
const names=['KiteQuay','GlassreedWalk','HollowBelfry','SunkenPost']
try{
  const p=await b.newPage({viewport:{width:900,height:1200}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto((process.env.FILM_URL||'http://127.0.0.1:5173/')+'?debug=1&play=1&backend=webgpu')
  await p.waitForFunction(()=>window.aoi?.ready)
  await p.addStyleTag({content:'#panorama,#iteration{opacity:0!important}'})
  await p.evaluate(()=>{const a=window.aoi;a.manual=true;a.game.pause(true);a.frame(.016)})
  const step=()=>p.evaluate(()=>{for(let j=0;j<4;j++)aoi.frame(.033)})
  for(const [region,name] of names.entries()){
    await p.evaluate(n=>{aoi.game.travel(n);aoi.frame(.033)},region)
    await p.keyboard.press('v');await step()
    assert.equal(await p.evaluate(()=>aoi.mode),'panorama')
    await p.mouse.move(450,600)
    const capture=async suffix=>{
      await step()
      await p.screenshot({path:dir+'/'+name+suffix+'.png'})
      console.log(name,suffix)
    }
    await capture('-initial')
    await p.mouse.wheel(0,[88,42,108,71][region])
    await p.waitForTimeout(140)
    await capture('-wide')
    for(let i=0;i<(region===3?4:2);i++)await p.keyboard.press('ArrowDown')
    for(let i=0;i<[2,4,2,2][region];i++)await p.keyboard.press(region===0||region===2?'ArrowLeft':'ArrowRight')
    await capture('-low')
    await p.keyboard.press('Escape')
    assert.equal(await p.evaluate(()=>aoi.mode),'play')
    await step()
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
