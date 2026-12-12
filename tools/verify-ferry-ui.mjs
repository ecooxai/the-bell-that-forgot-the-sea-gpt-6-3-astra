/** Real controls and normal game clock. No debug URL. The second and third
 * routes import earlier reviewers' unedited saves, changing only the origin. */
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {browser} from './chromium.mjs'

const journey=process.env.FERRY_ROUTE||'fresh'
const fresh=journey==='fresh', home=journey==='reunion'
const formation=fresh?'wedge':home?'spread':'line'
const [width,height]=fresh?[390,844]:home?[900,1200]:[844,390]
const dir='tmp/ferry-journeys/'+journey
mkdirSync(dir,{recursive:true})
const url=process.env.URL||'http://127.0.0.1:5173/'
assert(!new URL(url).search)
const profile=process.env.FERRY_PROFILE||(home?'tmp/review2/release06/reeds.json':'tmp/review/public/quay.json')
const storageState=fresh?undefined:JSON.parse(readFileSync(profile,'utf8'))
if(storageState)for(const origin of storageState.origins)origin.origin=new URL(url).origin
const b=await browser()
const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:width<900,storageState})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
p.setDefaultTimeout(20000)
const btn=id=>p.locator('button[data-act="'+id+'"]:visible').first()
const tap=id=>btn(id).tap()
const wait=ms=>p.waitForTimeout(ms)
const shot=name=>p.locator('#stage').screenshot({path:dir+'/'+name+'.png'})
const panel=async()=>{await btn('choose:0').waitFor();return p.locator('.ao-sheet:visible').innerText()}
const play=async()=>{
  await p.goto(url);await p.locator('#play').waitFor({timeout:45000})
  await p.tap('#play');await p.locator('.ao-hud:visible').waitFor()
  await wait(450)
}
const readManual=async()=>{
  const saved=await p.context().storageState()
  const slot=saved.origins.flatMap(o=>o.localStorage).find(v=>v.name==='aoi-bell-v1-manual')
  return JSON.parse(slot.value)
}
const position=s=>s.units.filter(u=>u.faction==='party').map(u=>[u.x,u.z])
const save=async()=>{
  await tap('panel:menu');await tap('panel:save');await tap('saveNow')
  const d=await readManual()
  assert.equal(d.schema,2);assert.equal(d.state.formation,formation)
  assert(d.state.props.some(v=>v.id==='lastBoat'&&v.active))
  console.log('save',d.state.time.toFixed(1),JSON.stringify(position(d.state)))
  return d.state
}
const route=async id=>{await tap('all');await tap('panel:map');await tap('route:'+id)}
try{
  await play()
  if(home){
    await route('toQuay')
    assert.match(await panel(),/Return to Kite Quay/)
    await tap('choose:0');await wait(1200)
  }else if(!fresh){
    const old=await readManual()
    assert.equal(old.schema,1);assert(!old.state.props.some(v=>v.id==='lastBoat'))
  }
  await tap('panel:orders');await tap('formation:'+formation);await tap('back')
  await tap('all');await tap('panel:map')
  await shot('chart')
  if(fresh){
    // Select a point halfway along the painted ramp without using world coordinates in the game.
    const point=await p.locator('.ao-chart').evaluate(el=>{
      const point=new DOMPoint(1.5,21.5).matrixTransform(el.getScreenCTM())
      return {x:point.x,y:point.y}
    })
    await p.touchscreen.tap(point.x,point.y)
    await wait(2650);await shot('top')
    await wait(3250);await shot('slope')
    const mid=await save()
    assert(position(mid).every(([x,z])=>x>-3&&x<6&&z>19.5&&z<23.5))
    await play()
    await shot('slope-reload')
    const restored=await save()
    assert.deepEqual(position(mid),position(restored))
    await route('lastBoat')
  }else{
    await tap('route:lastBoat')
    await wait(home?8800:4200);await shot('descent')
  }
  const arrival=await panel()
  console.log('arrival',arrival.replaceAll('\n',' '))
  await shot('mooring')
  if(home)assert.match(arrival,/Two cushions/)
  else assert.match(arrival,/One cushion/)
  await tap('choose:0')
  if(!home){
    assert.match(await panel(),/next passenger/)
    await shot('reply')
    await tap('choose:0')
  }
  await wait(1250)
  const before=await save()
  assert(position(before).every(([x,z])=>x>6&&z>18.5))
  assert(before.story.flags[home?'boatHome':'boatNote'])
  await play()
  await shot('lower-reload')
  const after=await save()
  assert.deepEqual(position(before),position(after))
  assert.deepEqual(before.story.flags,after.story.flags)
  await route('lastBoat')
  assert.match(await panel(),home?/Two cushions/:/handwriting/)
  await tap('choose:0')
  await route('itsuki')
  await wait(2000);await shot('ascent')
  assert.match(await panel(),/Itsuki/i)
  await shot('return')
  assert.deepEqual(errors,[])
  console.log('PASS touch',journey,formation,width,height,'normal clock, both directions, persistent letter and full party')
}catch(e){
  await shot('failure').catch(()=>{})
  console.error(String(e.stack).slice(0,1200),errors.slice(0,3))
  process.exitCode=1
}finally{await b.close()}
