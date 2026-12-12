/**
 * Harbour-light check with player input and the normal clock.
 * fresh needs no profile. For quay and walk, pass the directory name
 * created by voyage.mjs. Only the browser origin is remapped on import.
 */
import {browser} from '../../tools/chromium.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,appendFileSync,readFileSync,existsSync} from 'node:fs'
const [phase,name,profile="release"]=process.argv.slice(2)
assert(["fresh","quay","walk"].includes(phase))
assert(name && /^[\w-]+$/.test(name) && /^[\w-]+$/.test(profile))
const fresh=phase==="fresh",url=new URL(process.env.URL),dir='tmp/review4/'+name+'/'
mkdirSync(dir,{recursive:true})
assert(!existsSync(dir+phase+'.json'),'Choose an unused output name.')
const storageState=fresh?undefined:JSON.parse(readFileSync('tmp/review4/'+profile+'/'+phase+'.json'))
if(storageState)for(const obj of storageState.origins)obj.origin=url.origin
const epoch=Date.now(),b=await browser(),errors=[]
const page=await b.newPage({viewport:{width:390,height:844},hasTouch:true,storageState})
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
const arrived=()=>page.locator('.ao-speaker:visible,.ao-inBattle:visible').first().waitFor({timeout:33000})
const panel=()=>page.locator('.ao-sheet:visible').innerText()

async function save(){
 await tap('panel:menu');await tap('panel:save');await tap('saveNow')
 const snap=await page.context().storageState()
 return JSON.parse(snap.origins.flatMap(x=>x.localStorage).find(a=>a.name==='aoi-bell-v1-manual').value).state
}
async function reload(){
 await page.reload({waitUntil:'domcontentloaded',timeout:35000})
 await page.locator('#play').tap({timeout:28000});await page.locator('.ao-hud:visible').waitFor()
 await wait(700)
}
async function resize(w,h){
 await page.setViewportSize({width:w,height:h});await wait(400)
}
async function route(id){
 await key('4');await key('m');await tap('route:'+id)
 await arrived()
 log(id,(await panel()).replaceAll('\n',' '))
}
async function check(tag){
 await wait(400)
 const text=(await panel()).replaceAll('\n',' ')
 log(tag,text)
 await snap(tag)
 return text
}
const stats=state=>[state.story.xp,state.story.rank,state.story.coins,state.story.mastery,state.story.renOath,state.story.mioSong,state.story.tonics,state.story.gifts,...state.units.filter(x=>x.faction==='party').flatMap(x=>[x.maxHp,x.maxMp])]
async function run(){
 if(!fresh){await route('toQuay');await choose(1)}
 const before=await save()
 log('before',stats(before))
 await route('lastBoat')
 if(fresh){
   assert.match(await check('original'),/One cushion/)
   await choose(1)
   assert.match(await check('clue'),/lamp|light/i)
 }else assert.match(await panel(),phase==='quay'?/handwriting/:/made me row/)
 await choose(1)
 await route('lastBoat')
 assert.match(await check('read'),/Aim the harbour light/)
 await choose(2)
 assert.match(await check('start'),/Two notches/)
 if(phase==='quay'){
   await key('1');assert.match(await check('left'),/Three notches/)
   await choose(1);assert.match(await check('limit'),/Four notches/)
   await choose(1);assert.match(await check('limitAgain'),/Four notches/)
   await choose(2);assert.match(await check('turnBack'),/Three notches/)
   await choose(3)
   const cancel=await save()
   assert.deepEqual(stats(cancel),stats(before))
   assert(!cancel.story.flags.harbourLight)
   await reload();await route('lastBoat');await choose(2)
   assert.match(await check('restart'),/Two notches/)
   for(const [w,h] of [[320,568],[844,390],[900,1200],[390,844]]){
     await resize(w,h)
     assert.match(await check('compact'+w),/Two notches/)
   }
 }
 await key('2')
 assert.match(await check('right'),/One notch/)
 await choose(2)
 const first=Date.now()
 assert.match(await panel(),/twin marks shine/i)
 // Keep the normal clock running. Record elapsed time for each frame request.
 for(const [i,time] of [140,390,650,890,1180,1510,2210].entries()){
   await wait(Math.max(0,first+time-Date.now()))
   log('alignment',i,Date.now()-first)
   await page.screenshot({path:dir+phase+'-answer-'+i+'.jpg',quality:93})
 }
 await check('steady')
 await choose(1)

 const after=await save()
 assert.deepEqual(stats(before),stats(after))
 log('after',stats(after))
 await reload();await route('lastBoat')
 assert(after.story.flags.harbourLight)
 assert(after.story.flags.boatNote)
 assert.equal(after.story.flags.reunited,before.story.flags.reunited)
 const words=await check('reload')
 assert.match(words,phase==='walk'?/made me row/:/handwriting/)
 assert.doesNotMatch(words,/Aim the harbour light/)
 await choose(1)
 assert((await save()).story.flags.harbourLight)
 if(phase==='walk'){
   await resize(900,1200)
   await key('1');await wait(600)
   await page.mouse.move(620,370)
   await page.mouse.wheel(0,-650);await wait(590)
   for(let n=0;n<3;n++){
     await page.mouse.move(620,370);await page.mouse.down()
     await page.mouse.move(275,370,{steps:10});await page.mouse.up()
     await wait(350)
   }
   await snap('near')
   await key('c');await wait(400)
   await snap('reset')
 }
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
  assert.match(start,fresh ? /Begin voyage/i : /Continue/i)
  if(phase==='walk'){
    await page.tap('#options')
    const fx=page.locator('#motion')
    if(await fx.isChecked())await fx.tap()
    await page.tap('#apply')
    assert(await page.locator('#stage').evaluate(e=>e.classList.contains('reduced')))
    await resize(844,390)
  }
  await page.tap('#play');await page.locator('.ao-hud:visible').waitFor()
  await wait(950);log('initial',await read())
  await run()
  await wait(750)
  assert.deepEqual(errors,[])
  await page.context().storageState({path:dir+phase+'.json'})
  log('PASS',phase,await read())
}catch(e){
  log('FAIL',String(e.stack).slice(0,980),errors.slice(0,3))
  log(await read().catch(()=>{}));await snap('failure').catch(()=>{})
  process.exitCode=1
}finally{await b.close()}
