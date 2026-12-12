import {browser} from './chromium.mjs'
import {profile} from './film/controls.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
const base=process.env.URL||'http://127.0.0.1:5173/'
const dir='tmp/bond-size'
mkdirSync(dir,{recursive:true})
const b=await browser()
try {
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,storageState:profile(base)})
 p.setDefaultTimeout(5000)
 await p.goto(base)
 await p.tap('#play',{timeout:22000})
 const tap=x=>p.locator('[data-act="'+x+'"]:visible').first().tap()
 for(const who of ['ren','mio']){
   await p.keyboard.press('p');await tap('hero:'+who);await tap('talk:'+who)
   const dialog=p.locator('.ao-bondChoice')
   await p.waitForTimeout(700)
   await p.screenshot({path:dir+'/'+who+'.png'})
   const layout=await dialog.evaluate(d=>({
     visible:d.clientHeight,content:d.scrollHeight,buttons:[...d.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height)
   }))
   console.log(who,layout)
   assert.ok(layout.content<=layout.visible+1)
   assert.ok(layout.buttons.every(h=>h>=35.99))
   await tap('choose:2')
 }
} finally{await b.close()}
