import type * as T from 'three/webgpu'
import {Ink, PI, TAU, type P} from './ink'
import {brass, dark, plaster, lacquer, gold} from './architecture'
import type {Skyline} from './drum'

const timber='#745170',iron='#434060',glass='#ffcf8a',light='#ffecd0',roof='#24627c',night='#293951'

/** Each sorting office hangs below the street, open on the canal side.
 * A warm grille and lacquer envelope echo the lost postbox on the floor. */
export function sortingOffice(a:Ink,y:number,terminal:boolean){
  a.at([0,y-4.216,-3.458],PI,()=>{
    a.box(iron,0,.227,0,6.737,.439,2.813)
    a.box(timber,0,.442,0,6.848,.223,2.895)
    a.box(night,0,1.987,-.076,5.79,3.28,2.279)
    a.box(iron,0,3.764,0,6.269,.612,2.446)
    for(let j=-2;j<=2;j++){
      a.box(j%2?glass:light,j*1.107,1.688,1.148,.953,1.311,.069)
      a.box(timber,j*1.107,1.727,1.227,.089,1.467,.122)
      a.box(iron,j*1.107,1.764,1.229,.988,.087,.106)
    }
    for(const s of [-1,1]){
      const x=s*2.97
      a.box(lacquer,x,2.119,1.209,.243,3.792,.234)
      a.box(brass,x,2.376,1.203,.364,.367,.352)
      a.box(iron,x,1.657,0,.159,2.309,2.323)
      a.box(glass,x,1.558,.026,.217,1.181,1.113)
      a.stick(dark,[x*.921,3.596,-.939],[x*1.412,4.413,-.551],.153,.193,6)
      a.stick(lacquer,[x,.133,-.205],[x*.552,-2.112,-2.583],.193,.231,7)
    }
    a.patch(roof,8,3,(u,v)=>[7.021*(u-.5),3.168+.919*(1-v)**2+.29*(2*u-1)**4,1.052+v*1.352],true)
    a.lock(timber,[[-3.537,3.456,2.377,.135],[0,3.152,2.412,.13],[3.542,3.459,2.394,.135]],7)
    a.box(iron,0,.921,1.457,6.827,.153,.273)
    if(terminal){
      // Rotating mail used to pass through this wheel. It has stopped.
      a.ring(iron,0,2.742,2.618,1.607,.201,29)
      a.ring(brass,0,2.742,2.623,1.721,.079,29)
      for(let j=0;j<10;j++)a.at([0,2.742,2.62],0,()=>{
        a.box(timber,0,1.072,0,.137,1.165,.273)
        a.box(brass,0,1.657,0,.215,.289,.538)
      },[1,1,1],0,TAU*j/10)
      a.loft(iron,[[2.328,1.002,.133,0,2.745],[3.21,.978,.131,0,2.747]],9)
      a.box(lacquer,0,2.769,2.901,2.175,1.49,.274)
      a.box(plaster,0,2.769,3.073,1.789,1.117,.234)
      for(const s of [-1,1])a.stick(timber,[0,2.619,3.21],[s*.912,3.271,3.21],.038,.032,5)
      a.orb(lacquer,0,2.629,3.261,.198,.193,.098,8)
    }
  })
}

export type Depot={x:number;z:number;y:number;t:number}

/** Each racing cable and its two anchor towers share culling boundaries.
 * The stopped sorting gondolas explain how mail travelled under the town. */
