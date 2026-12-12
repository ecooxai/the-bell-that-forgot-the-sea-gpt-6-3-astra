import {Ink,PI,TAU,type P,seeded} from './ink'
import {brass} from './architecture'

const chalk='#d9d9b3',bone='#f4e5bf',basalt='#528083',jade='#438f8a',
  shadow='#447083',aqua='#53cccb',glint='#93eddf',foam='#defff0',moss='#7eb66b'

/** Cut mouths in the canal's outer bank. The same polar coordinates drive
 * the meadow's edge, liquid ribbons and moving spray in the Effects batch. */
const outlets=[
  [-9.01,16.52,3.274],
  [14.52,-3.96,2.499],
  [-14.52,-4.489,1.889]
]
export const cascades=outlets.map(([x,z,w])=>{
  const yaw=Math.atan2(x,z)
  return {x,z,w,yaw,dx:Math.sin(yaw),dz:Math.cos(yaw)}
})
export function breach(x:number,z:number){
  let t=0
  for(const l of cascades){
    if(x*l.dx+z*l.dz<0)continue
    const side=Math.abs(x*l.dz-z*l.dx)
    t=Math.max(t,Math.min(1,1-(side-l.w*.52-.48)/2.121))
  }
  return t*t*(3-2*t)
}
export function riverbed(a:Ink){
  const random=seeded(5919)
  for(const l of cascades)a.at([l.x,0,l.z],l.yaw,()=>{
    const half=l.w*.5
    const bed:[number,number][]=[[.392,-.056],[1.56,-.067],[2.516,-.104],[2.792,-.216],[3.013,-.519],[3.31,-1.503],[3.81,-4.871],[4.06,-6.786]]
    // The outfall overhangs its stone sluice. Width narrows as the water
    // accelerates, with three tones following individual stream lines.
    a.box(basalt,0,-.589,1.881,2*half+.219,.728,1.984)
    a.box(chalk,0,-.272,1.551,2*half+.484,.238,2.163)
    const ribbon=(j:number,x:number,dz=0):P=>{
      const [z,y]=bed[j]
      return [x*(1-.122*Math.max(0,j-4)/3),y+dz*.31,z+dz]
    }
    for(let j=0;j<bed.length-1;j++){
      a.quad(j===2?glint:aqua,ribbon(j,-half),ribbon(j,half),ribbon(j+1,half),ribbon(j+1,-half),true)
      for(const [x,w,c] of [[-.94,.108,glint],[-.743,.179,'#38afbb'],[-.307,.048,glint],[.229,.136,glint],[.77,.233,'#3bb6bf'],[.938,.086,foam]] as const){
        const u=half*(x-w*.5),v=half*(x+w*.5)
        a.quad(c,ribbon(j,u,.016),ribbon(j,v,.016),ribbon(j+1,v,.016),ribbon(j+1,u,.016),true)
      }
    }
    for(const s of [-1,1]){
      const sx=(half+.211)*s
      a.box(jade,sx,-.247,1.861,.406,.423,1.896)
      a.box(bone,sx,.039,1.864,.446,.185,1.879)
      a.box(brass,sx,.046,2.637,.453,.264,.134)
      a.loft(basalt,[[-4.316,.328,.334,sx,1.61],[-1.132,.561,.797,sx,2.32],[-.156,.491,.437,sx,2.359]],7)
      for(let j=0;j<4;j++){
        const ox=s*(half+.741+random()*1.14),oz=2.382+random()*1.817
        const top=.26+random()*.727
        a.loft(j%2?basalt:shadow,[[-4.51,.139,.418,ox,oz-.842],[-1.338,.837,.843,ox,oz],[top-.189,.511,.702,ox,oz]],7)
        a.loft(moss,[[top-.237,.562,.72,ox,oz],[top+.055,.493,.567,ox,oz]],7)
        if(j%2===0)a.lock('#5c9c63',[[ox,top+.084,oz,.127],[ox,top-.182,oz+.697,.14],
          [ox+.144,top-1.012,oz+.824,.139],[ox+.099,top-1.831,oz+.771,.013]],5)
      }
    }
    for(let j=0;j<10;j++){
      const x=half*Math.sin(j*2.981),z=4.173+.474*Math.cos(j*.89)
      a.orb(j%3?glint:foam,x,-6.628,z,.373+.447*random(),.083+.262*random(),.486,7)
    }
    for(let k=0;k<2;k++)a.at([0,-6.677,4.331],0,()=>{
      a.ring(foam,0,0,0,1.249+k*.57,.027,23,PI/2,-1.54,3.089)
    },[1.207,1,.733])
  })
}

/** Four vaulted races feed the five surviving weirs. Alternating heights
 * make the collector descend in steps from the centre to the salt rings. */
export function race(a:Ink){
  const random=seeded(815)
  for(let k=-2;k<2;k++){
    const left=k*6.92
    const h0=11.8-Math.abs(k)*2.32,h1=11.8-Math.abs(k+1)*2.32
    const archY=Math.min(h0,h1)-3.667
    const top=(u:number)=>h0+(h1-h0)*u
    const underside=(u:number)=>archY+2.729*Math.sqrt(Math.max(0,1-(u*2-1)**2))
    const at=(u:number,y:number,d:number):P=>[left+6.92*u,y,-34+d]
    a.patch(basalt,16,1,(u,v)=>at(u,underside(u),v*1.978-.989),true)
    for(const s of [-1,1]){
      a.patch(k%2?chalk:'#c7cfad',16,1,(u,v)=>at(u,underside(u)*(1-v)+v*(top(u)-.312),s*.988),true)
      const q:number[]=[.032,.987]
      for(let j=0;j<12;j++){
        const u=q[0]+j*(q[1]-q[0])/12,v=q[0]+(j+1)*(q[1]-q[0])/12
        a.stick(j%2?jade:basalt,at(u,underside(u),s),at(v,underside(v),s),.163,.166,6)
      }
      a.stick(jade,at(0,h0-.412,s),at(1,h1-.412,s),.192,.192,6)
      a.stick(bone,at(0,h0-.129,s),at(1,h1-.129,s),.114,.114,6)
    }
    a.quad(aqua,at(0,h0-.106,-1),at(0,h0-.106,1),at(1,h1-.106,1),at(1,h1-.106,-1),true)
    const u=k%2?.281:.716
    const h=top(u)
    a.at(at(u,h,.981),0,()=>{
      for(let j=-2;j<=2;j++){
        const x=j*.449,y=-.345+random()*.559
        a.orb(moss,x,y,0,.751,.491,.433,6)
        if(j%2===0) a.lock('#4a907b',[[x,y,.197,.121],[x-.221,y-.798,.319,.17],[x+.026,y-1.486-random(),.318,.031]],6)
      }
    })
  }
  // At the high point a brass sun dial marks the old water clock.
  a.at([0,11.81,-34],0,()=>{
    a.loft(jade,[[0,1.415],[.426,1.32],[.792,.623]],8)
    a.loft(brass,[[.316,1.408],[.42,1.364]],8)
    a.ring(bone,0,2.436,0,1.692,.298,28)
    a.ring(brass,0,2.436,.194,1.597,.107,28)
    a.ring(brass,0,2.436,.197,1.251,.073,28)
    for(let j=0;j<8;j++){
      const t=j*TAU/8
      a.orb(glint,1.69*Math.cos(t),2.436+1.69*Math.sin(t),.269,.129,.129,.094,7)
    }
    a.lock(brass,[[0,1.103,.049,.113],[0,2.483,.117,.154],[0,4.846,.062,.022]],6)
  })
}
