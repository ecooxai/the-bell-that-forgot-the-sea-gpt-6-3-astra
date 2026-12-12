/**
 * A fresh, real-time Voyage played in five browser sessions. Run in order.
 * Carry only the browser's own storage between phases. No injected progress,
 * debug interface or clock changes. All routes use buttons, keys or the map.
 * Optional REV identifies the expected public revision. Use a new run name
 * on each complete pass. See the companion review for measured invocations.
 */
import {browser} from '../../tools/chromium.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,appendFileSync,existsSync} from 'node:fs'
const [phase,name]=process.argv.slice(2)
const phases=['quay','walk','post','gate','bell']
const index=phases.indexOf(phase)
assert(index>=0 && /^[\w-]+$/.test(name))
const url=new URL(process.env.URL)
assert(!url.search && !url.hash && url.pathname.endsWith('/'))
const dir='tmp/review4/'+name+'/'
mkdirSync(dir,{recursive:true})
assert(!existsSync(dir+phase+'.json'),'Use a fresh name or resume with the next phase.')
const epoch=Date.now(),b=await browser(),errors=[]
const page=await b.newPage({
  viewport:{width:900,height:1200},hasTouch:true,
  storageState:index ? dir+phases[index-1]+'.json' : undefined
})
page.setDefaultTimeout(12000)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
const log=(...args)=>{
  const line=((Date.now()-epoch)/1000).toFixed(2)+' '+args.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ')
  console.log(line);appendFileSync(dir+phase+'.log',line+'\n')
}
const wait=ms=>page.waitForTimeout(ms)
const key=k=>page.keyboard.press(k)
const find=act=>page.locator('button[data-act="'+act+'"]:visible').first()
const tap=act=>find(act).tap()
async function snap(id){
  await wait(270)
  await page.screenshot({path:dir+phase+'-'+id+'.jpg',quality:91})
}
async function choose(...options){
  for(const opt of options){
    const btn=find('choose:'+(opt-1))
    log('reply',await btn.locator('b').innerText())
    await btn.tap()
  }
}
const read=()=>page.evaluate(()=>{
  const txt=s=>document.querySelector(s)?.innerText.replaceAll('\n',' ')
  return {area:txt('.ao-zone'),goal:txt('.ao-goal'),clock:txt('.ao-clock'),
    hp:[...document.querySelectorAll('.ao-pname small')].map(x=>x.textContent),
    speaker:txt('.ao-speaker'),target:txt('.ao-target'),tip:txt('.ao-callout')}
})
const contact=page.locator('.ao-inBattle:visible').first()
const arrived=()=>page.locator('.ao-speaker:visible,.ao-inBattle:visible').first().waitFor({timeout:33000})
const panel=()=>page.locator('.ao-sheet:visible').innerText()
const hero=['nagi','ren','mio']
async function aim(){
  await key('k')
  const ids=await page.locator('[data-act^="targetOrder:"]:visible').evaluateAll(es=>es.map(e=>e.dataset.act.split(':')[1]))
  const id=['b1','b2','t0','t3','g2','g3','e2','d3','w1','p1'].find(a=>ids.includes(a))||ids[0]
  assert(id)
  await tap('targetOrder:'+id)
  return id
}
async function art(i,skill,foe){
  await key(String(i+1))
  const action=find('skill:'+skill)
  if((await action.getAttribute('class')).includes('is-muted'))return false
  await action.tap()
  if(foe){
    if(hero.includes(foe))await tap('select:'+foe)
    else{await key('k');await tap('targetOrder:'+foe)}
  }
  return true
}
async function fight(tag){
  const boss=tag.startsWith('bell')
  const entry=Date.now()
  log('contact',tag,await read())
  assert.match((await read()).clock,/tactical/i)
  await key('4')
  const target=await aim()
  log('target',target)
  if(tag.startsWith('lanternMoon')){
    assert.equal(target,'p1')
    await snap('gold')
    await tap('counterseal')
    assert.match((await read()).tip,/ordered/i)
    await key('Space')
    await page.locator('.ao-callout [data-act="counterseal"]:visible').waitFor({state:'hidden'})
    await key('Space')
    await key('l')
    const logbook=await panel()
    assert.match(logbook,/Counterseal held/)
    log('held',logbook.slice(0,180).replaceAll('\n',' '))
    await snap('held');await key('Escape')
  }
  await art(2,'rain',target);await art(1,'oath');await art(0,'thread',target)
  await tap('queue');await art(0,'gale',target);await art(1,'clapper',target);await tap('queue')
  await key('4')
  let resumes=0
  while(await contact.count()){
    assert(resumes++<24,'Excessive battle duration')
    await key('Space')
    await contact.waitFor({state:'hidden',timeout:boss?3600:5500}).catch(()=>{})
    if(!await contact.count())break
    if(!/tactical/i.test((await read()).clock||''))await key('Space')
    if(!await contact.count())break
    const s=await read(),hp=s.hp.map(x=>x==='KO'?0:Number(x))
    const i=hp.indexOf(Math.min(...hp))
    log('pause',resumes,s)
    if(boss&&[1,3].includes(resumes))await snap('battle'+resumes)
    if(hp[i]<63){await key(String(i+1));await key('t')}
    if(hp[i]<85)await key('b')
    await key('4');const id=await aim()
    if(hp[i]<96)await art(2,'chime',hero[i])
    else if(!await art(2,'rain',id))await art(2,'coda',id)
    if(!await art(1,'clapper',id))await art(1,'oath')
    if(!await art(0,'gale',id))await art(0,'thread',id)
    await key('4')
  }
  log('battle exit',tag,resumes,(Date.now()-entry)/1000,await read())
  assert.equal(await find('retry').count(),0,'Defeated')
}
async function visit(id,...opts){
  for(let i=0;i<5;i++){
    await key('4');await key('m');await tap('route:'+id)
    await arrived()
    const s=await read()
    if(s.speaker==='The Keeper'){
      await snap('keeper');await choose(2,1,1,1)
    }else if(s.speaker){
      log('reached',id,s.speaker)
      if(id==='lastBoat'){
        const letter=await panel()
        assert.match(letter,phase==='quay'?/One cushion/:/made me row/)
        log('letter',letter.replaceAll('\n',' '));await snap('note')
      }
      await choose(...opts)
      return
    }else await fight(id+i)
  }
  throw Error('Unreached '+id)
}
async function equip(who,item){
  await key('i');await tap('hero:'+who);await tap('equip:'+item);await key('Escape')
}
async function quay(){
  await tap('panel:orders')
  assert.match(await panel(),/Voyage/i)
  await tap('back')
  await visit('lastBoat',1,1)
  await visit('itsuki',2,1,2,2,1,1)
  await visit('itsuki',1,1)
  await key('4');await key('m')
  // Previously discovered chart location of the tree, transformed to CSS.
  const p=await page.locator('.ao-chart').evaluate(svg=>{
    const r=new DOMPoint(-9.55,11.95).matrixTransform(svg.getScreenCTM())
    return {x:r.x,y:r.y}
  })
  await page.touchscreen.tap(p.x,p.y)
  await find('unit:redCrane').waitFor({timeout:11500});await wait(1200)
  await tap('unit:redCrane');await arrived();await choose(1,1,1)
  await visit('cache0',1);await equip('ren','knot')
  await visit('ume',2,1,1)
  await visit('ledger',1,2,1)
  await visit('itsuki',1,1,1);await equip('nagi','seal')
  await visit('ume',1,2,1)
  await visit('toGarden',1)
}
async function bond(who,choice,benefit){
  await key('p');await tap('hero:'+who);await tap('talk:'+who)
  assert.match(await panel(),/permanent/i)
  await snap(who+'-promise');await choose(choice)
  assert.match(await panel(),benefit)
  await choose(1)
}
async function walk(){
  await visit('reedWest',2,1,1)
  await bond('mio',1,/answering note/i)
  await visit('cache1',1);await equip('mio','shell')
  await visit('watchPost',2,1,1)
  await visit('reedEast',2,1,1)
  await bond('ren',2,/Countermand/i)
  await key('p')
  for(const [who,spec]of [['nagi','red'],['ren','breaker'],['mio','choir']]){
    await tap('hero:'+who);await tap('train:'+spec)
    log('mastery',who,await page.locator('.ao-feedback').innerText())
  }
  await key('Escape')
  await visit('toQuay',1)
  await visit('ume',2,1);await wait(900);await snap('toma');await choose(1,1)
  await visit('lastBoat',1)
  await equip('mio','coin')
  await visit('toGarden',1)
}
async function post(){
  await visit('toPost',1,1,1,1);await wait(550)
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
}
async function bell(){
  await visit('cache2',1)
  await visit('bell',2,1)
  await wait(1550);await snap('courier')
  await tap('epilogue')
  const end=await page.locator('.ao-end').innerText()
  log('epilogue',end.replaceAll('\n',' '))
  for(const x of [/Postmarked tomorrow/,/first refused order/,/far shore answers/,/finally finish that pot of tea/,/repaint their boat/])assert.match(end,x)
  for(const [scene,expected] of [['ume',/two boats/],['itsuki',/last order/],['party',/three spoons/]]){
    await tap('visit:'+scene);await wait(1350);await snap(scene)
    assert.match(await page.locator('.ao-postcard').innerText(),expected)
  }
  await tap('replay');await wait(1300)
  assert.match(await page.locator('.ao-tableau').innerText(),/Postmarked tomorrow/)
}
try{
  log('begin',new Date().toISOString(),url.href,phase)
  if(process.env.REV){
    const response=await page.request.get(new URL('revision.txt?r='+process.env.REV.slice(0,9),url).href)
    assert.equal((await response.text()).trim(),process.env.REV)
  }
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:30000})
  log('script',await page.locator('script[src]').first().getAttribute('src'))
  await page.locator('#play').waitFor({timeout:35000})
  const start=await page.locator('#play').innerText()
  log('title',start)
  assert.match(start,index ? /Continue/i : /Begin voyage/i)
  await page.tap('#play');await page.locator('.ao-hud:visible').waitFor()
  await wait(950);log('initial',await read())
  await ({quay,walk,post,gate,bell})[phase]()
  await wait(750)
  assert.deepEqual(errors,[])
  await page.context().storageState({path:dir+phase+'.json'})
  log('PASS',phase,await read())
}catch(e){
  log('FAIL',String(e.stack).slice(0,980),errors.slice(0,3))
  log(await read().catch(()=>{}));await snap('failure').catch(()=>{})
  process.exitCode=1
}finally{await b.close()}
