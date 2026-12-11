import * as T from 'three/webgpu'
import {Ink, V, type P} from './ink'

/** Bind all armour, cloth and facial features into the same skinned draw.
 * Joint anchors are specified in the standing pose, in model space. */
export class Rig extends Ink {
  joints:Record<string,T.Bone>={}
  private origins:Record<string,T.Vector3>={}
  private bones:T.Bone[]=[]
  part(name:string, parent:string, anchor:P, draw?:()=>void) {
    const b=new T.Bone()
    b.name=name
    this.joints[name]=b
    this.origins[name]=new V(...anchor)
    if(parent) this.joints[parent].add(b)
    b.position.copy(this.origins[name])
    if(parent)b.position.sub(this.origins[parent])
    this.bone=this.bones.length
    this.bones.push(b)
    if(draw)this.at(anchor,0,draw)
    return b
  }
  build(material:T.Material) {
    const figure=new T.SkinnedMesh(this.geometry(true),material)
    figure.add(this.bones[0])
    figure.bind(new T.Skeleton(this.bones))
    figure.boundingSphere=new T.Sphere(new V(0,1,0),2.65)
    return figure
  }
}
