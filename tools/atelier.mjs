// Standalone capture harness. Uses the same game renderer and actor state as the client.
// node tools/measure.mjs atelier node tools/atelier.mjs nagi,ren,mio 0,1.57,3.14
import {browser} from './chromium.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
const [subjects='nagi', angles='0', label='study', motion='idle', distance='0'] = process.argv.slice(2)
const width=Number(process.env.W||820),height=Number(process.env.H||820)
const backend=process.env.BACKEND||'webgpu'
const chrome=await browser(process.env.GPU||'intel')
const dir='tmp/atelier'
mkdirSync(dir,{recursive:true})
try {
  const page=await chrome.newPage({viewport:{width,height}})
  page.on('pageerror',e=>console.log('Page error',e.message.slice(0,500)))
  page.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,700))})
  await page.route('**/atelier',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"><canvas></canvas>'}))
  await page.goto('http://127.0.0.1:5173/atelier')
  if(process.env.CONTACT){
    const samples=await page.evaluate(async()=> (await import('/tools/contact.ts')).contact())
    writeFileSync(dir+'/'+label+'-contact.json',JSON.stringify(samples))
    for(const {kind,anim,distances} of samples)console.log(kind,anim,JSON.stringify(distances))
  }
  await page.evaluate(async({backend,width,height})=>{
    const {createStudio}=await import('/tools/atelier.ts')
    window.studio=await createStudio(backend,width,height)
  },{backend,width,height})
  const poses=process.env.POSES?JSON.parse(process.env.POSES):[[motion,Number(process.env.TIME||1.91)]]
  for(const subject of subjects.split(',')) for(const angle of angles.split(',')) for(const [act,time] of poses){
    const options={dialogue:process.env.SPEAKER,subject,angle:Number(angle),motion:act,distance:Number(distance),time,
      anchor:process.env.ANCHOR,frames:Number(process.env.FRAMES),cam:process.env.CAM?.split(',').map(Number)}
    const stats=await page.evaluate(options=>window.studio(options),options)
    const file=dir+'/'+label+'-'+subject+'-'+angle+(poses.length>1?'-'+act+'-'+time:'')
    await page.screenshot({path:file+'.png',type:'png'})
    writeFileSync(file+'.json',JSON.stringify({options,backend,width,height,stats,utc:new Date().toISOString()}))
    console.log(file,stats)
  }
} finally {await chrome.close()}
