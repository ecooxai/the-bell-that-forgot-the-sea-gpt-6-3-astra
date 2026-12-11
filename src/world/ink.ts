import * as T from 'three/webgpu'
import { attribute, vec3, normalWorld, smoothstep, mix, max, dot } from 'three/tsl'

/**
 * Small surface modeller. Profiles follow local +Y. A path section stores a
 * centre, width and optional depth. Its frame follows the tangent, so tapering
 * a curved piece of hair, an awning seam or the mouth of a bell is the same
 * operation. A batch compiles to a single indexed surface.
 */
export type P = [number, number, number]
export type Ring = [y:number, rx:number, rz?:number, x?:number, z?:number]
export type Section = [x:number, y:number, z:number, w:number, d?:number]
export const V = T.Vector3
export const PI = Math.PI, TAU = PI * 2
const colors = new Map<string, T.Color>()
const tint = (c:string) => {
  if (!colors.has(c)) colors.set(c, new T.Color(c))
  return colors.get(c)!
}

export function inkMaterial() {
  // Linear-light pigment with a two-step, cool occlusion band and a warm
  // upper plane. Normals follow articulated joints on both graphics backends.
  const m = new T.MeshBasicNodeMaterial()
  const c = attribute('pigment', 'vec3')
  const n = normalWorld
  const l = dot(n, vec3(-.46, .8, .38))
  const light = mix(vec3(.64, .69, .81), vec3(1, .99, .955), smoothstep(.08, .14, l))
  const rim = smoothstep(.79, .91, l)
  m.colorNode = c.mul(light).mul(max(n.y.mul(.09).add(.95), .82)).add(
    c.mul(vec3(.12,.1,.075)).mul(rim))
  return m
}

export class Ink {
  constructor(public coarse=false) {}
  private sides(n:number) {
    return this.coarse&&n>5 ? Math.max(5,Math.round(n*.66)) : n
  }
  p:number[] = []
  i:number[] = []
  c:number[] = []
  outline:number[] = []
  joint:number[] = []
  bone = 0
  private matrix = new T.Matrix4()
  private scratch = new V()
  private tone = tint('#fff')
  private stroke = 0

