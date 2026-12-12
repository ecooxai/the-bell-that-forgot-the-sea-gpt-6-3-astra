import * as T from 'three/webgpu'
import {Ink, type P, PI, TAU, seeded} from './ink'
import {lantern, plaster, slate, lacquer, timber, brass, gold, porcelain, bell} from './architecture'
import {grass} from './gardens'
import {soundingChamber} from './drum'
import {breach,riverbed} from './spillways'
import {ferrySteps} from './ferrySteps'
import {rim} from './ground'

/** Distant trees are asymmetrical, with the upwind side flattened by the sea. */
export function pine(a:Ink,x:number,y:number,z:number,h:number,seed:number,cool=false){
  const random=seeded(seed)
  const tone=cool?['#256079','#31877f','#4f9d90']:['#285973','#377b78','#5da097']
  a.at([x,y,z],random()*TAU,()=>{
    a.stick('#574752',[0,-.084,0],[.041,.781,.005],.041,.022,5)
    for(let k=0;k<3;k++){
      const height=.186+k*.246, w=.254-.046*k, lean=(.042+k*.027)*(seed%2?1:-1)
      a.loft(tone[k],[[height,w*.781,w*.694,lean],[height+.085,w,w*.845,lean],
        [height+.293,w*.462,w*.526,lean+.017],[height+.371,.011,.022,lean+.048]],6)
    }
  },[h,h,h])
}

function grove(a:Ink,x:number,y:number,z:number,h:number,seed:number){
  const random=seeded(seed)
  a.at([x,y,z],random()*TAU,()=>{
    a.lock('#65525a',[[0,-.081,0,.064],[.047,.264,.008,.042],[.011,.661,.018,.023]],5)
    for(let j=0;j<5;j++){
      const t=j*TAU/5,w=.16+.146*random()
      const x=.188*Math.sin(t),z=.183*Math.cos(t),y=.541+j*.065
      a.stick('#58434b',[.037,.327,.006],[x,y,z],.021,.009,5)
      a.orb(j%2?'#76a66e':'#95c787',x,y,z,w,w*.698,w,7,0,4,.116)
    }
  },[h,h,h])
}

function arch(a:Ink,x:number,y:number,z:number,yaw:number,r:number){
  a.at([x,y,z],yaw,()=>{
    for(const s of [-1,1]) {
      a.loft('#a6ae93',[[0,.566,.576,s*1.557],[.575,.522,.494,s*1.557],[.694,.444,.451,s*1.557]],7)
      a.loft('#e7dfc7',[[.538,.376,.39,s*1.557],[2.386,.304,.311,s*1.557],[2.559,.419,.399,s*1.557]],9)
      a.loft('#589291',[[2.1,.338,.341,s*1.557],[2.291,.354,.349,s*1.557]],8)
      a.loft(brass,[[2.215,.371,.366,s*1.557],[2.297,.362,.365,s*1.557]],8)
    }
    a.ring('#e5dfc5',0,2.523,0,1.577,.323,23,0,-PI/2,PI)
    a.ring('#597f82',0,2.523,.198,1.562,.084,26,0,-PI/2,PI)
    a.ring(brass,0,2.523,.221,1.534,.043,28,0,-PI/2,PI)
    a.orb('#50a7a3',0,4.061,.241,.194,.266,.137,8)
    for(let j=0;j<5;j++){
      const t=.33+.25*j
      const x=1.57*Math.sin(t),y=2.516+1.573*Math.cos(t)
      a.orb('#7ba963',x,y+.194,0,.324,.238,.326,7)
      a.lock('#509261',[[x,y+.209,.15,.053],[x-.198,y-.027,.381,.058],[x-.182,y-1.241+j*.11,.345,.013]],5)
    }
  },[r,r,r])
}

