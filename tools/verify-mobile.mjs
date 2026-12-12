/**
 * Browser inputs only. In the development harness the clock is stepped forward
 * between taps so the test doesn't rely on shared GPU timings. No commands or
 * state edits are sent to the game. The camera takes the same 30 Hz steps.
 */
import {browser} from './chromium.mjs'
import {strict as check} from 'node:assert'
import {mkdirSync} from 'node:fs'
const ward=process.env.WARD==='1'
const watch=!ward&&process.env.WATCH==='1'
const dir=ward?'tmp/ward-mobile':watch?'tmp/dispatch':'tmp/mobile'
mkdirSync(dir,{recursive:true})
const b=await browser(),errors=[]
const base='http://127.0.0.1:5173/?debug=1&backend='+(process.env.BACKEND||'webgl')
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
p.setDefaultTimeout(7000)
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
const tap=action=>p.locator('button[data-act="'+action+'"]:visible').first().tap()
const shot=name=>p.locator('#stage').screenshot({path:dir+'/'+name+'.png'})
const get=()=>p.evaluate(()=>{
  const s=window.aoi.game.state
  return {paused:s.paused,combat:s.combat,area:s.area,key:s.dialogue?.key,choices:s.dialogue?.options.map(o=>o.next),defeat:s.defeat,
    ending:s.ending,flags:s.story.flags,rank:s.story.rank,health:s.units.filter(u=>u.faction==='party').map(u=>u.hp)}
})
const tick=async(seconds=0)=>{
  await p.evaluate(seconds=>{
    const a=window.aoi
    for(let n=0;n<30*seconds;n++){
      a.game.advance(1/30)
      a.rig.update(a.game.state,1/30,false)
      if(n%15===0)a.hud.render(.5)
    }
    a.frame(.001)
  },seconds)
}
const open=async()=>{
  await p.goto(base)
  await p.waitForFunction(()=>window.aoi?.mode==='title',undefined,{timeout:30000})
  await p.evaluate(()=>{window.aoi.manual=true})
  await p.tap('#play')
  await tick(.4)
}
const pick=async(...keys)=>{
  for(const k of keys){
    const s=await get(),idx=s.choices?.indexOf(k)??-1
    check(idx>=0,'No '+k+' in '+s.key+' '+s.choices)
    await tap('choose:'+idx)
  }
}
let battles=0
async function visit(id){
  for(let loop=0;loop<5;loop++){
    await tap('all')
    await tap('panel:map')
    await tap('route:'+id)
    await tick(14)
    const s=await get()
    if(s.key){console.log('visited',id,s.key,s.health.join('/'));return}
    if(s.combat){
      battles++
      await shot('battle'+battles)
      if(s.paused)await tap('pause')
      await tick(60)
      const after=await get()
      check(!after.defeat&&!after.combat,'encounter failed '+JSON.stringify(after))
      continue
    }
    throw Error('Did not reach '+id+' '+JSON.stringify(s))
  }
  throw Error('Too many interruptions reaching '+id)
}
try{
  await open()
  await tap('panel:orders');await tap('difficulty:story');await tap('back')
  await visit('itsuki');await pick('letter','debt','commission','close')
  if(watch){
    await tap('panel:map')
    const point=await p.locator('.ao-chart').evaluate(el=>{
      const target=new DOMPoint(-9.55,11.95).matrixTransform(el.getScreenCTM())
      return {x:target.x,y:target.y}
    })
    await p.touchscreen.tap(point.x,point.y)
    await tick(5)
    await shot('plum')
    await tap('unit:redCrane');await tick(3)
    await pick('dispatch','dispatchRoute','close')
  }
  await visit('ume');await pick('boat','close')
  await visit('ledger');await pick('ledger2','close')
  await visit('ume');await pick('answer','close')
  await visit('toGarden');await pick('crossWalk');await tick(.6)
  await shot('walk')
  if(ward){
    await tap('panel:orders');await tap('difficulty:voyage');await tap('back')
    await tap('all');await tap('panel:map');await tap('route:reedEast')
    await tick(9)
    check((await get()).paused)
    for(const [width,height] of [[390,844],[320,560],[844,390],[900,1200]]){
      await p.setViewportSize({width,height})
      // The browser delivers ResizeObserver on the next layout frame.
      await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      await tick(.5);await tick(.05)
      await shot('warning'+width)
      const pill=p.locator('.ao-distant:visible').first()
      const visible=!!(await pill.count())
      console.log('ward',width,'offscreen target',visible?await pill.innerText():'none')
      if(width<=390)check(visible,'Missing distant target control at '+width)
      if(visible)await pill.tap()
      else await tap('panel:targets')
      check.match(await p.locator('.ao-sheet').innerText(),/80% damage reduction/)
      await shot('targets'+width)
      await tap('targetOrder:e2')
      check.match(await p.locator('.ao-target').innerText(),/Mending light/)
    }
    check.deepEqual(errors,[])
    console.log('PASS offscreen support, touch target picker and visible ward at four viewport sizes')
  }else if(watch){
    await visit('reedWest');await pick('mioVerse','close')
    await visit('cache1');await pick('close')
    await tick(.35);await shot('west')
    await visit('watchPost');await shot('orders')
    await pick('releaseWatch','watchHome','close')
    await tick(1);await shot('relieved')
    const f=(await get()).flags
    check(f.freedWatch&&f.watchWard)
    await visit('toBelfry')
    check.equal((await get()).key,'toBelfry')
    check.equal(battles,2,'the north patrol should be relieved, not attacked')
    check.deepEqual(errors,[])
    console.log('PASS touch search at plum tree, red crane, west trail and peaceful discharge')
  }else{
  await visit('toPost');await pick('descend','mailbag','postHint','close')
  await tick(.4);await shot('post')
  await visit('lanternTide');await pick('sort_Tide_Red','lanternTide','sort_Tide_White','close')
  await tap('panel:menu');await tap('panel:save');await tap('saveNow')
  await open()
  const resume=await get()
  check(resume.area===3&&resume.flags.lanternTide,'reload did not resume below the quay')
  await shot('resumed')
  await visit('lanternMoon');await pick('sort_Moon_Blue','close')
  await visit('lanternWind');await pick('sort_Wind_Red','close')
  await visit('lostMail');await pick('charter','charter2')
  await shot('charter')
  await pick('close')
  await visit('fromPost');await pick('upPost');await tick(1)
  const final=await get()
  check(final.area===1&&final.flags.lostMail,'missing optional reward')
  check.deepEqual(errors,[])
  console.log('PASS touch route through all lamps and back · '+battles+' encounters · saved and reloaded from the browser')
  }
}catch(e){
  console.error(String(e.stack).slice(0,700),errors.slice(0,3))
  await shot('failure').catch(()=>{})
  process.exitCode=1
}finally{await b.close()}
