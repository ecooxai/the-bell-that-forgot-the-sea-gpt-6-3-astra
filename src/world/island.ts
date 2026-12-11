import * as T from 'three/webgpu'
import { cameraPosition, dot, float, floor, fract, length, max, min, positionWorld, screenCoordinate, smoothstep, uniform, vec2 } from 'three/tsl'
import { MAPS } from '../maps'
import type { GameState } from '../types'
import { Horizon } from './horizon'
import { house, stall, mill, rotor } from './architecture'
import { plum, pot, well, reeds, pool, ruin, column, brazier, grass } from './gardens'
import { Landmark } from './objects'
import { terrace } from './ground'
import { Ink, inkMaterial, seeded } from './ink'

/** A precise, camera-relative cutaway leaves the sides and footprint of an
 * obstruction intact. It only opens on the sight line to a living hero.
 * Ordered coverage keeps opaque depth, even when several roofs overlap. */
function cutaway(){
  const mat=inkMaterial()
  const targets=Array.from({length:3},()=>uniform(new T.Vector3()))
  const v=positionWorld.sub(cameraPosition)
  let coverage=float(1).mul(1)
  for(const point of targets){
    const ray=point.sub(cameraPosition)
    const progress=dot(v,ray).div(max(dot(ray,ray),.01))
    const radial=length(v.sub(ray.mul(progress)))
    const visible=max(smoothstep(.82,1.73,radial),smoothstep(.962,1.004,progress))
    coverage=min(coverage,visible)
  }
  const dither=fract(dot(floor(screenCoordinate.xy),vec2(.75487766,.56984029)))
  mat.maskNode=coverage.mul(.91).add(.09).greaterThan(dither)
  return {mat,targets}
}

export class Island {
  root=new T.Group()
  private horizon:Horizon
  private rotor?:T.Mesh
  private props:Landmark[]=[]
  private sight=cutaway()
  constructor(public index:number, private material:T.Material) {
    this.horizon=new Horizon(index,material)
    this.root.add(terrace(index),this.horizon.root)
    const random=seeded(4319+index)
    const a=new Ink()
    MAPS[index].obstacles.forEach((o,j)=>{
      const seed=211+j*71
      const yaw=o.id==='house'?(o.x<0?Math.PI*.5:-Math.PI*.5):o.id==='stall'?(o.x>0?-.46:.26):0
      a.at([o.x,0,o.z],yaw,()=>{
        switch(o.id){
          case 'house':
            house(a,j)
            for(const s of [-1,1])pot(a,s*1.336,1.986,j+s+32)
            break
          case 'stall':
            stall(a,j);pot(a,-1.235,.749,j*21)
            break
          case 'wind': {
            mill(a)
            const b=new Ink()
            rotor(b,2.42)
            this.rotor=b.mesh(this.sight.mat)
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
        }
      })
    })
    if(index===1){
      for(let j=0;j<165;j++){
        const x=random()*27.44-13.72,z=random()*31.1-15.55
        if(Math.abs(x)<3.2||Math.abs(z)<2.17||Math.abs(x)+Math.abs(z)>27)continue
        grass(a,x,0,z,.16+random()*.18,.21+random()*.25,j*331,true)
      }
    }
    this.root.add(a.mesh(this.sight.mat))
    this.props=MAPS[index].props.map(p=>new Landmark(p,p.kind==='gate'||p.kind==='bell'?this.sight.mat:this.material))
    for(const p of this.props)this.root.add(p.root)
  }
  update(state:GameState,dt:number,camera:T.Camera){
    this.horizon.update(camera,state.time)
    if(this.rotor)this.rotor.rotation.z=state.time*.56
    let i=0
    for(const u of state.units)if(u.faction==='party'&&u.hp>0&&i<3&&state.selected.length){
      this.sight.targets[i++].value.set(u.x,1.055,u.z)
    }
    while(i<3)this.sight.targets[i++].value.copy(camera.position)
    for(const p of this.props)p.update(state.time,dt,state.props.find(s=>s.id===p.prop.id)?.active??false)
  }
  dispose() {
    const unique=new Set<T.Material>()
    this.root.traverse(m=>{
      if(m instanceof T.Mesh){
        m.geometry.dispose()
        if(m.material!==this.material)unique.add(m.material)
      }
    })
    for(const m of unique) {
      if(m instanceof T.MeshBasicMaterial)m.map?.dispose()
      m.dispose()
    }
    this.root.removeFromParent()
  }
}
