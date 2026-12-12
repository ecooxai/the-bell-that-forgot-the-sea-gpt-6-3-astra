import {MathUtils, PerspectiveCamera} from 'three/webgpu'
import {MAPS} from '../maps'
import type {GameState,Unit} from '../types'

const {clamp}=MathUtils
const offsets=[.50,-.50,.86,-.86,.37,-.37,1.17,-1.17,.19,-.19,1.43,-1.43]

/** The actors face their actual listeners. Choose a reverse angle close to that
 * sightline. Prefer an over-the-shoulder view, but reject shots through an ally,
 * a column or a roof. Nothing in the story state is teleported for the camera. */
function angleFor(s:GameState,speaker:Unit,listener:Unit|undefined,range:number){
  const toward=listener?Math.atan2(listener.x-speaker.x,listener.z-speaker.z):speaker.yaw
  let best=toward,lowest=Infinity
  for(const offset of offsets) {
    const yaw=toward+offset,sin=Math.sin(yaw),cos=Math.cos(yaw)
    let score=Math.abs(Math.abs(offset)-.50)*3
    const block=(x:number,z:number,r:number,actor=false)=>{
      const dx=x-speaker.x,dz=z-speaker.z
      const depth=dx*sin+dz*cos
      if(depth<.03||depth>range+r)return
      const lateral=Math.abs(dx*cos-dz*sin)
      const safe=r+(actor?.25:.38)
      if(lateral<safe)score+=12*(safe-lateral)/safe+2
      if(actor&&depth>range*.7&&lateral<1.1)score+=4
    }
    for(const o of MAPS[s.area].obstacles)block(o.x,o.z,o.r)
    for(const u of s.units)if(u!==speaker&&u.hp>0)block(u.x,u.z,Math.max(.44,u.r),true)
    for(const o of s.props)if(o.active&&o.kind!=='chest')block(o.x,o.z,o.r)
    if(score<lowest){best=yaw;lowest=score}
  }
  return {yaw:best,score:lowest}
}
export class ConversationCamera {
  enabled=true
  room=.65
  private key=''
  private yaw=0
  private range=0
  private side=0
  private age=0
  private subject?:Unit
  clear(){
    this.subject=undefined
    this.key=''
    this.age=0
  }
  update(camera:PerspectiveCamera,s:GameState,ratio:number,dt:number,reduced:boolean){
    if(!this.enabled||!s.dialogue||s.combat){this.clear();return false}
    const speaker=s.units.find(u=>u.hp>0&&u.faction!=='foe'&&u.name===s.dialogue!.speaker)
    // Keep a held reply on the listener when they read the letter or hear a voice.
    const actor=speaker??this.subject
    if(!actor||!s.units.includes(actor))return false
    const key=actor.id+'-'+s.sceneId+'-'+ratio
    if(this.key!==key){
      const listener=s.units.find(u=>u.hp>0&&u.id!==actor.id&&u.faction==='party')
      let range=4.65*clamp(.65/ratio,1,1.36)
      let view=angleFor(s,actor,listener,range)
      if(view.score>5){
        const close=angleFor(s,actor,listener,3.5)
        if(close.score<view.score){range=3.5;view=close}
      }
      if(view.score>9){this.clear();return false}
      this.key=key;this.yaw=view.yaw;this.range=range;this.age=0;this.subject=actor
      this.side=listener?Math.sign((listener.x-actor.x)*Math.cos(this.yaw)-(listener.z-actor.z)*Math.sin(this.yaw)):0
    }
    this.age=Math.min(5,this.age+dt)
    const drift=reduced?0:1-Math.exp(-this.age*.54)
    const dist=this.range*(1-.032*drift)
    const sin=Math.sin(this.yaw),cos=Math.cos(this.yaw)
    const visibleHeight=2*dist*Math.tan(camera.fov*Math.PI/360)
    const eyeLevel=actor.kind==='ren'?1.94:actor.kind==='mio'?1.65:1.76
    const faceY=clamp(.47*this.room,.195,.34)
    const lift=eyeLevel-(.5-faceY)*visibleHeight
    const shift=this.side*Math.min(.085*visibleHeight*ratio,.43)
    camera.position.set(actor.x+sin*dist,2.14-.08*drift,actor.z+cos*dist)
    camera.lookAt(actor.x+cos*shift,lift,actor.z-sin*shift)
    camera.updateMatrixWorld(true)
    return true
  }
}
