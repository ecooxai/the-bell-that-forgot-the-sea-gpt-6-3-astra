import {MathUtils, PerspectiveCamera, Raycaster, Vector2, Vector3, Plane} from 'three/webgpu'
import type {GameState, Point} from '../types'

const {clamp,lerp} = MathUtils
const floor = new Plane(new Vector3(0,1,0),0)
const initialYaw = .23

/** Keep CSS and rendering 1:1 (or 1:2 on narrow screens).
 * The central portion of a larger drawing buffer is the actual playfield.
 * Camera frustum and hit testing account for the clipped edges consistently. */
export class Rig {
  camera = new PerspectiveCamera(32,.75,.08,260)
  private ray = new Raycaster()
  private v = new Vector3()
  private ndc = new Vector2()
  private center = new Vector3()
  private panOffset = new Vector2()
  private dragHold = 0
  private yaw = initialYaw
  private desiredYaw = initialYaw
  private radius = 1
  private desiredRadius = 1
  private sceneId = -1
  private fullW = 0
  private fullH = 0
  private w = 0
  private h = 0
  private dx = 0
  private dy = 0
  private titleT = 0
  private wide = false
  private ratio = 1
  private title = false
  private fitView(){
    const c=this.camera
    c.setViewOffset(this.w,this.h,-this.dx-(this.title&&this.wide?this.w*.207:0),-this.dy,this.fullW,this.fullH)
    c.updateProjectionMatrix()
  }
  resize(w:number,h:number,clipW:number,clipH:number) {
    this.fullW=w; this.fullH=h
    this.w=clipW; this.h=clipH
    this.dx=(w-clipW)/2; this.dy=(h-clipH)/2
    this.ratio=clipW/clipH
    this.wide=this.ratio>1.16 && clipW>=620
    this.fitView()
  }
  project=(p:Point,y=0):Point|null=>{
    const v=this.v.set(p.x,y,p.z).project(this.camera)
    if(v.z>1 || v.z< -1 || !Number.isFinite(v.x))return null
    return {x:(1+v.x)*this.fullW/2-this.dx,z:(1-v.y)*this.fullH/2-this.dy}
  }
  unproject=(x:number,y:number):Point|null=>{
    this.ndc.set(2*(x+this.dx)/this.fullW-1,1-2*(y+this.dy)/this.fullH)
    this.ray.setFromCamera(this.ndc,this.camera)
    const hit=this.ray.ray.intersectPlane(floor,this.v)
    return hit ? {x:hit.x,z:hit.z}:null
  }
  rotate=(dx:number)=>{this.desiredYaw-=dx*4.1/Math.max(450,this.w)}
  facing=()=>this.yaw
  zoom=(delta:number)=>{this.desiredRadius=clamp(this.desiredRadius*Math.exp(.00125*delta),.4,1.68)}
  pan=(dx:number,dy:number)=>{
    if(!this.h)return
    const anchor=this.unproject(this.w/2,this.h/2)
    const dest=this.unproject(this.w/2+dx,this.h/2+dy)
    if(anchor && dest){
      this.panOffset.x+=anchor.x-dest.x
      this.panOffset.y+=anchor.z-dest.z
      this.panOffset.clampLength(0,16)
      this.dragHold=4.5
    }
  }
  follow=()=>{this.dragHold=0}
  resetCamera=()=>{
    this.desiredYaw=initialYaw
    this.desiredRadius=1
    this.dragHold=0
    this.panOffset.set(0,0)
  }
  update(state:GameState,dt:number,isTitle:boolean,reducedMotion=false) {
    const camera=this.camera
    if(this.title!==isTitle){
      this.title=isTitle
      this.sceneId=-1
      this.fitView()
    }
    if(isTitle) {
      if(!reducedMotion)this.titleT+=dt
      const angle=.123+.08*Math.sin(this.titleT*.12)
      const r=this.wide?8.5*Math.max(1,1.52/this.ratio):9.95*Math.max(1,.75/this.ratio)
      camera.position.set(r*Math.sin(angle),1.28+.095*r+.11*Math.sin(this.titleT*.25),10.65+r*Math.cos(angle))
      camera.lookAt(0,this.wide?1.09:1.32,10.63)
    } else {
      const snap=state.sceneId!==this.sceneId
      if(snap) {this.sceneId=state.sceneId;this.resetCamera()}
      const ease=snap||reducedMotion?1:1-Math.exp(-dt*11)
      this.yaw=lerp(this.yaw,this.desiredYaw,ease)
      this.radius=lerp(this.radius,this.desiredRadius,ease)
      this.dragHold-=dt
      if(this.dragHold<=0)this.panOffset.multiplyScalar(1-ease*.43)
      let count=0,x=0,z=0,lead:Point|undefined
      for(const id of state.selected) {
        const unit=state.units.find(u=>u.id===id && u.hp>0)
        if(!unit)continue
        if(!lead)lead=unit
        if(Math.hypot(unit.x-lead.x,unit.z-lead.z)>6)continue
        x+=unit.x;z+=unit.z;count++
      }
      if(!count){
        const u=state.units.find(u=>u.faction==='party' && u.hp>0) || state.units[0]
        count=1;x=u?.x??0;z=u?.z??0
      }
      this.v.set(clamp(x/count+this.panOffset.x,-14,14),.62,clamp(z/count+this.panOffset.y,-16,16))
      this.center.lerp(this.v,ease)
      const dist=27.5*clamp(.8/this.ratio,.86,1.42)*this.radius
      const pitch=.795+clamp((this.radius-.95)*.39,-.28,.18)
      const arm=dist*Math.cos(pitch)
      camera.position.set(Math.sin(this.yaw)*arm,dist*Math.sin(pitch),Math.cos(this.yaw)*arm).add(this.center)
      camera.lookAt(this.center)
    }
    camera.updateMatrixWorld(true)
  }
}
