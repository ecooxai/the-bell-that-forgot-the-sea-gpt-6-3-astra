/** Black-box check. Use only displayed controls, movement keys and map routes.
 * Run from the project root under flock and measure. Pass the same directory to
 * subsequent phases to reopen the browser with its own unmodified saved state.
 */
import {browser} from './chromium.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,appendFileSync} from 'node:fs'
const [part='intro',name='public']=process.argv.slice(2)
assert(/^[\w-]+$/.test(name)&&/^[\w-]+$/.test(part))
assert(/^[\w-]+$/.test(process.env.SLOT||'state'))
const url=process.env.URL||'https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/'
assert(!/[?&]debug/.test(url))
const dir='tmp/review/'+name, profile=dir+'/'+(process.env.SLOT||'state')+'.json', errors=[]
mkdirSync(dir,{recursive:true})
const b=await browser()
const fresh=['intro','pixels','layout','local'].includes(part)
const page=await b.newPage({viewport:{width:900,height:1200},hasTouch:true,isMobile:part==='layout',...(!fresh?{storageState:profile}:{})})
page.setDefaultTimeout(5000)
const start=Date.now(),now=()=>((Date.now()-start)/1000).toFixed(2)
const log=(...s)=>{const line=now()+' '+s.join(' ');console.log(line);appendFileSync(dir+'/'+part+'.log',line+'\n')}
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,240))})
const wait=ms=>page.waitForTimeout(ms)
const key=k=>page.keyboard.press(k)
const act=x=>page.locator('[data-act="'+x+'"]:visible').first()
const click=async x=>{await act(x).click()}
const tap=async x=>{await act(x).tap()}
const save=async(tag='state')=>{await page.context().storageState({path:dir+'/'+tag+'.json'})}
const shot=async tag=>{await page.screenshot({path:dir+'/'+part+'-'+tag+'.png',timeout:7000});log('image',tag)}
const state=async()=>page.evaluate(()=>({
 title:document.querySelector('#stage').dataset.mode,
 zone:document.querySelector('.ao-zone')?.innerText,
 goal:document.querySelector('.ao-goal')?.innerText,
 hp:[...document.querySelectorAll('.ao-pname small')].map(e=>e.innerText),
 speaker:document.querySelector('.ao-speaker')?.innerText,
 panel:document.querySelector('.ao-sheet h2')?.innerText,
 clock:document.querySelector('.ao-clock')?.innerText,
 enemies:[...document.querySelectorAll('.hostile')].map(e=>e.dataset.act),
 }))
