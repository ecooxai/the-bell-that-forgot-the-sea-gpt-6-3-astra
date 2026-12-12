import * as T from 'three/webgpu'
import {FERRY} from '../ferry'
import {abs, cameraPosition,max,mix, positionLocal, positionWorld, uniform, vec3, dot, smoothstep, sin, cos} from 'three/tsl'
import { PI, TAU, Ink, inkMaterial, seeded, type P } from './ink'
import { boat, tower, brass, gold, lacquer, slate, plaster, bell, lantern } from './architecture'
import { underQuay } from './post'
import {lowSea, chimes, type Skyline} from './drum'
import { race } from './spillways'
import { fringe, pine } from './fringe'
import { rim } from './ground'

export const skies=[
  {zenith:'#53b8f1',haze:'#caebfc',cloud:'#fffaf0',sun:'#fff4b1',water:'#148bb7',shallow:'#5dd2d4'},
  {zenith:'#359bbb',haze:'#cbf1e7',cloud:'#fcffef',sun:'#ffefae',water:'#2789aa',shallow:'#70d3bd'},
  {zenith:'#665799',haze:'#ffba96',cloud:'#ffd3ae',sun:'#ffedac',water:'#60568e',shallow:'#df8c93'},
  {zenith:'#20264e',haze:'#6977ac',cloud:'#aac5e8',sun:'#c3ffff',water:'#153662',shallow:'#26768e'}
]

function field(area:number,mat:T.Material,clusters:Skyline[]) {
  const a=new Ink(),random=seeded(33+area)
  const tone=skies[area]
  // Stratified cliffs keep the player island suspended above the salt sea.
  function crag(x:number,y:number,z:number,r:number,w:number=1){
    a.at([x,y,z],random()*TAU,()=>{
      const top=area===2?'#776a86':area===1?'#86be76':'#76b589'
      const rock=area===2?'#625474':'#528397'
      a.loft(rock,[[-2.36,.071,.06,.097],[-1.033,.628,.613,.081],[-.31,.883],[-.128,.923],[0,.87]],8,0,true,.24)
      a.loft(top,[[-.144,.921],[-.051,.954],[0,.897]],8)
      for(let j=0;j<6;j++){
        const t=j*TAU/6
        const x=Math.sin(t)*.664,z=Math.cos(t)*.664
        a.loft(j%2?'#466982':'#6c93a0',[[-1.54+random()*.551,.04,.04,x*.483,z*.479],
          [-.68,.251,.205,x*.927,z*.946],[-.16,.269,.213,x,z]],5)
      }
      if(area!==2)for(let j=0;j<3;j++){
        const t=j*TAU/3+.214+random()*.67
        pine(a,.642*Math.sin(t),-.009,.647*Math.cos(t),.263+.427*random(),514+j*61,area===1)
      }
    },[r,r*w,r])
  }
  if(area===3){underQuay(a,clusters,mat);return a.mesh(mat)}
  for(let j=0;j<20;j++){
    const t=.326+j*TAU/20,initial=32+random()*44
    // Reserve the southern approach to the ferry for the orbit and the
    // low player camera. Distant towers should never slice the lens.
    const d=area===0&&Math.cos(t)<-.376?Math.max(initial,62):initial
    const x=Math.sin(t)*d,z=-Math.cos(t)*d
    const r=2.15+random()*6.7,y=-3+random()*9.73
    if(z<0&&Math.abs(x)<16||area===1&&d<40)continue
    crag(x,y,z,r)
    if(j%4===0) {
      const s=.28+r*.057
      if(area===0&&j%8===0)a.at([x,y,z],t,()=>tower(a),[s,s,s])
      else a.loft('#8e918e',[[y,1.33,1.33,x,z],[y+6,.88,.88,x,z],[y+10,.091,.091,x,z]],6)
    }
  }
  for(let j=0;j<22;j++){
    const t=(j+.27)*TAU/22,d=47+random()*36
    const y=-3+random()*12
    a.at([Math.sin(t)*d,y,-Math.cos(t)*d],-t,()=>{
      const length=5+random()*9
      race(a)
    for(let k=-2;k<=2;k++){
        const h=(k?1.1:2.7)+random()*1.46
        a.orb(tone.cloud,k*length*.382,-.23*Math.abs(k),random()*1.92,length*.41,h,2.95,8)
      }
    })
  }
  if(area===0) {
    crag(-5.4,2.72,-43.2,7.83)
    crag(10.42,2.1,-39,4.2)
    a.at([-5.4,2.66,-43.2],.177,()=>tower(a),[.918,.918,.918])
    a.at([10.42,2.107,-39],-.322,()=>tower(a),[.54,.54,.54])
    // The two citadels are joined by an impossibly light bowed span.
    const chain=(t:number,s:number):P=>[-3.31+12.63*t,3.25-.52*t-.729*Math.sin(PI*t),-42.02+2.62*t+s*.69]
    a.patch('#a47355',18,1,(u,v)=>chain(u,2*v-1),true)
    for(const s of [-1,1]) for(let j=0;j<17;j++){
      const p=chain(j/17,s),q=chain((j+1)/17,s)
      a.stick(slate,p,q,.147,.147,5)
      if(j%2===0)a.stick(lacquer,p,[p[0],p[1]+.792,p[2]],.076,.066,5)
      a.stick(lacquer,[p[0],p[1]+.758,p[2]],[q[0],q[1]+.758,q[2]],.073,.073,5)
    }
  }else if(area===1){
    for(const s of [-1,1]){
      crag(s*18,1.44,-27,7.1)
      a.at([s*16.9,6.34,-29],-.32*s,()=>{
        for(const [r,thick,c] of [[9.18,.715,'#e1dfcc'],[8.33,.133,brass],[7.097,.217,'#517d8c']] as const){
          a.ring(c,0,0,0,r,thick,56,.21*s,s<0?-.37:-2.34,PI*1.655)
        }
        for(let j=0;j<12;j++){
          const t=TAU*j/12
          a.orb(brass,8.93*Math.cos(t),8.93*Math.sin(t),s*1.964*Math.sin(t),.471,.47,.44,7)
        }
      })
    }
    race(a)
    for(let k=-2;k<=2;k++){
      const x=k*6.92,h=11.8-Math.abs(k)*2.32
      a.loft('#779ba4',[[-3,1.07,1.4,x,-34],[h-3,1.58,1.3,x,-34],[h,1.32,1.05,x,-34]],10)
      a.loft('#e9e2c7',[[h-.55,1.57,1.42,x,-34],[h,1.64,1.37,x,-34]],10)
      for(let j=0;j<2;j++){
        a.stick('#a0ebec',[x+j*.419,h-.21,-33],[x+j*.38,-6.1,-31.61],.224+.24*random(),.199,7)
      }
    }
  } else {
    chimes(clusters,mat)
    a.ring(brass,0,7,-28,11.62,.274,64)
    a.ring(gold,0,7,-28,11.13,.057,64)
  }
  return a.mesh(mat)
}

