import {browser} from './chromium.mjs'
import {strict as check} from 'node:assert'
import {mkdirSync} from 'node:fs'
const dir='tmp/hud'
mkdirSync(dir,{recursive:true})
const b=await browser(),errors=[]
const base='http://127.0.0.1:5173/?debug=1&play=1&backend='+(process.env.BACKEND||'webgpu')
const p=await b.newPage({viewport:{width:900,height:1200},hasTouch:true})
p.setDefaultTimeout(7000)
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
const tap=action=>p.locator('[data-act="'+action+'"]:visible').first().tap()
const key=k=>p.keyboard.press(k)
const shot=name=>p.locator('#stage').screenshot({path:dir+'/'+name+'.png'})
const advance=(seconds=0)=>p.evaluate(seconds=>{
  const a=window.aoi
  for(let n=0;n<30*seconds;n++){
    a.game.advance(1/30)
    a.rig.update(a.game.state,1/30,false)
  }
  a.frame(.001)
},seconds)
const dialogue=async(k)=>check.equal(await p.evaluate(()=>window.aoi.game.state.dialogue?.key??null),k)
const layout=async(name)=>{
  const problems=await p.evaluate(()=>{
    const hud=document.querySelector('#hud').getBoundingClientRect()
    return [...document.querySelectorAll('.ao-dock button,.ao-barTop button,.ao-side button')].filter(el=>{
      const b=el.getBoundingClientRect()
      return b.width&&(b.left<hud.left-.1||b.right>hud.right+.1||b.bottom>hud.bottom+.1||b.top<hud.top-.1||el.clientWidth+2<el.scrollWidth)
    }).map(el=>el.dataset.act)
  })
  console.log(name,'overflow',problems)
}
try{
  await p.goto(base)
  await p.waitForFunction(()=>window.aoi?.ready&&window.aoi.mode==='play',undefined,{timeout:30000})
  await p.evaluate(()=>{window.aoi.manual=true;window.aoi.frame(.05)})
  await shot('portrait');await layout('portrait')
  await tap('unit:itsuki');await advance(1)
  await dialogue('itsuki');await shot('talk')
  await tap('choose:0');await dialogue('letter')
  await key('1');await dialogue('debt')
  await tap('choose:0');await dialogue('commission')
  await tap('choose:0');await dialogue(null)
  await key('m');await shot('map')
  await tap('route:ume');await advance(5)
  await dialogue('ume')
  await key('1');await key('1');await dialogue(null)
  await key('i');await shot('inventory');await key('Escape')
  await tap('panel:menu');await shot('menu')
  await tap('panel:save');await tap('saveNow')
  check(await p.evaluate(()=>window.aoi.game.saveInfo('manual')?.rank===1))
  await key('4');await key('m');await tap('route:ledger')
  await advance(4)
  check(await p.evaluate(()=>window.aoi.game.state.combat&&window.aoi.game.state.paused),'battle did not pause')
  await shot('paused')
  await key('3');await key('e')
  check.equal(await p.evaluate(()=>window.aoi.hud.activeSkill),'rain')
  await shot('rain')
  const victim=await p.evaluate(()=>{
    const a=window.aoi
    const e=a.game.enemies(true).find(u=>a.rig.project(u,1)?.z>160)
    if(!e)return null
    return a.rig.project(e,1)
  })
  check(victim,'No projected foe in view')
  await p.mouse.move(victim.x+12,victim.z+15)
  await advance(.3)
  await shot('preview')
  await p.mouse.click(victim.x,victim.z)
  check(await p.evaluate(()=>window.aoi.game.unit('mio').orders.length>0),'Mio targeting failed')
  await tap('panel:orders')
  check.match(await p.locator('.ao-sheet').innerText(),/Glass Rain/)
  await tap('difficulty:story')
  await tap('difficulty:voyage')
  await tap('pace')
  await tap('pace')
  await key('Escape')
  await key('Space');await advance(.65)
  await shot('impact')
  await advance(3.9)
  await shot('danger')
  await p.evaluate(()=>{window.aoi.game.newGame();window.aoi.frame(.001)})
  for(const [w,h]of [[1366,768],[390,844],[320,560],[600,300]]){
    await p.setViewportSize({width:w,height:h})
    await advance()
    await shot('view'+w);await layout('view'+w)
    if(w===390){
      await tap('panel:map');await shot('map390')
      await tap('route:itsuki');await advance(2)
      await dialogue('itsuki');await shot('talk390')
      await p.evaluate(()=>{window.aoi.game.newGame();window.aoi.frame(.001)})
    }
  }
  check.deepEqual(errors,[])
  console.log('PASS keyboard, touch, NPC dialogue, map navigation, saving, pause, spell targeting')
}catch(e){
  console.error(String(e.stack).slice(0,600),errors.slice(0,3))
  await shot('failure').catch(()=>{})
  process.exitCode=1
}finally{await b.close()}