const trace=async(tag='')=>log(tag,JSON.stringify(await state()))
const choose=async(...indices)=>{
 for(const ix of indices){
   const a=act('choose:'+(ix-1))
   await a.waitFor()
   const text=await a.locator('b').innerText()
   log('answer',ix,text)
   await a.tap()
 }
}
async function route(id){
 log('map',id)
 await key('4');await key('m')
 await page.locator('button[data-act="route:'+id+'"]:visible').last().click()
}
const arrive=()=>page.locator('.ao-speaker:visible,.ao-inBattle:visible,.ao-end:visible').first().waitFor({timeout:23000})
const visit=async id=>{
 await route(id)
 await arrive()
 await trace('arrival')
}
const open=async()=>{
 log('start',new Date().toISOString(),url,part)
 const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:25000})
 log(response.status(),(await(await page.request.get(new URL('revision.txt',url).href)).text()).slice(0,48))
 await page.locator('#play,#switch').first().waitFor({timeout:30000})
 log('title',await page.locator('#shell').innerText())
}
const begin=async()=>{
 await page.locator('#play').click()
 await page.evaluate(()=>{window.__auditFrames=[];let last=performance.now();requestAnimationFrame(function sample(t){if(t>last)window.__auditFrames.push(t-last);last=t;requestAnimationFrame(sample)})})
 await page.locator('.ao-hud:visible').waitFor()
 await wait(760);await trace('playing')
}
const intro=async()=>{
 await shot('title')
 await begin()
 await shot('start')
 await tap('unit:itsuki');await arrive();await shot('first-line')
 await choose(2,1,2,2,1,1)
 await visit('ume')
 await choose(2,1,1)
 await visit('cache0')
 await choose(1)
 await key('i');await click('hero:ren');await click('equip:knot');await shot('pack');await key('Escape')
 await visit('itsuki')
 await choose(1);await shot('shop')
 const tea=page.locator('.ao-choices button').filter({hasText:'Tide tea'}).first()
 await tea.click();await shot('purchase')
 await page.locator('.ao-choices button').filter({hasText:'Leave'}).first().click()
 await click('panel:menu');await click('panel:save');await click('saveNow')
 await save('quay');await save()
 await key('j');await shot('journal');await key('Escape')
 await page.reload()
 await page.locator('#play').waitFor({timeout:25000})
 log('post-reload',await page.locator('#play').innerText())
 await begin()
 await key('m');await shot('map');await key('Escape')
 await visit('ledger')
 await shot('contact')
 assert((await state()).clock?.toUpperCase().includes('TACTICAL'))
 await save('battle');await save()
}
async function order(id,...args){
 await key(String(id))
 for(const a of args){
  if(!a.includes(':')){await key(a);continue}
  try{await act(a).click({timeout:1750})}
  catch(e){
   if(!a.startsWith('unit:'))throw e
   log('target-screen-edge',a,'nearest via F')
   await key('f')
  }
 }
}
const paused=async()=>/Tactical/i.test((await state()).clock||'')
async function fight(tag,first=false){
 await page.locator('.ao-inBattle:visible').waitFor({timeout:10000})
 assert(await paused())
 const t=Date.now()
 if(process.env.STORY){await page.mouse.move(455,510);await page.mouse.wheel(0,820)}
 await wait(720)
 const victim=(await state()).enemies
 const foe=await page.evaluate(()=>{
  const visible=e=>{const r=e.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;return e.contains(document.elementFromPoint(x,y))}
  const available=[...document.querySelectorAll('.hostile')].filter(visible)
  return (available.find(e=>/^unit:b[12]$/.test(e.dataset.act))||available.sort((a,b)=>Number(b.classList.contains('ao-aimed'))-Number(a.classList.contains('ao-aimed')))[0])?.dataset.act
 })
 log('fight',tag,foe,victim)
 if(first){
  await key('1');await key('e');await key('Escape')
  assert.equal(await act('cancel').count(),0)
  await key('3');await key('q');await tap('cancel')
  await key('4');await click(foe)
  await click('panel:orders')
  log('focus attack',await page.locator('.ao-sheet .ao-line').allTextContents())
  await click('clear')
 }
 if(foe){
  await order(3,'e',foe)
  await order(2,'q')
  await order(1,'q',foe)
  await click('queue')
  await order(1,'e',foe)
  if(first){
   await click('panel:orders')
   log('queued',await page.locator('.ao-sheet .ao-line').allTextContents())
   await click('undo')
   await order(1,'e',foe)
  }
  await order(2,'e',foe)
  await click('queue')
 }else await order(2,'q')
 if(first){
   await click('panel:orders');await shot('queued')
   await click('back')
   await shot('orders')
 }
 await key('4');await key('Space')
 const startFight=Date.now()
 if(first){await wait(1000);await shot('impact')}
 if(tag.startsWith('bell')&&process.env.STORY){
  for(let i=0;i<22&&await page.locator('.ao-inBattle:visible').count();i++){
   await wait(2950)
   if(!await page.locator('.ao-inBattle:visible').count())break
   let h=await state()
   if(!await paused())await key('Space')
   const hurt=h.hp.reduce((best,v,j)=>Number(v==='KO'?0:v)<Number(h.hp[best]==='KO'?0:h.hp[best])?j:best,0)
   if(Number(h.hp[hurt])<88||h.hp[hurt]==='KO')await order(hurt+1,'t')
   if(i%2===0)await trace('boss check')
   const aim=h.enemies.find(id=>/^unit:b[12]$/.test(id))||h.enemies.find(id=>id==='unit:kami')||h.enemies[0]
   if(aim){
    await key('4')
    await act(aim).click({timeout:1200}).catch(()=>key('f'))
    if(i%3===0){await order(3,'e',aim);await order(1,'e',aim)}
    else{
     if(+h.hp[hurt]<114)await order(3,'q','select:'+['nagi','ren','mio'][hurt])
     else await order(3,'r',aim)
     await order(1,'q',aim)
    }
    if(i%3===0)await order(2,'q')
    else await order(2,'e',aim)
   }
   await key('4')
   if(await paused())await key('Space')
  }
 }
 await page.locator('.ao-inBattle:visible').waitFor({state:'hidden',timeout:60000})
 const result=await state()
 log('battle-ended',tag,'realSeconds',(Date.now()-startFight)/1000,'includingPlanning',(Date.now()-t)/1000,JSON.stringify(result))
 assert(!/fell/i.test(result.panel||''))
 await save()
}
async function quay(inProgress=false){
 if(!inProgress)await begin()
 await key('Escape');await click('panel:load');await click('loadslot:manual')
 await visit('ledger')
 await fight('quay',true)
 await visit('ledger');await choose(1,2,1)
 await visit('itsuki');await choose(1,1,1)
 await key('i');await click('hero:nagi');await click('equip:seal');await key('Escape')
 await visit('ume');await choose(2,2,1)
 await visit('toGarden');await choose(1)
 await wait(500)
 await trace('walk');await shot('walk');await save('walk');await save()
}
async function retry(){
 await begin()
 await visit('ledger')
 await click('panel:orders');await click('toggleAI');await click('back');await key('Space')
 await act('retry').waitFor({timeout:80000})
 await shot('defeat');await click('retry')
 await trace('retry');await shot('retry')
 assert(await paused())
}