function foundations(index:number,mat:T.Material){
  const a=new Ink(),random=seeded(88)
  for(let j=0;j<rim.length;j++){
    const l=rim[j],r=rim[(j+1)%rim.length]
    const p=(u:number,y:number,scale=1):P=>[(l[0]+(r[0]-l[0])*u)*scale,y,(l[1]+(r[1]-l[1])*u)*scale]
    a.quad(index===0?'#76483e':'#526476',p(0,-.024),p(1,-.024),p(1,-1.46),p(0,-1.46),true)
    a.quad('#44657b',p(0,-1.364),p(1,-1.364),p(1,-3.923,.818),p(0,-3.923,.818),true)
    if(index!==1)a.stick('#674247',p(0,-.127),p(1,-.127),.126,.126,6)
    a.stick(brass,p(0,-.36,1.004),p(1,-.36,1.004),.067,.067,6)
    const count=Math.max(1,Math.round(Math.hypot(r[0]-l[0],r[1]-l[1])/2.99))
    for(let k=0;k<count;k++){
      const u=k/count, v=(k+1)/count
      const gap=Math.abs(p((u+v)*.5,0)[0])<1.91&&(j===0||j===4)
      if(index===1){
        if(random()<.61){
          const [x,_,z]=p(u,-.28,1.016+random()*.021)
          const size=.21+random()*.349
          a.orb('#739683',x,-.026,z,size,.114+random()*.269,size*.919,7)
          a.orb('#7cb26d',x+.167,.061,z,size*.768,.211*random(),size*.646,7)
        }
      }else if(index!==0||j!==4){
        const m=index===0?'#76483e':'#60374b'
        a.stick(m,p(u,-.224,.991),p(u,.7,.991),.106,.098,7)
        a.stick(brass,p(u,.61,.991),p(u,.749,.991),.118,.116,7)
        if(!gap)for(const h of [.263,.562]) a.stick(m,p(u,h,.991),p(v,h,.991),.048,.05,7)
        if(index===0&&k%4===2){
          const [x,_,z]=p(u,0,.991)
          lantern(a,x,1.014,z,.148,false)
        }
      }
      if(index===2)continue
      const [x,_,z]=p((u+v)*.5,0,.982)
      a.loft('#506b80',[[-4-random()*2,.34,.394,x*.846,z*.864],[-1.309,1.24,1.218,x,z],[-.887,1.142,1.16,x,z]],6)
    }
  }
  return a.mesh(mat)
}

