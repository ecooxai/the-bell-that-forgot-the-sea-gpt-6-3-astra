/** Check orbit, change of silhouette, weight transfer and one-shot replay
 * by recording real gallery controls. Only generated, local GLBs are loaded. */
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {browser} from './chromium.mjs'
const url=new URL('gallery.html',process.env.URL||'http://127.0.0.1:4293/')
const name=process.argv[2]||'release06'
assert(/^[\w-]+$/.test(name))
const dir='tmp/review3/'+name+'/'
mkdirSync(dir,{recursive:true})
const b=await browser(),errors=[]
const p=await b.newPage({viewport:{width:1190,height:930},hasTouch:true})
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
p.setDefaultTimeout(8200)
const click=id=>p.locator('#'+id).click()
const shot=async id=>{
  await p.waitForTimeout(100)
  const clip=await p.locator('#stage').boundingBox()
  await p.screenshot({path:dir+id+'.jpg',clip,quality:92})
}
async function scrub(t){
  if(await p.locator("#play").getAttribute("aria-label")==="Pause motion")await click("play")
  const r=await p.locator('#scrub').boundingBox()
  await p.mouse.click(r.x+9+(r.width-18)*t,r.y+r.height/2)
  assert.equal(await p.locator('#play').getAttribute('aria-label'),'Play motion')
}
async function turn(steps){
  await p.locator('#model').focus()
  for(let j=0;j<Math.abs(steps);j++)await p.keyboard.press(steps<0?'ArrowLeft':'ArrowRight')
}
async function clip(name){await p.locator('#clips button').filter({hasText:name}).click()}
try{
  await p.goto(url.toString(),{waitUntil:'domcontentloaded',timeout:30000})
  await p.locator('#clips button').first().waitFor({timeout:27000})
  console.log(new Date().toISOString(),url.toString(),await p.locator('#backend').innerText())
  for(const hero of ['Nagi','Ren','Mio','Keeper']){
    await p.locator('#characters button').filter({hasText:hero}).click()
    await p.locator('#clips button').first().waitFor()
    assert.deepEqual(await p.locator('#clips button').allTextContents(),['Idle','Run','Attack','Cast','Hurt','Fall'])
    console.log(hero,await p.locator('#original').getAttribute('href'))
    await scrub(.23)
    for(let i=0;i<8;i++){
      await shot(hero+'-angle'+i);await turn(3)
    }
    await turn(7)
    for(let j=0;j<4;j++)await click('larger')
    await shot(hero+'-profile');await click('reset')
    await turn(-5)
    await clip('Run')
    for(let j=0;j<8;j++){await scrub(j/8);await shot(hero+'-step'+j)}
    await click('reset')
    for(const c of ['Attack','Cast','Hurt']){
      await clip(c);await scrub(.5);await shot(hero+'-'+c)
    }
    await clip('Fall')
    for(let j=0;j<5;j++){await scrub(.1+.19*j);await shot(hero+'-fall'+j)}
    await click('play')
    await p.locator('#replay:visible').waitFor()
    console.log(hero,await p.locator('#replay').innerText(),await p.locator('#time').innerText())
    await shot(hero+'-end');await turn(6);await shot(hero+'-endSide')
    await click('replay');await p.waitForTimeout(200)
    assert.equal(await p.locator('#play').getAttribute('aria-label'),'Pause motion')
  }
  await p.setViewportSize({width:390,height:844})
  await p.waitForTimeout(1400)
  await p.screenshot({path:dir+'replay-phone.jpg',fullPage:true,quality:92})
  assert.deepEqual(errors,[])
}finally{await b.close()}
