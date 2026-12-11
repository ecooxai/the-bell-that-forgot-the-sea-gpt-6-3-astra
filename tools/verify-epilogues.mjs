/** Requires tmp/ending-fixtures from verify-campaign.ts. Every saved journey
 * originated from an uninterrupted simulation followed by a real choice. */
import {browser} from './chromium.mjs'
import {strict as check} from 'node:assert'
import {mkdirSync,readFileSync} from 'node:fs'
const dir='tmp/epilogues'
mkdirSync(dir,{recursive:true})
const journeys=Object.fromEntries(['shore','courier','choir','sails'].map(k=>[k,JSON.parse(readFileSync('tmp/ending-fixtures/'+k+'.json','utf8'))]))
const b=await browser(),errors=[]
const p=await b.newPage({viewport:{width:900,height:1200},hasTouch:true})
p.setDefaultTimeout(9000)
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
const tap=action=>p.locator('button[data-act="'+action+'"]:visible').first().tap()
const shot=name=>p.locator('#stage').screenshot({path:dir+'/'+name+'.png'})
const advance=async(seconds=0)=>p.evaluate(seconds=>{
  const a=window.aoi
  for(let i=0;i<seconds*30;i++){a.game.advance(1/30);a.rig.update(a.game.state,1/30,false)}
  a.frame(.001)
},seconds)
try{
  await p.addInitScript(storage=>{for(const [k,v]of Object.entries(storage))localStorage.setItem(k,v)},journeys.shore)
  await p.goto('http://127.0.0.1:5173/?debug=1&backend='+(process.env.BACKEND||'webgl'))
  await p.waitForFunction(()=>window.aoi?.ready&&window.aoi.mode==='title',undefined,{timeout:30000})
  await p.evaluate(()=>{window.aoi.manual=true})
  await p.tap('#play')
  await advance(.05)
  const ending=()=>p.evaluate(()=>window.aoi.game.state.ending)
  check.equal(await ending(),'shore')
  for(const name of ['shore','courier','choir','sails']){
    if(name!=='shore'){
      await tap('epilogue')
      await tap('loadslot:ending')
      await advance(.1)
      await tap('panel:map')
      await tap('route:bell')
      await advance(1.5)
      for(const key of [name,'finish_'+name]){
        const i=await p.evaluate(key=>window.aoi.game.state.dialogue?.options.findIndex(o=>o.next===key),key)
        check(i>=0,'Missing choice '+key)
        await tap('choose:'+i)
      }
      check.equal(await ending(),name)
    }
    await advance(.6)
    await shot(name+'1')
    await advance(4.5)
    await shot(name+'5')
    if(name==='courier'||name==='sails'){
      await tap('epilogue')
      await shot(name+'text')
      await tap('visit:ume')
      for(const stage of ['ume','itsuki','party']){
        if(stage!=='ume')await tap('visit:'+stage)
        await advance(1.4)
        await shot(name+stage)
        check.equal(await p.evaluate(()=>!!window.aoi.game.unit('nagi')),name!=='courier')
      }
      await tap('replay');await advance(.6)
      check.equal(await ending(),name)
    }
    console.log('PASS',name,'cinematic and choice restoration')
  }
  await p.setViewportSize({width:390,height:844});await advance(6)
  await shot('phone')
  await tap('epilogue');await tap('visit:ume');await advance(.6)
  await shot('phoneVisit')
  check.deepEqual(errors,[])
  console.log('PASS end-state browser reload, camera, replay, visits and skip')
}catch(e){
  console.error(String(e.stack).slice(0,800),errors.slice(0,3))
  await shot('failure').catch(()=>{})
  process.exitCode=1
}finally{await b.close()}
