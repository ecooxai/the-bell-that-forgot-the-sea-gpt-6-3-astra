import type * as T from 'three/webgpu'
import {Ink,PI,TAU,type P} from './ink'
import {bell,brass,gold} from './architecture'

/** A bell inside a bell. The sanctuary rests on the sound bow of the old
 * city bell. Warm rings and cut marks repeat the small bronze above. */
export const lowSea=-11.461
export function soundingChamber(a:Ink){
  const colour='#34536e',deep='#343245',copper='#bd6552',lip='#f8b25a'
  a.loft(colour,[[-8.613,16.733],[-7.972,15.918],[-6.463,14.753],[-4.488,14.676],[-3.593,15.981]],72,0,false,.289)
  a.loft(deep,[[-9.197,16.267],[-8.678,16.683]],72)
  a.loft(copper,[[-9.157,17.41],[-8.766,17.62],[-8.48,16.889],[-8.073,16.115]],72)
  a.loft(lip,[[-8.855,17.714],[-8.682,17.591]],72)
  a.loft('#e4825b',[[-7.119,15.304],[-7.016,15.211]],72)
  a.loft(copper,[[-4.318,15.371],[-3.897,15.723],[-3.69,15.945]],72)
  a.loft(lip,[[-4.121,15.69],[-3.976,15.781]],72)
  for(let j=0;j<18;j++){
    const yaw=(j+.5)*TAU/18
    a.at([0,0,0],yaw,()=>{
      a.lock(copper,[[0,-8.384,16.367,.243],[0,-6.483,14.792,.181],[0,-4.312,14.822,.227],[0,-3.914,15.493,.275]],7)
      a.lock(lip,[[0,-8.629,17.141,.063],[0,-6.66,15.132,.033],[0,-4.272,15.125,.074]],5)
    })
    a.at([0,0,0],j*TAU/18,()=>{
      a.ring(brass,0,-5.627,14.717,.838,.091,19)
      a.ring(copper,0,-5.627,14.794,.674,.043,17)
      a.orb('#69ece0',0,-5.64,14.792,.221,.459,.158,8)
      a.orb(gold,0,-5.591,14.907,.069,.228,.055,7)
      a.loft(copper,[[-9.473,.21,.252,0,16.883],[-9.087,.471,.41,0,16.89]],7)
    })
  }
  a.loft(deep,[[-10.147,1.096],[-9.171,1.081]],15)
  a.orb(copper,0,-10.149,0,1.87,1.09,1.87,14)
}

export interface Skyline {
  mesh:T.Mesh
  x:number;z:number
  x2?:number;z2?:number
}

/** The outer bells and their two-ended cords are separate clusters so
 * neither severed cords nor half-columns float over the court in orbit. */
export function chimes(clusters:Skyline[],mat:T.Material){
  const point=(j:number)=>{
    const t=j*TAU/10
    return {x:Math.sin(t)*27,z:Math.cos(t)*27,h:7+6*Math.cos(t)**2,t}
  }
  for(let j=0;j<10;j++){
    const {x,z,h,t}=point(j)
    const next=point(j+1)
    const tower=new Ink()
    tower.at([x,0,z],t,()=>{
      tower.loft('#443b57',[[lowSea-.56,2.55],[-8.731,1.644],[h-2,1.423],[h,1.72]],10,0,true,.19)
      tower.loft('#6a4b63',[[-10.36,2.109],[-8.417,2.328],[-7.412,1.679]],10)
      for(const y of [-8.768,.862,h-1.217]){
        const r=y<0?2.371:1.734
        tower.loft(brass,[[y,r],[y+.227,r+.083],[y+.351,r-.066]],10)
      }
      tower.loft('#5c435e',[[h-.873,1.61],[h-.377,2.157],[h-.219,2.102]],10)
      bell(tower,0,h+1.089,0,1.32)
      for(const s of [-1,1]){
        tower.stick('#a95a4b',[s*1.246,h-.223,-.962],[s*1.317,h+2.468,-.817],.149,.173,7)
      }
      tower.stick('#8e4350',[-1.933,h+2.375,-.827],[1.933,h+2.375,-.827],.153,.168,7)
      tower.stick(brass,[0,h+2.385,-.849],[0,h+2.363,.087],.082,.083,6)
    })
    clusters.push({mesh:tower.mesh(mat),x,z})
    const span=new Ink()
    const p=(u:number):P=>[x+(next.x-x)*u,h+(next.h-h)*u-3.14*Math.sin(PI*u),z+(next.z-z)*u]
    span.path('#3c364c',Array.from({length:18},(_,k)=>[...p(k/17),.112]),6)
    for(const k of [4,8,12]){
      const [x,y,z]=p(k/16)
      span.at([x,y,z],t+PI/10,()=>{
        span.ring(brass,0,-.171,0,.281,.061,12)
        span.lock(k===8?'#e95f4a':'#fbd28d',[[0,-.437,0,.107,.03],[0,-.758,0,.137,.027],[.141,-1.31,.154,.026]],5)
      })
    }
    clusters.push({mesh:span.mesh(mat),x,z,x2:next.x,z2:next.z})
  }
}
