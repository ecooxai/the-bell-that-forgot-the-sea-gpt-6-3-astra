/** Exercise the exported-model page, including explicit backend fallback. */
import {browser} from './chromium.mjs'
import {mkdirSync,readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const folder='tmp/atelier/gallery'
mkdirSync(folder,{recursive:true})
const host=process.env.BASE||'http://127.0.0.1:5173'
const backend=process.env.BACKEND||'webgpu'
const errors=[]
const chrome=await browser()
try{
  for(const [width,height,subject] of [[1366,820,'nagi'],[390,844,'mio']]){
    const page=await chrome.newPage({viewport:{width,height},hasTouch:width<500})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push([m.text().slice(0,180),m.location().url])})
    const shot=async id=>page.screenshot({path:folder+'/'+backend+'-'+width+'-'+id+'.png',fullPage:true})
    await page.goto(host+'/gallery.html?backend='+backend+'#'+subject)
    await page.waitForSelector('#clips button',{timeout:14000})
    await page.waitForTimeout(310)
    await shot(subject)
    const size=await page.locator('canvas').evaluate(c=>[c.width,c.height,c.clientWidth,c.clientHeight])
    assert.deepEqual(size,width<900?[900,1200,450,600]:[900,1200,900,1200])
    assert.equal(await page.locator('#clips button').count(),6)
    const wrap=await page.evaluate(()=>({h:document.documentElement.scrollHeight,w:document.documentElement.scrollWidth}))
    assert(wrap.w<=width)
    const area=await page.locator('#sky').boundingBox()
    await page.mouse.move(area.x+area.width*.36,area.y+area.height*.46)
    await page.mouse.down()
    await page.mouse.move(area.x+area.width*.69,area.y+area.height*.49,{steps:6})
    await page.mouse.up()
    await page.click('#larger')
    await page.click('#reset')
    await page.click('#rotate')
    await page.click('#rotate')
    if(process.env.CHECK_RUN){
      // Read the active clip duration from the actual downloaded rig.
      for(const [hero,seconds] of [['Nagi',2.15/4.6],['Ren',2.15*1.08/4.3],['Mio',2.15*.963*.94/4.4]]){
        await page.locator('#characters').getByText(hero,{exact:true}).click()
        await page.waitForSelector('#clips button')
        await page.locator('#clips').getByText('Run',{exact:true}).click()
        const actual=Number(await page.locator('#scrub').getAttribute('max'))
        assert(Math.abs(actual-seconds)<.0002,hero+' missed the gameplay cadence by '+(actual-seconds))
        const source=await page.locator('#original').getAttribute('href')
        assert(source.includes('Aoi-'+hero+'-')&&source.endsWith('?rev='+process.env.CHECK_RUN))
        console.log(width,hero,actual)
      }
    }
    await page.locator('#characters').getByText('Keeper',{exact:true}).click()
    await page.waitForSelector('#clips button')
    await page.getByText('Cast',{exact:true}).click()
    await page.waitForTimeout(219)
    await shot('keeper')
    await page.click('#play')
    await page.locator('#scrub').fill('0.29')
    assert.equal(await page.locator('#play').getAttribute('aria-label'),'Play motion')
    await page.getByText('Fall',{exact:true}).click()
    await page.waitForSelector('#replay:visible',{timeout:9000})
    assert.match(await page.locator('#replay').innerText(),/Seal released/)
    await shot('keeper-fall')
    await page.click('#replay')
    assert.equal(await page.locator('#play').getAttribute('aria-label'),'Pause motion')
    await page.locator('#scrub').fill('0.416')
    assert.equal(await page.locator('#replay').isVisible(),false)
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#original')])
    const bytes=readFileSync(await download.path())
    assert.equal(bytes.subarray(0,4).toString(),'glTF')
    assert.equal(bytes.length,statSync('public/media/models/'+download.suggestedFilename()).size)
    assert(download.suggestedFilename().includes('Aoi-Keeper-'))
    console.log(width,height,await page.locator('#backend').innerText(),wrap,'OK',download.suggestedFilename(),bytes.length)
    await page.close()
  }
  if(process.env.FALLBACK){
    const page=await chrome.newPage({viewport:{width:390,height:844}})
    await page.addInitScript(()=>{delete Navigator.prototype.gpu})
    await page.goto(host+'/gallery.html')
    await page.getByText('Use WebGL 2',{exact:true}).waitFor()
    assert.equal(await page.locator('#clips button').count(),0)
    await page.screenshot({path:folder+'/fallback.png',fullPage:true})
    await page.getByText('Use WebGL 2',{exact:true}).click()
    await page.waitForSelector('#clips button')
    assert.match(await page.locator('#backend').textContent(),/WebGL 2/)
    assert.equal(await page.evaluate(()=>localStorage.getItem('aoi.settings.v1')),null)
    console.log('Explicit fallback preserved preferences')
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{await chrome.close()}
