/**
 * Deterministic captures from the live integration build. The camera moves
 * through 3D space between actual meshes. No still-image warping is used.
 * node tools/measure.mjs capture node tools/film/record.mjs tall heroes
 */
import {browser} from '../chromium.mjs'
import {mkdirSync,writeFileSync,appendFileSync} from 'node:fs'
import {elapsed} from './credits.mjs'
const [format='tall',scene='heroes',limit]=process.argv.slice(2)
const lengths={title:4,quay:6,heroes:5,walk:4,choice:3,battle:8,keeper:6.5,garden:5.5,finale:3}
if(!(scene in lengths)||!['tall','wide'].includes(format))throw new Error('Use tall/wide and a named shot')
const [width,height]=format==='tall'?[1000,1200]:[1600,1000]
const frames=lengths[scene]*24,count=limit?Math.min(frames,+limit):frames
const dir='tmp/reel/'+format+'/'+scene
mkdirSync(dir,{recursive:true})
const b=await browser()
const p=await b.newPage({viewport:{width,height}})
const errors=[]
p.on('pageerror',e=>errors.push(String(e).slice(0,160)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
try{
  const shotTime=Date.now()
  const pageURL='http://127.0.0.1:5173/?debug=1&backend=webgpu&width='+width+'&height='+height
  await p.goto(pageURL)
  await p.waitForFunction(()=>window.aoi?.ready,null,{timeout:28000})
  await p.addStyleTag({content:'#iteration{display:none!important}#hud,#shell{bottom:104px!important}#shell :focus-visible{outline:none!important}'})
  const session=await p.context().newCDPSession(p)
  await p.evaluate(({scene,frames})=>{
    const a=window.aoi,c=a.camera,g=a.game
    a.manual=true
    const isTitle=['title','heroes','finale'].includes(scene)
    if(!isTitle)a.play()
    const hud=['choice','battle'].includes(scene)
    const shell=['title','finale'].includes(scene)
    if(!hud&&!shell)document.getElementById('hud').style.display='none'
    if(!shell)document.getElementById('shell').style.display='none'
    if(!shell)c.clearViewOffset()
    if(['garden','walk'].includes(scene))g.travel(1)
    if(scene==='keeper')g.travel(2)
    if(scene==='choice'){
      g.use('itsuki')
      for(let n=0;n<300&&!g.state.dialogue;n++)g.advance(1/60)
      if(!g.state.dialogue)throw new Error('Could not reach Itsuki')
    }
    if(scene==='battle'){
      g.move({x:0,z:-6})
      for(let n=0;n<500&&!g.state.paused;n++)g.advance(1/60)
      if(!g.state.combat)throw new Error('Could not reach first fight')
      g.selectAll()
      g.attack('q2')
    }
    if(hud)a.rig.update(g.state,.1,false,true)
    if(scene==='walk'){
      g.move({x:0,z:1.5})
    }
    const lerp=(x,y,u)=>x+(y-x)*u
    const eye=(x,y,z,tx,ty,tz,f=32)=>{
      c.fov=f
      c.position.set(x,y,z)
      c.lookAt(tx,ty,tz)
      c.updateProjectionMatrix()
      c.updateMatrixWorld(true)
    }
    window.take=frame=>{
      const t=frame/(frames-1),u=t*t*(3-2*t),dt=1/24
      if(scene==='battle'&&frame===32)g.pause(false)
      if(scene==='battle'&&frame===48){g.select('nagi');g.cast('thread','q2')}
      if(scene==='battle'&&frame===84){g.select('mio');g.cast('rain',{x:0,z:-6})}
      if(shell||hud){a.frame(dt);return}
      if(isTitle){
        a.demo.state.time+=dt
        for(const unit of a.demo.state.units)unit.animTime+=dt
      } else g.advance(dt)
      const portrait=innerWidth<innerHeight
      switch(scene){
        case 'heroes': {
          const angle=lerp(-.31,.19,u),distance=lerp(portrait?10.7:8.6,portrait?9.2:6.6,t)
          eye(Math.sin(angle)*distance,lerp(2.64,1.76,t),10.72+Math.cos(angle)*distance,0,1.03,10.72)
          break
        }
        case 'quay':eye(lerp(6.3,-.8,t),lerp(9.2,3.25,u),lerp(24,16.7,t),-.7,lerp(2,1,t),lerp(2.3,7.6,u),40);break
        case 'walk':{
          const lead=g.unit('nagi')
          eye(lerp(-2.8,1.6,t),3.0,lead.z+9.7,0,1.2,lead.z-3,40)
          break
        }
        case 'keeper':eye(lerp(-3.2,2.8,t),lerp(4,1.8,t),lerp(12,5.5,t),0,1.65,-4.7,36);break
        case 'garden':eye(lerp(-7,1,u),lerp(8.4,3.5,t),lerp(20,14,t),0,.68,.2,42);break
      }
      a.render(dt)
    }
    window.take(0)
  },{scene,frames})
  await p.waitForTimeout(250)
  const started=performance.now()
  for(let i=0;i<count;i++){
    await p.evaluate(frame=>window.take(frame),i)
    const frame=await session.send('Page.captureScreenshot',{format:'jpeg',quality:95,fromSurface:true,optimizeForSpeed:true})
    writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(frame.data,'base64'))
    if(errors.length)throw new Error(errors[0])
  }
  const seconds=(performance.now()-started)/1000
  const summary={scene,format,width,height,count,frames,seconds:+seconds.toFixed(3),avgMs:+(1000*seconds/count).toFixed(2),utc:new Date(shotTime).toISOString(),minutes:+elapsed(shotTime).toFixed(3)}
  console.log(summary)
  writeFileSync(dir+'/capture.json',JSON.stringify(summary,null,2))
  appendFileSync('tmp/reel/log.jsonl',JSON.stringify(summary)+'\n')
} finally{await b.close()}
