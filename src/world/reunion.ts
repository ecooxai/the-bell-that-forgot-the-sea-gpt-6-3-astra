import * as T from 'three/webgpu'
import type {GameState,Unit} from '../types'
import {Actor} from './actors'
import {Ink,PI,TAU} from './ink'
import {brass,plaster,timber,slate,lantern,gold} from './architecture'

const rope='#f0b765',hull='#5b3942',plank='#b5754d',aqua='#4ed9d7'

function bucket(a:Ink){
  a.loft('#a7613e',[[0,.144],[.253,.188],[.28,.192]],12)
  for(const y of [.043,.221])a.loft(slate,[[y,.159+.144*y],[y+.031,.161+.148*y]],12)
  a.loft(hull,[[.271,.181],[.282,.17]],12)
  a.loft('#5cc0c1',[[.28,.159],[.284,.162]],12)
  a.ring(gold,0,.26,0,.194,.013,16,0,-PI/2,PI)
  a.stick(timber,[-.075,.452,0],[.076,.452,0],.021,.022,8)
  a.box(plaster,0,.171,.186,.12,.022,.025)
  a.box(plaster,0,.115,.185,.022,.11,.031)
}
function knot(a:Ink,x:number,z:number,h:number){
  a.stick(timber,[x,-1.046,z],[x,h,z],.122,.116,8)
  a.stick(brass,[x,h-.029,z],[x,h+.031,z],.133,.132,8)
  for(let j=0;j<3;j++)a.ring(rope,x,h-.186+j*.053,z,.129,.031,16,PI/2,PI)
}
function pier(a:Ink){
  for(let j=0;j<17;j++){
    const z=-3.267+j*.419
    a.box(j%3?plank:'#c38857',-2.247,-.123,z,4.33,.246,.407)
    a.box('#d4965a',-2.25,-.002,z+.176,4.313,.012,.034)
    for(const x of [-.307,-2.404]){
      a.orb(hull,x,.002,z,.021,.007,.021,6)
    }
  }
  a.box(hull,-.121,-.157,0,.128,.454,7.179)
  a.box(rope,-.117,.02,0,.136,.059,7.181)
  knot(a,-.214,.884,.691)
  knot(a,-.232,-1.486,.526)
  a.at([-.719,.009,.851],.124,()=>bucket(a))
  for(let j=0;j<4;j++)a.ring(rope,-1.427,.049+.054*j,-.51,.309,.034,19,PI/2)
  a.lock(rope,[[-1.227,.211,-.761,.029],[-1.151,.046,-.377,.031],[-1.433,.042,.15,.03],[-1.258,.039,.434,.028]],6)
  a.stick(timber,[-1.642,0,-1.124],[-1.642,2.916,-1.124],.071,.058,8)
  a.stick(timber,[-1.861,2.688,-1.124],[-.837,2.688,-1.124],.049,.048,8)
  a.stick(slate,[-1.198,2.678,-1.113],[-1.198,2.341,-1.113],.014,.015,5)
  lantern(a,-1.198,2.174,-1.113,.166,true)
  a.at([-3.01,.011,-.989],-.216,()=>{
    a.box(timber,0,.476,0,1.736,.946,1.058)
    for(const h of [.172,.823])a.box(plank,0,h,.003,1.806,.141,1.104)
    a.box('#dbad6a',0,1.18,0,1.014,.419,.893)
    a.box('#9b473b',0,1.196,0,.117,.424,.917)
  })
}
function ferry(a:Ink){
  a.loft(hull,[[-.781,.293,.943],[-.444,.644,1.878],[-.183,.718,2.076],[-.111,.683,2.132]],12)
  a.loft(brass,[[-.227,.723,2.086],[-.189,.737,2.107]],12)
  a.loft('#b37246',[[-.118,.681,2.051],[-.094,.678,2.094]],12)
  for(const s of [-1,1]){
    a.lock(timber,[[0,-.116,-2.007,.081],[s*.584,-.044,-1.254,.067],
      [s*.724,-.091,-.089,.072],[s*.598,.006,1.317,.069],[0,.064,2.042,.052]],6)
    a.box(plank,0,-.078,s*.907,1.196,.058,.281)
    a.stick(brass,[s*.588,-.037,.943],[s*.588,.181,.943],.049,.05,7)
    a.loft('#207489',[[-.458,.642,1.864],[-.32,.699,2.029]],12)
  }
  a.stick('#854b3c',[.471,-.075,-.846],[.638,1.978,-.844],.046,.032,7)
  a.stick(timber,[.399,1.923,-.844],[1.007,1.923,-.844],.034,.032,7)
  a.stick(slate,[.913,1.908,-.843],[.913,1.71,-.843],.013,.012,6)
  lantern(a,.912,1.491,-.844,.166,false)
  a.lock('#df4b42',[[.628,1.928,-.829,.071,.082],[.993,2.017,-.863,.092,.091],[1.437,1.929,-.92,.008]],6)
  a.at([.398,.067,.289],-.168,()=>{
    a.stick(timber,[0,0,-1.301],[0,0,.68],.037,.032,7)
    a.lock('#26778c',[[0,0,.662,.032,.028],[0,0,.938,.13,.039],[0,0,1.421,.092,.037]],6)
  })
}

/** A short reverse shot at sea level. These stand-ins never alter unit state.
 * A wet trail and the bucket persist beside Ume's house after the last note. */
