/** Exercise the actual browser controls. Run after generating the public
 * showcase and staging a complete release. URL must include the base path. */
import assert from 'node:assert/strict'
import {browser} from './chromium.mjs'
import {firefox} from 'playwright-core'
import {mkdirSync} from 'node:fs'
const base=process.env.URL||'http://127.0.0.1:5173/'
const useFirefox=process.env.ENGINE==='firefox'
const dir='tmp/showcase'+(useFirefox?'-ff':'')
mkdirSync(dir,{recursive:true})
const b=useFirefox?await firefox.launch({headless:false,firefoxUserPrefs:{'dom.webgpu.enabled':false,'webgl.disabled':true}}):await browser()
try{
  const p=await b.newPage({viewport:{width:1480,height:1024},hasTouch:true})
  const errors=[]
  p.setDefaultTimeout(21000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
  await p.goto(base+'showcase.html')
  const count=await p.locator('video').count()
  assert.equal(count,3)
  const summary=await p.evaluate(()=>({
    downloads:[...document.querySelectorAll('[download]')].map(a=>[a.getAttribute('href'),a.getAttribute('aria-label')]),
    static:[...document.querySelectorAll('video')].every(v=>v.paused&&!v.autoplay&&v.controls&&v.preload==='none'),
    posters:[...document.querySelectorAll('video')].map(v=>v.poster)
  }))
  assert.ok(summary.static)
  assert.equal(new Set(summary.posters).size,3)
  assert.ok(summary.downloads.length>=34)
  assert.equal(new Set(summary.downloads.map(x=>x[1])).size,summary.downloads.length)
  for(const [link,name] of summary.downloads){
    assert.ok(link.startsWith('./media/')&&name?.length>8)
  }
  for(const [width,height] of [[1480,1024],[844,390],[390,844],[320,568]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(300)
    const size=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth])
    assert.equal(size[0],size[1])
    const order=await p.evaluate(()=>[...document.querySelectorAll('.films video')].map(v=>{
      const r=v.getBoundingClientRect()
      return {top:r.top,left:r.left,name:v.getAttribute('aria-label')}
    }))
    assert.equal(order[0].name,'Portrait')
    assert.ok(width<=720?order[0].top<order[1].top:order[0].left<order[1].left)
    if(width===390){
      await p.locator('nav a:last-child').focus()
      await p.keyboard.press('Tab')
      assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Portrait')
    }
    await p.screenshot({path:dir+'/films-'+width+'.jpg',quality:89})
  }
  await p.setViewportSize({width:1024,height:820})
  for(const [name,w,h,duration] of [['Landscape',1600,1000,60],['Portrait',1000,1200,60],['Cast turntable',1600,1000,20]]){
    const clip=p.locator('video[aria-label="'+name+'"]')
    await clip.scrollIntoViewIfNeeded()
    const state=await clip.evaluate(async node=>{
      node.muted=true
      await node.play()
      await new Promise(resolve=>node.requestVideoFrameCallback(resolve))
      node.pause()
      return [node.videoWidth,node.videoHeight,node.duration]
    })
    assert.equal(state[0],w);assert.equal(state[1],h);assert.ok(Math.abs(state[2]-duration)<.06)
    console.log('Browser decoded',state)
  }
  await p.locator('#islands').scrollIntoViewIfNeeded()
  await p.evaluate(()=>Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()})))
  console.log('PASS responsive showcase, accessible links, image decoding and no autoplay',summary.downloads.length)
  await p.goto(base+'gallery.html?preview=1')
  assert.match(await p.locator('#iteration').innerText(),/Iteration [0-9]+.*[0-9]+\/100/)
  const media=p.locator('footer a[href="./showcase.html"]')
  await media.click();await p.waitForURL(base+'showcase.html')
  if(!useFirefox)await p.addInitScript(()=>{delete Navigator.prototype.gpu})
  await p.goto(base)
  await p.waitForSelector('#switch')
  assert.equal(await p.locator('.mediaLink').getAttribute('href'),'./showcase.html')
  await p.click('#options')
  await p.waitForSelector('#backend')
  assert.equal(await p.locator('a.mediaLink').getAttribute('target'),'_blank')
  await p.keyboard.press('Shift+Tab')
  assert.equal(await p.evaluate(()=>document.activeElement.id),'apply')
  assert.deepEqual(errors,[])
  console.log('PASS gallery link, no-renderer path and keyboard settings loop')
} finally {await b.close()}