function garden(a:Ink){
  const random=seeded(8873)
  type Lip={sx:number,sz:number;dx:number;dz:number;h:number;r:number}
  const knots:Lip[]=[]
  // A lower canal marks the limit of the navigable meadow. Beyond it are
  // uneven terraces of basalt with ferns, groves and the remains of aqueducts.
  for(let s=0;s<rim.length;s++) {
    const A=rim[s],B=rim[(s+1)%rim.length]
    const n=Math.ceil(Math.hypot(A[0]-B[0],A[1]-B[1])/.999)
    for(let j=0;j<n;j++){
      const u=j/n,x=A[0]+(B[0]-A[0])*u,z=A[1]+(B[1]-A[1])*u,t=Math.atan2(x,z)
      const w=Math.sin(3*t+.178)*1.54+Math.cos(5*t-.873)*1.19+Math.sin(t*11)*.683
      const exit=Math.max(0,1-Math.abs(x)*.431)
      const h=.362+.379*w+random()*.618-.61*exit
      const r=4.95+1.24*w+random()*1.352-2*exit
      const gap=breach(x,z)
      knots.push({sx:x,sz:z,dx:Math.sin(t),dz:Math.cos(t),
        h:h*(1-gap)-.642*gap,r:Math.max(1.51,r)*(1-gap)+2.171*gap})
    }
  }
  const pos=(k:Lip,d:number,h:number):P=>[k.sx+k.dx*d,h,k.sz+k.dz*d]
  knots.forEach((l,j)=>{
    const r=knots[(j+1)%knots.length]
    const zone=1.222+.447*l.h
    const zone2=1.222+.447*r.h
    a.quad('#48adab',pos(l,-.821,-.067),pos(r,-.821,-.067),pos(r,zone2,-.087),pos(l,zone,-.087),true)
    if(j%3!==0)a.stick('#92e5d8',pos(l,.176,-.044),pos(r,.195,-.044),.016,.024,4)
    a.quad('#607f7b',pos(l,zone,-.177),pos(r,zone2,-.177),pos(r,zone2,r.h*.516),pos(l,zone,l.h*.516),true)
    a.quad('#76af7a',pos(l,zone,l.h*.516),pos(r,zone2,r.h*.516),pos(r,r.r*.714,r.h),pos(l,l.r*.714,l.h),true)
    a.quad('#87b674',pos(l,l.r*.714,l.h),pos(r,r.r*.714,r.h),pos(r,r.r,r.h-.142),pos(l,l.r,l.h-.142),true)
    a.quad('#537f80',pos(l,l.r,l.h-.142),pos(r,r.r,r.h-.142),pos(r,r.r*.892,-2.512),pos(l,l.r*.892,-2.512),true)
    a.quad('#497183',pos(l,l.r*.892,-2.512),pos(r,r.r*.892,-2.512),pos(r,1.437,-5.573),pos(l,1.437,-5.573),true)
    const [x,y,z]=pos(l,l.r*.715,l.h-.125)
    if(breach(l.sx,l.sz)>.623)return
    if(j%3===0) {
      const outer=pos(l,l.r,l.h-.187)
      a.orb('#658477',outer[0],outer[1]-.433,outer[2],1.039,.817,1.139,7)
      a.orb('#699c69',outer[0],outer[1]+.128,outer[2],.784,.498,.74,7)
    }
    const byArch=Math.hypot(x+18.1,z+8.641)<3.42||Math.hypot(x-18.04,z-6.664)<3.21||Math.hypot(x+6.714,z+19.898)<3.49
    if(l.h>.326&&l.r>3.091&&!byArch){
      if(j%7===3)pine(a,x,y,z,2.03+random()*2.844,j*193,true)
      else if(j%5===0)grove(a,x,y,z,1.734+random()*2.64,j*393)
      if(j%2===0){
        const [ix,iy,iz]=pos(l,zone+.089,l.h*.41)
        a.orb('#77ac64',ix,iy,iz,.644,.446,.658,7)
        grass(a,ix,iy,iz,.582,.831,j*77,true)
      }
    }else if(j%2===0){
      const [xx,_,zz]=pos(l,.755,-.1)
      a.orb('#5c9f8f',xx,-.138,zz,.673,.293,.633,6)
      grass(a,xx,.05,zz,.284,.449,j*611,true)
    }
  })
  riverbed(a)
  arch(a,-18.1,.01,-8.641,1.647,1.344)
  arch(a,18.04,.07,6.664,-1.472,1.076)
  arch(a,-6.714,.207,-19.898,-.307,1.363)
}

