/** Reopen the independent reviewer's earned Post checkpoint, remapping only
 * the browser origin. No debug API or accelerated clock. See game/README.md. */
import {browser} from './chromium.mjs'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=process.env.URL||'http://127.0.0.1:5173/'
assert(!new URL(url).search)
const dir='tmp/bond-ui'
mkdirSync(dir,{recursive:true})
const saved=JSON.parse(readFileSync(process.env.BOND_PROFILE||'tmp/review2/release06/post.json','utf8'))
for(const origin of saved.origins)origin.origin=new URL(url).origin
const b=await browser()
const p=await b.newPage({viewport:{width:900,height:1200},hasTouch:true,storageState:saved})
const errors=[]
p.setDefaultTimeout(9000)
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
const btn=id=>p.locator('button[data-act="'+id+'"]:visible').first()
const tap=id=>btn(id).tap()
const press=key=>p.keyboard.press(key)
const shot=id=>p.locator('#stage').screenshot({path:dir+'/'+id+'.png'})
const panel=()=>p.locator('.ao-sheet:visible').innerText()
const play=async()=>{
  await p.goto(url)
  await p.locator('#play').waitFor({timeout:30000})
  await p.tap('#play');await p.locator('.ao-hud:visible').waitFor()
}
const record=async id=>{
  await press('p');await tap('hero:'+id)
  const s=await panel()
  assert(s.includes('513'),'legacy perk was awarded twice')
  return s
}
try{
  await play()
  const start=await p.locator('.ao-pname small').allTextContents()
  assert.deepEqual(start,['36','263','124'])
  for(const [who,index,title,preview] of [['ren',0,'The first door',/cooldown by 2s/],['mio',1,'Breathing room',/Refrain charge/]]){
    const prior=await record(who)
    assert.match(prior,/permanent bond/)
    await tap('talk:'+who)
    const dialogue=await panel()
    assert.match(dialogue,/permanent/i)
    assert.match(dialogue,/18-point ward/)
    assert.match(dialogue,preview)
    console.log(who,'preview',dialogue.replaceAll('\n',' '))
    await p.setViewportSize({width:390,height:844})
    await p.waitForTimeout(430);await shot(who+'-phone')
    await p.setViewportSize({width:900,height:1200})
    await p.waitForTimeout(300);await shot(who+'-choice')
    await tap('choose:'+index)
    assert((await panel()).includes(title))
    await tap('choose:0')
    const current=await record(who)
    assert(current.toLowerCase().includes(title.toLowerCase()))
    await shot(who+'-record')
    await press('Escape')
  }
  await play()
  assert.deepEqual(await p.locator('.ao-pname small').allTextContents(),start)
  for(const [who,title] of [['ren','The first door'],['mio','Breathing room']]){
    assert((await record(who)).toLowerCase().includes(title.toLowerCase()))
    await press('Escape')
  }
  await tap('select:ren');await tap('skill:oath')
  await p.waitForTimeout(430)
  const nagi=await record('nagi')
  assert.match(nagi,/Barrier 18/)
  await shot('door-ward')
  await press('Escape')
  await tap('select:mio');await tap('skill:chime');await tap('select:mio')
  await p.waitForTimeout(430)
  const mio=await record('mio')
  assert.match(mio,/Barrier 18/)
  await shot('room-ward');await press('Escape')
  await press('l')
  const history=await panel()
  assert.match(history,/The first door · Nagi gains 18 barrier/)
  assert.match(history,/Breathing room · Mio gains 18 barrier/)
  await shot('wards')
  console.log('PASS · earned old profile, two visible choices, no duplicate stats, reload, two applied wards')
  assert.deepEqual(errors,[])
}catch(e){
  await shot('failure').catch(()=>{})
  console.error(String(e.stack).slice(0,1100),errors)
  process.exitCode=1
}finally{await b.close()}
