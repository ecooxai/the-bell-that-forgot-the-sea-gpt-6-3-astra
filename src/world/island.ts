import * as T from 'three/webgpu'
import { cameraPosition, dot, floor, fract, length, max, min, positionWorld, screenCoordinate, smoothstep, uniform, vec2 } from 'three/tsl'
import {ferryDeck,ticketOffice} from './landing'
import {FERRY,floorAt} from '../ferry'
import { MAPS } from '../maps'
import type { GameState } from '../types'
import { Horizon } from './horizon'
import { house, stall, mill, rotor } from './architecture'
import { plum, pot, well, reeds, pool, ruin, column, brazier, grass, dispatchWalk } from './gardens'
import { Landmark } from './objects'
import { postGround, tidepool, mailbox, wreck, lily, paperGliders } from './post'
import { terrace, rim } from './ground'
import { Ink, inkMaterial, seeded } from './ink'

/** A precise, camera-relative cutaway leaves the sides and footprint of an
 * obstruction intact. It only opens on the sight line to a living hero.
 * Ordered coverage keeps opaque depth, even when several roofs overlap. */
function cutaway(){
  const mat=inkMaterial()
  const targets=Array.from({length:3},()=>uniform(new T.Vector3()))
  const v=positionWorld.sub(cameraPosition)
  let coverage=smoothstep(3.68,4.093,length(v))
  for(const point of targets){
    const ray=point.sub(cameraPosition)
    const progress=dot(v,ray).div(max(dot(ray,ray),.01))
    const radial=length(v.sub(ray.mul(progress)))
    const visible=max(smoothstep(1.208,1.479,radial),smoothstep(.962,1.004,progress))
    coverage=min(coverage,visible)
  }
  const dither=fract(dot(floor(screenCoordinate.xy),vec2(.75487766,.56984029)))
  // Even if the actor touches an obstacle, retain its low footprint.
  const localY=positionWorld.y.lessThan(-1.3).select(positionWorld.y.sub(FERRY.y),positionWorld.y)
  const base=smoothstep(-.229,-.068,localY.negate())
  mat.maskNode=max(coverage,base).greaterThan(dither)
  return {mat,targets}
}

