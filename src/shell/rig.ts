import {floorAt,FERRY} from '../ferry'
import {sealComposition} from './formation'
import {ferryHit} from './deck'
import {ConversationCamera} from './conversation'
import {MathUtils, PerspectiveCamera, Raycaster, Vector2, Vector3, Plane} from 'three/webgpu'
import type {GameState, Point} from '../types'

const {clamp,lerp} = MathUtils
const floor = new Plane(new Vector3(0,1,0),0)
const initialYaw = .23

/** Keep CSS and rendering 1:1 (or 1:2 on narrow screens).
 * The central portion of a larger drawing buffer is the actual playfield.
 * Camera frustum and hit testing account for the clipped edges consistently. */
export class Rig {
  readonly conversation=new ConversationCamera()
  camera = new PerspectiveCamera(32,.75,.08,260)
  private ray = new Raycaster()
  private v = new Vector3()
  private ndc = new Vector2()
  private center = new Vector3()
  private panOffset = new Vector2()
  private dragHold = 0
  // A tactical order should not move its own target out from under the pointer.
  private pausedFocus:(Point&{y:number})|null=null
  private area=-1
  private formation:ReturnType<typeof sealComposition>=null
  private framing=1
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
    this.formation=null
    this.fullW=w; this.fullH=h
    this.w=clipW; this.h=clipH
    this.dx=(w-clipW)/2; this.dy=(h-clipH)/2
    this.ratio=clipW/clipH
    this.wide=this.ratio>1.16 && clipW>=620
    this.fitView()
  }
  project=(p:Point,y=0):Point|null=>{
    const v=this.v.set(p.x,y+floorAt(this.area,p.x,p.z),p.z).project(this.camera)
    if(v.z>1 || v.z< -1 || !Number.isFinite(v.x))return null
    return {x:(1+v.x)*this.fullW/2-this.dx,z:(1-v.y)*this.fullH/2-this.dy}
  }
  private pointerRay(x:number,y:number){
    this.ndc.set(2*(x+this.dx)/this.fullW-1,1-2*(y+this.dy)/this.fullH)
    this.ray.setFromCamera(this.ndc,this.camera)
    return this.ray.ray
  }
  unproject=(x:number,y:number):Point|null=>{
    const ray=this.pointerRay(x,y)
    if(this.area===0)return ferryHit(ray)
    const hit=ray.intersectPlane(floor,this.v)
    return hit ? {x:hit.x,z:hit.z}:null
  }
  rotate=(dx:number)=>{this.desiredYaw-=dx*4.1/Math.max(450,this.w)}
  facing=()=>this.yaw
  zoom=(delta:number)=>{this.desiredRadius=clamp(this.desiredRadius*Math.exp(.00125*delta),.4,1.68)}
  pan=(dx:number,dy:number)=>{
    if(!this.h)return
    // Drag on a single plane, including across gaps between the two piers.
    const at=(x:number,y:number)=>{
      const ray=this.pointerRay(x,y)
      const time=(this.center.y-.62-ray.origin.y)/ray.direction.y
      return time>0&&Number.isFinite(time)?ray.at(time,new Vector3()):null
    }
    const anchor=at(this.w/2,this.h/2)
    const dest=at(this.w/2+dx,this.h/2+dy)
    if(anchor && dest){
      this.panOffset.x+=anchor.x-dest.x
      this.panOffset.y+=anchor.z-dest.z
      this.panOffset.clampLength(0,16)
      this.dragHold=4.5
    }
  }
  follow=()=>{if(!this.pausedFocus)this.dragHold=0}
  resetCamera=()=>{
    this.pausedFocus=null
    this.desiredYaw=initialYaw
    this.desiredRadius=1
    this.dragHold=0
    this.panOffset.set(0,0)
  }
  private endingShot(state:GameState,reduced:boolean){
    const camera=this.camera
    const t=reduced?1:clamp(state.endingTime/6,0,1),ease=t*t*(3-2*t)
    if(state.area===2){
      const sailing=state.ending==='sails'
      const scale=clamp(.96/this.ratio,1,1.82)
      const x=lerp(-2.6,2.9,ease)
      const y=lerp(2.8,3.7,ease)
      const z=lerp(3.4,sailing?7.7:5.3,ease)
      const targetY=lerp(2.35,sailing?3.6:2.82,ease)
      camera.position.set(x*scale,y+(scale-1)*.54,-11+(z+11)*scale)
      camera.lookAt(0,targetY,-11)
    }else{
      const view=state.afterword
      const group=view==='party',west=view==='ume'
      const x=west?-5.9:group?0:2.8, z=west?1.8:group?7.3:9.4
      const r=(group?8.15:5.55)*clamp((group?.79:.56)/this.ratio,1,1.52)
      const yaw=(west?.28:group?-.13:-.24)+(ease-.5)*.14
      camera.position.set(x+Math.sin(yaw)*r,group?2.52:2.18,z+Math.cos(yaw)*r)
      camera.lookAt(x,group?.48:.66,z)
    }
    camera.updateMatrixWorld(true)
  }
  update(state:GameState,dt:number,isTitle:boolean,reducedMotion=false) {
    const camera=this.camera
    this.area=state.area
    state.reducedMotion=reducedMotion
    const cinematic=!isTitle&&!!state.ending
    const field=cinematic?35:32
    if(camera.fov!==field){camera.fov=field;camera.updateProjectionMatrix()}
    if(this.title!==isTitle){
      this.title=isTitle
      this.sceneId=-1
      this.fitView()
    }
    if(cinematic||isTitle)this.conversation.clear()
    if(cinematic){this.endingShot(state,reducedMotion);return}
    if(!isTitle&&this.conversation.update(camera,state,this.ratio,dt,reducedMotion))return
    if(isTitle) {
      if(!reducedMotion)this.titleT+=dt
      const angle=.123+.08*Math.sin(this.titleT*.12)
      const r=this.wide?8.5*Math.max(1,1.52/this.ratio):9.95*Math.max(1,.75/this.ratio)
      camera.position.set(r*Math.sin(angle),1.28+.095*r+.11*Math.sin(this.titleT*.25),10.65+r*Math.cos(angle))
      camera.lookAt(0,this.wide?1.09:1.32,10.63)
    } else {
      const snap=state.sceneId!==this.sceneId
      if(snap) {this.sceneId=state.sceneId;this.resetCamera();this.formation=null;this.framing=1}
      const ease=snap||reducedMotion?1:1-Math.exp(-dt*11)
      this.yaw=lerp(this.yaw,this.desiredYaw,ease)
      this.radius=lerp(this.radius,this.desiredRadius,ease)
      if(!state.paused){
        this.pausedFocus=null
        this.dragHold-=dt
        if(this.dragHold<=0)this.panOffset.multiplyScalar(1-ease*.43)
      }
      let count=0,x=0,z=0,y=0,lead:Point|undefined
      for(const id of state.selected) {
        const unit=state.units.find(u=>u.id===id && u.hp>0)
        if(!unit)continue
        if(!lead)lead=unit
        if(Math.hypot(unit.x-lead.x,unit.z-lead.z)>6)continue
        x+=unit.x;z+=unit.z;y+=floorAt(this.area,unit.x,unit.z);count++
      }
      if(!count){
        const u=state.units.find(u=>u.faction==='party' && u.hp>0) || state.units[0]
        count=1;x=u?.x??0;z=u?.z??0;y=floorAt(this.area,x,z)
      }
      // Finish any tiny chase-camera interpolation at pause entry. Queued
      // commands and selection changes then refer to precisely the same frame.
      const justPaused=state.paused&&!this.pausedFocus
      if(justPaused)this.pausedFocus={x:x/count,z:z/count,y:y/count}
      const focusX=this.pausedFocus?.x??x/count,focusZ=this.pausedFocus?.z??z/count
      // Average the individual heights. A formation may span the bend
      // with a centroid over open water, which has no deck elevation.
      const focusY=this.pausedFocus?.y??y/count
      const lastZ=this.area===0?FERRY.landing.z1:16
      this.v.set(clamp(focusX+this.panOffset.x,-14,14),.62+focusY,clamp(focusZ+this.panOffset.y,-16,lastZ))
      const base=27.5*clamp(.8/this.ratio,.86,1.42)
      const usual=.795+clamp((this.radius-.95)*.39,-.28,.18)
      const sealed=state.area===2&&state.combat&&state.units.some(u=>u.hp>0&&(u.id==='b1'||u.id==='b2'))
      const entering=sealed&&!this.formation
      if(!sealed)this.formation=null
      else if(entering)this.formation=sealComposition(state,this.w,this.h,this.yaw,usual,camera.fov,base)
      if(this.formation){
        const plan=this.formation
        this.v.set(plan.x+this.panOffset.x,plan.y,plan.z+this.panOffset.y)
      }
      const blend=entering||justPaused?1:ease
      this.center.lerp(this.v,blend)
      this.framing=lerp(this.framing,this.formation?this.formation.distance/base:1,blend)
      const dist=base*this.radius*this.framing
      // Above the lower deck a reverse view peers over the quay rim.
      // Keep orbit in the player's hands while lifting the eye over it.
      const towardQuay=Math.max(0,-Math.cos(this.yaw))
      const slope=this.area===0?MathUtils.smoothstep(-this.center.y,0,3.3):0
      const pitch=lerp(usual,Math.max(usual,.79+.47*towardQuay),slope)
      const arm=dist*Math.cos(pitch)
      camera.position.set(Math.sin(this.yaw)*arm,dist*Math.sin(pitch),Math.cos(this.yaw)*arm).add(this.center)
      camera.lookAt(this.center)
    }
    camera.updateMatrixWorld(true)
  }
}
