import * as T from 'three/webgpu'
import {attribute} from 'three/tsl'
import type {FX, GameState} from '../types'
import {PI,TAU} from './ink'
import {isSeal,HOLD_SECONDS} from '../game/encounters'
import {gradeHeight} from './ferryGrade'
import {cascades} from './spillways'
import {MAPS} from '../maps'
import {onCauseway} from './post'

const swatches=new Map<string,T.Color>()
function color(code:string) {
  if(!swatches.has(code))swatches.set(code,new T.Color(code))
  return swatches.get(code)!
}
const ink=color('#272544'),shine=color('#fff9de'), focus=color('#ffe788'),
      danger=color('#ff503f'),tide=color('#75fbea'),violet=color('#b888ee')
const tones:Record<string,T.Color>={nagi:color('#19decd'),ren:color('#9ab1ff'),mio:color('#ff955c')}
const cap=24576

/** All transparent ground marks, projectiles, cast arcs and particles are
 * streamed into one depth-tested draw, including the aiming preview. */
export class Effects {
  private geometry=new T.BufferGeometry()
  private pos=new T.BufferAttribute(new Float32Array(cap*3),3).setUsage(T.DynamicDrawUsage)
  private rgba=new T.BufferAttribute(new Float32Array(cap*4),4).setUsage(T.DynamicDrawUsage)
  private material=new T.MeshBasicNodeMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  root=new T.Mesh(this.geometry,this.material)
  private n=0
  private quay=false
  private lastArea=-1
  private lastTime=0
  private lastStep=new Map<string,number>()
  private wakes:{x:number,z:number,birth:number}[]=[]
  constructor(){
    this.geometry.setAttribute('position',this.pos)
    this.geometry.setAttribute('rgba',this.rgba)
    this.geometry.setDrawRange(0,0)
    const c=attribute('rgba','vec4')
    this.material.colorNode=c.rgb
    this.material.opacityNode=c.a
    this.root.frustumCulled=false
    this.root.renderOrder=4
  }
  private point(x:number,y:number,z:number,c:T.Color,alpha:number){
    if(this.n>=cap)return
    if(this.quay&&z>17.76)y+=gradeHeight(x,z)
    this.pos.setXYZ(this.n,x,y,z)
    this.rgba.setXYZW(this.n,c.r,c.g,c.b,alpha)
    this.n++
  }
  private ring(x:number,y:number,z:number,r:number,d:number,c:T.Color,alpha:number,angle=0,sweep=TAU,
    inside=alpha, pitch=0,roll=0, segments=36){
    const steps=Math.ceil(segments*sweep/TAU)
    let u=Math.sin(angle),v=Math.cos(angle)
    for(let k=1;k<=steps;k++){
      const t=angle+k*sweep/steps,s=Math.sin(t),q=Math.cos(t),a=r-d
      const l=u*pitch+v*roll,b=s*pitch+q*roll
      this.point(x+u*r,y+l,z+v*r,c,alpha)
      this.point(x+s*r,y+b,z+q*r,c,alpha)
      this.point(x+u*a,y+l,z+v*a,c,inside)
      if(a>.0001){
        this.point(x+u*a,y+l,z+v*a,c,inside)
        this.point(x+s*r,y+b,z+q*r,c,alpha)
        this.point(x+s*a,y+b,z+q*a,c,inside)
      }
      u=s;v=q
    }
  }
  private shard(x:number,y:number,z:number,size:number,h:number,c:T.Color,alpha:number,slant=0){
    for(let j=0;j<4;j++){
      const t=PI/2*j,u=Math.sin(t)*size,v=Math.cos(t)*size
      this.point(x+u,y,z+v,c,alpha)
      this.point(x+v,y,z-u,c,alpha)
      this.point(x+slant,y+h,z,shine,alpha*.82)
      this.point(x+u,y,z+v,c,alpha)
      this.point(x+v,y,z-u,c,alpha)
      this.point(x-slant*.28,y-h*.66,z,c,alpha*.18)
    }
  }
  private teeth(x:number,z:number,r:number,c:T.Color,alpha:number,n:number,theta:number,height:number){
    for(let j=0;j<n;j++){
      const t=theta+TAU*j/n,x0=Math.sin(t),z0=Math.cos(t)
      const d=Math.min(.163,r*.144)
      this.point(x+r*x0+z0*d,.048,z+r*z0-x0*d,c,alpha)
      this.point(x+r*x0-z0*d,.048,z+r*z0+x0*d,c,alpha)
      this.point(x+(r-height)*x0,.048,z+(r-height)*z0,c,alpha)
    }
  }
  private animate(f:FX,time:number){
    const {x,z,r,tx,tz}=f
    const p=Math.min(1,Math.max(0,f.age/f.duration)),a=1-p,fade=Math.min(1,3.1*a)
    const c=color(f.color)
    if(f.kind==='float'||f.kind==='danger')return
    if(f.kind==='ping'){
      this.ring(x,.044,z,.104+(1-a*a)*r,.053,c,a)
      this.teeth(x,z,r*(1.135-.543*p),c,fade,4,0,.19)
    }else if(f.kind==='bolt'){
      for(let j=0;j<13;j++){
        const t=Math.min(1.06,Math.max(0,p*1.21-.023*j)),d=1-j/14
        const xx=x+(tx-x)*t,zz=z+(tz-z)*t,yy=1.15+.53*Math.sin(t*PI)
        this.shard(xx,yy,zz,r*d*.381,r*d*.586,j<2?shine:c,fade*d)
      }
      for(let j=0;j<7;j++){
        const t=p*1.13-.032*j
        if(t<0||t>1)continue
        this.shard(x+(tx-x)*t+.164*Math.sin(j*3),1.096+.672*Math.sin(t*PI)+.156*Math.sin(j*7),
          z+(tz-z)*t+.119*Math.cos(j*5),.024,.064,c,a)
      }
    }else if(f.kind==='cut'){
      const theta=Math.atan2(tx-x,tz-z)
      const reach=Math.max(.51,Math.min(2.32,Math.hypot(tx-x,tz-z)))*.84
      const angle=theta-1.238+1.172*p
      this.ring(x,.93,z,reach+.204,.196,c,.95*fade,angle,1.657,.015,.413,-.171,54)
      this.ring(x,.93,z,reach+.189,.043,shine,.99*fade,angle+.074,1.467,.827*fade,.413,-.171,54)
      for(let j=0;j<6;j++){
        const t=TAU*j/6+p
        this.shard(tx+.351*p*Math.sin(t),.945+Math.sin(PI*p)*.245+.286*Math.cos(j),
          tz+.274*p*Math.cos(t),.062*a,.125*a,j%2?shine:c,fade,.149*p*Math.sin(t))
      }
    }else if(f.kind==='arc'){
      const b=r*(1-a*a*.793)
      for(let j=0;j<3;j++){
        const w=TAU*j/3+p*4.099
        this.ring(x,.758,z,b,.336,c,fade*.91,w,1.89,0,.149,.232)
        this.ring(x,.76,z,b,.044,shine,fade,w+.09,1.58,fade,.149,.232)
      }
      this.ring(x,.064,z,b,.22,c,.72*a,0,TAU,.013)
    }else if(f.kind==='heal'||f.kind==='ward'||f.kind==='aura'){
      const b=(.287+.713*Math.sin(.541*PI*p))*r
      const h=f.kind==='ward'?1.432:.793
      this.ring(x,.079,z,b,.237*b,c,.738*fade,0,TAU,.016)
      this.ring(x,.073,z,b,.032,c,fade)
      this.ring(x,.219+.702*p,z,b*.833,.031,c,.817*a,time,TAU,.703*a,.13)
      for(let j=0;j<11;j++){
        const t=j*2.41+p,rad=b*(.46+.413*Math.sin(j*3.042)),flicker=Math.sin(PI*p)
        this.shard(x+rad*Math.sin(t),.128+h*p*(1+Math.cos(j)*.428),z+rad*Math.cos(t),
          .037*flicker,.126*flicker,j%3?c:shine,fade)
      }
    }else if(f.kind==='burst'){
      const b=r*(1-a*a*.91)
      this.ring(x,.109,z,b,.437*b,c,.73*a,0,TAU,.008)
      this.ring(x,.141,z,b,.054,shine,fade)
      this.ring(x,.348,z,b*.781,.031,c,.714*fade,0,TAU,.46,.243)
      const stage=Math.sin(p*PI)
      for(let j=0;j<17;j++){
        const t=TAU*j/17+.141*Math.sin(j),rad=b*(.749+.221*Math.sin(t*33))
        this.shard(x+rad*Math.sin(t),.175+.641*stage,z+rad*Math.cos(t),
          .077*stage,.89*stage*(1+.636*Math.cos(t*5)),j%4?c:shine,fade,.242*Math.sin(t))
      }
    }
  }

