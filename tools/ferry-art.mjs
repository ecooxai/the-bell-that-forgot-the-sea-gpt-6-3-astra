/** Staged rig comparisons at the same ferry coordinates. Movement and
 * story progression are verified separately with normal gameplay input. */
import {browser} from './chromium.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await browser()
const dir='tmp/atelier/'+(process.argv[2]||'gangway')
mkdirSync(dir,{recursive:true})
try{
  const p=await b.newPage({viewport:{width:1060,height:650}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:5173/?debug=1&play=1&width=1060&height=650&backend='+(process.env.BACKEND||'webgpu'))
  await p.waitForFunction(()=>window.aoi?.ready)
  await p.evaluate(()=>{
    aoi.manual=true
    document.head.insertAdjacentHTML('beforeend','<style>#hud,#shell,#iteration{display:none!important}</style>')
  })
  const study=async(name,actors,cam,reunited=false)=>{
    const stats=await p.evaluate(([actors,cam,reunited])=>{
      const {game,camera,rig,world,scene}=aoi
      const s=game.state,party=s.units.filter(u=>u.faction==='party')
      s.story.flags.reunited=reunited
      s.selected=party.map(u=>u.id);s.paused=false
      s.time=1.57
      party.forEach((u,j)=>{
        const [x,z,yaw,anim='idle']=actors[j]
        Object.assign(u,{x,z,yaw,anim,animTime:.51})
      })
      camera.position.set(...cam.slice(0,3))
      camera.lookAt(...cam.slice(3,6))
      camera.fov=cam[6]||38
      camera.updateProjectionMatrix();camera.updateMatrixWorld()
      for(let j=0;j<23;j++)world.update(s,1/60,camera)
      aoi.render(.016)
      return {actors:party.map(u=>[u.id,u.x,u.z]),note:s.props.some(p=>p.id==='lastBoat')}
    },[actors,cam,reunited])
    await p.locator('#stage').screenshot({path:dir+'/'+name+'.png'})
    console.log(name,JSON.stringify(stats))
  }
  const slope=[[1.646,21.14,1.57],[.317,21.942,1.57],[2.751,21.886,1.57]]
  const bottom=[[9.613,23.294,.24],[8.51,22.043,.131],[10.821,22.079,.176]]
  await study('wide',slope,[1,5.15,41,2,-1.437,20,38])
  await study('down',slope,[1.669,-.133,27.716,1.669,-1.529,21.52,33])
  await study('up',slope.map(([x,z])=>[x,z,-1.574]),[6.928,-.001,26.93,1.587,-1.143,21.6,34])
  await study('before',bottom,[9.046,.781,31.64,9.88,-4.128,23.82,41])
  await study('after',bottom,[9.046,.781,31.64,9.88,-4.128,23.82,41],true)
  await study('return',bottom,[13.628,-1.003,29.86,2.914,-2.41,20.979,51],true)
  await study('crest',[[-5.7,16.12,0],[-6.4,15,0],[-4.55,14.96,0]],[-4.972,6.63,25.41,-5.672,.647,17.382,36])
  assert.deepEqual(errors,[])
}finally{await b.close()}
