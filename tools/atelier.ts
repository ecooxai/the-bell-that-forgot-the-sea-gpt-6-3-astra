import * as T from 'three/webgpu'
import {createRenderer} from '../src/renderer'
import {Actor} from '../src/world/actors'
import {inkMaterial} from '../src/world/ink'
import {World} from '../src/world'
import {initialState,makeUnit} from '../src/game/codex'
import {MAPS} from '../src/maps'

export async function createStudio(backend,width,height){
  const {renderer}=await createRenderer(document.querySelector('canvas'),backend)
  renderer.setSize(width,height)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,width/height,.035,180)
  scene.background=new T.Color('#add8e6')
  const mat=inkMaterial()
  const stage=new T.Group()
  scene.add(stage)
  let world
  let actors=[]
  return async ({subject,angle,motion,time,distance,cam,dialogue,anchor,frames})=>{
    for(const a of actors)a.dispose()
    actors=[]
    world?.dispose()
    world=null
    const state=initialState()
    state.time=time
    if(dialogue)state.dialogue={key:"studio",speaker:dialogue,line:"Toma, you carried all their letters. Can I carry yours this last mile?",options:[]}
    if(subject.startsWith('area')){
      const [mapId,ending]=subject.slice(4).split('-')
      const area=Number(mapId), map=MAPS[area]
      if(ending==='reunion'){
        state.story.flags.reunited=true
        state.dialogue={key:'returnBrother',speaker:'Toma’s voice',line:'Ume? Is that my bucket? No, don’t come out here. I’ve got the rope. I’ve got it. Just keep singing.',options:[]}
      }else if(ending){state.ending=ending;state.endingTime=time}
      state.area=area
      state.units=[...state.units.slice(0,3),...map.units.map(u=>makeUnit(u,area))]
      state.props=map.props.map(p=>({...p,active:true}))
      for(const u of state.units)if(u.faction==='party'){u.anim=motion;u.animTime=time}
      world=new World(scene)
      const r=distance||29
      camera.position.set(Math.sin(angle)*r*.72,r*.694,Math.cos(angle)*r*.72+7)
      camera.lookAt(0,.6,7)
    }else{
      scene.fog=null
      const kinds=subject.split('+')
      for(let j=0;j<kinds.length;j++){
        const kind=kinds[j]
        const actor=new Actor(kind,mat)
        actors.push(actor)
        stage.add(actor.root)
        const u=makeUnit({id:kind+j,kind,x:1.45*(j-(kinds.length-1)*.5),z:0,yaw:angle},0)
        u.anim=motion;u.animTime=time
        if(motion==='dead')u.hp=0
        for(let frame=0;frame<(frames||16);frame++)actor.update(u,state,1/60)
      }
      const r=distance||Math.max(4.55,kinds.length*3.42*height/width)*(subject==='warden'?1.92:1)
      const y=subject==='warden'?1.9:distance&&distance<2?1.64:1.01
      camera.position.set(0,y+.15,r)
      camera.lookAt(0,y,0)
    }
    if(cam){
      const focus=anchor?actors[0].root.getObjectByName(anchor).getWorldPosition(new T.Vector3()):new T.Vector3()
      camera.position.set(cam[0],cam[1],cam[2]).add(focus)
      camera.lookAt(cam[3]+focus.x,cam[4]+focus.y,cam[5]+focus.z)
      camera.fov=cam[6]||30
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
    if(subject==='area0-reunion'){
      for(let j=0;j<Math.ceil(30*time);j++)world?.update(state,1/30,camera)
    }else world?.update(state,.016,camera)
    for(let j=0;j<3;j++){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      renderer.render(scene,camera)
    }
    return {draws:renderer.info.render.drawCalls,triangles:renderer.info.render.triangles}
  }
}
