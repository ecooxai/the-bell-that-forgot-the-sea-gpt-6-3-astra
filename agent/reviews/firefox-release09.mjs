// Release 09 Firefox regression. See the adjacent review for invocation and provenance.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync} from 'node:fs'
import {firefox} from 'playwright-core'

const base='https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/'
const rev='b115ba9baa5bbb66215ebdf6424a63cb5609a94f'
const main='./assets/main-B3Whqq3m.js'
const [test]=process.argv.slice(2)
const profiles={
  ferry:['slopeA/slope','a380eff1c864c9fc739f7ae57bc98d76057f01a1328550acda88f7d79b7afa9e'],
  moon:['lean/before','f447758a6eace4d8e4347cd0a21e149ea93a6473d29ad689a2048b12f6124159'],
  courier:['afterB/epilogue','0e75ac1760662165972d2270078efa1eb24e0d3567ab4159933ccf77ad31a6cb']
}
const [file,hash]=profiles[test],bytes=readFileSync('tmp/review4/'+file+'.json')
const sha=data=>createHash('sha256').update(data).digest('hex')
assert.equal(sha(bytes),hash)
const storageState=JSON.parse(bytes)
for(const site of storageState.origins)site.origin=new URL(base).origin
const out='tmp/firefox/release09/'+test+'/'
mkdirSync(out,{recursive:true})
const browser=await firefox.launch({headless:false,firefoxUserPrefs:{
  'dom.webgpu.enabled':false,'webgl.force-enabled':true,'webgl.disabled':false
}})
const p=await browser.newPage({storageState,hasTouch:true,viewport:test==='ferry'?{width:390,height:844}:{width:900,height:920}})
p.setDefaultTimeout(17000)
const errors=[],epoch=Date.now()
const log=(...args)=>console.log(((Date.now()-epoch)/1000).toFixed(2),...args)
p.on('pageerror',e=>errors.push(e.message.slice(0,200)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
const act=id=>p.locator('button[data-act="'+id+'"]:visible').first()
const click=id=>act(id).click(),key=k=>p.keyboard.press(k),wait=ms=>p.waitForTimeout(ms)
const shot=name=>p.screenshot({path:out+name+'.png'})
const crew=s=>s.units.filter(x=>x.faction==='party')
const positions=s=>crew(s).map(u=>[u.x,u.z])
async function save(){
  await click('panel:menu');await click('panel:save');await click('saveNow')
  return p.evaluate(()=>JSON.parse(localStorage.getItem('aoi-bell-v1-manual')).state)
}
async function title(reload=false){
  const opts={waitUntil:'domcontentloaded',timeout:45000}
  const response=await (reload?p.reload(opts):p.goto(base,opts))
  log('Navigation',response.status())
  assert(response.ok()||(reload&&response.status()===304))
  assert.equal(await p.locator('script[src]').first().getAttribute('src'),main)
  if(!reload){
    await p.locator('#stage[data-mode=error]').waitFor()
    assert.match(await p.locator('#shell').innerText(),/WebGPU unavailable/)
    assert.equal(await p.evaluate(()=>window.webglCount),0)
    assert.match(await p.locator('#switch').innerText(),/Use WebGL 2/)
    await p.click('#switch')
  }
  await p.locator('#play').waitFor({timeout:32000})
  assert(await p.evaluate(()=>window.webglCount>0))
  const renderer=await p.evaluate(()=>{
    const view=document.querySelector('#view'),gl=view.getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return [gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL||gl.RENDERER),view.width,view.height]
  })
  log(reload?'Remembered WebGL2':'No WebGL before consent, then WebGL2',renderer)
  if(!reload)assert.deepEqual(renderer.slice(1),[900,1200])
  if(test!=='ferry'){
    await p.click('#options');await p.selectOption('#size','0')
    await p.locator('#motion').setChecked(!reload)
    await p.click('#apply')
    assert.equal(await p.locator('#stage').evaluate(e=>e.classList.contains('reduced')),reload)
  }
  log('Canvas',await p.locator('#view').evaluate(e=>[e.width,e.height,e.clientWidth,e.clientHeight]))
  await p.click('#play');await p.locator('#stage[data-mode=play]').waitFor()
}
async function ferry(){
  await key('1');await key('m')
  const chart=await p.locator('.ao-chart').evaluate(el=>{
    const q=new DOMPoint(7.2,21.6).matrixTransform(el.getScreenCTM())
    return [q.x,q.y]
  })
  await p.touchscreen.tap(...chart);await wait(6300)
  const first=await save(),[x,z]=positions(first)[0]
  log('First landing',positions(first),first.story.flags.boatNote)
  assert(Math.hypot(x-7.2,z-21.6)<.55)
  await wait(900)
  const letter=act('unit:lastBoat'),r=await letter.boundingBox()
  const point=[r.x+r.width*.58,r.y-7.6]
  const hit=await p.evaluate(([a,b])=>document.elementFromPoint(a,b)?.closest('[data-act]')?.dataset.act,point)
  log('Envelope',r,'floor tap',point,hit)
  assert(!hit)
  await p.touchscreen.tap(...point);await wait(2800)
  assert.equal(await p.locator('.ao-dialogue').count(),0)
  const walked=await save(),[a,b]=positions(walked)[0]
  log('Walked',positions(walked))
  assert(a>x+2 && b>z)
  await wait(450);await letter.tap()
  const text=p.locator('.ao-dialogue')
  assert.match(await text.innerText(),/handwriting/)
  await click('choose:0');await wait(1050)
  const lower=await save()
  assert(lower.story.flags.boatNote)
  await title(true);await wait(950)
  const loaded=await save()
  log('Restored landing',positions(loaded),loaded.story.flags.boatNote)
  assert.deepEqual(positions(loaded),positions(lower));assert(loaded.story.flags.boatNote)
  await letter.focus();await key('Enter')
  assert.match(await text.innerText(),/handwriting/)
  await shot('enter')
}
async function moon(){
  const cue=p.locator('.ao-callout [data-act="counterseal"]:visible').first()
  const target=async id=>{await click('panel:targets');await click('targetOrder:'+id)}
  const stamp=s=>s.hazards.find(h=>h.kind==='mark'&&h.owner==='p2')
  const events=async()=>{
    await key('l');const text=await p.locator('.ao-sheet').innerText()
    await key('Escape');log('Events',text.slice(0,225));return text
  }
  const resolve=async()=>{
    await key('Space');await cue.waitFor({state:'hidden',timeout:25000});await key('Space')
    const result=await save()
    assert(result.paused&&result.combat&&!stamp(result))
    assert(crew(result).every(u=>!u.marked&&u.orders.every(o=>o.counterseal===undefined)))
    log('Readout',result.time,crew(result).map(u=>[u.id,u.shield,u.ward,u.orders.map(o=>o.spell||o.kind)]))
    return result
  }
  await key('4');await key('m');await click('route:lanternMoon');await cue.waitFor()
  assert.match(await p.locator('.ao-callout').innerText(),/18 for 8s/)
  const initial=await save()
  assert.equal(initial.story.xp,143);assert.equal(initial.story.rank,3)
  assert.equal(stamp(initial).left,3.5)
  await key('4');await target('p1');await key('y')
  const commanded=await save()
  log('All then Y',commanded.selected,crew(commanded).map(u=>[u.id,u.orders]))
  assert.equal(crew(commanded)[0].orders[0].counterseal,stamp(initial).id)
  assert(crew(commanded).slice(1).every(u=>u.orders[0]?.kind==='attack'))
  await click('queue');await key('1');await click('skill:thread');await target('p1');await click('queue')
  const plan=await save()
  assert.deepEqual(crew(plan)[0].orders.map(o=>o.spell||o.kind),['move','thread'])
  const result=await resolve()
  log('Simulated seconds after contact',result.time-initial.time)
  // A guard hit can already have spent part of a shield before pause.
  const awards=(await p.locator('#hud').innerText()).match(/\+18 ward/g)??[]
  log('Award labels',awards)
  assert.equal(awards.length,3)
  const elapsed=result.time-initial.time-22/30
  assert(crew(result).every(u=>u.shield>0&&u.shield<=18&&Math.abs(u.ward+elapsed-8)<.001))
  assert.match(await events(),/Counterseal held/)
  await key('Space');await wait(2750);await key('Space')
  assert.match(await events(),/Nagi · Red Thread/)
  await click('panel:menu');await click('panel:load');await click('loadslot:battle')
  await cue.waitFor()
  const retry=await save()
  assert.deepEqual(stamp(retry),stamp(initial))
  await key('2');await click('skill:clapper');await target('p2')
  const interrupted=await resolve()
  assert(crew(interrupted).every(u=>!u.shield&&!u.ward))
  assert.match(await events(),/Stamp interrupted/)
}
async function courier(){
  const visit=async(name,match)=>{
    await click('visit:'+name)
    assert.match(await p.locator('.ao-postcard').innerText(),match)
  }
  const photos=async(name,still)=>{
    await wait(still?1200:180)
    const first=await shot(name+'-1')
    await wait(still?2250:1950)
    const next=await shot(name+'-2')
    log(name,'screens',sha(first).slice(0,10),sha(next).slice(0,10))
    if(!still)await wait(2350),await shot(name+'-3')
  }
  for(const still of [false,true]){
    if(still)await title(true)
    assert.match(await p.locator('.ao-tableau').innerText(),/Postmarked tomorrow/)
    await click('epilogue')
    assert.match(await p.locator('.ao-end').innerText(),/first refused order/)
    await visit('ume',/two boats/);await photos(still?'ume-still':'ume',still)
    await visit('itsuki',/last order/);await visit('party',/three spoons/)
    await photos(still?'party-still':'party',still)
    if(!still){
      await visit('itsuki',/last order/);await visit('party',/three spoons/)
      await wait(850);await shot('returned')
      await click('replay');await p.locator('.ao-tableau:visible').waitFor()
      assert.match(await p.locator('.ao-tableau').innerText(),/Postmarked tomorrow/)
    }
  }
}
try{
  const revision=await p.request.get(base+'revision.txt?r='+rev.slice(0,10))
  assert.equal((await revision.text()).trim(),rev)
  const bundle=await p.request.get(base+main.slice(2))
  assert(bundle.ok())
  assert.equal(sha(await bundle.body()),'49c24f0ad9544141d9ff7bd815e3021e2e36a3236f4db104be7a30dc471798d4')
  log('Release',rev,main,sha(await bundle.body()),'Firefox',browser.version())
  await p.addInitScript(()=>{
    window.webglCount=0
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      if(name.startsWith('webgl'))window.webglCount++
      return original.call(this,name,...args)
    }
  })
  await title()
  await ({ferry,moon,courier})[test]()
  assert.deepEqual(errors,[])
  log('PASS',test)
} catch(e){
  log('FAILED',String(e.stack).slice(0,700),errors)
  log((await p.locator('body').innerText().catch(()=>'')).slice(0,850))
  await shot('failed').catch(()=>{});process.exitCode=1
} finally {await browser.close()}