  /** Brass flows toward the Keeper only while a seal is intact. A low
   * catenary keeps both the line of fire and the party's faces readable. */
  private wardLinks(state:GameState){
    const t=state.reducedMotion?0:state.time
    for(const u of state.units){
      const seal=isSeal(u),aegis=u.id==='e2',duet=u.id==='g2'||u.id==='t0'
      if(u.hp<=0||(!seal&&!aegis&&!duet))continue
      const target=seal?'kami':aegis?'e1':u.id==='g2'?'g3':'t3'
      const boss=state.units.find(v=>v.id===target)
      if(!boss||boss.hp<=0)continue
      if(!seal&&(!u.active||u.stunned>0||duet&&(!boss.active||boss.stunned>0)))continue
      const x=u.x,z=u.z,dx=boss.x-x,dz=boss.z-z
      const length=Math.max(.001,Math.hypot(dx,dz))
      const px=dz/length,pz=-dx/length
      const n=Math.max(7,Math.min(26,Math.ceil(length*3)))
      const y=(d:number)=>1.204+(seal?.493:0)*d-(seal?.528:.34)*Math.sin(PI*d)
      const bright=aegis?color('#29bcd4'):color('#ffa023'),accent=aegis?tide:focus
      for(let j=0;j<n;j++){
        const da=j/n,db=(j+1)/n
        const xa=x+da*dx,za=z+da*dz,xb=x+db*dx,zb=z+db*dz
        for(let layer=0;layer<2;layer++) {
          const w=layer?.026:.083,h=layer?.034:.081,c=layer?shine:bright,a=layer?.964:.543
          this.point(xa+w*px,y(da)+h,za+w*pz,c,a)
          this.point(xb+w*px,y(db)+h,zb+w*pz,c,a)
          this.point(xa-w*px,y(da)-h,za-w*pz,c,a)
          this.point(xa-w*px,y(da)-h,za-w*pz,c,a)
          this.point(xb+w*px,y(db)+h,zb+w*pz,c,a)
          this.point(xb-w*px,y(db)-h,zb-w*pz,c,a)
        }
      }
      const count=Math.min(18,Math.ceil(length/.672))
      for(let j=0;j<count;j++){
        const phase=(j+t*1.823)%count/count,p=duet&&j%2?1-phase:phase
        this.shard(x+dx*p,y(p),z+dz*p,.093,.142,accent,1)
      }
      if(!seal){
        if(aegis)this.ring(boss.x,.076,boss.z,.731,.03,accent,.915)
        continue
      }
      this.ring(x,.076,z,.731,.03,focus,.915)
      this.teeth(x,z,.852,focus,.921,4,t*.347,.119)
    }
  }