async function journey(id){
 for(let i=0;i<5;i++){
  await visit(id)
  let s=await state()
  if(s.speaker==='The Keeper'){await choose(2,1,1,1);continue}
  if(s.speaker)return
  await fight(id+'-'+i)
 }
 throw Error('repeat route '+id)
}
async function walk(){
 await begin()
 await journey('reedEast');await choose(2,1,1)
 await key('p');await click('hero:ren');await click('talk:ren');await choose(1,1)
 await journey('reedWest');await choose(2,1,1)
 await key('p');await click('hero:mio');await click('talk:mio');await choose(2,1)
 await journey('cache1');await choose(1)
 await key('i');await click('hero:mio');await click('equip:shell');await key('Escape')
 await key('p')
 for(const [who,spec]of [['nagi','red'],['ren','breaker'],['mio','choir']]){
   await click('hero:'+who);await click('train:'+spec)
   log('mastery',who,await page.locator('.ao-feedback').innerText())
 }
 await key('Escape');await save('verses');await save()
 await journey('toQuay');await choose(1)
 await journey('ume');await choose(2,1,1,1)
 await key('i');await click('hero:mio');await click('equip:coin');await key('Escape')
 await journey('toGarden');await choose(1)
 await wait(300);await save('reunion');await save()
 await trace('reunion')
}
async function gate(){
 await begin()
 await journey('toBelfry');await choose(2,1)
 await fight('optional')
 await journey('toBelfry');await choose(1,2,1,1,3,2,1)
 await wait(550);await save('belfry');await save()
 await trace('belfry');await shot('belfry')
}
async function bell(extra=false){
 await begin()
 await journey('cache2');await choose(1)
 await journey('bell');await save('decision')
 for(const [i,expected] of [...(extra?[[4,'No fare under sail']]:[]),[3,'A harbour of voices'],[2,'Postmarked tomorrow'],[1,'Where the sea begins']]){
   if(i!==(extra?4:3)){
    await click('loadslot:ending')
    await journey('bell')
   }
   await choose(i,1)
   const h=await page.locator('.ao-end h2').innerText()
   log('ending',h)
   assert.equal(h,expected);await shot('ending'+i)
 }
 await click('exit');await shot('title')
 await page.locator('#play').click();await trace('after-ending')
}