export class Island {
  root=new T.Group()
  readonly horizon:Horizon
  private rotor?:T.Mesh
  private props:Landmark[]=[]
  private gliders:T.Mesh[]=[]
  private sight=cutaway()
  private solids:{x:number,z:number,r:number,h:number,meshes:T.Mesh[]}[]=[]
  constructor(public index:number, private material:T.Material) {
    this.horizon=new Horizon(index,material)
    this.root.add(index===3?postGround(MAPS[index],rim):terrace(index),this.horizon.root)
    if(index===0){
      const deck=new Ink(),office=new Ink()
      ferryDeck(deck);ticketOffice(office)
      const m=office.mesh(material)
      this.root.add(deck.mesh(material),m)
      this.solids.push({x:FERRY.landing.x1+2.226,z:22,r:3.671,h:4.054,meshes:[m]})
    }
    if(index===3){
      this.gliders=paperGliders(material)
      this.root.add(...this.gliders)
    }
    const random=seeded(4319+index)
    MAPS[index].obstacles.forEach((o,j)=>{
      const a=new Ink()
      const seed=211+j*71
      const yaw=o.id==='house'?(o.x<0?Math.PI*.5:-Math.PI*.5):o.id==='stall'?(o.x>0?-.46:.26):0
      a.at([o.x,0,o.z],yaw,()=>{
        switch(o.id){
          case 'house':
            house(a,j)
            for(const s of [-1,1])pot(a,s*1.336,1.986,j+s+32)
            break
          case 'stall':
            stall(a,o.x>0?1:0);pot(a,-1.235,.749,j*21)
            break
          case 'wind': {
            mill(a)
            const b=new Ink()
            rotor(b,2.42)
            this.rotor=b.mesh(material)
            this.rotor.position.set(o.x,3.74,o.z+2.016)
            this.root.add(this.rotor)
            break
          }
          case 'plum':plum(a,seed);break
          case 'well':well(a);break
          case 'pool':pool(a,o.r,seed);break
          case 'ruin':ruin(a,o.r,seed);break
          case 'reed':reeds(a,o.r,seed);break
          case 'column':column(a,o.r,j);break
          case 'incense':brazier(a);break
          case 'tidepool':tidepool(a,o.r,seed);break
          case 'postbox':mailbox(a,true);break
          case 'wreck':wreck(a,seed);break
          case 'lily':lily(a,o.r,seed);break
        }
      })
      const m=a.mesh(material)
      m.geometry.computeBoundingBox()
      const box=m.geometry.boundingBox!
      const r=Math.max(box.max.x-o.x,o.x-box.min.x,box.max.z-o.z,o.z-box.min.z)
      const meshes=[m]
      if(o.id==='wind'&&this.rotor)meshes.push(this.rotor)
      this.solids.push({x:o.x,z:o.z,r:r+.45,h:box.max.y,meshes})
      this.root.add(m)
    })
    if(index===1){
      const a=new Ink()
      for(let j=0;j<165;j++){
        const x=random()*27.44-13.72,z=random()*31.1-15.55
        if(Math.abs(x)<3.2||Math.abs(z)<2.17||Math.abs(x)+Math.abs(z)>27)continue
        grass(a,x,0,z,.16+random()*.18,.21+random()*.25,j*331,true)
      }
      this.root.add(a.mesh(material))
      const path=new Ink()
      dispatchWalk(path)
      const colonnade=path.mesh(material)
      this.root.add(colonnade)
      this.solids.push({x:-14.235,z:-9.782,r:6.325,h:3.479,meshes:[colonnade]})
    }
    this.props=MAPS[index].props.map(p=>new Landmark(p,this.material))
    for(const p of this.props){
      this.root.add(p.root)
      const {x,z,kind}=p.prop
      if(kind==='gate'||kind==='bell'||kind==='memory'||kind==='crane'){
        const meshes:T.Mesh[]=[]
        p.root.traverse(m=>{if(m instanceof T.Mesh)meshes.push(m)})
        this.solids.push({x,z,r:kind==='bell'?4.52:kind==='gate'?2.31:1,h:kind==='bell'?8:kind==='gate'&&z<0?4.36:2.44,meshes})
      }
    }
  }
  get bell(){return this.props.find(p=>p.prop.kind==='bell')?.moving}
  update(state:GameState,dt:number,camera:T.Camera){
    this.horizon.update(camera,state.time)
    if(this.rotor)this.rotor.rotation.z=state.time*.56
    this.gliders.forEach((m,j)=>{
      const t=state.time*(.161+.013*j)+j*2.37
      const x=Math.sin(t)*(5.23+j*.629),z=Math.cos(t)*(3.42+j*.81)
      m.position.set(x,2.639+.759*Math.sin(t*2.71)+.225*(j%6),z)
      m.rotation.set(.206*Math.sin(t*2.71),t+Math.PI*.5,-.213+.179*Math.sin(j+t))
    })
    let i=0
    for(const u of state.units)if(u.faction==='party'&&u.hp>0&&i<3&&state.selected.length){
      this.sight.targets[i++].value.set(u.x,1.055+floorAt(this.index,u.x,u.z),u.z)
    }
    const count=i
    while(i<3)this.sight.targets[i++].value.copy(camera.position)
    // Enable fragment cutaways only for objects between camera and party.
    // Spatially separate batches also let Three cull the far side of a map.
    for(const o of this.solids){
      let mask=false
      for(let j=0;j<count&&!mask;j++){
        const p=this.sight.targets[j].value
        const dx=camera.position.x-p.x, dz=camera.position.z-p.z
        const length=Math.max(.001,Math.hypot(dx,dz))
        const x=o.x-p.x,z=o.z-p.z
        const side=(dx*z-dz*x)/length
        const along=(dx*x+dz*z)/length
        if(Math.abs(side)>o.r||along+o.r<0||along-o.r>length)continue
        const entry=Math.max(0,along-Math.sqrt(o.r*o.r-side*side))
        if(entry/length*(camera.position.y-p.y)<o.h+.52)mask=true
      }
      for(const m of o.meshes)m.material=mask?this.sight.mat:this.material
    }
    for(const p of this.props){
      p.update(state.time,dt,state.props.find(s=>s.id===p.prop.id)?.active??false,!!state.story.flags.reunited)
      p.light?.update(state.dialogue?.bearing,!!state.story.flags.harbourLight,!!state.reducedMotion,dt)
    }
  }
  dispose() {
    const unique=new Set<T.Material>()
    this.root.traverse(m=>{
      if(m instanceof T.Mesh){
        m.geometry.dispose()
        if(m.material!==this.material)unique.add(m.material)
      }
    })
    unique.add(this.sight.mat)
    for(const m of unique) {
      if(m instanceof T.MeshBasicMaterial)m.map?.dispose()
      m.dispose()
    }
    this.root.removeFromParent()
  }
}