function crate(a:Ink,x:number,y:number,z:number,w:number){
  a.at([x,y,z],.095*x,()=>{
    a.box('#b27150',0,.503,0,1,1,1)
    for(const s of [-1,1]){
      for(const t of [-1,1])a.box('#7d483f',s*.464,.5,t*.474,.091,1.019,.077)
      for(const h of [.076,.939]){
        a.box('#e2a467',0,h,s*.499,1.025,.12,.043)
        a.box('#e2a467',s*.494,h,0,.055,.114,1.002)
      }
      a.stick('#d09159',[-.436,.14,s*.513],[.436,.864,s*.514],.051,.051,5)
    }
  },[w,w,w])
}

function dock(a:Ink,x:number,z:number,yaw:number,len:number,wide:number,broken=false){
  a.at([x,0,z],yaw,()=>{
    for(let j=0;j<len;j++) {
      const h=broken?-.092-.037*Math.sin(j*1.33):-.3-.123*Math.min(4,j)
      a.box(j%2?'#ad7154':'#bc835a',broken?.11*Math.sin(j):0,h,j*.493,wide-.091*Math.cos(j),.211,.465)
      if(j%4===0||j===len-1)for(const s of [-1,1]){
        a.stick('#533e43',[s*(wide*.5-.078),-7.412,j*.493],[s*(wide*.5-.078),h+.653,j*.493],.119,.113,7)
        a.stick(brass,[s*(wide*.5-.078),h+.478,j*.493],[s*(wide*.5-.078),h+.573,j*.493],.147,.148,7)
      }
    }
    if(!broken){
      crate(a,-.282,-.68,len*.32,.738)
      crate(a,.387,-.68,len*.406,.558)
      crate(a,-.269,.042,len*.318,.437)
    }
  })
}
function garland(a:Ink,p:P,q:P,seed:number){
  const pt=(u:number):P=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u-1.018*Math.sin(PI*u),p[2]+(q[2]-p[2])*u]
  const count=Math.ceil(Math.hypot(p[0]-q[0],p[2]-q[2])/.66)
  for(let j=0;j<count;j++){
    const l=pt(j/count),r=pt((j+1)/count),m=pt((j+.5)/count)
    a.stick(timber,l,r,.018,.018,5)
    if(j%4===0)lantern(a,m[0],m[1]-.299,m[2],.162,j%8===0)
    else {
      const c=[plaster,'#f06440','#4cabb8','#66b5a9'][j%4]
      a.quad(c,l,r,[m[0]-.031,m[1]-.543,m[2]+.081],[m[0]-.031,m[1]-.543,m[2]+.081],true)
    }
  }
}

function wharf(a:Ink){
  ferrySteps(a)
  dock(a,-14.53,8.12,-PI*.5,15,2.83)
  dock(a,14.55,3.166,PI*.5,14,2.44)
  dock(a,14.55,-6.727,PI*.5,8,3.45)
  dock(a,6.47,-16.533,PI,13,2.37)
  dock(a,-5.214,16.554,0,10,4.19)
  dock(a,10.542,16.554,0,7,2.14)
  for(const s of [-1,1]){
    const x=16.29*s,z=6.22*s
    a.stick(slate,[x,-7.234,z],[x,5.471,z],.092,.081,8)
    a.orb(brass,x,5.572,z,.137,.147,.137,8)
    for(let j=0;j<3;j++){
      const y=5.317-.528*j
      a.patch(j%2?'#449c9d':'#eb6240',4,1,(u,v)=>[x+s*u*(2.041-.371*u),y-.519*v*(1-u)+.117*Math.sin(6.22*u),z+.269*Math.sin(4.197*u)],true)
    }
    garland(a,[x,5.225,z],[s*11.94,3.661,s*8.191],3)
  }
  garland(a,[-12.41,3.524,1.204],[-10.41,5.188,-6.697],5)
  garland(a,[10.19,4.119,-10.441],[14.89,3.76,-4.717],6)
  a.stick(slate,[14.89,-7.226,-4.717],[14.89,3.947,-4.717],.111,.08,6)
  for(const s of [-1,1]) {
    const x=s*8.079
    a.at([x,-.847,-17.431],s*.079,()=>{
      a.box(slate,0,0,0,3.679,.432,2.728)
      a.box(timber,0,.264,0,3.745,.121,2.881)
      crate(a,0,.319,0,.891)
      crate(a,-1.21,.317,.44,.714)
    })
  }
}