const resize=async(width,height)=>{await page.setViewportSize({width,height});await wait(400)}
async function inspectLayout(tag,w=900,h=1200){
 const result=await page.evaluate(()=>{
  const canvas=document.querySelector('#view'),stage=document.querySelector('#stage').getBoundingClientRect()
  const r=canvas.getBoundingClientRect()
  const blocked=[],tiny=[],overflow=[]
  const list=document.querySelectorAll('.ao-dock button,.ao-barTop button,.ao-side button,.ao-labels button,.ao-context button')
  for(const b of list){
   const v=b.getBoundingClientRect()
   if(!v.width||!v.height)continue
   const k=b.dataset.act
   if(!b.contains(document.elementFromPoint(v.x+v.width/2,v.y+v.height/2)))blocked.push(k)
   if(Math.min(v.width,v.height)<32)tiny.push(k)
   if(v.left<stage.left-.1||v.right>stage.right+.1||v.bottom>stage.bottom+.1||v.top<stage.top-.1||b.clientWidth+2<b.scrollWidth)overflow.push(k)
  }
  return {window:[innerWidth,innerHeight],canvas:[canvas.width,canvas.height],css:[r.width,r.height],stage:[stage.width,stage.height],blocked,tiny,overflow}
 })
 log(tag,JSON.stringify(result))
 assert.deepEqual(result.canvas,[w,h])
 const k=result.window[0]<900?.5:1
 assert.deepEqual(result.css,[w*k,h*k])
}
async function display(i,orientation,backend='webgpu'){
 const a=await page.locator('#options').isVisible()
 if(a)await page.tap('#options')
 else{await tap('panel:menu');await tap('settings')}
 await page.selectOption('#size',String(i));await page.selectOption('#orientation',orientation)
 await page.selectOption('#backend',backend)
 await page.tap('#apply');await page.locator('#play:visible,.ao-hud:visible').waitFor({timeout:25000});await wait(275)
}
async function layout(){
 await resize(390,844);await shot('title')
 await begin()
 for(const [w,h]of [[390,844],[320,560],[844,390],[560,320],[1366,768],[899,768],[900,768]]){
   await resize(w,h);await inspectLayout('layout-'+w)
   if(w!==899&&w!==900)await shot('v'+w)
 }
 await resize(390,844);await tap('panel:map');await shot('map')
 await page.locator('button[data-act="route:itsuki"]:visible').last().tap()
 await arrive();await shot('dialogue')
 await choose(1,1,1,1)
 await tap('panel:menu');await tap('panel:save');await tap('saveNow')
 await display(0,'portrait');await inspectLayout('tiny',480,640);await shot('tiny')
 await display(0,'landscape');await inspectLayout('small',640,480);await shot('small')
 await display(1,'landscape');await resize(844,390);await inspectLayout('wide',1200,900);await shot('wide')
 await tap('panel:map')
 await page.locator('button[data-act="route:ume"]:visible').last().tap()
 await arrive();await shot('wideUme');await choose(1,1)
 await tap('panel:map')
 await page.locator('button[data-act="route:ledger"]:visible').last().tap()
 await arrive()
 for(const [w,h]of [[844,390],[390,844],[320,560]]){
  await resize(w,h);await inspectLayout('battle-'+w,1200,900);await shot('battle'+w)
 }
 await tap('select:mio');await tap('skill:rain')
 await shot('mobile-aim');await tap('cancel')
}
async function pixels(){
 for(const [i,[w,h]]of [[480,640],[900,1200],[1080,1440],[1280,1706],[1536,2048],[2880,3840]].entries()){
   await display(i,'portrait');await inspectLayout('portrait-'+i,w,h)
   await display(i,'landscape');await inspectLayout('landscape-'+i,h,w)
 }
 await display(1,'portrait')
 await begin()
 await tap('unit:itsuki');await arrive();await choose(1,1,1,1)
 await display(1,'portrait','webgl');await trace('webgl')
 assert.match((await state()).goal,/ferryman/)
 await page.reload();await page.locator('#play').waitFor({timeout:22000});await begin()
 await display(1,'portrait','webgpu');await trace('gpu')
 assert.match((await state()).goal,/ferryman/)
}