export class Horizon {
  root=new T.Group()
  private sky:T.Mesh
  private underCamera:T.Mesh
  private distant:T.Mesh
  private wide=uniform(0)
  private waterTime=uniform(0)
  private tint=uniform(new T.Color('#ffffff'))
  private shift=uniform(0)
  private boats:T.Mesh[]=[]
  private clusters:Skyline[]=[]
  private heading=new T.Vector3()
  constructor(public area:number,mat:T.Material){
    const palette=skies[area],tone=(c:string)=>{
      const color=new T.Color(c)
      return vec3(color.r,color.g,color.b)
    }
    const skyM=new T.MeshBasicNodeMaterial({side:T.BackSide,fog:false,depthWrite:false})
    const ray=positionLocal.normalize()
    const sun=dot(ray,vec3(.333,.236,-.913).normalize())
    const gradient=mix(tone(palette.haze),tone(palette.zenith),smoothstep(-.075,.48,ray.y))
    const skyColor=mix(mix(gradient,tone(palette.sun),smoothstep(.941,.997,sun).mul(.39)),
      tone(palette.sun),smoothstep(area===2?.993:.9983,area===2?.9933:.9986,sun))
    skyM.colorNode=mix(skyColor,this.tint,this.shift.mul(.81))
    this.sky=new T.Mesh(new T.SphereGeometry(147,28,15),skyM)
    this.sky.renderOrder=12
    this.root.add(this.sky)
    const seaM=new T.MeshBasicNodeMaterial()
    // The island camera deliberately cuts off nearby scenery. A second
    // sea disc, projected beyond that near plane, fills only the strip of
    // water lost below a low, distant orbit. Reconstruct the same wave
    // coordinates on both planes so their crests meet across the join.
    const seaY=area===3?-.226:area===2?lowSea:-6.71
    const eyeRay=positionWorld.sub(cameraPosition)
    const project=positionWorld.y.lessThan(seaY-.5)
    const p=project.select(cameraPosition.add(eyeRay.mul(.4)),positionWorld),phase=this.waterTime
    const swell=sin(p.x.mul(.31).add(phase)).add(cos(p.z.mul(.42).sub(phase))).mul(.221).add(.5)
    const tide=sin(p.x.mul(.58).sub(p.z.mul(.91)).add(phase.mul(.81)))
    const short=sin(p.x.mul(2.14).add(phase.mul(1.241)).add(cos(p.z.mul(1.624))))
    const ripple=cos(p.z.mul(5.34).add(phase).add(tide.mul(1.63)).add(short.mul(.52)))
    const gleam=short.mul(.47).add(ripple).add(tide.mul(.39))
    const ground=mix(tone(palette.water),tone(palette.shallow),swell)
    seaM.colorNode=mix(ground,tone(area===3?'#69bcce':'#e3fffa'),smoothstep(1.465,1.702,gleam).mul(.707))
    const sea=new T.Mesh(new T.PlaneGeometry(240,240),seaM)
    // Let the opaque stage fill depth first, keeping wave calculations
    // out of pixels already covered by land. Transparent VFX still follow.
    sea.renderOrder=11
    sea.rotation.x=-PI/2;sea.position.y=seaY
    const lipM=new T.MeshBasicNodeMaterial({fog:false})
    lipM.colorNode=seaM.colorNode
    this.underCamera=new T.Mesh(new T.CircleGeometry(1,44),lipM)
    this.underCamera.renderOrder=11.5
    this.underCamera.rotation.x=-PI/2
    this.root.add(this.underCamera)
    // Extend the view ray through every high, off-map fragment down to
    // sea level. If it lands on a playable tile the fragment is a foreground
    // obstruction (for example the underside of a pier on a phone).
    const backdrop=inkMaterial()
    const rayToFragment=positionWorld.sub(cameraPosition)
    const drop=positionWorld.y.div(max(rayToFragment.y.negate(),.001))
    const landing=positionWorld.add(rayToFragment.mul(drop))
    const outside=max(abs(landing.x).sub(16.55),abs(landing.z).sub(18.55))
    backdrop.maskNode=positionWorld.y.greaterThanEqual(seaY-.006).and(
      this.wide.greaterThan(.5).or(positionWorld.y.lessThan(.135)).or(rayToFragment.y.greaterThanEqual(0)).or(outside.greaterThan(0))
    )
    this.distant=field(area,backdrop,this.clusters)
    this.root.add(sea,foundations(area,mat),this.distant,fringe(area,backdrop))
    for(const c of this.clusters)this.root.add(c.mesh)
    if(area===0)for(let j=0;j<4;j++){
      const a=new Ink()
      boat(a,j%2?'#34a9a5':'#f86949')
      const m=a.mesh(backdrop)
      m.scale.setScalar([.866,1.139,1.221,1.374][j])
      m.rotation.y=[.348,1.31,-1.049,.344][j]
      this.root.add(m);this.boats.push(m)
    }
  }
  transition(color:string,value:number) {
    this.tint.value.set(color)
    this.shift.value=value
  }
  update(camera:T.Camera,time:number){
    this.sky.position.copy(camera.position)
    this.wide.value=camera.userData.islandView?1:0
    const near=(camera as T.PerspectiveCamera).near
    const seaY=this.area===3?-.226:this.area===2?lowSea:-6.71
    this.underCamera.visible=!!this.wide.value&&near>camera.position.y-seaY
    if(this.underCamera.visible){
      const p=camera.position
      this.underCamera.position.set(p.x,p.y+2.5*(seaY-p.y),p.z)
      this.underCamera.scale.setScalar(3.97*near)
    }
    this.distant.visible=this.area!==0||camera.position.y>=-2
    let overFerry=false
    if(this.clusters.length||this.boats.length){
      camera.getWorldDirection(this.heading)
      // This skiff floats above the outlying pier, beyond the ordinary
      // island mask. A westward close orbit can put the eye in its sail.
      // Hide the whole craft on a downward view of the ferry, preserving
      // the full ship in island views and leaving the player's orbit intact.
      if(this.area===0&&!this.wide.value&&this.heading.y<-.25){
        const p=camera.position
        const t=(FERRY.y-p.y)/this.heading.y
        overFerry=t>0&&p.z+t*this.heading.z>FERRY.top.z0
      }
      this.heading.y=0;this.heading.normalize()
      for(const c of this.clusters){
        // Remove whole foreground roofs, including the fascia beyond the
        // near dock. They return as an unbroken skyline when viewed in orbit.
        c.mesh.visible=this.heading.x*c.x+this.heading.z*c.z>-13&&
          (c.x2===undefined||this.heading.x*c.x2+this.heading.z*c.z2!>-13)
      }
    }
    this.waterTime.value=time*.62
    this.boats.forEach((m,j)=>{
      m.position.set([-11,19.6,-19.9,2.49][j]+Math.sin(time*.24+j)*.81,
        [5.49,.138,.159,3.9][j]+.283*Math.sin(time*.82+j),[-25.5,6.931,3.494,26.8][j]+.59*Math.sin(time*.15+j))
      m.rotation.z=Math.sin(time*.87+j)*.051
      // Cull a foreground skiff as one rigid object. The terrain mask by
      // itself would leave a mastless hull behind at low camera angles.
      m.visible=!(j===3&&overFerry)&&this.heading.x*m.position.x+this.heading.z*m.position.z>-12.25
    })
  }
}