function belfry(a:Ink){
  // A series of detached arc segments creates a circular silhouette and
  // a clear gap around the safe, playable platform.
  const pt=(t:number,r:number,y:number):P=>[Math.sin(t)*r,y,Math.cos(t)*r]
  soundingChamber(a)
  // A sunken circular drum anchors the bell court. The paving terminates
  // above this lip and the procession of broken outer arcs hangs beyond it.
  a.loft('#4a3a55',[[-4.1,15.3],[-1.624,18.803],[-.816,19.482],[-.213,19.683]],64)
  a.loft('#62465f',[[-.413,19.686],[-.182,19.726]],64)
  for(const r of [16.863,17.167,18.956,19.384])a.ring(brass,0,-.139,0,r,.047,84,PI/2)
  for(let j=0;j<32;j++){
    const t=TAU*j/32
    a.stick('#ac7765',pt(t,15.62,-.153),pt(t,19.471,-.153),.032,.035,5)
    if(j%2!==0){
      const [x,_,z]=pt(t,18.193,0)
      a.loft('#484061',[[-.32,.611,.611,x,z],[.021,.586,.586,x,z]],7)
      a.ring(gold,x,.043,z,.401,.046,14,PI/2)
    }
  }
  for(let j=0;j<16;j++){
    const angle=j*PI/8,span=PI*.108
    const r=20.162+1.416*Math.sin(angle*3),base=-1.643+.793*Math.cos(j*1.823)
    const width=j%2===0?2.721:1.873
    for(let k=0;k<7;k++){
      const l=angle+k*span/7,q=angle+(k+1)*span/7
      a.quad('#714b62',pt(l,r,base),pt(q,r,base),pt(q,r+width,base),pt(l,r+width,base),true)
      a.quad('#433749',pt(l,r,base-.978),pt(q,r,base-.978),pt(q,r+width,base-.978),pt(l,r+width,base-.978),true)
      if(k===0||k===6){
        const t=k===0?l:q
        a.quad('#69516b',pt(t,r,base),pt(t,r+width,base),pt(t,r+width,base-.978),pt(t,r,base-.978),true)
      }
      for(const d of [r,r+width]){
        a.quad('#4f405a',pt(l,d,base),pt(q,d,base),pt(q,d,base-.978),pt(l,d,base-.978),true)
        a.stick(brass,pt(l,d,base),pt(q,d,base),.088,.088,6)
      }
      a.stick(gold,pt(l,r+.317,base+.042),pt(q,r+.317,base+.042),.024,.024,5)
    }
    const [x,y,z]=pt(angle+span*.5,r+width*.5,base)
    a.at([x,y,z],angle+span*.5,()=>{
      a.loft('#544459',[[-2.17,.237],[-.73,.821],[.188,.961],[.62,.637]],7)
      a.loft(brass,[[.543,.699],[.781,.73]],7)
      if(j===8)return
      if(j%2===0){
        a.loft('#b04651',[[.792,.469],[2.827,.29],[3.103,.093]],7)
        a.ring(gold,0,3.201,0,.599,.067,16)
      }else bell(a,0,1.436,0,.757)
    })
  }
}

export function fringe(index:number,mat:T.Material){
  const a=new Ink()
  if(index===0)wharf(a)
  if(index===1)garden(a)
  if(index===2)belfry(a)
  if(index===3){
    dock(a,-14.42,8.33,-PI*.5,8,2.19,true)
    dock(a,14.52,-1.523,PI*.5,7,2.42,true)
    dock(a,-5.733,-16.44,PI,9,1.98,true)
  }
  return a.mesh(mat)
}