  /** Wind carries one signature material per island. Low-density, seeded
   * paths avoid flicker, keep the tactical deck clear and stop on pause. */
  private ambient(state:GameState){
    const t=state.time
    if(state.reducedMotion){this.wakes=[];return}
    const map=MAPS[state.area]
    if(this.lastArea!==state.area||t<this.lastTime){
      this.wakes=[]
      this.lastStep.clear()
    }
    this.lastArea=state.area;this.lastTime=t
    if(state.area===0){
      const petal=color('#ffaca7'),lit=color('#ffe2c6')
      for(const o of map.obstacles)if(o.id==='plum'){
        for(let j=0;j<25;j++){
          const phase=t*(.131+.006*(j%7))+j*.383+o.x*.44
          const p=phase-Math.floor(phase)
          const x=o.x+2.81*Math.cos(j*8.47)+2.366*p+.331*Math.sin(phase*9.617)
          const y=4.277*(1-p)+.076*Math.sin(j+phase*13.223)
          const z=o.z+2.172*Math.sin(j*6.63)+1.91*p+.236*Math.sin(phase*7.14)
          const f=t*3.7+j*.71,h=.042*Math.sin(f),w=.041+.021*Math.sin(j)
          const alpha=Math.min(1,p*6,(1-p)*5)*.89
          this.point(x-w,y-h,z,lit,alpha)
          this.point(x+w*.186,y+.012,z+.033,petal,alpha)
          this.point(x+w,y+h,z,petal,alpha)
          this.point(x+w,y+h,z,petal,alpha)
          this.point(x+w*.186,y+.012,z+.033,petal,alpha)
          this.point(x,y-.025,z-.039,lit,alpha)
        }
      }
    }else if(state.area===1){
      for(const l of cascades){
        for(let j=0;j<13;j++){
          const p=(t*(.749+.106*(j%3))+j*.613)%1
          const d=3.117+1.218*p,u=l.w*.389*Math.sin(j*2.318)
          const x=l.x+l.dx*d+l.dz*u,z=l.z+l.dz*d-l.dx*u
          const a=Math.sin(PI*p)*.919,y=-.633-5.989*p
          this.shard(x,y,z,.027+.021*(j%2),.289+p*.77,j%2?tide:shine,a)
        }
        const x=l.x+4.216*l.dx,z=l.z+4.216*l.dz
        const p=(t*.736)%1
        this.ring(x,-6.673,z,.848+p*2.28,.054,shine,.73*(1-p),l.yaw-1.331,2.662)
      }
      for(let k=-2;k<=2;k++){
        const x=k*6.92,top=11.59-Math.abs(k)*2.32
        for(let j=0;j<12;j++){
          const p=(t*(.245+.028*(j%4))+.311*j+.162*k)%1
          const f=p<0?p+1:p
          const y=top-f*(top+5.584),z=-32.56+f*1.223
          const a=x+.288+.437*Math.sin(k*4.749+j*6.91)
          const alpha=.782*Math.sin(Math.PI*f)
          this.point(a-.042,y,z,shine,alpha)
          this.point(a+.051,y,z,shine,alpha)
          this.point(a,y+1.355,z-.098,shine,0)
        }
      }
      for(const o of map.obstacles)if(o.id==='pool')for(let j=0;j<3;j++){
        const p=(.51*t+.3333*j)%1
        const r=(.282+p*.613)*o.r
        this.ring(o.x,.15,o.z,r,.033,tide,.684*Math.sin(PI*p),j*.623+t*.19,2.76)
      }
    }else if(state.area===2){
      const ember=color('#ffad4c')
      for(const o of map.obstacles)if(o.id==='incense')for(let j=0;j<15;j++){
        const p=(t*(.243+.018*(j%3))+j*.276)%1
        const x=o.x+.469*Math.sin(t+j*2.341)+.739*p,z=o.z+.339*Math.cos(t+j*5.917)+.538*p
        this.shard(x,1.484+p*2.681,z,.032,.077,ember,.884*Math.sin(PI*p),.024)
      }
    }else if(state.area===3){
      const moon=color('#c8f7ff')
      for(const o of map.obstacles)if(o.id==='tidepool'){
        for(let j=0;j<12;j++){
          const u=t*.198+j*2.391+o.z,r=o.r*(.315+.517*Math.sin(j*16.71))
          const pulse=.5+.5*Math.cos(j+t*2.467)
          this.shard(o.x+Math.cos(u)*r,.665+.354*Math.sin(t*1.35+o.x+j),o.z+Math.sin(u)*r,
            .02+.009*pulse,.065,moon,.328+.644*pulse)
        }
      }
      // Draw moving wakes only on submerged stone, never over the high planks.
      for(const u of state.units){
        if(u.faction!=='party'||u.hp<=0||u.anim!=='run'||onCauseway(u.x,u.z))continue
        const last=this.lastStep.get(u.id)??-1
        if(t-last<.225)continue
        this.lastStep.set(u.id,t)
        const side=this.wakes.length%2?-.121:.121
        this.wakes.push({x:u.x+Math.cos(u.yaw)*side,z:u.z-Math.sin(u.yaw)*side,birth:t})
      }
      while(this.wakes.length&&this.wakes[0].birth<t-.745)this.wakes.shift()
      for(const v of this.wakes){
        const p=(t-v.birth)/.745,r=.083+.379*(1-(1-p)**2)
        this.ring(v.x,.022,v.z,r,.014+.019*(1-p),moon,.64*(1-p),.289,4.669,.364*(1-p),0,0,22)
        if(p<.57)this.ring(v.x,.021,v.z,r*.728,.013,tide,.39*(1-p/.57),4.19,2.984)
      }
    }
  }

