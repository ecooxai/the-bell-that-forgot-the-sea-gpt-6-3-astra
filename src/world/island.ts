import * as T from 'three/webgpu'
import { MAPS } from '../maps'
import type { GameState } from '../types'
import { Ink } from './ink'

export class Island {
  root=new T.Group()
  constructor(public index:number, material:T.Material) {
    const a=new Ink()
    a.box('#91bb87',0,-.5,0,28,1,32)
    a.box('#ead4a9',0,-.085,0,4.6,.18,32)
    for(const o of MAPS[index].obstacles) a.orb('#426e77',o.x,1,o.z,o.r,1.6,o.r)
    for(const p of MAPS[index].props) a.orb('#d3913e',p.x,.65,p.z,p.r,.68,p.r)
    this.root.add(a.mesh(material))
  }
  update(_state:GameState,_dt:number,_camera:T.Camera){}
  dispose() {
    this.root.traverse(m=>{if(m instanceof T.Mesh)m.geometry.dispose()})
    this.root.removeFromParent()
  }
}
