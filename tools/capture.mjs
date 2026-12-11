import {browser} from './chromium.mjs'
import {mkdirSync,appendFileSync} from 'node:fs'
const b=await browser()
const [tag='scratch',profile='webgpu',width='900',height='1200',deb='1']=process.argv.slice(2)
const url=process.env.URL||'http://127.0.0.1:5173/'
const start=new Date('2026-12-11T22:54:31Z')
const dir='tmp/iterations/'+tag
mkdirSync(dir,{recursive:true})
const p=await b.newPage({viewport:{width:+width,height:+height}})
p.on('pageerror',e=>console.error(String(e.stack||e).slice(0,600)))
p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,600))})
const capture=async title=>{
  await p.waitForTimeout(600)
  const utc=new Date(),mins=(utc-start)/60000
  const shot=dir+'/'+title+'.png'
  await p.screenshot({path:shot,timeout:16000})
  const state=await p.evaluate(()=>({mode:document.getElementById('stage')?.dataset.mode,viewSize:[document.querySelector('canvas').width,document.querySelector('canvas').height],backend:window.aoi?.backend,draws:window.aoi?.renderer?.info.render.drawCalls}))
  const info={tag,title,utc:utc.toISOString(),minutes:+mins.toFixed(3),shot,...state}
  console.log(info)
  appendFileSync('tmp/iterations/index.jsonl',JSON.stringify(info)+'\n')
}
try{
  await p.goto(url+'?debug='+deb+'&backend='+profile+'&width='+width+'&height='+height)
  await p.waitForSelector('#play,#switch',{timeout:25000})
  if(await p.locator('#switch').count()){console.log(await p.locator('#shell').innerText());await capture('error');process.exitCode=1}
  else{
    await capture('title')
    await p.click('#play',{timeout:5000})
    await capture('play')
    if(process.env.EXTRA){
      await p.setViewportSize({width:390,height:844})
      await capture('mobile')
      await p.evaluate(()=>window.aoi.hud.hooks.openSettings())
      await capture('settings')
    }
  }
} catch(e){
  console.error(e.message.slice(0,600))
  await p.screenshot({path:dir+'/failure.png',timeout:5000})
  process.exitCode=1
}finally{await b.close()}
