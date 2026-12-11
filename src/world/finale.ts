import * as T from 'three/webgpu'
import { mix, positionWorld, sin, smoothstep, uniform, vec3 } from 'three/tsl'
import { Ink, PI, TAU, seeded, type P, type Section } from './ink'
import { boat, brass, gold, plaster, timber } from './architecture'
import { envelope } from './post'
import type { Unit } from '../types'

export const finaleTint:Record<string,string>={
  shore:'#aeeaff',courier:'#603f6c',choir:'#c8eddb',sails:'#ffdb90'
}
const clamp=(v:number)=>Math.min(1,Math.max(0,v))
const ease=(v:number)=>{const x=clamp(v);return x*x*(3-2*x)}
const inkBlue='#225679', ivory='#fff7d8', coral='#f04747'
const harmony=['#59f4dc','#a5bcff','#ffc278']
const seats=[[0,-7.8],[-1.826,-6.89],[1.826,-6.89]]

/** The closing camera can be replayed freely. It never moves simulation
 * actors or spends a quest flag. All motion is a function of the epilogue clock. */
export function stageUnit(u:Unit,ending:string,time:number):Unit|null {
  if(u.faction!=='party'||ending==='courier'&&u.kind==='nagi'&&time>=2.43)return null
  const [x,z]=seats[u.kind==='nagi'?0:u.kind==='ren'?1:2]
  const invocation=ending==='choir'||ending==='courier'&&u.kind==='nagi'||ending==='sails'&&u.kind==='mio'
  return {...u,x,z,yaw:Math.atan2(-x,-13-z),hp:u.maxHp,anim:invocation&&time>.72&&time<4.994?'cast':'idle',
    animTime:Math.min(.311,Math.max(0,time-.72)),active:false}
}