async function local(){
 await shot('title')
 await begin()
 await click('panel:orders')
 if(process.env.STORY)await click('difficulty:story')
 await shot('difficulty')
 await click('back')
 await key('4')
 await page.keyboard.down('w');await wait(440);await page.keyboard.up('w')
 await key('1');await key('Shift+2');await shot('selection')
 await key('4');await key('c')
 await page.mouse.wheel(0,-700);await wait(650)
 await shot('front')
 for(const [i,delta]of [180,185,185,155].entries()){
   await page.mouse.move(320,760);await page.mouse.down()
   await page.mouse.move(320+delta,760,{steps:7});await page.mouse.up();await wait(400)
   await shot('orbit'+i)
 }
 await key('c');await wait(500)
 await visit('itsuki');await choose(1,1,1,1)
 await visit('ume');await choose(1,1)
 await visit('cache0');await choose(1)
 await key('i');await click('hero:ren');await click('equip:knot');await key('Escape')
 await click('panel:menu');await click('panel:save');await click('saveNow')
 await save('quay');await save()
 await quay(true)
}
async function post(){
 await begin()
 await journey('toPost');await choose(1,1,1,1)
 await wait(350);await shot('lower');await save('post');await save()
 await page.reload();await page.locator('#play').waitFor({timeout:22000});await begin()
 await journey('lanternTide');await choose(3);await shot('wrong');await choose(1,1,1)
 await journey('lanternMoon');await choose(1,1)
 await journey('cache3');await choose(1)
 await journey('lanternWind');await choose(1,1)
 await journey('lostMail');await choose(1,1);await shot('charter');await choose(1)
 await journey('fromPost');await choose(1)
 await wait(300);await trace('back');await save('charter');await save()
}
const sails=()=>bell(true)
async function briefing(){
 await begin()
 await journey('cache2');await choose(1)
 await visit('bell')
 await choose(2,1,1)
 log('pre-fight',await page.locator('.ao-dialogue').innerText())
 await choose(1)
 await visit('bell')
 for(const [w,h] of [[900,1200],[390,844],[320,560],[844,390]]){
   await resize(w,h);await shot('contact'+w)
   log('hint',w,await page.locator('.ao-callout').innerText())
 }
 await resize(900,1200)
 await key('j')
 log('journal',(await page.locator('.ao-sheet').innerText()).slice(0,260))
 await key('Escape')
 await page.locator('.ao-target').click()
 log('target menu',(await page.locator('.ao-sheet').innerText()).slice(0,580))
 await shot('target')
}
try{
 await open()
 await ({intro,quay,retry,walk,gate,bell,layout,pixels,local,post,sails,briefing})[part]()
 assert.deepEqual(errors,[])
 log('frame cadence',JSON.stringify(await page.evaluate(()=>{
   const a=window.__auditFrames||[]
   const n=a.length
   if(!n)return {}
   a.sort((x,y)=>x-y)
   return {n,meanFPS:Math.round(1000*n/a.reduce((x,y)=>x+y,0)),medianMS:a[n>>1],p95MS:a[Math.floor(.95*n)]}
 })))
 log('PASS',part)
}catch(e){
 log('FAIL',String(e.stack).slice(0,840),errors.slice(0,2))
 await trace('failure').catch(()=>{})
 await shot('failure').catch(()=>{})
 await save('failure-'+part).catch(()=>{})
 process.exitCode=1
}finally{await b.close()}
