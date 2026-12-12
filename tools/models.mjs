/**
 * Browser export and verification. Run within the project's measured runner:
 * GPU=nvidia BACKEND=webgl flock -w 180 tmp/gpu.lock node tools/measure.mjs models node tools/models.mjs build
 * The byte stream stays inside a Playwright route on the local development server.
 */
import {browser} from './chromium.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {basename} from 'node:path'
const action=process.argv[2]||'build'
const output=process.env.MODEL_OUT||'tmp/models'
const evidence='tmp/atelier/roundtrip'
const frameDir='tmp/atelier/turntable'
const backend=process.env.BACKEND||'webgpu'
const width=Number(process.env.W||1256),height=Number(process.env.H||752)
for(const dir of [output,evidence,frameDir])mkdirSync(dir,{recursive:true})
const chrome=await browser()
try{
  const page=await chrome.newPage({viewport:{width,height}})
  const errors=[]
  page.on('pageerror',err=>{errors.push(err.message);console.log('Page error',err.message.slice(0,250))})
  page.on('console',m=>{
    if(m.type()==='error')errors.push(m.text().slice(0,256))
    if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,280))
  })
  await page.route('**/model-room',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0;background:#add8e6"><canvas></canvas>'}))
  await page.route('**/__aoi_models/*',r=>{
    const name=basename(new URL(r.request().url()).pathname)
    if(!/^[A-Za-z0-9._-]+\.(glb|png|jpg)$/.test(name))return r.abort()
    const path=(name.endsWith('.glb')?output:name.startsWith('frame')||name==='credits.png'?frameDir:evidence)+'/'+name
    if(r.request().method()==='POST'){
      const body=r.request().postDataBuffer()
      if(!body?.length)return r.abort()
      writeFileSync(path,body)
      return r.fulfill({status:200,body:'OK'})
    }
    return r.fulfill({status:200,body:readFileSync(path),contentType:'model/gltf-binary'})
  })
  await page.goto('http://127.0.0.1:5173/model-room')
  if(action==='build'){
    const files=await page.evaluate(async()=> (await import('/tools/models.ts')).buildModels())
    writeFileSync(evidence+'/models.json',JSON.stringify({utc:new Date().toISOString(),files},null,2))
    for(const file of files)console.log(file.file,file.bytes,file.meshes.length,file.animations.map(f=>f.name).join(' '))
  }else{
    const options={action,backend,width,height,start:Number(process.env.START||0),end:Number(process.env.END||288),fps:Number(process.env.FPS||24),time:Date.now()}
    const files=await page.evaluate(async opt=> (await import('/tools/models.ts')).reviewModels(opt),options)
    writeFileSync(evidence+'/'+action+'-'+options.start+'.json',JSON.stringify({utc:new Date().toISOString(),options,files},null,2))
    console.log('Verified',files.length,'views')
  }
  if(errors.length)throw new Error(errors.join('\n').slice(0,800))
}finally{await chrome.close()}
