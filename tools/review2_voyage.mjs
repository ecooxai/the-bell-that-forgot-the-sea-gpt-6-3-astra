/**
 * Real-clock release review. Only ordinary UI inputs, visible DOM and
 * Playwright's unmodified per-origin browser storage between phases.
 * No debug mode, stepping, pre-seeded checkpoints or direct game calls.
 */
import {browser} from './chromium.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,appendFileSync} from 'node:fs'
const [phase='quay',name='release05']=process.argv.slice(2)
assert(/^[\w-]+$/.test(name)&&/^[\w-]+$/.test(phase))
const url=process.env.URL||'http://127.0.0.1:4292/'
assert(!new URL(url).search)
const dir='tmp/review2/'+name
mkdirSync(dir,{recursive:true})
const b=await browser(),errors=[],started=Date.now()
const from={walk:'quay',post:'walk',gate:'post',bell:'gate',loss:'gate'}[phase]
const page=await b.newPage({viewport:{width:900,height:1200},hasTouch:true,
  ...(from?{storageState:dir+'/'+from+'.json'}:{})})
page.setDefaultTimeout(5400)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
const log=(...args)=>{
  const l=((Date.now()-started)/1000).toFixed(2)+' '+args.join(' ')
  console.log(l);appendFileSync(dir+'/'+phase+'.log',l+'\n')
}
const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k)
const find=act=>page.locator('button[data-act="'+act+'"]:visible').first()
const tap=act=>find(act).tap()
const snap=async id=>{
  await wait(250)
  await page.screenshot({path:dir+'/'+phase+'-'+id+'.png'})
  log('image',id)
}
const size=async(width,height)=>{await page.setViewportSize({width,height});await wait(400)}
async function choose(...options){
  for(const opt of options){
    const btn=find('choose:'+(opt-1))
    log('choice',await btn.locator('b').innerText())
    await btn.tap()
  }
}
const read=()=>page.evaluate(()=>{
  const text=sel=>document.querySelector(sel)?.innerText
  return {
    zone:text('.ao-zone'),goal:text('.ao-goal'),clock:text('.ao-clock'),
    hp:[...document.querySelectorAll('.ao-pname small')].map(x=>x.textContent),
    speaker:text('.ao-speaker'),panel:text('.ao-sheet h2'),
    foe:text('.ao-target'),tip:text('.ao-callout')
  }
})
const inBattle=()=>page.locator('.ao-inBattle:visible').count()
const arrived=()=>page.locator('.ao-speaker:visible,.ao-inBattle:visible').first().waitFor({timeout:20000})
async function visit(id,...opts){
  for(let i=0;i<5;i++){
    log('route',id)
    await tap('all');await tap('panel:map')
    await page.locator('button[data-act="route:'+id+'"]:visible').last().tap()
    await arrived()
    const s=await read()
    if(s.speaker==='The Keeper'){
      await snap('monologue');await choose(2,1,1,1)
    }else if(s.speaker){
      log('reached',id,s.speaker)
      if(['itsuki','watchPost','ume','bell','lostMail'].includes(id))await snap(id+'-'+i)
      await choose(...opts)
      return
    }else await fight(id+i)
  }
  throw Error('Unreached '+id)
}
const hero=['nagi','ren','mio']
const pick=i=>tap('select:'+hero[i])
async function art(i,skill,foe){
  await pick(i)
  const action=find('skill:'+skill)
  if((await action.getAttribute('class')).includes('is-muted'))return false
  await action.tap()
  if(foe){
    if(hero.includes(foe))await tap('select:'+foe)
    else{await tap('panel:targets');await tap('targetOrder:'+foe)}
  }
  return true
}
async function aim(){
  await tap('panel:targets')
  const foes=await page.locator('[data-act^="targetOrder:"]:visible').evaluateAll(es=>es.map(e=>[e.dataset.act.split(':')[1],e.innerText]))
  const [id,title]=foes.find(([,s])=>/Brass seal/i.test(s))||foes[0]
  log('focus',id,title.replaceAll('\n',' '))
  await tap('targetOrder:'+id)
  return id
}
const positions=()=>page.locator('.hostile:visible').evaluateAll(es=>es.map(e=>{
  const r=e.getBoundingClientRect()
  return [e.dataset.act,Math.round(r.x),Math.round(r.y)]
}))
async function firstContact(){
  for(const [w,h]of [[390,844],[320,560],[844,390]]){
    await size(w,h)
    await snap('contact'+w)
    log('touch',w,JSON.stringify(await read()))
    await pick(1)
    await tap('skill:clapper')
    await tap('panel:targets');await snap('foes'+w)
    await page.locator('button[data-act^="targetOrder:"]:visible').last().tap()
    await tap('panel:orders')
    const orders=await page.locator('.ao-sheet .ao-line').allTextContents()
    log('orders',w,JSON.stringify(orders.slice(0,3)))
    assert(orders.some(s=>s.includes('Bellbreaker')))
    await tap('undo')
  }
  await size(900,1200)
  const pre=await positions()
  await pick(0);await pick(2);await pick(1);await wait(460)
  log('camera',JSON.stringify(pre),JSON.stringify(await positions()))
  assert.deepEqual(await positions(),pre)
  await page.mouse.move(320,620);await page.mouse.down()
  await page.mouse.move(495,620,{steps:6});await page.mouse.up()
  await wait(450);log('camera-orbit',JSON.stringify(await positions()))
  assert.notDeepEqual(await positions(),pre)
  await key('c');await wait(500)
}
async function fight(tag){
  const boss=tag.startsWith('bell'),intro=tag.startsWith('ledger')
  const entry=Date.now()
  log('contact',tag,JSON.stringify(await read()))
  assert.match((await read()).clock,/tactical/i)
  if(intro)await firstContact()
  if(boss)for(const [w,h]of [[320,560],[844,390],[900,1200]]){
    await size(w,h);await snap('seals'+w)
  }
  await tap('all')
  const target=await aim()
  await art(2,'rain',target);await art(1,'oath');await art(0,'thread',target)
  await tap('queue')
  await art(0,'gale',target);await art(1,'clapper',target)
  await tap('queue')
  if(intro||boss){
    await tap('panel:orders');await snap('plan')
    log('entered',JSON.stringify((await page.locator('.ao-sheet .ao-line').allTextContents()).slice(0,3)))
    await tap('back')
  }
  await tap('all')
  let resumes=0,live=0
  while(await inBattle()){
    assert(resumes++<24,'Excessive battle duration')
    await tap('pause')
    const t=Date.now()
    await page.locator('.ao-inBattle:visible').waitFor({state:'hidden',timeout:boss?3600:5500}).catch(()=>{})
    if(!await inBattle()){live+=Date.now()-t;break}
    if(!/tactical/i.test((await read()).clock||''))await key('Space')
    live+=Date.now()-t
    if(!await inBattle())break
    const s=await read(),hp=s.hp.map(x=>x==='KO'?0:Number(x))
    const i=hp.indexOf(Math.min(...hp))
    log('pause',resumes,JSON.stringify(s))
    if(boss&&[1,3,6].includes(resumes))await snap('battle'+resumes)
    if(hp[i]<63){await pick(i);await key('t')}
    if(hp[i]<85)await key('b')
    await tap('all');const id=await aim()
    if(hp[i]<96)await art(2,'chime',hero[i])
    else if(!await art(2,'rain',id))await art(2,'coda',id)
    if(!await art(1,'clapper',id))await art(1,'oath')
    if(!await art(0,'gale',id))await art(0,'thread',id)
    await tap('all')
  }
  log('battle exit',tag,'resumes',resumes,'approx running s',live/1000,'elapsed s',(Date.now()-entry)/1000,JSON.stringify(await read()))
  assert.equal(await find('retry').count(),0,'Defeated')
}
async function equip(who,item){
  await key('i');await tap('hero:'+who);await tap('equip:'+item);await key('Escape')
}
async function quay(){
  await snap('start')
  await tap('panel:orders');await snap('orders')
  assert.match(await page.locator('.ao-sheet').innerText(),/Voyage/i)
  await tap('back')
  await tap('all')
  await page.keyboard.down('w');await wait(440);await page.keyboard.up('w')
  await key('c');await page.mouse.move(360,615);await page.mouse.wheel(0,-700);await wait(550)
  for(let i=0;i<4;i++){
    await snap('orbit'+i)
    await page.mouse.move(320,760);await page.mouse.down()
    await page.mouse.move(505,760,{steps:7});await page.mouse.up();await wait(340)
  }
  await key('c')
  await visit('itsuki',2,1,2,2,1,1)
  await visit('itsuki',1,1)
  await tap('all');await tap('panel:map');await snap('map')
  const p=await page.locator('.ao-chart').evaluate(svg=>{
    const r=new DOMPoint(-9.55,11.95).matrixTransform(svg.getScreenCTM())
    return {x:r.x,y:r.y}
  })
  await page.touchscreen.tap(p.x,p.y)
  await find('unit:redCrane').waitFor({timeout:8500});await wait(1200)
  await snap('plum')
  await tap('unit:redCrane');await arrived();await choose(1,1,1)
  await visit('cache0',1);await equip('ren','knot')
  await visit('ume',2,1,1)
  await visit('ledger',1,2,1)
  await visit('itsuki',1,1,1);await equip('nagi','seal')
  await visit('ume',1,2,1)
  await visit('toGarden',1)
  await wait(650);await snap('walk')
}
async function walk(){
  await visit('reedWest',2,1,1)
  await key('p');await tap('hero:mio');await tap('talk:mio');await choose(2,1)
  await visit('cache1',1);await equip('mio','shell')
  await key('j');await snap('trail');await key('Escape')
  await visit('watchPost',2,1,1)
  await key('j');await snap('discharge')
  assert.match(await page.locator('.ao-sheet').innerText(),/gone home/i)
  await key('Escape');await snap('after')
  await visit('reedEast',2,1,1)
  await key('p');await tap('hero:ren');await tap('talk:ren');await choose(2,1)
  await key('p')
  for(const [who,spec]of [['nagi','red'],['ren','breaker'],['mio','choir']]){
    await tap('hero:'+who);await tap('train:'+spec)
    log('mastery',who,await page.locator('.ao-feedback').innerText())
  }
  await snap('train');await key('Escape')
  await visit('toQuay',1)
  await visit('ume',2,1);await wait(840);await snap('toma');await choose(1,1)
  await equip('mio','coin')
  await visit('toGarden',1)
}
async function post(){
  await visit('toPost',1,1,1,1)
  await wait(460);await snap('lower')
  await visit('lanternTide',3,1,1,1)
  await visit('lanternMoon',1,1)
  await visit('cache3',1)
  await visit('lanternWind',1,1)
  await visit('lostMail',1,1,1)
  await visit('fromPost',1)
}
async function gate(){
  await visit('toBelfry',2,1)
  await arrived()
  await fight('ferrymen')
  await visit('toBelfry',1,1,3,2,1)
  await wait(650);await snap('arrival')
}
async function bell(){
  await visit('cache2',1)
  await visit('bell')
  for(const [i,expected] of [[4,'No fare under sail'],[2,'Postmarked tomorrow']]){
    if(i===2){
      await tap('loadslot:ending');await visit('bell')
    }
    await choose(i,1)
    await wait(3100);await snap('scene'+i)
    await tap('epilogue')
    assert.equal(await page.locator('.ao-end h2').innerText(),expected)
    const epilogue=await page.locator('.ao-end').innerText()
    log('ending',epilogue.replaceAll('\n',' '))
    assert.match(epilogue,/finally finish that pot of tea/)
    await snap('end'+i)
    for(const view of ['ume','itsuki','party']){
      await tap('visit:'+view);await wait(680);await snap(view+i)
    }
    await tap('replay');await wait(900);await tap('epilogue')
  }
}
async function hints(){
  // Follow the two signposted people, without map coordinates or quest knowledge.
  const notices=[]
  await page.exposeFunction('noteNotice',s=>{if(!notices.includes(s)){notices.push(s);log('cue',s)}})
  await page.evaluate(()=>{
    const watch=new MutationObserver(()=>{
      const text=document.querySelector('.ao-hud')?.innerText||''
      for(const line of text.split('\n'))if(/plum|bird|crane|something red/i.test(line))window.noteNotice(line)
    })
    watch.observe(document.body,{characterData:true,subtree:true,childList:true})
  })
  await tap('unit:itsuki');await arrived();await choose(1,1,1,1)
  await snap('commission')
  await visit('ume',1,1)
  await wait(1200);await snap('dock')
  await key('m');await snap('map');await key('Escape')
  log('optional notices',JSON.stringify(notices))
  await visit('ledger')
}
async function loss(){
  await visit('cache2',1)
  await tap('all');await tap('panel:map');await tap('route:bell');await arrived()
  await wait(1700);await snap('keeper')
  await choose(2,1,2,1)
  await tap('all');await tap('panel:map');await tap('route:bell');await arrived()
  const first=await read()
  await tap('panel:targets');await snap('list');await tap('targetOrder:kami')
  await tap('pause')
  await find('retry').waitFor({timeout:110000})
  await snap('defeat');await tap('retry');await wait(650);await snap('retry')
  const again=await read()
  log('first',JSON.stringify(first),'retry',JSON.stringify(again))
  assert.match(again.clock,/tactical/i);assert.deepEqual(again.hp,first.hp)
  assert.deepEqual(again.goal,first.goal)
  await tap('pause');await wait(1200)
  const after=await read()
  assert.doesNotMatch(after.clock,/tactical/i)
  log('one resume',JSON.stringify(after))
}
try{
  log('begin',new Date().toISOString(),url,name,phase)
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:25000})
  log('script',await page.locator('script[src]').first().getAttribute('src'))
  await page.locator('#play').waitFor({timeout:30000})
  await page.tap('#play');await page.locator('.ao-hud:visible').waitFor()
  await wait(880)
  log('initial',JSON.stringify(await read()))
  await ({quay,walk,post,gate,bell,hints,loss})[phase]()
  await wait(500)
  log('final',JSON.stringify(await read()))
  await page.context().storageState({path:dir+'/'+phase+'.json'})
  assert.deepEqual(errors,[])
  log('PASS',phase)
}catch(e){
  log('FAIL',String(e.stack).slice(0,920),errors.slice(0,3))
  log(JSON.stringify(await read().catch(()=>{})))
  await snap('failure').catch(()=>{})
  process.exitCode=1
}finally{await b.close()}