type Motion=(t:number)=>void
export class Finale {
  root=new T.Group()
  private motion:Motion[]=[]
  private extra:T.Material[]=[]
  private random=seeded(81)
  private stage(mat:T.Material,build:(a:Ink)=>void) {
    const a=new Ink()
    build(a)
    const m=a.mesh(mat)
    this.root.add(m)
    return m
  }
  constructor(public kind:string,private mat:T.Material,private bell:T.Mesh) {
    if(kind==='shore')this.shore()
    else if(kind==='courier')this.courier()
    else if(kind==='choir')this.choir()
    else this.sails()
    this.lights()
  }
  private shore(){
    // Split identically coloured sections, including the interior of the bell.
    const profiles=[[-.82,.989],[-.67,1.01],[-.461,.838],[.481,.774],[.561,.778],[.79,.626],[.911,.454],[1.019,.195]]
    for(let j=0;j<12;j++){
      const theta=j*TAU/12,side=j%2?1:-1
      const piece=this.stage(this.mat,a=>{
        const p=(f:number,k:number,inside=0):P=>{
          const angle=(f-.5)*TAU/12+.06*Math.sin(k*2.142)
          const [h,r]=profiles[k]
          return [Math.sin(angle)*(r-inside)*1.69,h*1.69,Math.cos(angle)*(r-inside)*1.69-.951]
        }
        for(let k=0;k<profiles.length-1;k++){
          const c=k===0||k===3?brass:'#18637b'
          a.patch(c,4,1,(u,v)=>p(u,k+v))
          a.patch('#4f5468',4,1,(u,v)=>p(1-u,k+v,.082))
          for(const f of [0,1])a.quad(gold,p(f,k),p(f,k+1),p(f,k+1,.082),p(f,k,.082),true)
        }
        a.ring(brass,0,.111,.473,.207,.038,14)
        a.orb('#84ffef',0,.144,.476,.096,.117,.071,8)
      })
      const velocity=1.792+this.random()*1.61,drop=1.91+this.random()*1.261
      this.motion.push(t=>{
        const u=Math.max(0,t-1.557)
        piece.visible=u>0&&u<2.001
        const r=.951+u*velocity
        piece.position.set(Math.sin(theta)*r,3.491+drop*u-4.47*u*u,-13+Math.cos(theta)*r)
        piece.rotation.set(u*(2+.12*j),theta+side*u*.793,side*u*2.318)
      })
    }
    const clock=uniform(0)
    const water=new T.MeshBasicNodeMaterial({transparent:true,opacity:.84,depthWrite:false})
    const p=positionWorld
    const moving=sin(p.x.mul(2.17).add(clock)).mul(.37).add(sin(p.z.mul(3.97).add(clock.mul(2.43))))
    water.colorNode=mix(vec3(.035,.46,.57),vec3(.567,.94,.96),smoothstep(.87,1.31,moving))
    const wave=new T.Mesh(new T.CircleGeometry(1,96),water)
    wave.rotation.x=-PI/2
    wave.position.set(0,.071,-13)
    this.root.add(wave);this.extra.push(water)
    const foam=this.stage(this.mat,a=>{
      for(let j=0;j<8;j++)a.ring('#befff4',0,0,0,1,.008,16,PI/2,j*PI/4,.646)
    })
    this.motion.push(t=>{
      const f=ease((t-1.657)/4.674)
      clock.value=t
      wave.scale.setScalar(.001+f*14.7)
      wave.position.y=.048+.119*Math.sin(PI*f)+.023*Math.sin(t*1.57)
      foam.scale.setScalar(.001+f*14.67)
      foam.position.copy(wave.position)
      foam.position.y+=.042
      foam.rotation.y=t*.163
      this.bell.visible=t<=1.557
    })
    for(let j=0;j<7;j++){
      const m=this.stage(this.mat,a=>{
        for(const s of [-1,1])a.lock(ivory,[[0,0,0,.059,.089],[s*.197,.071,-.026,.044,.081],
          [s*.37,.083,-.057,.031,.059],[s*.649,-.091,-.078,.006]],6)
        a.orb(inkBlue,0,-.032,.054,.046,.044,.084,7)
      })
      this.motion.push(t=>{
        const u=Math.max(0,t-2.211-j*.121)
        m.visible=u>0
        const ang=PI*.371+u*.331+j*.53
        m.position.set(Math.sin(ang)*(3+j*.693),1.034+ease(u*.413)*3.76+.543*Math.sin(t+j),-14.6+2.31*Math.cos(ang))
        m.rotation.set(.116*Math.sin(t*4+j),ang+PI*.5,.222*Math.sin(t*1.15+j))
        m.scale.set(1,.72+.51*Math.sin(t*7+j),1)
      })
    }
  }
  private courier(){
    // A double swallowtail traces Nagi's last delivery from the plaza to the clapper.
    const scarf=this.stage(this.mat,a=>{
      a.orb('#cd303e',0,0,0,.147,.119,.143,12,.004)
      a.ring(gold,0,.021,.122,.086,.014,14)
      for(const s of [-1,1])a.lock(s===1?'#ea303b':'#b42646',[
        [0,0,0,.101,.034],[s*.172,-.114,-.09,.137,.034],
        [s*.235,-.519,.13,.164,.037],[s*.166,-.917,.353,.129,.018],
        [s*.398,-1.223,.525,.109,.026],[s*.481,-1.354,.685,.003,.002]
      ],9,.004)
    })
    const seal=this.stage(this.mat,a=>{
      a.ring(gold,0,0,0,1.961,.059,44)
      a.ring('#ed7272',0,0,0,1.872,.032,44)
      for(let j=0;j<12;j++)a.at([0,0,0],0,()=>{
        a.box('#f9d69e',0,1.959,0,.194,.384,.057)
        a.box('#be3041',0,1.976,.041,.057,.247,.019)
      },[1,1,1],0,j*TAU/12)
    })
    const knot=this.stage(this.mat,a=>{
      for(const s of [-1,1])a.ring(coral,0,0,0,1.543,.053,48,s*.746)
    })
    this.motion.push(t=>{
      const f=ease((t-2.31)/2.492)
      scarf.visible=t>2.269
      scarf.position.set(1.297*Math.sin(f*PI),1.443+.72*Math.sin(f*PI)+f*.231,-7.755-4.848*f)
      scarf.rotation.set(.219*Math.sin(t*2.476),.312*Math.cos(t*1.946),-.258+.128*Math.sin(t*2.15))
      scarf.scale.setScalar(.628+f*.53)
      seal.position.set(0,3.46,-13.784)
      seal.scale.setScalar(.006+ease((t-2.133)/1.478))
      seal.rotation.z=t*.193
      knot.position.set(0,3.47,-13)
      knot.scale.setScalar(1.86-.851*ease((t-2.58)/2.07))
      knot.visible=t>2.813
      knot.rotation.y=.51*Math.sin(t)
    })
  }
  private choir(){
    // Three independent moving curves keep the party colours separate until
    // they meet over the bell, where the sealed letters scatter and rise.
    for(let j=0;j<3;j++){
      const [x,z]=seats[j]
      const arc=this.stage(this.mat,a=>{
        const pts:Section[]=[]
        for(let n=0;n<=48;n++){
          const u=n/48, theta=j*TAU/3+u*TAU*1.132
          const x0=x*(1-u)+1.57*Math.sin(u*PI)*Math.sin(theta)
          const y=.846+u*3.92+Math.sin(u*PI)*1.75
          const z0=z+(-12.239-z)*u+.82*Math.sin(theta+.727)*Math.sin(u*PI)
          pts.push([x0-x,y-.866,z0-z,.026+.027*Math.sin(PI*u)])
        }
        a.path(harmony[j],pts,7)
        for(let n=0;n<12;n++){
          const [xx,yy,zz]=pts[n*4]
          a.orb(whiteTone(j),xx,yy,zz,.064,.069,.063,7)
        }
      })
      this.motion.push(t=>{
        const u=ease((t-.411-j*.115)/1.87)
        arc.position.set(x,.886,z)
        arc.scale.setScalar(.002+u)
        arc.rotation.y=.064*Math.sin(t*1.43+j)
        arc.rotation.z=.042*Math.cos(t*1.103+j)
      })
    }
    for(let j=0;j<17;j++){
      const page=this.stage(this.mat,a=>envelope(a,0,0,0,.22+.073*this.random()))
      this.motion.push(t=>{
        const u=Math.max(0,t-1.568-j*.109)
        page.visible=u>0
        const k=(u*.169+j*.09)%1,theta=TAU*(k+j/17)+.357*u,r=1.403+k*3.31
        page.position.set(r*Math.cos(theta),2.04+6.491*k,-13+Math.sin(theta)*r*.746)
        page.rotation.set(.622*Math.sin(u*2+j),theta+.297,u*.635)
        page.scale.setScalar(Math.min(1,Math.sin(PI*k)*4.14)*ease(u/.483)+.001)
      })
    }
  }
  private sails(){
    for(const s of [-1,1]){
      const wing=this.stage(this.mat,a=>{
        const cloth=(u:number,v:number,bias=0):P=>[
          s*u*(4.391-3.821*v),.327*u+v*5.873+.719*u*u,
          .613*Math.sin(u*PI)*Math.sin(v*PI)-.24*v+bias]
        a.stick(timber,[0,-.22,0],[0,6.527,-.237],.065,.044,8)
        a.orb(gold,0,6.549,-.237,.115,.162,.117,8)
        a.patch(s===-1?coral:plaster,12,11,(u,v)=>cloth(u,v),true,.13)
        a.patch(gold,1,12,(u,v)=>cloth(.944+.055*u,v,.031),true)
        a.patch(s===-1?plaster:coral,9,2,(u,v)=>cloth(u,.104+.068*v,.027),true)
        a.lock(coral,[[0,6.207,-.199,.119],[s*.693,6.188,-.367,.151],[s*1.464,6.5,-.377,.009]],6)
      })
      this.motion.push(t=>{
        const u=ease((t-.679)/2.111)
        wing.position.set(s*2.718,.912,-13.829)
        wing.scale.set(.011+u,.129+.871*u,1+.447*Math.sin(t*2.184))
        wing.rotation.y=-s*(.19+.027*Math.sin(t*1.174))
      })
    }
    for(let j=0;j<5;j++){
      const ship=this.stage(this.mat,a=>boat(a,j%2?'#167d9b':coral))
      const size=.41+j*.072
      this.motion.push(t=>{
        const u=t-1.32-j*.484
        ship.visible=u>0
        const q=Math.max(0,u)
        ship.position.set(((q*1.524+j*6.352)%29)-14.5,2.183+1.074*j+.56*Math.sin(t+j),-18.57-j*.87)
        ship.rotation.y=.415+.18*Math.sin(t*.58)
        ship.rotation.z=.078*Math.sin(t*1.66+j)
        ship.scale.setScalar(size)
      })
    }
  }
  private lights(){
    const style=this.kind
    const particles=this.stage(this.mat,a=>{
      for(let j=0;j<76;j++){
        const phi=TAU*this.random(),r=1.117+this.random()*4.018
        const xx=r*Math.sin(phi),zz=r*Math.cos(phi),y=.418+this.random()*5.278
        const tint=style==='courier'?j%2?coral:gold:style==='shore'?j%2?'#7cefe0':ivory:harmony[j%3]
        const size=.024+this.random()*.036
        a.loft(tint,[[y-size*2,.001,.001,xx,zz],[y,size,size,xx,zz],[y+size*2,.001,.001,xx,zz]],4)
      }
    })
    this.motion.push(t=>{
      particles.position.set(0,.435*Math.sin(t*1.5),-12.262)
      particles.scale.setScalar(.001+ease((t-.96)/2.6))
      particles.rotation.y=t*.344
    })
  }
  update(t:number){
    const v=ease((t-.32)/1.57)
    this.bell.rotation.z=.293*Math.sin(t*3.396)*v*(1-ease((t-3.896)/3.14))
    for(const effect of this.motion)effect(t)
  }
  dispose(){
    this.bell.visible=true
    this.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    for(const m of this.extra)m.dispose()
    this.root.removeFromParent()
  }
}
function whiteTone(index:number){return ['#befff6','#ecedff','#fff0c5'][index]}
