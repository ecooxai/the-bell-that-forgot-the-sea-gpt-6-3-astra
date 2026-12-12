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
  private bands=new Map<number,{child:number,height:number,radius:number}>()
  // Use one unbroken skin for small flexing joints. The second bone's
  // influence grows across a short vertical band around the bend.
  flex(parent:string,child:string,radius:number){
    this.bands.set(this.bones.indexOf(this.joints[parent]),{
      child:this.bones.indexOf(this.joints[child]),height:this.origins[child].y,radius
    })
  }
  override geometry(skin=false){
    const g=super.geometry(skin)
    if(!skin||!this.bands.size)return g
    const index=g.getAttribute('skinIndex'),weight=g.getAttribute('skinWeight')
    for(let j=0;j<this.joint.length;j++){
      const band=this.bands.get(this.joint[j])
      if(!band)continue
      const t=T.MathUtils.smoothstep(band.height-this.p[3*j+1],-band.radius,band.radius)
      if(t<=0)continue
      index.setY(j,band.child)
      weight.setXY(j,1-t,t)
    }
    return g
  }
  build(material:T.Material) {
    const figure=new T.SkinnedMesh(this.geometry(true),material)
    figure.add(this.bones[0])
    figure.bind(new T.Skeleton(this.bones))
    figure.boundingSphere=new T.Sphere(new V(0,1,0),2.65)
    return figure
  }
}