export function freight(depots:Depot[],clusters:Skyline[],mat:T.Material){
  depots.forEach((d,j)=>{
    const target=depots[(j+1)%depots.length]
    const a=new Ink(),dx=target.x-d.x,dz=target.z-d.z
    const tilt=Math.atan2(-dz,dx)
    const position=(p:number,drop=0):P=>[
      d.x+dx*p,d.y+(target.y-d.y)*p-2.237-(2.483+drop)*Math.sin(PI*p),d.z+dz*p
    ]
    for(const [thickness,drop] of [[.161,0],[.063,1.193]]){
      a.path(drop?brass:night,Array.from({length:14},(_,k)=>[...position(k/13,drop),thickness]),6)
    }
    for(let k=0;k<3;k++){
      const u=.251+k*.247
      a.stick(timber,position(u),position(u,1.19),.071,.072,5)
    }
    if(j%2===1)a.at(position(.495,1.194),tilt,()=>{
      a.ring(brass,0,.014,0,.321,.082,10)
      for(const s of [-1,1])a.stick(iron,[0,-.188,0],[s*.784,-.884,0],.061,.078,6)
      a.box(j%3?lacquer:roof,0,-1.678,0,1.983,1.664,1.413)
      for(const s of [-1,1]){
        a.box(glass,0,-1.371,s*.717,1.618,.659,.053)
        a.box(timber,0,-1.371,s*.748,.114,.831,.064)
        a.box(gold,0,-2.252,s*.713,1.857,.073,.081)
      }
      a.box(iron,0,-.819,0,2.26,.223,1.678)
      a.box(dark,0,-2.547,0,1.827,.167,1.486)
    })
    clusters.push({mesh:a.mesh(mat),x:d.x,z:d.z,x2:target.x,z2:target.z})
  })
}

/** The street is a second horizon above the archive. Leave the light well
 * over the playable garden open and let whole foreground bays drop away. */
export function ceiling(a:Ink,d:Depot,index:number){
  const r=Math.hypot(d.x,d.z)
  const height=18.571
  const radius=20.944+.876*Math.sin(index*1.873)
  const pt=(t:number,y:number,r:number):P=>[Math.sin(t)*r,y,Math.cos(t)*r]
  const bay=(u:number,y:number,r:number)=>pt(d.t+TAU*(u-.5)/14,y,r)
  const broken=index===3||index===10
  // Lamplight leaks down through displaced boards under the town.
  for(let j=0;j<6;j++){
    const u=j/6,v=(j+1)/6
    const gap=j===1||j===4
    const h=height-.155*(j%2)
    const rim=radius+(broken?2.727*Math.sin(j*.917)+1.816:0)
    const end=v-(gap?.018:.002)
    const c=j%2?iron:night
    a.quad(c,bay(u,h,rim),bay(end,h,rim),bay(end,h,50),bay(u,h,50),true)
    a.quad('#6d5770',bay(u,h,rim),bay(end,h,rim),bay(end,h+1.373,rim),bay(u,h+1.373,rim),true)
    a.quad('#574663',bay(u,h+1.373,rim),bay(end,h+1.373,rim),bay(end,h+1.373,50),bay(u,h+1.373,50),true)
    if(gap)a.quad('#ffc383',bay(end,h+.179,rim+.23),bay(v,h+.184,rim+.23),bay(v,h+.184,47),bay(end,h+.179,47),true)
    a.stick(timber,bay(u,h-.151,rim+.05),bay(v,h-.151,rim+.05),.374,.384,6)
    if(j===0||j===3)a.stick(dark,bay(u,h-.315,rim-.743),bay(u,h-.301,45),.332,.352,6)
  }
  a.at([d.x,d.y+.784,d.z],d.t,()=>{
    const h=height-d.y-.784
    a.loft(night,[[0,2.834],[1.082,2.453],[h-.932,1.889],[h,3.661]],8)
    a.loft(timber,[[.582,2.699],[.876,2.692]],8)
    for(const s of [-1,1]){
      a.stick(timber,[1.136*s,.612,-1.429],[s*4.238,h-.216,radius-r+.427],.291,.438,7)
      a.stick('#916378',[1.095*s,.194,.659],[s*5.789,h-.228,3.01],.274,.343,6)
    }
    a.box(iron,0,h-.409,radius-r+.271,8.952,.953,1.056)
    a.box('#d79d66',0,h-.759,radius-r-.226,8.746,.139,.204)
  })
}
