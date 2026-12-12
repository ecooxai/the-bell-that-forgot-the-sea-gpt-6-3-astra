/**
 * Follow-up to the clean review2_voyage.mjs quay phase. Preserve the same
 * URL and evidence folder throughout. No diagnostics, stepped clock, game
 * internals or storage changes. Deliberately probe bad orders as well as wins.
 */
import {browser} from './chromium.mjs'
import {strict as assert} from 'node:assert'
import {appendFileSync} from 'node:fs'
const [phase='reeds',name='release06']=process.argv.slice(2)
const url=process.env.URL||'http://127.0.0.1:4293/'
const prior={reeds:'quay',post:'reeds',cross:'post',end:'cross',hunters:'quay'}[phase]
assert(prior&&/^[\w-]+$/.test(name)&&!new URL(url).search)
const dir='tmp/review2/'+name+'/'
const b=await browser(),errors=[],epoch=Date.now()
const p=await b.newPage({storageState:dir+prior+'.json',viewport:{width:900,height:1200},hasTouch:true})
p.setDefaultTimeout(8500)
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
const btn=id=>p.locator('button[data-act="'+id+'"]:visible').first()
const tap=id=>btn(id).tap(),key=k=>p.keyboard.press(k),sleep=ms=>p.waitForTimeout(ms)
const clock=()=>Number(((Date.now()-epoch)/1e3).toFixed(2))
const log=(...args)=>{
  const l=clock()+' '+args.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ')
  console.log(l);appendFileSync(dir+phase+'.log',l+'\n')
}
const shot=async id=>{
  await sleep(240)
  await p.screenshot({path:dir+phase+'-'+id+'.jpg',quality:92})
}
const read=()=>p.evaluate(()=>{
  const txt=s=>document.querySelector(s)?.innerText?.replaceAll('\n',' ')
  return {zone:txt('.ao-zone'),goal:txt('.ao-goal'),clock:txt('.ao-clock'),hp:Array.from(document.querySelectorAll('.ao-pname small'),el=>el.innerText),
    target:txt('.ao-target'),cue:txt('.ao-callout'),speaker:txt('.ao-speaker')}
})
const size=async(width=900,height=1200)=>{await p.setViewportSize({width,height});await sleep(360)}
async function pick(...choices){
  for(const n of choices)await tap('choose:'+(n-1))
}
const contact=p.locator('.ao-inBattle:visible').first()
const speech=p.locator('.ao-speaker:visible').first()
const arrive=()=>p.locator('.ao-inBattle:visible,.ao-speaker:visible').first().waitFor({timeout:25000})
async function route(id){
  await key('4');await key('m');await tap('route:'+id);await arrive()
  log('Reached',id,await read())
}
async function visit(id,...opts){
  await route(id)
  assert(await speech.count(),'Unexpected encounter en route to '+id)
  await pick(...opts)
}
const heroes=['nagi','ren','mio']
async function cast(hero,id,foe){
  await key(String(hero))
  const skill=btn('skill:'+id)
  if((await skill.getAttribute('class')).includes('is-muted'))return
  await skill.tap()
  if(foe){
    if(heroes.includes(foe))await tap('select:'+foe)
    else await target(foe)
  }
}
async function target(id){
  await tap('panel:targets');await tap('targetOrder:'+id)
}
const list=()=>p.locator('.ao-sheet').innerText()
async function orders(){
  await key('l');const events=await list();await key('Escape')
  await tap('panel:orders')
  const plan=(await p.locator('.ao-sheet .ao-line').allTextContents()).slice(0,3)
  await tap('back')
  return {plan,events:events.slice(0,380)}
}
async function panorama(tag){
  const state=()=>p.locator('.ao-status:visible,.ao-person:visible').evaluateAll(els=>els.map(e=>{
    const r=e.getBoundingClientRect()
    return [e.dataset.act,e.className,e.innerText,Math.round(r.x),Math.round(r.y)]
  }))
  const before=await read(),plan=await orders(),labels=await state()
  await key('v');await p.locator('#panorama button:visible').waitFor();await sleep(480)
  await shot(tag+'-vista')
  await p.mouse.move(195,345);await p.mouse.down();await p.mouse.move(530,440,{steps:7});await p.mouse.up();await sleep(260)
  await shot(tag+'-orbit')
  await p.touchscreen.tap(352,382);await p.locator('.ao-hud:visible').waitFor()
  await sleep(320)
  const after=await read()
  assert.deepEqual(after,before)
  assert.deepEqual(await state(),labels)
  assert.deepEqual(await orders(),plan)
  log('Island return preserved visible state',tag,plan)
}
async function observe(tag,compact=false){
  await contact.waitFor()
  assert.match((await read()).clock,/tactical/i)
  await shot(tag)
  if(compact){
    for(const [w,h] of [[390,844],[844,390],[320,560]]){
      await size(w,h);await shot(tag+'-'+w);log('Compact',w,await read())
    }
    await size()
  }
  await tap('panel:targets')
  log(tag,(await list()).replaceAll('\n',' '))
  await shot(tag+'-list')
  await tap('back')
}
async function combo(id){
  await key('4');await target(id)
  await cast(3,'rain',id);await cast(2,'oath');await cast(1,'thread',id)
  await tap('queue');await cast(1,'gale',id);await cast(2,'clapper',id);await tap('queue')
  log('Opening',id,await orders())
}
async function advance(timeout){
  const started=clock()
  await key('Space')
  await contact.waitFor({state:'hidden',timeout}).catch(()=>{})
  if(await contact.count()&&!/tactical/i.test((await read()).clock||''))await key('Space')
  await sleep(110)
  log('Advance',+(clock()-started).toFixed(2),await read())
  return !!await contact.count()
}
async function finish(tag){
  if(await contact.count())await advance(90000)
  assert.equal(await btn('retry').count(),0,'Defeat '+tag)
  assert.equal(await contact.count(),0,'Long fight '+tag)
  await key('l');log('Events',tag,(await list()).replaceAll('\n',' ').slice(0,700));await key('Escape')
}
async function reeds(){
  await route('reedWest');await observe('hunter',true)
  await combo('w1');await panorama('hunter')
  if(await advance(3400)){
    await shot('hush');log('Hunter response',await orders())
    await finish('hunter')
  }
  await visit('reedWest',2,1,1)
  await key('p');await tap('hero:mio');await tap('talk:mio');await pick(2,1)
  await visit('cache1',1)
  await key('i');await tap('hero:mio');await tap('equip:shell');await key('Escape')
  await visit('watchPost',2,1,1)
  await route('reedEast');await observe('mooring',true)
  await combo('e2')
  if(await advance(3100)){
    await shot('light');log('Mending response',await orders())
    await finish('east')
  }
  await visit('reedEast',2,1,1)
  await key('p');await tap('hero:ren');await tap('talk:ren');await pick(2,1)
  await key('p')
  for(const [hero,spec]of [['nagi','red'],['ren','breaker'],['mio','choir']]){
    await tap('hero:'+hero);await tap('train:'+spec);log('Specialty',await p.locator('.ao-feedback').innerText())
  }
  await key('Escape')
  await visit('toQuay',1)
  await visit('ume',2,1);await sleep(1050);await shot('reunion')
  await size(390,844);await shot('reunion390');await size(844,390);await shot('reunion844');await size()
  await pick(1,1);await sleep(650);await shot('dock')
  await key('i');await tap('hero:mio');await tap('equip:coin');await key('Escape')
  await visit('toGarden',1)
}
async function post(){
  await visit('toPost',1,1,1,1)
  await visit('lanternTide',3,1,1,1)
  await route('lanternMoon');await observe('wax')
  await combo('p1')
  if(await advance(2600)){
    await shot('wax-hit');log('Wax',await orders())
    await finish('wax')
  }
  await visit('lanternMoon',1,1)
  await visit('cache3',1)
  await route('lanternWind');await observe('recall')
  await combo('d1')
  if(await advance(4700)){
    await shot('recalled');log('Recall',await orders())
    await finish('recall')
  }
  await visit('lanternWind',1,1)
  await visit('lostMail',1,1,1)
  await visit('fromPost',1)
}
async function cross(){
  await visit('toBelfry',2,1);await arrive();await observe('duet')
  await key('1');await key('t');await key('b');await cast(2,'clapper','t0');await key('1');await target('t0');await cast(3,'rain','t0')
  if(await advance(2850)){
    await shot('duet-hit');log('Duet',await orders())
    await key('4');await tap('panel:targets')
    const id=(await p.locator('[data-act^="targetOrder:"]:visible').first().getAttribute('data-act')).split(':')[1]
    await tap('targetOrder:'+id);await cast(1,'gale',id)
    await finish('duet')
  }
  await visit('toBelfry',1,1,3,2,1)
  await sleep(850);await shot('bell')
}
async function hunters(){
  await route('reedWest');await observe('flank')
  await key('4')
  await p.touchscreen.tap(640,800)
  await shot('escape')
  if(await advance(980)){
    await cast(2,'oath')
    if(await advance(2130)){
      await shot('dodge');log('Dodge',await orders())
      await key('4');await target('w2')
      await cast(1,'thread','w2');await cast(3,'rain','w2')
      await finish('dodge')
    }
  }
}
async function end(){
  await visit('cache2',1)
  await route('bell');await sleep(1550);await shot('keeper')
  await pick(2,1,1,1)
  await route('bell');await observe('bells',true)
  await key('2');await tap('skill:clapper')
  const far=p.locator('.ao-distant:visible').first()
  if(await far.count()){await far.tap();await shot('distant-list');await tap('targetOrder:b1')}
  else await target('b1')
  log('Bell plan',await orders())
}
try{
  log('Start',new Date().toISOString(),url,name,phase)
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:35000})
  await p.locator('#play').tap({timeout:28000});await p.locator('.ao-hud:visible').waitFor()
  await sleep(850);log('Loaded',await p.locator('script[src]').first().getAttribute('src'),await read())
  await ({reeds,post,cross,end,hunters})[phase]()
  await sleep(730)
  await p.context().storageState({path:dir+phase+'.json'})
  assert.deepEqual(errors,[])
  log('Pass',phase,await read())
}catch(e){
  log('Error',String(e.stack).slice(0,800),errors)
  log(await read().catch(()=>{}));await shot('failure').catch(()=>{})
  process.exitCode=1
}finally{await b.close()}
