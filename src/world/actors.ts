import * as T from 'three/webgpu'
import type {GameState,Unit,Kind} from '../types'
import {Rig} from './rig'
import {face} from './faces'

export class Actor {
  root=new T.Group()
  private figure:T.SkinnedMesh
  private bones:Record<string,T.Bone>
  constructor(public kind:Kind,material:T.Material) {
    const a=new Rig()
    a.part('root','',[0,0,0])
    a.part('hips','root',[0,.91,0])
    a.part('spine','hips',[0,1.02,0],()=>{
      a.loft(kind==='nagi'?'#46b5a4':kind==='mio'?'#f3995f':kind==='ren'?'#314075':'#d14c5c',
        [[-1.02,.35],[.22,.26],[.39,.21]],12,.016)
      a.orb('#ffceaa',0,.38,0,.09,.12,.09)
    })
    if(kind==='warden'||kind==='wisp'||kind==='wraith'){
      a.part('head','spine',[0,1.65,0],()=>a.orb('#f3686c',0,0,0,.26,.29,.24,12,.011))
    } else face(a,kind)
    this.bones=a.joints
    this.figure=a.build(material)
    this.root.add(this.figure)
  }
  update(unit:Unit,_state:GameState,_dt:number) {
    this.root.position.set(unit.x,0,unit.z)
    this.root.rotation.y=unit.yaw
  }
  dispose(){
    this.figure.geometry.dispose()
    this.figure.skeleton.dispose()
    this.root.removeFromParent()
  }
}
