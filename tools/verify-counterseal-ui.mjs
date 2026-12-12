/** Normal battle clock. Use an earned save on the Tide pier after delivery.
 * Only the browser origin is remapped. See the dated review for the route. */
import {browser} from './chromium.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
const url=new URL(process.env.URL||'http://127.0.0.1:5173/')
assert(!url.search)
const storageState=JSON.parse(readFileSync(process.env.PROFILE||'tmp/review4/lean/before.json','utf8'))
for(const item of storageState.origins)item.origin=url.origin
const dir='tmp/gold'
mkdirSync(dir,{recursive:true})
const b=await browser()
try{
  const errors=[]
  const p=await b.newPage({viewport:{width:900,height:1200},hasTouch:true,storageState})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
  p.setDefaultTimeout(7000)
  const pick=id=>p.locator('button[data-act="'+id+'"]:visible').first()
  const tap=id=>pick(id).tap()
  const key=k=>p.keyboard.press(k)
  const shot=id=>p.screenshot({path:dir+'/'+id+'.jpg',quality:92})
  await p.goto(url.toString(),{waitUntil:'domcontentloaded',timeout:25000})
  await p.tap('#play',{timeout:30000})
  await tap('all');await tap('panel:map');await tap('route:lanternMoon')
  await pick('counterseal').waitFor({timeout:18000})
  for(const [width,height] of [[900,1200],[320,640],[390,844],[844,390]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(350)
    await shot('opening'+width)
    const bounds=await pick('counterseal').boundingBox()
    console.log(width,bounds,await p.locator('.ao-callout').innerText())
    assert(bounds.x>=0&&bounds.x+bounds.width<=width&&bounds.y>=0&&bounds.y+bounds.height<=height&&bounds.height>=44)
    assert.match(await pick('counterseal').innerText(),/Nagi/)
    await tap('counterseal')
    assert.match(await p.locator('.ao-callout').innerText(),/Nagi · 1/)
    assert.equal(await p.locator('.ao-person.is-selected').count(),1)
    await key('z');await tap('all')
  }
  await key('2');await key('y');await key('k')
  assert.match(await p.locator('.ao-sheet').innerText(),/18 barrier/)
  await shot('targets')
  await tap('back');await tap('panel:orders')
  assert.match(await p.locator('.ao-sheet').innerText(),/Hold gold/)
  await tap('back');await key('z');await key('4')
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(350)
  await tap('counterseal');await tap('pause')
  await p.locator('.ao-announce').filter({hasText:'Counterseal held'}).waitFor()
  await shot('held')
  await tap('pause')
  assert(!await pick('counterseal').count())
  assert.doesNotMatch(await p.locator('.ao-callout').innerText(),/stamp|gold/i)
  assert.deepEqual(errors,[])
  console.log('PASS held, keyboard and four touch layouts')
}finally{await b.close()}