  // Local transforms nest and are baked before upload.
  at(pos:P, yaw:number, build:()=>void, scale:P=[1,1,1], pitch=0, roll=0) {
    const saved = this.matrix
    this.matrix = saved.clone().multiply(new T.Matrix4().compose(
      new V(...pos), new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')), new V(...scale)
    ))
    build()
    this.matrix = saved
  }
  private brush(color:string, ink=0) {
    this.tone = tint(color)
    this.stroke = this.coarse&&ink<.0032?0:ink
    return this.p.length/3
  }
  private point(x:number,y:number,z:number,gain=1) {
    const t = this.scratch.set(x,y,z).applyMatrix4(this.matrix)
    this.p.push(t.x,t.y,t.z)
    this.c.push(this.tone.r*gain, this.tone.g*gain, this.tone.b*gain)
    this.outline.push(this.stroke)
    this.joint.push(this.bone)
  }
  private join(a:number, n:number, loops:number, closed=true) {
    const step = closed ? n : n+1
    for (let j=0;j<loops;j++) for(let k=0;k<n;k++) {
      const l = a+j*step+k, r = a+j*step+(k+1)%step
      this.i.push(l,r,l+step, r,r+step,l+step)
    }
  }
  private caps(a:number,n:number,loops:number) {
    const b = a+n*loops
    for(let k=1;k<n-1;k++) this.i.push(a,a+k+1,a+k, b,b+k,b+k+1)
  }
  loft(color:string, rings:Ring[], n=12, ink=0, cap=true, gradient=0) {
    n=this.sides(n)
    const a = this.brush(color,ink)
    rings.forEach(([y,w,d=w,x=0,z=0],j)=>{
      for(let k=0;k<n;k++) {
        const angle=k*TAU/n
        this.point(x+Math.sin(angle)*w,y,z+Math.cos(angle)*d, 1-gradient*(1-j/(rings.length-1)))
      }
    })
    this.join(a,n,rings.length-1)
    if(cap)this.caps(a,n,rings.length-1)
  }
  orb(c:string, x:number,y:number,z:number, w:number,h=w,d=w, n=10, ink=0, rings=Math.ceil(n*.58),gradient=0) {
    if(this.coarse)rings=Math.max(3,Math.round(rings*.69))
    const lines:Ring[]=[]
    for(let j=0;j<=rings;j++) {
      const ang = (j/rings-.5)*PI*.995
      lines.push([y+Math.sin(ang)*h,Math.cos(ang)*w,Math.cos(ang)*d,x,z])
    }
    this.loft(c,lines,n,ink,true,gradient)
  }
  path(c:string, pts:Section[], n=8, ink=0, cap=true, gradient=0) {
    n=this.sides(n)
    const a = this.brush(c,ink)
    const t=new V(), u=new V(1,0,0), v=new V()
    for(let j=0;j<pts.length;j++) {
      const [x,y,z,w,d=w]=pts[j]
      const b=pts[Math.max(0,j-1)], e=pts[Math.min(pts.length-1,j+1)]
      t.set(e[0]-b[0],e[1]-b[1],e[2]-b[2]).normalize()
      if(Math.abs(u.dot(t))>.999)u.set(0,0,1)
      if(Math.abs(u.dot(t))>.999)u.set(0,1,0)
      v.crossVectors(u,t).normalize()
      u.crossVectors(t,v).normalize()
      for(let k=0;k<n;k++) {
        const s=Math.sin(k*TAU/n)*w, q=Math.cos(k*TAU/n)*d
        this.point(x+u.x*s+v.x*q,y+u.y*s+v.y*q,z+u.z*s+v.z*q,1-gradient*(1-j/(pts.length-1)))
      }
    }
    this.join(a,n,pts.length-1)
    if(cap)this.caps(a,n,pts.length-1)
  }
  lock(color:string,pts:Section[],n=8,ink=0,samples=2) {
    if(this.coarse)samples=1
    const curve:Section[]=[]
    for(let j=0;j<pts.length-1;j++){
      const p=pts[Math.max(0,j-1)], a=pts[j], b=pts[j+1], q=pts[Math.min(pts.length-1,j+2)]
      for(let i=0;i<samples;i++){
        const f=i/samples
        const c:Section=[0,0,0,0,0]
        for(let k=0;k<5;k++){
          const x=a[k]??a[3],y=b[k]??b[3]
          const m=.5*(y-(p[k]??p[3])),n=.5*((q[k]??q[3])-x)
          c[k]=x+f*(m+f*(3*(y-x)-2*m-n+f*(2*(x-y)+m+n)))
        }
        curve.push(c)
      }
    }
    curve.push(pts[pts.length-1])
    this.path(color,curve,n,ink)
  }
  stick(c:string, a:P,b:P,r:number,r2=r,n=8,ink=0) {
    this.path(c,[[...a,r],[...b,r2]],n,ink)
  }
  /** Ring lies in XY by default. A pitch of PI/2 places it in XZ. */
  ring(c:string,x:number,y:number,z:number,r:number,t:number,n=24, pitch=0, start=0, sweep=TAU,depth=t) {
    if(this.coarse)n=Math.max(8,Math.round(n*.67))
    const out:Section[]=[]
    for(let k=0;k<=n;k++) {
      const a=start+sweep*k/n
      out.push([Math.sin(a)*r,Math.cos(a)*r,0,depth,t])
    }
    // Tangent frame starts along Z for this planar curve.
    this.at([x,y,z],0,()=>this.path(c,out,6,0,sweep!==TAU),[1,1,1],pitch)
  }
  /** Surface sampled in UV order. Positive normal follows dU cross dV. */
  patch(c:string,m:number,n:number, fn:(u:number,v:number)=>P, both=false, gradient=0) {
    if(this.coarse&&m>6)m=Math.round(m*.667)
    const a=this.brush(c), first=this.i.length
    for(let j=0;j<=n;j++)for(let k=0;k<=m;k++){
      const [x,y,z]=fn(k/m,j/n)
      this.point(x,y,z,1-gradient*(1-j/n))
    }
    this.join(a,m,n,false)
    if(both) {
      const d=this.p.length/3-a, end=this.i.length
      for(let j=0;j<d;j++){
        const k=(a+j)*3
        this.p.push(this.p[k],this.p[k+1],this.p[k+2])
        this.c.push(this.c[k],this.c[k+1],this.c[k+2])
        this.outline.push(0)
        this.joint.push(this.bone)
      }
      for(let j=first;j<end;j+=3)this.i.push(this.i[j]+d,this.i[j+2]+d,this.i[j+1]+d)
    }
  }
  quad(c:string,a:P,b:P,e:P,d:P,both=false) {
    const o=this.brush(c)
    for(const p of [a,b,e,d])this.point(...p)
    this.i.push(o,o+1,o+2,o,o+2,o+3)
    if(both){
      for(const p of [a,b,e,d])this.point(...p)
      this.i.push(o+4,o+6,o+5,o+4,o+7,o+6)
    }
  }
  box(c:string,x:number,y:number,z:number,w:number,h:number,d:number) {
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,f=z+d*.5,k=z-d*.5
    this.quad(c,[l,b,f],[r,b,f],[r,t,f],[l,t,f])
    this.quad(c,[r,b,k],[l,b,k],[l,t,k],[r,t,k])
    this.quad(c,[r,b,f],[r,b,k],[r,t,k],[r,t,f])
    this.quad(c,[l,b,k],[l,b,f],[l,t,f],[l,t,k])
    this.quad(c,[l,t,f],[r,t,f],[r,t,k],[l,t,k])
    this.quad(c,[l,b,k],[r,b,k],[r,b,f],[l,b,f])
  }
  mesh(material:T.Material):T.Mesh {
    return new T.Mesh(this.geometry(),material)
  }
  geometry(skin=false) {
    // Rigid inverted hulls are part of the same draw as their source surface.
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setIndex(this.i)
    g.computeVertexNormals()
    if(this.outline.some(v=>v>0)) {
      const normals=Array.from(g.getAttribute('normal').array)
      const lookup:number[]=[], ink=tint('#282239')
      for(let j=0;j<this.outline.length;j++) if(this.outline[j]>0) {
        lookup[j]=this.p.length/3
        for(let k=j*3;k<j*3+3;k++) {
          this.p.push(this.p[k]+normals[k]*this.outline[j])
          normals.push(-normals[k])
        }
        this.c.push(ink.r,ink.g,ink.b)
        this.joint.push(this.joint[j])
      }
      const end=this.i.length
      for(let j=0;j<end;j+=3) if(lookup[this.i[j]]!==undefined) {
        this.i.push(lookup[this.i[j]],lookup[this.i[j+2]],lookup[this.i[j+1]])
      }
      g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
      g.setIndex(this.i)
    }
    g.setAttribute('pigment',new T.Float32BufferAttribute(this.c,3))
    if(skin) {
      const joints=new Uint16Array(this.joint.length*4)
      const weights=new Float32Array(this.joint.length*4)
      for(let j=0;j<this.joint.length;j++){ joints[j*4]=this.joint[j];weights[j*4]=1 }
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    }
    return g
  }
}

export function seeded(seed:number) {
  return () => {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/0x100000000
  }
}
