/** Inspect five frames of each shot on the live renderer before the full take. */
import {browser} from '../chromium.mjs'
import {mkdirSync} from 'node:fs'
import {prepare,lengths,filmStyle} from './setup.mjs'
const [format='tall',...wanted]=process.argv.slice(2)
const scenes=wanted.length?wanted:['title','quay','heroes','walk','choice','battle','post','keeper']
const [width,height]=format==='tall'?[1000,1200]:[1600,1000]
const folder='tmp/reel/rehearse/'+format
mkdirSync(folder,{recursive:true})
const b=await browser()
try{
  const p=await b.newPage({viewport:{width,height}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const url='http://127.0.0.1:5173/?debug=1&backend=webgpu&width='+width+'&height='+height
  await p.goto(url)
  await p.waitForFunction(()=>window.aoi?.ready)
  for(const scene of scenes){
    const frames=lengths[scene]*24
    const title=['title','heroes','finale'].includes(scene)
    if(title&&await p.evaluate(()=>window.aoi.mode==='play')){await p.goto(url);await p.waitForFunction(()=>window.aoi?.ready)}
    await p.addStyleTag({content:filmStyle})
    await p.evaluate(()=>{for(const id of ['shell','hud'])document.getElementById(id).style.display=''})
    await p.evaluate(prepare,{scene,frames})
    let last=0
    for(let index=0;index<5;index++){
      const toFrame=Math.round(index*(frames-1)/4)
      const status=await p.evaluate(({last,toFrame})=>{
        const a=window.aoi
        for(let n=last;n<=toFrame;n++)window.take(n)
        return {area:a.game.state.area,leader:a.game.unit('nagi').z.toFixed(2),mode:a.mode,combat:a.game.state.combat,dialogue:a.game.state.dialogue?.key}
      },{last,toFrame})
      last=toFrame+1
      if(index===4)console.log(scene,status)
      await p.screenshot({type:'jpeg',quality:88,path:folder+'/'+scene+'-'+index+'.jpg'})
      if(errors.length)throw Error(errors[0])
    }
  }
}finally{await b.close()}
