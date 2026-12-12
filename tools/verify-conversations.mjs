import {browser} from './chromium.mjs'
import {strict as check} from 'node:assert'
import {mkdirSync} from 'node:fs'
const backend=process.env.BACKEND||'webgpu'
const dir='tmp/conversation-'+backend
mkdirSync(dir,{recursive:true})
const b=await browser(),errors=[]
const p=await b.newPage({viewport:{width:900,height:1200},hasTouch:true})
p.setDefaultTimeout(18000)
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
const tap=action=>p.locator('button[data-act="'+action+'"]:visible').first().tap()
async function shot(name,w,h){
  await p.setViewportSize({width:w,height:h})
  await p.waitForTimeout(580)
  const result=await p.evaluate(()=>{
    const a=window.aoi,s=a.game.state
    const panel=document.querySelector('.ao-dialogue')?.getBoundingClientRect()
    const hud=document.querySelector('#hud').getBoundingClientRect()
    const unit=s.units.find(u=>u.name===s.dialogue?.speaker)
    const head=unit&&a.rig.project(unit,1.78)
    return {speaker:s.dialogue?.speaker,key:s.dialogue?.key,room:Math.round(panel.top-hud.top),
      head:head&&[Math.round(head.x),Math.round(head.z)],width:hud.width,comfort:a.rig.conversation.enabled}
  })
  console.log(name,JSON.stringify(result))
  await p.locator('#stage').screenshot({path:dir+'/'+name+'.png'})
  if(result.head){
    check.ok(result.head[0]>0&&result.head[0]<result.width,'Speaker outside width')
    check.ok(result.head[1]>0&&result.head[1]<result.room,'Speaker under dialogue panel')
  }
}
try{
  await p.goto('http://127.0.0.1:5173/?debug=1&backend='+backend+'&play=1')
  await tap('unit:itsuki')
  await p.locator('.ao-dialogue').waitFor()
  await shot('quay',900,1200)
  await shot('quay390',390,844)
  await shot('quay844',844,390)
  await shot('quay320',320,560)
  await tap('choose:0')
  await shot('letter',390,844)
  for(let i=0;i<4;i++){
    if(!(await p.locator('.ao-dialogue').count()))break
    await tap('choose:0')
  }
  await tap('panel:map')
  await tap('route:ume')
  await p.locator('.ao-dialogue').waitFor()
  await shot('ume390',390,844)
  await shot('ume',900,1200)
  await shot('umeLandscape',1366,768)
  check.deepEqual(errors,[])
  console.log('PASS dialogue room, resizing, user navigation and reverse angles')
}catch(e){
  console.error(e.message.slice(0,440),errors.slice(0,4))
  await p.screenshot({path:dir+'/failure.png'}).catch(()=>{})
  process.exitCode=1
}finally{await b.close()}
