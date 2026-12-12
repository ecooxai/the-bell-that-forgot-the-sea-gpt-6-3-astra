/** Inspect gallery animation timing and silhouettes through visible controls. */
import {browser} from './chromium.mjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const b=await browser(),errors=[]
const p=await b.newPage({viewport:{width:1190,height:930},hasTouch:true})
const url=process.env.URL||'http://127.0.0.1:5173/gallery.html'
const dir='tmp/review2/gallery'
mkdirSync(dir,{recursive:true})
const wait=ms=>p.waitForTimeout(ms)
const click=sel=>p.locator(sel).click()
const model=p.locator('#model'),stage=p.locator('#stage')
const key=k=>p.keyboard.press(k)
const shot=async name=>{
  await wait(110)
  const r=await stage.boundingBox()
  await p.screenshot({path:dir+'/'+name+'.png',clip:r})
}
p.setDefaultTimeout(7500)
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,140))})
async function seek(n){
  const r=await p.locator('#scrub').boundingBox()
  await p.mouse.click(r.x+9+(r.width-18)*n,r.y+r.height*.5)
  assert.equal(await p.locator('#play').getAttribute('aria-label'),'Play motion')
}
async function turn(steps){
  await model.focus()
  for(let i=0;i<Math.abs(steps);i++)await key(steps<0?'ArrowLeft':'ArrowRight')
}
try{
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:25000})
  await p.locator('#clips button').first().waitFor({timeout:25000})
  console.log('Start',new Date().toISOString(),url,await p.locator('#backend').innerText())
  for(const hero of ['Nagi','Mio','Ren','Keeper']){
    await p.locator('#characters button').filter({hasText:hero}).click()
    await p.locator('#clips button').first().waitFor()
    assert.deepEqual(await p.locator('#clips button').allTextContents(),['Idle','Run','Attack','Cast','Hurt','Fall'])
    await seek(.18)
    await shot(hero+'Idle')
    for(let i=0;i<5;i++)await click('#larger')
    await shot(hero+'Face')
    await turn(-5);await shot(hero+'Left')
    await turn(12);await shot(hero+'Right')
    await click('#reset')
    for(const clip of ['Run','Attack','Cast','Hurt','Fall']){
      await p.locator('#clips button').filter({hasText:clip}).click()
      const label=await p.locator('#play').getAttribute('aria-label')
      if(clip==='Run')console.log(hero,'after manual pause, clip switch',label)
      if(clip==='Run')await turn(-5)
      await seek(clip==='Fall'?.88:.51)
      await shot(hero+clip)
      if(clip==='Run'&&hero==='Nagi'){
        for(let j=0;j<12;j++){await seek(j/12);await shot('step'+j)}
      }
      if(clip==='Run')await click('#reset')
      if(clip==='Attack'&&hero==='Nagi'){
        await turn(-5)
        for(let j=0;j<7;j++){await seek(j/7);await shot('strike'+j)}
        await click('#reset')
      }
    }
  }
  await p.setViewportSize({width:320,height:560});await p.evaluate(()=>scrollTo(0,0))
  await wait(420)
  await p.screenshot({path:dir+'/compact.png',fullPage:true})
  console.log('320 compact',await p.evaluate(()=>({client:innerWidth,body:document.body.scrollWidth})))
  assert.deepEqual(errors,[])
  console.log('PASS')
}finally{await b.close()}
