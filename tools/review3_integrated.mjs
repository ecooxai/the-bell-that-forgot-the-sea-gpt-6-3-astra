/** Smoke a later build with unedited saves earned on the v06 normal UI
 * route. Only the local test origin is remapped. All controls are real time. */
import {browser} from './chromium.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync,readFileSync} from 'node:fs'
const url=new URL(process.env.URL||'http://127.0.0.1:5173/')
const folder=process.argv[2]||'current'
assert(!url.search&&/^[\w-]+$/.test(folder))
const source='tmp/review2/release06/',dir='tmp/review3/'+folder+'/'
mkdirSync(dir,{recursive:true})
const b=await browser(),errors=[]
try{
  const routeSet=process.argv[3]==='labels'?[['duet','post'],['bell','cross']]:[['quay',null],['walk','quay'],['post','reeds'],['bell','cross']]
  for(const [area,from] of routeSet){
    const storageState=from?JSON.parse(readFileSync(source+from+'.json','utf8')):undefined
    if(storageState)for(const origin of storageState.origins)origin.origin=url.origin
    const p=await b.newPage({viewport:{width:900,height:1200},hasTouch:true,storageState})
    p.setDefaultTimeout(8000)
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
    const key=k=>p.keyboard.press(k)
    const delay=ms=>p.waitForTimeout(ms)
    const shot=async tag=>{await delay(290);await p.screenshot({path:dir+area+'-'+tag+'.jpg',quality:92})}
    const focus=()=>p.evaluate(()=>document.activeElement.dataset.act||document.activeElement.id)
    async function go(act){
      for(let j=0;j<35;j++){
        if(await focus()===act){await key('Enter');return}
        await key('Tab')
        assert(await p.evaluate(()=>!!document.activeElement.closest('[role=dialog]')))
      }
      assert.fail('Cannot focus '+act)
    }
    const tap=id=>p.locator('button[data-act="'+id+'"]:visible').first().tap()
    async function route(id){
      await key('4');await key('m');await go('route:'+id)
      await p.locator('.ao-speaker:visible,.ao-inBattle:visible').first().waitFor({timeout:22000})
    }
    await p.goto(url.toString(),{waitUntil:'domcontentloaded',timeout:25000})
    await p.locator('#play').tap({timeout:27000})
    await p.locator('.ao-hud:visible').waitFor()
    await delay(1200)
    console.log(area,from,await p.locator('script[src]').first().getAttribute('src'))
    if(area==='post'){
      await route('toPost')
      for(let i=0;i<4;i++)await key('1')
      await delay(1350)
    }
    if(area==='duet'){
      await route('toBelfry')
      await key('2');await key('1');await p.locator('.ao-inBattle:visible').waitFor()
      await shot('entry')
      await key('k')
      const targets=await p.locator('.ao-sheet').innerText()
      console.log('Duet',targets.replaceAll('\n',' '))
      assert.match(targets,/Tide lantern C/)
      assert.match(targets,/Tide lantern D/)
      await p.context().close()
      continue
    }
    await shot('entry')
    await key('v')
    await p.locator('#panorama button:visible').waitFor()
    await delay(500);await shot('island')
    await p.mouse.move(200,410);await p.mouse.down();await p.mouse.move(510,530,{steps:6});await p.mouse.up()
    await shot('other')
    await key('Escape')
    if(area==='quay'){
      await key('Enter');await go('panel:map');await key('Escape')
      assert.equal(await focus(),'panel:map')
      await key('Escape')
      assert.equal(await focus(),'hud')
      await route('itsuki');await shot('keyboard')
      console.log('Itsuki focus',await focus())
    }else if(area==='walk'){
      await route('reedWest');await shot('warning')
      await key('g');await shot('guide');await key('Escape')
      for(const [hero,k,queue] of [[3,'e'],[2,'q'],[1,'q'],[1,'e',true],[2,'e',true]]){
        await key(String(hero));await key(k)
        if(hero===2&&k==='q')continue
        await key('k')
        if(queue)await p.keyboard.down('Shift')
        await go('targetOrder:w1')
        if(queue)await p.keyboard.up('Shift')
      }
      await tap('panel:orders')
      const plan=await p.locator('.ao-line').allTextContents()
      console.log('Keyboard',plan.slice(0,3));await tap('back')
      assert(['Glass Rain','Hold Fast','Bellbreaker','Red Thread','Crosswind'].every(t=>plan.join(' ').includes(t)))
      await key('Space');await delay(3060);await key('Space')
      await shot('safe')
      console.log('Advice',await p.locator('.ao-goal').allTextContents(),await p.locator('.ao-callout').allTextContents())
    }else if(area==='bell'){
      await route('cache2');await key('1');await route('bell')
      await delay(1250);await shot('opening')
      for(const k of ['2','1','1','1'])await key(k)
      await route('bell')
      for(const [width,height] of [[844,390],[390,844]]){
        await p.setViewportSize({width,height});await delay(280);await shot('combat'+width)
        console.log(width,await p.locator('.ao-callout').allTextContents())
      }
      await key('2');await key('e');await p.locator('.ao-distant:visible').first().tap()
      await tap('targetOrder:b1');await tap('panel:orders')
      assert.match(await p.locator('.ao-sheet').innerText(),/Bellbreaker.*Brass seal I/)
    }
    await p.context().close()
  }
  assert.deepEqual(errors,[])
  console.log('PASS')
}finally{await b.close()}
