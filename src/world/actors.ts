import * as T from 'three/webgpu'
import type {GameState,Unit,Kind} from '../types'
import {Rig} from './rig'
import {wisp,wraith,warden,brassSeal} from './spirits'
import {human} from './people'
import {PI,TAU} from './ink'

const clamp=(x:number)=>Math.min(Math.max(x,0),1)
const ramp=(v:number,a:number,b:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const mix=(a:number,b:number,f:number)=>a+(b-a)*f

function model(kind:Kind,coarse:boolean,seal=false){
  const a=new Rig(coarse)
  a.part('root','',[0,0,0])
  if(seal)brassSeal(a)
  else if(kind==='warden')warden(a)
  else if(kind==='wisp')wisp(a)
  else if(kind==='wraith')wraith(a)
  else human(a,kind)
  return a
}

export class Actor {
  root=new T.Group()
  private figure:T.SkinnedMesh
  private bones:Record<string,T.Bone>
  private fresh=true
  private gait=0
  private moving=0
  private phase=0
  private shade?:T.Mesh
  private full?:T.BufferGeometry
  private reduced?:T.BufferGeometry
  constructor(public kind:Kind,material:T.Material,shadows?:T.Material,private coarse=false,private seal=false) {
    if(shadows){
      const scale=kind==='warden'?4.12:kind==='wisp'?1.34:2.32
      this.shade=new T.Mesh(new T.PlaneGeometry(scale,scale),shadows)
      this.shade.position.y=.012
      this.shade.rotation.x=-PI/2
      this.root.add(this.shade)
    }
    const a=model(kind,coarse,seal)
    this.bones=a.joints
    this.figure=a.build(material)
    if(coarse)this.reduced=this.figure.geometry
    else this.full=this.figure.geometry
    if(kind==='warden')this.figure.boundingSphere=new T.Sphere(new T.Vector3(0,1.9,0),3.67)
    this.root.add(this.figure)
    const scale=kind==='ren'?1.08:kind==='mio'?.963:kind==='ferry'?.974:kind==='scribe'?1.02:1
    this.root.scale.setScalar(scale)
  }
  // Both detail levels have identical bind poses and bone order. Keep a
  // hysteresis band to avoid geometry changes when following a moving hero.
  setDistance(distance:number) {
    const radius=this.kind==='warden'?34:this.kind==='wisp'||this.kind==='wraith'?25:19
    const next=distance>radius+(this.coarse?-1.5:1.5)
    if(next===this.coarse)return
    this.coarse=next
    this.figure.geometry=next?
      (this.reduced??=model(this.kind,true,this.seal).geometry(true)):
      (this.full??=model(this.kind,false,this.seal).geometry(true))
  }
  update(u:Unit,state:GameState,dt:number) {
    const B=this.bones,k=u.kind
    const now=state.time
    if(this.fresh){
      this.root.rotation.y=u.yaw
      this.phase=Array.from(u.id).reduce((n,v)=>n*1.37+v.charCodeAt(0)*.19,0)%TAU
      this.gait=0
    }
    const paused=state.paused&&!this.fresh
    const x=u.x-this.root.position.x,z=u.z-this.root.position.z
    const walked=this.fresh?0:Math.hypot(x,z)
    this.root.position.set(u.x,0,u.z)
    const turn=u.yaw-this.root.rotation.y
    this.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-26*dt))
    if(this.shade)this.shade.rotation.z=-this.root.rotation.y
    const rate=this.fresh?1:paused?0:1-Math.exp(-32*dt)
    const pose=(name:string,x=0,y=0,z=0,t=rate)=>{
      const b=B[name]
      if(!b)return
      const r=b.rotation
      r.set(mix(r.x,x,t),mix(r.y,y,t),mix(r.z,z,t),'YXZ')
    }
    const t=now+this.phase, f=u.animTime
    const dead=u.anim==='dead'||u.hp<=0
    const fall=dead?ramp(f,.035,.63):0
    const hit=u.anim==='hurt'?1-ramp(f,.07,.25):0
    const cast=u.anim==='cast'?ramp(f,0,.21)*(1-ramp(f,.38,.59)):0
    const strike=u.anim==='attack'?ramp(f,.044,.154)*(1-ramp(f,.191,.38)):0
    const prep=u.anim==='attack'?(1-ramp(f,.024,.145)):0
    const run=u.anim==='run'&&!dead
    if(!paused) {
      this.gait+=run?(walked>.0001&&walked<.6?walked:dt*u.speed)/(2.15*this.root.scale.y):0
      this.moving=mix(this.moving,run?1:0,this.fresh?1:1-Math.exp(-18*dt))
    }
    const m=this.moving, swing=Math.sin((this.gait+.043)*TAU), breath=Math.sin(t*2.8)
    const ren=k==='ren', mio=k==='mio', old=k==='scribe',npc=u.faction==='friend'
    const pace=this.gait*TAU
    const rest=Math.sin(t*1.47)
    if(this.seal){
      const dissolve=dead?ramp(f,.028,.649):0
      B.root.scale.setScalar(Math.max(.001,1-dissolve))
      this.figure.visible=dissolve<1
      if(this.shade)this.shade.visible=dissolve<1
      B.halo.position.y=.36+.424*(.5+.5*Math.cos(t*2.837))+.54*cast
      pose('halo',0,.716*t)
      pose('core',-.174*hit,0,.081*Math.sin(t*2)+.449*strike+.398*cast)
      B.core.scale.setScalar(1+.162*cast+.14*strike-.179*hit)
      this.fresh=false
      return
    }
    if(B.core){
      const giant=k==='warden',wing=k==='wisp'
      const hover=Math.sin(t*(wing?3.91:2.517))
      const force=giant&&u.anim==='cast'?ramp(f,.026,.44):cast
      B.root.position.y=(giant?.025:wing?.143:.073)*hover+.093*m+.181*force
        -.115*strike-fall*(giant?1.13:wing?1.017:.696)
      B.root.position.z=.186*strike-.089*hit
      const dissolve=dead?ramp(f,.529,1.267):0
      B.root.scale.setScalar(Math.max(.001,1-dissolve))
      this.figure.visible=dissolve<1
      if(this.shade)this.shade.visible=dissolve<1
      pose('root',-.071*fall,0,.088*hit)
      pose('core',.179*m+.298*strike-.144*force-.336*hit+.408*fall+.034*breath,
        .094*rest+.365*strike-.186*prep, .056*hover+.071*hit+.292*fall)
      pose('head',-.088*m-.158*force-.149*strike,.095*breath-.267*strike,.028*hover)
      pose('tail',.317*m+.115*breath,.111*rest,0)
      pose('halo',.08+.092*breath,0,t*.141+.243*force)
      for(const s of [-1,1]){
        const punch=s===-1?strike:.21*strike
        pose('fin'+s,0,.071*breath,s*(.179+.338*Math.sin(t*6.26)+.247*force-.241*strike))
        pose('arm'+s,-.09-.227*prep-.328*m*s*swing-1.21*punch-.772*force,
          s*.152*punch,s*(.279+.139*breath+1.174*force+.371*prep+.286*fall))
        pose('hand'+s,-.451+.084*breath+.112*force-.171*punch,0,-.089*s)
        pose('ribbon'+s,.295*m+.095*breath+.114*force,.149*Math.sin(t*1.83+s),-.021*hover)
        pose('leg'+s,.437*swing*m*s,.149*s,.055*s)
      }
      this.fresh=false
      return
    }
    B.hips.position.y=.91-m*(.092+.039*Math.cos((this.gait-.19)*TAU*2))-.038*prep-.033*strike-.074*hit-.061*cast
    B.spine.position.y=.11+.005*breath
    B.root.position.y=fall*.196
    pose('root',-1.51*fall,0,fall*.097,1)
    pose('hips',0,-.105*m*swing+.035*rest*(1-m),-.021*m*Math.cos(pace))
    pose('spine',(old?.105:.025)+.017*breath+.19*m+.166*strike-.13*cast-.25*hit+.062*fall,
      .23*m*swing+.033*rest+.54*strike-.41*prep-.29*cast, .024*breath-.185*hit-.085*strike)
    pose('head',-.032-.105*m-.12*cast+.101*hit+.17*fall+.025*Math.cos(t*2.8),-.132*m*swing-.334*strike+.166*prep+.073*Math.sin(t*.96),.032*Math.cos(t*2))
    pose('tail',-.137*breath*(k==='nagi'?1:.19)+.42*m+.16*m*Math.cos(2*pace)-.072*hit,.081*rest,.064*breath)
    pose('cape',.096+.105*Math.sin(t*3)+.578*m-.087*cast,.075*rest,.082*rest)
    const blink=(now+this.phase*2.44)%3.89
    for(const s of [-1,1]) {
      const eye=B['eyes'+s]
      if(eye)eye.scale.y=dead||hit>.37?.065:.1+.9*ramp(Math.abs(blink-.094),.016,.076)
      pose('ribbon'+s,.14*Math.sin(t*3+s*.4)+.446*m+.14*cast+.09*Math.sin(pace*2)*m,
        .187*Math.sin(t*2.83+s*.727)+.17+.18*swing*m, .103*breath)
      // The planted half of each stride moves backwards exactly as far as the
      // actor travels. The swing phase lifts and recovers the ankle in an arc.
      const p=(this.gait+(s==1?.5:0))%1
      const contact=.387
      const lift=clamp((p-contact)/(1-contact))
      const stride=p<contact?.414-.828*p/contact:-.414+.828*ramp(lift,0,1)
      const toe=Math.sin(PI*lift)
      const targetZ=mix(-s*.052+(s===-1?.157*strike:0),stride,m)
      const targetY=.109+toe*(.243+.096*Math.cos(lift*PI))*m
      const dy=B.hips.position.y-.014-targetY
      const d=Math.max(.12,Math.min(.789,Math.hypot(dy,targetZ)))
      const hipAngle=Math.atan2(-targetZ,dy)-Math.acos(Math.min(1,(.411**2+d*d-.378**2)/(.822*d)))+.029
      const bend=Math.acos(Math.min(1,(d*d-.411**2-.378**2)/(2*.411*.378)))-.069
      pose('leg'+s,hipAngle,.06*s,s*.039,1)
      pose('shin'+s,bend,0,0,1)
      pose('foot'+s,-hipAngle-bend+.56*toe*m,.07*s,-s*.034,1)
      pose('hem'+s,Math.min(0,hipAngle)*.81+.195*m+.034*Math.sin(t*3+s),.072*rest,s*.025)
      const side=s===-1, item=side&&!npc
      let arm=(ren?.116:.027)+breath*.03+.58*m*s*Math.cos(pace-.99)
      let elbow=ren?-.55:old&&side?-.96:mio&&side?-.6:-.265
      elbow-=m*(item?.36:.67)
      let open=s*(ren?.35:mio?.285:npc?.163:.219)+s*.025*breath
      let wrist=0, yaw=0
      if(side){
        arm-=strike*1.309+cast*1.44+prep*.287
        elbow-=prep*.83+cast*.29
        open-=.786*prep+.342*cast
        yaw=.173*strike-.49*prep
      }else{
        arm+=strike*.795-cast*1.336-.211*prep
        elbow-=.21*cast
        open+=.493*cast+.15*strike
      }
      arm-=hit*.54+fall*.26
      open+=s*(.35*hit+.34*fall)
      if(item){
        if(mio)wrist=-arm-elbow-.046-.307*cast+.85*strike+.047*breath
        else wrist=-arm-elbow+.537-.737*strike-1.51*prep-1.04*cast+.047*breath-.19*m
      }
      pose('arm'+s,arm,yaw,open)
      pose('elbow'+s,elbow)
      pose('hand'+s,0,0,-open*.25)
      pose('item'+s,wrist,side&&!mio&&!npc?-.85-.934*m+.86*strike:.085*s,
        item?-open*.72+(mio?-.09:0):ren?-.18:0)
    }
    this.fresh=false
  }
  dispose(){
    this.shade?.geometry.dispose()
    this.full?.dispose()
    this.reduced?.dispose()
    this.figure.skeleton.dispose()
    this.root.removeFromParent()
  }
}
