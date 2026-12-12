/** Focused camera fixture. Enter actual scripts via the developer-only host.
 * This checks framing, separately from the full route's progression tests. */
import {browser} from './chromium.mjs'
import {mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const dir='tmp/film-dialogue'
mkdirSync(dir,{recursive:true})
const b=await browser()
try{
 const p=await b.newPage({viewport:{width:900,height:1200}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:5173/?debug=1&play=1&backend='+(process.env.BACKEND||'webgpu'))
 await p.waitForFunction(()=>window.aoi?.ready)
 await p.evaluate(()=>{window.aoi.manual=true;window.aoi.game.route('reunion')})
 const view=async label=>{
   for(const [width,height] of [[900,1200],[390,844],[844,390],[320,568],[1440,800]]){
     await p.setViewportSize({width,height})
     await p.waitForTimeout(75)
     const shot=await p.evaluate(()=>{
       const a=window.aoi
       for(let i=0;i<5;i++)a.frame(1/20)
       const rect=document.querySelector('.ao-dialogue').getBoundingClientRect()
       return {key:a.game.state.dialogue.key,room:a.rig.conversation.room,y:a.camera.position.y,
         visible:rect.top>0&&rect.bottom<=window.innerHeight+1}
     })
     assert.ok(shot.visible,JSON.stringify(shot))
     if(label==='toma')assert.ok(shot.y< -2)
     console.log(label,width,shot.key,shot.room,shot.y)
     await p.screenshot({path:dir+'/'+label+'-'+width+'.png'})
   }
 }
 await p.evaluate(()=>{const a=window.aoi;a.frame(1/30);a.game.choose(1);a.frame(1/30);a.game.choose(0)})
 await view('toma')
 await p.evaluate(()=>{for(let i=0;i<12;i++)window.aoi.frame(.1)})
 await view('landed')
 await p.evaluate(()=>{
   const a=window.aoi,g=a.game
   g.choose(0);a.frame(.03);g.choose(0)
   g.travel(2)
   g.move({x:11.5,z:5.5})
   for(let i=0;i<450&&!g.state.dialogue;i++)g.advance(1/60)
   if(!g.state.dialogue)g.route('keeperIntro')
 })
 await view('keeper')
 await p.evaluate(()=>window.aoi.game.choose(0))
 await view('letter')
 await p.evaluate(()=>{
   const a=window.aoi
   a.rig.conversation.enabled=false
   a.rig.update(a.game.state,.04,false,true)
   if(a.camera.position.y<6)throw Error('Overhead setting failed')
 })
 assert.deepEqual(errors,[])
}finally{await b.close()}
