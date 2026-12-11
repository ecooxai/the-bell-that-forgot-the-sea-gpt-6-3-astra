/** Small controls and aim accessibility when the CSS canvas is exactly half size. */
import {browser} from './chromium.mjs'
import {strict as check} from 'node:assert'
import {mkdirSync} from 'node:fs'
const dir='tmp/layout'
mkdirSync(dir,{recursive:true})
const b=await browser(),errors=[]
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
p.setDefaultTimeout(7000)
p.on('pageerror',e=>errors.push(e.message))
const tap=action=>p.locator('button[data-act="'+action+'"]:visible').first().tap()
const shot=name=>p.locator('#stage').screenshot({path:dir+'/'+name+'.png'})
const readLayout=()=>p.evaluate(()=>{
  const root=document.querySelector('#hud').getBoundingClientRect()
  const buttons=[...document.querySelectorAll('.ao-dock button,.ao-barTop button,.ao-context button')]
  const errors=[]
  for(const el of buttons){
    const b=el.getBoundingClientRect()
    if(!b.width||getComputedStyle(el).visibility==='hidden')continue
    if(b.left<root.left-.01||b.right>root.right+.01||b.bottom>root.bottom+.01||b.top<root.top-.01||el.scrollWidth>el.clientWidth+2)
      errors.push('overflow '+el.dataset.act+' '+Math.round(el.scrollWidth-el.clientWidth))
    const actual=document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)
    if(!el.contains(actual))errors.push('blocked '+el.dataset.act)
  }
  return errors
})
async function hold(){
  const session=await p.context().newCDPSession(p)
  const r=await p.locator('[data-act="skill:thread"]').boundingBox()
  const point={x:r.x+r.width*.5,y:r.y+r.height*.5}
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
  await p.waitForTimeout(550)
  check(await p.locator('.ao-commandTip').isVisible(),'held control did not explain its effect')
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await p.waitForTimeout(400)
  check.equal(await p.evaluate(()=>window.aoi.hud.activeSkill),'','hold also fired the action')
  await session.detach()
}
try{
  for(const [name,w,h,x,y]of [['small',390,844,480,640],['phone',320,560,900,1200],['wide',844,390,1200,900],['short',640,350,640,480]]){
    await p.setViewportSize({width:w,height:h})
    await p.goto('http://127.0.0.1:5173/?debug=1&play=1&backend=webgl&width='+x+'&height='+y)
    await p.waitForFunction(()=>window.aoi?.ready&&window.aoi.mode==='play',undefined,{timeout:30000})
    await p.evaluate(()=>{window.aoi.manual=true;window.aoi.frame(.02)})
    await shot(name+'A')
    console.log(name,'travel',await readLayout())
    if(name==='small')await hold()
    await tap('panel:map');await tap('route:ledger')
    await p.evaluate(()=>{
      const a=window.aoi
      for(let i=0;i<200;i++){a.game.advance(1/30);a.rig.update(a.game.state,1/30,false)}
      a.frame(.001)
    })
    check(await p.evaluate(()=>window.aoi.game.state.combat),'encounter missing')
    await shot(name+'B')
    console.log(name,'combat',await readLayout())
    await tap('select:nagi');await tap('skill:thread');await tap('panel:targets')
    await shot(name+'C')
    await tap('targetOrder:q3')
    check(await p.evaluate(()=>window.aoi.game.unit('nagi').orders.some(o=>o.spell==='thread'&&o.target==='q3')))
    await tap('pause')
    check(await p.evaluate(()=>!window.aoi.game.state.paused))
  }
  check.deepEqual(errors,[])
  console.log('PASS compact target selection, hold hints, pause')
}catch(e){
  console.error(String(e.stack).slice(0,700),errors.slice(0,3))
  await shot('failure').catch(()=>{})
  process.exitCode=1
}finally{await b.close()}