  update(state:GameState){
    this.n=0
    this.quay=state.area===0
    const now=state.time
    for(const h of state.hazards){
      const f=1-h.left/h.total, {x,z,r}=h,c=h.kind==='mend'?tide:h.kind==='drain'?violet:danger
      const opacity=.243+.049*Math.sin(now*10)
      this.ring(x,.04,z,r,r,c,opacity+.086,0,TAU,opacity,0,0,60)
      this.ring(x,.055,z,r,.086,c,.93,0,TAU,.91,0,0,60)
      this.ring(x,.062,z,r*(.081+.919*f),.079,shine,.87)
      this.teeth(x,z,r-.13,c,.939,12,.035*now,.339)
      if(h.counterseal){
        const {x,z,r,held}=h.counterseal,gold=color('#ffc141')
        // A double seal and an inset diamond distinguish the safe spot from
        // the red stamp even without colour. The white rim tracks possession.
        this.ring(x,.044,z,r,r,gold,.52,0,TAU,.19)
        this.ring(x,.052,z,r,.104,gold,1)
        this.ring(x,.058,z,r-.18,.037,shine,.95)
        this.ring(x,.061,z,r*.62,.11,focus,1,0,TAU,1,0,0,4)
        this.shard(x,.34,z,.19,.30,gold,1)
        if(held)this.ring(x,.071,z,r,.16,shine,1,0,TAU*held/HOLD_SECONDS)
      }
    }
    if(state.preview){
      const {x,z,r,color:hex}=state.preview,c=color(hex)
      this.ring(x,.048,z,r,r,c,.28,0,TAU,.08)
      this.ring(x,.052,z,r,.046,c,.998)
      this.ring(x,.054,z,r-.052,.014,shine,.94)
      this.teeth(x,z,r-.077,shine,.82,8,now*.196,.194)
    }
    for(const u of state.units){
      if(u.hp<=0)continue
      const {x,z}=u
      const selected=state.selected.includes(u.id)
      const target=state.target===u.id
      const r=u.r*(u.kind==='warden'?1.31:1.38), c=target?danger:tones[u.id]||focus
      if(selected||target) {
        this.ring(x,.035,z,r+.038,.112,ink,.82)
        this.ring(x,.038,z,r+.021,.066,c,1)
        this.ring(x,.04,z,r-.057,.014,shine,.97)
        this.teeth(x,z,r+.131,c,.99,target?4:1,target?now*.74:u.yaw,.123)
        if(target)this.ring(x,.043,z,r+.136,.019,c,.9)
      }
      if(u.marked>0||u.taunt>0){
        this.ring(x,.047,z,r+.21,.032,u.marked>0?tide:danger,.9)
        this.teeth(x,z,r+.19,shine,.827,5,now,.118)
      }
      if(u.shield>0||u.ward>0){
        for(let j=0;j<3;j++){
          const t=TAU*j/3+now*1.241
          this.ring(x,.761,z,r+.178,.044,focus,.951,t,1.331,.657,.195,.172)
          this.shard(x+(r+.179)*Math.sin(t),.764+.194*Math.sin(t)+.175*Math.cos(t),
            z+(r+.179)*Math.cos(t),.057,.127,focus,.915)
        }
      }
      if(u.stunned>0){
        for(let j=0;j<4;j++){
          const t=j*PI/2+now*3
          this.shard(x+.284*Math.sin(t),u.kind==='warden'?3.81:2.142,z+.211*Math.cos(t),.055,.088,focus,.971)
        }
      }
    }
    this.wardLinks(state)
    for(const f of state.fx)this.animate(f,now)
    this.ambient(state)
    this.root.visible=this.n>0
    this.geometry.setDrawRange(0,Math.floor(this.n/3)*3)
    for(const attr of [this.pos,this.rgba]){
      attr.clearUpdateRanges()
      if(this.n>0) {
        attr.addUpdateRange(0,this.n*attr.itemSize)
        attr.needsUpdate=true
      }
    }
  }
  dispose(){
    this.geometry.dispose()
    this.material.dispose()
    this.root.removeFromParent()
  }
}