export class Reunion {
  root=new T.Group()
  private family=new T.Group()
  private raft:T.Mesh
  private rope:T.Mesh
  private lead:T.Mesh
  private coil:T.Mesh
  private hand=new T.Vector3()
  private rings:T.Mesh[]=[]
  private dock:T.Mesh
  private landing:T.Mesh
  private ume:Actor
  private toma:Actor
  private elapsed=0
  private ashore=false
  private source:Unit
  constructor(material:T.Material,shadow:T.Material,u:Unit){
    this.source=u
    this.ume=new Actor('ferry',material,shadow)
    this.toma=new Actor('ferry',material,shadow,false,false,true)
    this.family.position.set(0,-6.132,34)
    this.family.rotation.y=PI
    const wharf=new Ink(),skiff=new Ink(),line=new Ink(),trail=new Ink()
    pier(wharf);ferry(skiff)
    line.lock(rope,[[0,0,0,.026],[0,-.143,.31,.022],[0,-.156,.641,.022],[0,0,1,.025]],6)
    this.rope=line.mesh(material)
    this.rope.position.set(-.21,.546,.881)
    this.lead=this.rope.clone()
    const tail=new Ink()
    for(let j=0;j<3;j++)tail.ring(rope,.011*j,-.119-j*.024,j*.021,.117+.027*j,.019,18)
    tail.lock(rope,[[.028,0,.032,.019],[.124,-.174,.064,.02],[.089,-.38,.036,.012]],6)
    this.coil=tail.mesh(material)
    this.family.add(this.lead,this.coil)
    this.dock=wharf.mesh(material);this.raft=skiff.mesh(material)
    this.family.add(this.dock,this.raft,this.rope,this.ume.root)
    for(let j=0;j<3;j++){
      const r=new Ink()
      r.ring(j%2?aqua:'#9ff4de',0,0,0,1,.009,44,PI/2,.482*j,TAU*.795)
      const m=r.mesh(material)
      this.rings.push(m);this.family.add(m)
    }
    trail.at([-9.231,.013,.952],.219,()=>bucket(trail))
    for(let j=0;j<6;j++){
      const x=-8.912+.282*j,z=1.612+.14*Math.cos(PI*j)+.412*j
      trail.at([x,.01,z],.37,()=>{
        trail.orb('#836564',0,.001,0,.068,.004,.132,8)
        trail.orb('#baafa0',-.032,.006,.053,.016,.003,.043,6)
      })
    }
    this.landing=trail.mesh(material)
    this.root.add(this.landing,this.family)
    this.family.add(this.toma.root)
  }
  update(s:GameState,dt:number,camera:T.Camera){
    const stage=s.dialogue?.key==='returnBrother'&&camera.position.y< -2
    this.elapsed=stage?this.elapsed+Math.min(.1,dt):0
    this.family.visible=stage
    this.landing.visible=!stage
    if(this.ashore===stage){
      this.ashore=!stage
      ;(stage?this.family:this.root).add(this.toma.root)
    }
    const t=s.reducedMotion?3.72:this.elapsed
    const approach=1-T.MathUtils.smoothstep(t,0,1.779)
    const bow=.047*Math.sin(t*2.321)
    const x=.926+1.157*approach
    const z=-.111-.483*approach
    const sibling={...this.source,id:'toma',name:'Toma’s voice',x:stage?x:-9.343,z:stage?z:1.974,
      yaw:stage?-.969:1.512,anim:'idle' as const,animTime:t}
    if(!stage){
      const cameraDistance=camera.position.distanceTo(this.toma.root.position)
      this.toma.root.visible=cameraDistance>1.231
      this.toma.setDistance(cameraDistance)
      this.toma.update(sibling,{...s,dialogue:null},dt)
      return false
    }
    this.toma.root.visible=true
    this.toma.setDistance(7)
    const sister={...this.source,x:-.819,z:-.166,yaw:1.012,anim:'idle' as const,animTime:t}
    const face={...s,units:[sister,sibling],time:t,paused:false}
    this.ume.update(sister,face,dt)
    this.toma.update(sibling,face,dt)
    this.toma.root.position.y=-.094+bow
    this.raft.position.set(x,bow,z)
    this.raft.rotation.z=.031*Math.sin(1.682*t)
    const dx=x-.588-this.rope.position.x,dz=z+.943-this.rope.position.z,dy=.141+bow-this.rope.position.y
    this.rope.rotation.set(-Math.atan2(dy,Math.hypot(dx,dz)),Math.atan2(dx,dz),0,'YXZ')
    this.rope.scale.z=Math.hypot(dx,dy,dz)
    this.toma.grip(this.family,this.hand)
    this.coil.position.copy(this.hand)
    this.coil.rotation.z=.066*Math.sin(2.73*t)
    this.lead.position.set(x-.588,.141+bow,z+.943)
    const line=this.hand.sub(this.lead.position)
    this.lead.rotation.set(-Math.atan2(line.y,Math.hypot(line.x,line.z)),Math.atan2(line.x,line.z),0,'YXZ')
    this.lead.scale.z=line.length()
    this.rings.forEach((m,j)=>{
      const p=(j/3+t*.234)%1
      m.position.set(x,-.556+j*.004,z)
      m.scale.set(.817+.519*p,.84,2.011+.743*p)
      m.rotation.y=.05*Math.sin(t+.917*j)
    })
    return true
  }
  dispose(){
    this.ume.dispose();this.toma.dispose()
    for(const m of [this.dock,this.raft,this.rope,this.coil,this.landing,...this.rings])m.geometry.dispose()
    this.root.removeFromParent()
  }
}
