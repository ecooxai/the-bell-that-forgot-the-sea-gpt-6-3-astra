/**
 * Deterministic captures from the live integration build. The camera moves
 * through 3D space between actual meshes. No still-image warping is used.
 * node tools/measure.mjs capture node tools/film/record.mjs tall heroes
 */
import {profile,controls} from './controls.mjs'
import {browser} from '../chromium.mjs'
import {captureDirect,setupDirect} from './direct.mjs'
import {mkdirSync,writeFileSync,appendFileSync,readFileSync} from 'node:fs'
import {elapsed} from './credits.mjs'
const [format='tall',scene='heroes',limit]=process.argv.slice(2)
import {lengths,prepare,filmStyle} from './setup.mjs'
if(!(scene in lengths)||!['tall','wide'].includes(format))throw new Error('Use tall/wide and a named shot')
const [width,height]=format==='tall'?[1000,1200]:[1600,1000]
const frames=lengths[scene]*24,count=limit?Math.min(frames,+limit):frames
const dir=(process.env.SHOT_ROOT||'tmp/reel')+'/'+format+'/'+scene
mkdirSync(dir,{recursive:true})
const b=await browser()
const base=process.env.FILM_URL||'http://127.0.0.1:5173/'
const input=['ferry','bond','gold','harbor'].includes(scene)
const p=await b.newPage({viewport:{width,height},hasTouch:input,storageState:scene==='bond'||scene==='gold'?profile(base,scene):undefined})
const direct=!input&&!['title','finale','choice','battle'].includes(scene)&&process.env.CDP!=='1'
const errors=[]
p.on('pageerror',e=>errors.push(String(e).slice(0,160)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
try{
  const shotTime=Date.now()
  if(direct)await setupDirect(p,dir)
  if(scene==='ending'){
    const saved=JSON.parse(readFileSync('tmp/ending-fixtures/sails.json','utf8'))
    await p.addInitScript(data=>{for(const [key,value] of Object.entries(data))localStorage.setItem(key,value)},saved)
  }
  const pageURL=base+'?debug=1&backend=webgpu&width='+width+'&height='+height
  await p.goto(pageURL)
  await p.waitForFunction(()=>window.aoi?.ready,null,{timeout:28000})
  if(scene==='ending'){
    await p.evaluate(()=>window.aoi.manual=true)
    await p.click('#play')
    if(await p.evaluate(()=>window.aoi.game.state.ending)!=='sails')throw Error('Real sail ending save did not load')
  }
  await p.addStyleTag({content:filmStyle})
  const session=await p.context().newCDPSession(p)
  const sequence=input?await controls(p,scene):null
  if(!sequence)await p.evaluate(prepare,{scene,frames})
  await p.waitForTimeout(250)
  const started=performance.now()
  if(direct){
    const result=await p.evaluate(captureDirect,{method:'ivf',count,name:'video'})
    console.log('Captured live scene',result)
    if(errors.length)throw new Error(errors[0])
  } else for(let i=0;i<count;i++){
    await sequence?.tick(i)
    await p.evaluate(frame=>window.take(frame),i)
    const frame=await session.send('Page.captureScreenshot',{format:'jpeg',quality:95,fromSurface:true,optimizeForSpeed:true})
    writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(frame.data,'base64'))
    if(errors.length)throw new Error(errors[0])
  }
  await sequence?.finish(count)
  const seconds=(performance.now()-started)/1000
  const summary={scene,direct,revision:process.env.FILM_REVISION,actions:sequence?.actions,format,width,height,count,frames,seconds:+seconds.toFixed(3),avgMs:+(1000*seconds/count).toFixed(2),utc:new Date(shotTime).toISOString(),minutes:+elapsed(shotTime).toFixed(3)}
  console.log(summary)
  writeFileSync(dir+'/capture.json',JSON.stringify(summary,null,2))
  appendFileSync('tmp/reel/log.jsonl',JSON.stringify(summary)+'\n')
} finally{await b.close()}
