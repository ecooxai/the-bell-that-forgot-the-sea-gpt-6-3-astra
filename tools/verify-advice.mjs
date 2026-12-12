/** Focused deterministic state transitions check visible objectives, cues and timers. */
import {strict as check} from 'node:assert'
import {browser} from './chromium.mjs'
import {mkdirSync} from 'node:fs'
const dir='tmp/advice'
mkdirSync(dir,{recursive:true})
const b=await browser()
try{
 const page=await b.newPage({viewport:{width:900,height:1200}})
 await page.goto('http://127.0.0.1:5173/?debug=1&play=1&backend='+(process.env.BACKEND||'webgpu'))
 await page.waitForFunction(()=>window.aoi?.ready)
 const stage=async(id,area,active,hazard,atRisk,stun,recall)=>{
   const result=await page.evaluate(({area,active,hazard,atRisk,stun,recall})=>{
     const a=window.aoi,g=a.game,s=g.state
     a.manual=true
     g.travel(area)
     s.combat=true;s.paused=true
     s.target=active[0]
     const party=g.party()
     for(const [i,u] of party.entries()){u.x=-1.55+i*1.55;u.z=3}
     for(const u of s.units.filter(u=>u.faction==='foe')){
       u.active=active.includes(u.id)
       if(!u.active)u.hp=0
       else {u.x=2.55*(active.indexOf(u.id)-.6);u.z=-1.7}
       if(u.id===stun)u.stunned=1.5
       if(recall&&u.id==='d3')u.cooldowns.recall=1.6
     }
     if(hazard)s.hazards=[{id:5214,kind:hazard[1],owner:hazard[0],x:0,z:atRisk?3:-2,r:2.1,left:1.6,total:4,power:16}]
     a.frame(.04);a.frame(.04)
     const get=selector=>document.querySelector(selector)?.innerText||''
     return [get('.ao-goal'),get('.ao-tactic b'),get('.ao-count')].join(' | ')
   },{area,active,hazard,atRisk,stun,recall})
   console.log(id,result)
   if(['safe','warning','exposed','recall'].includes(id))await page.screenshot({path:dir+'/'+id+'.png'})
   return result
 }
 check.match(await stage('warning',1,['w2','w1'],['w2','drain'],true),/Leave the violet circle.*Hush/)
 const safe=await stage('safe',1,['w2'],['w2','drain'],false)
 check.match(safe,/Focus the Hollow light.*steel/)
 check.doesNotMatch(safe,/hunter|Hush|Hold Fast|circle/i)
 check.match(await stage('linked',1,['e1','e2']),/Break the Mending light/)
 check.match(await stage('exposed',1,['e1','e2'],null,false,'e2'),/exposed guard.*link is down/)
 check.doesNotMatch(await stage('gone',1,['e1']),/Mending/)
 check.match(await stage('together',1,['g1','g2','g3']),/Break the duet/)
 check.doesNotMatch(await stage('broken',1,['g1','g2','g3'],null,false,'g2'),/duet|lanterns|blast/i)
 check.match(await stage('recall',3,['d1','d3'],['d3','mend'],false,'',true),/Interrupt the Dead letter.*mark first.*Recall 1.6/)
 check.match(await stage('heal',3,['d1','d3'],['d3','mend']),/healing pulse.*Heal 1.6/)
 check.doesNotMatch(await stage('complete',3,['d1','d3']),/reviv|recall|interrupt/i)
 check.doesNotMatch(await stage('stamp-gone',3,['p1','p2'],['p2','mark'],false),/wax|stamp/i)
 console.log('PASS current actors, effective radius, interruptions and completed patterns')
}finally{await b.close()}
