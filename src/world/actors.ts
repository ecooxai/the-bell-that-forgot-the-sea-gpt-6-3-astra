import * as T from 'three/webgpu'
import type {GameState,Unit,Kind} from '../types'
import {floorAt,FERRY} from '../ferry'
import {gradeAt,gradeHeight} from './ferryGrade'
import {Rig} from './rig'
import {settle} from './settle'
import {wisp,wraith,warden,brassSeal} from './spirits'
import {human} from './people'
import {PI,TAU} from './ink'

const clamp=(x:number)=>Math.min(Math.max(x,0),1)
const ramp=(v:number,a:number,b:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const mix=(a:number,b:number,f:number)=>a+(b-a)*f

// A single silent gesture per visit, sampled from the existing scene clock.
// The line is shown all at once. No dialogue, mouth cue or saved timer.
function harbourLook(id:string,state:GameState) {
  const t=state.reducedMotion?1.6:state.endingTime
  if(state.afterword==='ume'&&id==='ume'){
    const pause=ramp(t,.38,1.52)*(1-ramp(t,2.69,4.35))
    return {pitch:.217*pause,yaw:-.126*pause,soft:pause}
  }
  if(state.afterword!=='party')return
  const settle=ramp(t,4.9,7.2)
  if(id==='mio'){
    const listen=ramp(t,.47,1.48)*(1-.43*settle)
    return {pitch:-.105*listen,yaw:-.585*listen,soft:.53*listen}
  }
  if(id==='ren'){
    const lower=ramp(t,.19,1.19)*(1-ramp(t,2.35,4.14))
    const turn=ramp(t,1.46,3.95)*(1-.53*settle)
    return {pitch:.228*lower+.027*turn,yaw:.138*lower+.419*turn,soft:lower+.18*turn}
  }
}

function model(kind:Kind,coarse:boolean,seal=false,toma=false){
  const a=new Rig(coarse)
  a.part('root','',[0,0,0])
  if(toma)human(a,'toma')
  else if(seal)brassSeal(a)
  else if(kind==='warden')warden(a)
  else if(kind==='wisp')wisp(a)
  else if(kind==='wraith')wraith(a)
  else human(a,kind)
  return a
}

/** Horizontal travel in one complete leg cycle at the given model size.
 * The singer takes shorter, lighter steps than the courier or oathguard. */
export function strideLength(kind:Kind,scale=actorScale(kind)){
  return 2.15*scale*(kind==='mio'?.94:1)
}

function actorScale(k:Kind){
  return k==='ren'?1.08:k==='mio'?.963:k==='ferry'?.974:k==='scribe'?1.02:1
}

// Sample the boot's contact ellipse against both sides of a deck join.
// The ankle may already be on flat planks while its heel is still climbing.
const tread=Array.from({length:16},(_,j)=>[Math.sin(j*TAU/16),Math.cos(j*TAU/16)])
function bearing(foot:T.Bone,w:number){
  foot.updateWorldMatrix(true,false)
  const a=foot.matrixWorld.elements
  let lowest=1
  for(const [sn,cs] of tread){
    const x=.071*w*sn,z=.048+.125*w*cs
    const wx=a[0]*x-a[4]*.106+a[8]*z+a[12]
    const wy=a[1]*x-a[5]*.106+a[9]*z+a[13]
    const wz=a[2]*x-a[6]*.106+a[10]*z+a[14]
    lowest=Math.min(lowest,wy-gradeHeight(wx,wz))
  }
  return lowest
}

export class Actor {
  root=new T.Group()
  private figure:T.SkinnedMesh
  private bones:Record<string,T.Bone>
  private fresh=true
  private gait=0
  private recovery=0
  private moving=0
  private phase=0
  private conversation=0
  private speaking=0
  private heldLook=false
  private lineKey=""
  private shade?:T.Mesh
  private onRamp=false
  private full?:T.BufferGeometry
  private reduced?:T.BufferGeometry
  constructor(public kind:Kind,material:T.Material,shadows?:T.Material,private coarse=false,private seal=false,private toma=false) {
    if(shadows){
      const scale=kind==='warden'?4.12:kind==='wisp'?1.34:2.32
      const segments=kind==='nagi'||kind==='ren'||kind==='mio'?6:1
      this.shade=new T.Mesh(new T.PlaneGeometry(scale,scale,segments,segments),shadows)
      this.shade.position.y=.012
      this.shade.rotation.x=-PI/2
      this.root.add(this.shade)
    }
    const a=model(kind,coarse,seal,toma)
    this.bones=a.joints
    this.figure=a.build(material)
    if(coarse)this.reduced=this.figure.geometry
    else this.full=this.figure.geometry
    if(kind==='warden')this.figure.boundingSphere=new T.Sphere(new T.Vector3(0,1.9,0),3.67)
    this.root.add(this.figure)
    const scale=toma?1.054:actorScale(kind)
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
      (this.reduced??=model(this.kind,true,this.seal,this.toma).geometry(true)):
      (this.full??=model(this.kind,false,this.seal,this.toma).geometry(true))
  }
  /** A true joint attachment in a parent frame, independent of actor yaw. */
  grip(frame:T.Object3D,target:T.Vector3) {
    this.bones.item1.getWorldPosition(target)
    return frame.worldToLocal(target)
  }
  update(u:Unit,state:GameState,dt:number) {
    const B=this.bones,k=u.kind
    const speaker=state.dialogue?.speaker??''
    const inScene=!!speaker&&u.faction!=='foe'&&u.hp>0
    if(inScene&&!state.reducedMotion)this.conversation+=Math.min(.1,dt)
    const now=state.time+this.conversation
    const line=state.dialogue?.key??''
    if(this.lineKey!==line){this.speaking=0;this.lineKey=line}
    const talks=inScene&&u.name===speaker&&!state.reducedMotion
    if(talks)this.speaking+=Math.min(.1,dt)
    const syllables=talks?Math.min(8,.17+(state.dialogue?.line.length??0)/17):0
    const phrase=talks?ramp(this.speaking,.025,.23)*(1-ramp(this.speaking,syllables,syllables+.24)):0
    const talk=phrase*(.33+.67*Math.max(0,Math.cos(3.97*this.speaking-.39)))
    let look=0,body=u.yaw
    if(inScene){
      const listener=state.units.find(v=>v.hp>0&&v.id!==u.id&&
        (talks?(this.toma?v.id==='ume':v.faction==='party'):v.name===speaker))
      if(listener){
        const aim=Math.atan2(listener.x-u.x,listener.z-u.z)
        const delta=aim-body
        const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
        look=Math.max(-.694,Math.min(.694,angle*.56))
        body+=angle-look
      }
    }
    const dock=state.dialogue?.key==='returnBrother'&&u.faction==='friend'
    if(dock){
      body+=(this.toma?1:-1)*.369
      look+=(this.toma?1:-1)*.116
    }
    if(this.fresh){
      this.root.rotation.y=body
      this.phase=Array.from(u.id).reduce((n,v)=>n*1.37+v.charCodeAt(0)*.19,0)%TAU
      this.gait=0
    }
    const paused=state.paused&&!this.fresh&&!inScene
    const x=u.x-this.root.position.x,z=u.z-this.root.position.z
    const walked=this.fresh?0:Math.hypot(x,z)
    const base=floorAt(state.area,u.x,u.z)
    const nearRamp=state.area===0&&u.z>18&&u.x>FERRY.ramp.x0-1.4&&u.x<FERRY.ramp.x1+1.4
    const gradient=nearRamp?gradeAt(u.x,u.z):0
    const slope=Math.abs(gradient*(FERRY.ramp.x1-FERRY.ramp.x0)/FERRY.y)
    const lengthScale=1-.319*slope
    const carry=nearRamp?ramp(u.x,FERRY.ramp.x0-1.374,FERRY.ramp.x0-.21)*(1-ramp(u.x,FERRY.ramp.x1+.214,FERRY.ramp.x1+1.397)):0
    this.root.position.set(u.x,base,u.z)
    const turn=body-this.root.rotation.y
    this.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp((inScene?-7:-26)*dt))
    if(this.shade){
      this.shade.rotation.z=-this.root.rotation.y
      // The footprint texture is locked to the world. Bend its small grid
      // across the two joins so a heel shadow follows the grade exactly.
      if(nearRamp||this.onRamp){
        const p=this.shade.geometry.getAttribute('position'),scale=this.root.scale.y
        for(let j=0;j<p.count;j++){
          const y=nearRamp?gradeHeight(u.x+scale*p.getX(j),u.z)-base:0
          p.setZ(j,y/scale)
        }
        p.needsUpdate=true
      }
      this.onRamp=nearRamp
    }
    const rate=this.fresh?1:paused?0:1-Math.exp(-32*dt)
    const pose=(name:string,x=0,y=0,z=0,t=rate)=>{
      const b=B[name]
      if(!b)return
      const r=b.rotation
      r.set(mix(r.x,x,t),mix(r.y,y,t),mix(r.z,z,t),'YXZ')
    }
    const t=now+this.phase, f=u.animTime
    const dead=u.anim==='dead'||u.hp<=0
    if(dead)this.recovery=Math.min(f,.921)
    else if(!paused)this.recovery=Math.max(0,this.recovery-dt*2.85)
    const fall=ramp(this.recovery,.035,.63)
    const hit=u.anim==='hurt'?1-ramp(f,.07,.25):0
    const cast=u.anim==='cast'?ramp(f,0,.21)*(1-ramp(f,.38,.59)):0
    const strike=u.anim==='attack'?ramp(f,.044,.154)*(1-ramp(f,.191,.38)):0
    const prep=u.anim==='attack'?(1-ramp(f,.024,.145)):0
    const run=u.anim==='run'&&!dead&&!inScene
    if(!paused) {
      this.gait+=run?(walked>.0001&&walked<.6?walked:dt*u.speed)/(strideLength(k,this.root.scale.y)*lengthScale):0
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
      const body=giant?B.regalia:B.root
      const dissolve=dead?ramp(f,.529,1.267):0
      body.position.y=((giant?.025:wing?.143:.073)*hover+.093*m+.181*force
        -.115*strike-fall*(giant?.036:wing?1.017:.696))*(1-dissolve)
      body.position.z=.186*strike-.089*hit
      body.scale.setScalar(Math.max(.001,1-dissolve))
      this.figure.visible=giant||dissolve<1
      if(this.shade){
        this.shade.visible=giant||dissolve<1
        this.shade.scale.setScalar(giant?1-.633*dissolve:1-dissolve)
      }
      pose(giant?'regalia':'root',-.071*fall,0,.088*hit)
      if(giant){
        const reveal=dead?ramp(f,.427,.824):0
        const shed=dead?ramp(f,.603,1.216):0
        B.remnant.scale.setScalar(Math.max(.001,reveal))
        B.remnant.position.set(.091*shed,1.98-1.637*shed,.42+.353*Math.sin(PI*shed)-.31*shed)
        pose('remnant',-.276*shed,-.285*shed,.44*Math.sin(PI*shed)-.163*shed,1)
        for(let j=0;j<6;j++){
          const name='name'+j,bone=B[name],angle=TAU*j/6+.281
          const p=dead?ramp(f,.28+j*.038,1.078+.059*j):0
          const radius=(.659+.277*Math.sin(j*4.682+.417))*ramp(p,0,.862)
          bone.scale.setScalar(Math.max(.001,ramp(p,0,.043)))
          bone.position.set(radius*Math.sin(angle),1.98-1.958*p+.581*Math.sin(PI*p),
            .42*(1-p)+radius*Math.cos(angle))
          pose(name,-PI/2*p+.643*Math.sin(6*p+j)*Math.sin(PI*p),angle+.689*p,1.286*Math.sin(PI*p),1)
        }
      }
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
    // The supporting hip passes over the loaded foot in mid-stance.
    // Shift the shoulders in opposition and spare the tracking foot the
    // lateral translation so it can keep its planted point on the deck.
    const planted=Math.cos(pace-TAU*.191)
    const free=(npc?0:1)*(1-fall)
    const balance=((mio?-.017:ren?.014:.011)+.006*rest)*(1-m)
    const shift=free*(balance-m*planted*(ren?.023:mio?.033:.028)
      +.015*prep-.021*strike+.019*cast+.007*talk)
    const rollHip=free*((1-m)*(mio?-.027:ren?.014:.018)
      -m*planted*(ren?.045:mio?.067:.058)-.032*strike+.029*cast)
    B.hips.position.x=shift
    B.hips.position.y=.91-slope*.089-m*(.105-.027*Math.cos((this.gait-.188)*TAU*2))-.038*prep-.033*strike-.074*hit-.061*cast
    B.hips.position.z=0
    B.spine.position.y=.11+.005*breath
    B.root.position.y=fall*.264
    pose('root',-1.547*fall,0,fall*.043,1)
    pose('hips',0,-.105*m*swing+.035*rest*(1-m),rollHip)
    pose('spine',(old?.105:.025)+.017*breath+.243*m+.166*strike-.13*cast-.25*hit+.062*fall+.044*talk,
      .23*m*swing+.033*rest+.54*strike-.41*prep-.29*cast, .024*breath-.185*hit-.085*strike-.82*rollHip-.34*shift)
    const glance=state.ending==='courier'&&state.area===0?harbourLook(u.id,state):undefined
    // Ease only once. Apply the authored curve directly and clear its last
    // pose on a cut, even if the new scene opens paused or at zero delta.
    const faceRate=glance||this.heldLook?1:rate
    this.heldLook=!!glance
    const soft=glance?.soft??0
    pose('head',-.032-.156*m-.12*cast+.101*hit+.17*fall+.025*Math.cos(t*2.8)+talk*(.023+.064*Math.sin(this.speaking*6.7))+(glance?.pitch??0),
      look-.132*m*swing-.334*strike+.166*prep+.073*Math.sin(t*.96)+(glance?.yaw??0),
      .032*Math.cos(t*2)+.059*talk,faceRate)
    pose('tail',(-.137*breath*(k==='nagi'?1:.19)+.42*m+.16*m*Math.cos(2*pace)-.072*hit)*(1-fall)-.341*fall,
      .081*rest-(k==='nagi'?.751:.053)*fall,.064*breath+.164*fall)
    pose('cape',(.096+.105*Math.sin(t*3)+.578*m-.087*cast)*(1-fall)-.345*fall,
      .075*rest*(1-fall),.082*rest+.148*fall)
    const blink=(now+this.phase*2.44)%3.89
    const lip=talk*(.41+.33*Math.sin(19.51*this.speaking)+.26*Math.sin(29.9*this.speaking))
    B.voice.scale.set(.78+.22*lip,Math.max(.001,lip),lip>.051?1:.001)
    B.voice.position.y=-.151-.006*lip
    B.mouth.scale.x=dock?.001:1-.25*lip
    if(B.relief)B.relief.scale.setScalar(dock?1:.001)
    if(B.tears)B.tears.scale.setScalar(dock?1:.001)
    B.mouth.position.y=-.149+.009*lip
    for(const s of [-1,1]) {
      const eye=B['eyes'+s]
      const openness=dead||hit>.37?0:ramp(Math.abs(blink-.094),.016,.076)
      eye.scale.y=Math.max(.001,openness*(1-.157*soft))
      B['lid'+s].scale.y=openness<.19?1:.001
      B['lid'+s].scale.x=openness<.19?1:.001
      B['lid'+s].scale.z=openness<.19?1:.001
      const brow=B['brow'+s]
      brow.position.y=.035+.006*talk+.004*rest-.007*hit-.007*strike+.005*soft
      pose('brow'+s,0,0,s*(.172*strike-.132*talk+.13*hit+.059*cast-(ren?.355:.235)*soft),faceRate)
      pose('ribbon'+s,.14*Math.sin(t*3+s*.4)+.446*m+.14*cast+.09*Math.sin(pace*2)*m-.824*fall,
        .187*Math.sin(t*2.83+s*.727)+.17+.18*swing*m, .103*breath)
      // The planted half of each stride moves backwards exactly as far as the
      // actor travels. The swing phase lifts and recovers the ankle in an arc.
      const p=(this.gait+(s==1?.5:0))%1
      const contact=.387
      const lift=clamp((p-contact)/(1-contact))
      const stride=p<contact?.414-.828*p/contact:-.414+.828*ramp(lift,0,1)
      const toe=Math.sin(PI*lift)
      // The heel arrives first, the sole loads, then the toe becomes the
      // pivot. The ankle tracks that moving pivot in both height and depth.
      const roll=m*(p<contact?
        -.192*(1-ramp(p,0,.091))+.387*ramp(p,.264,contact):
        .387+.412*Math.sin(PI*lift)-.579*ramp(lift,.472,1))
      const edge=.048+(roll<0?-1:1)*.125*(ren?1.27:1)
      const track=(edge*(1-Math.cos(roll))+.106*Math.sin(roll))*m
      const targetZ=mix(-s*.052+(s===-1?.157*strike:0),stride*lengthScale*(mio?.94:1),m)+track
      let targetY=.109+.106*(Math.cos(roll)-1)+edge*Math.sin(roll)+toe*((mio?.185:ren?.193:.201)+.081*Math.cos(lift*PI))*m
      let pitch=0,bank=0,join=false
      if(nearRamp){
        const yaw=this.root.rotation.y+B.hips.rotation.y
        const scale=this.root.scale.y,hipX=B['leg'+s].position.x
        const dx=(hipX+.027*s)*Math.cos(yaw)+targetZ*Math.sin(yaw+.06*s)
        const wx=u.x+dx*scale,grade=gradeAt(wx,u.z)
        join=Math.abs(wx-FERRY.ramp.x0)<.523||Math.abs(wx-FERRY.ramp.x1)<.523
        const tangent=grade*Math.sin(yaw+.06*s),cross=grade*Math.cos(yaw+.06*s)
        pitch=-Math.atan(tangent)
        bank=Math.atan(cross*Math.cos(pitch))
        const floor=(gradeHeight(wx,u.z)-base)/scale
        targetY+=floor+.11*(Math.hypot(1,grade)-1)+slope*(.002+.005*m)+m*.034*slope*(1-slope)
      }
      const cant=B.hips.rotation.z
      let hipAngle=0
      for(let pass=0;pass<2;pass++){
        const dy=B.hips.position.y-.014+B['leg'+s].position.x*Math.sin(cant)-targetY
        const load=Math.atan2(shift,Math.max(.3,dy))
        const d=Math.max(.12,Math.min(.789,Math.hypot(dy,targetZ)))
        hipAngle=Math.atan2(-targetZ,dy)-Math.acos(Math.min(1,(.411**2+d*d-.378**2)/(.822*d)))+.029
        const bend=Math.acos(Math.min(1,(d*d-.411**2-.378**2)/(2*.411*.378)))-.069
        pose('leg'+s,hipAngle,.06*s,s*.039-cant-load,1)
        pose('shin'+s,bend,0,0,1)
        pose('foot'+s,-hipAngle-bend+roll+pitch,.07*s*(1-slope),-s*.034+bank+load,1)
        if(!join||pass===1)break
        const heel=bearing(B['foot'+s],ren?1.27:1)
        if(heel>=.001)break
        targetY+=(.002-heel)/this.root.scale.y
      }
      pose('hem'+s,Math.min(.23,hipAngle*.79)+.079*m+.025*Math.sin(t*3+s),.072*rest,s*.025)
      const side=s===-1, item=side&&!npc
      let arm=(ren?.116:.027)+breath*.03+(mio&&side?.22:ren?.516:mio?.491:.59)*m*s*Math.cos(pace-(ren?1.12:mio?.914:.99))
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
      if(!item){
        arm-=talk*.38
        open+=s*talk*.119
        elbow-=talk*(.719+.172*Math.sin(this.speaking*5.27))
      }
      if(dock){
        if(this.toma&&side){
          arm-=.771+.071*breath
          elbow-=1.637+.223*rest
          open-=.533
          yaw+=.128
        }else if(!this.toma&&!side){
          arm-=.347+.034*breath
          elbow-=1.92
          open+=.245
          yaw-=.644
        }else if(this.toma){
          arm-=.262
          elbow-=.337+.148*rest
        }
      }
      if(mio&&side)open-=.117
      arm-=hit*.54
      arm=mix(arm,.182,fall)
      elbow=mix(elbow,-.227,fall)
      open+=s*(.35*hit+.46*fall)
      if(item){
        if(mio)wrist=-arm-elbow-.046-.307*cast+.85*strike+.047*breath+.302*(1-strike)*(1-cast)*(1-fall)
        else wrist=-arm-elbow+.537-.737*strike-1.51*prep-1.04*cast+.047*breath-(ren?.34:.512)*m
      }
      // Keep the carried object above the uphill edge on the crossing.
      // Ease into the hold on the flat approaches, before the first plank.
      if(item&&carry){
        arm=mix(arm,-.228+.117*m*swing,carry)
        elbow=mix(elbow,(mio?-1.723:ren?-1.135:-1.002)-.095*m*swing,carry)
        open=mix(open,mio?-.328:-.276,carry)
        wrist=mix(wrist,-arm-elbow+(mio?.586:ren?-.68:-.577),carry)
      }
      if(item)wrist=mix(wrist,mio?.175:1.189,fall)
      pose('arm'+s,arm,yaw,open)
      pose('elbow'+s,elbow)
      if(!side&&B.fingers){
        // A loose fist in motion. The proximal knuckles uncurl first
        // before a spell, followed by the fingertips and the thumb.
        const gesture=Math.max(cast,.82*talk)*free
        const curl=(m*.734+.289*hit+.244*strike)*(1-gesture)
        pose('hand1',-.134*gesture-.082*cast,.633*gesture+.238*strike,
          -open*.25+.147*gesture-.093*curl)
        pose('fingers',0,0,-.171-.847*curl+.228*gesture+.058*breath)
        pose('tips',0,0,-.237-1.026*curl+.186*gesture-.039*breath)
        pose('thumb',-.344*gesture+.22*curl,.245*gesture,.173*gesture-.372*curl)
      }else if(this.toma&&side&&dock)pose('hand'+s,-.381,-.637,.284+.163*rest)
      else pose('hand'+s,0,0,-open*.25)
      pose('item'+s,wrist,side&&!mio&&!npc?mix(mix(-.85-.934*m+.86*strike,-.268,carry),(ren?-1.515:-1.942),fall):.085*s,
        item?-open*.72+(mio?.162:0):ren?-.18:0)
    }
    if(this.recovery>0&&!npc)settle(k,B,this.recovery)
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
