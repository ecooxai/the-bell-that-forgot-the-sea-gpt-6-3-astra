/** Evaluate each original skinned vertex against the real ferry surface. */
import * as T from 'three/webgpu'
import {writeFileSync} from 'node:fs'
import {initialState,makeUnit} from '../src/game/codex.ts'
import {Actor} from '../src/world/actors.ts'
import {inkMaterial} from '../src/world/ink.ts'
import {gradeHeight} from '../src/world/ferryGrade.ts'
const matrix=process.env.CROSS==='matrix',cross=Boolean(process.env.CROSS)
const report=[],mat=inkMaterial()
for(const kind of ['nagi','ren','mio']){
 for(const motion of cross?['run']:['idle','run']){
  const worst={foot:10,item:10,body:10},high={foot:-10,item:-10},detail={}
  for(const pass of matrix?[0,1,2,3,4,5]:[0])for(const i of cross?[2,6]:[0,1,2,3,4,5,6,7]){
   const yaw=i*Math.PI*.25
   const actor=new Actor(kind,mat)
   const figure=actor.root.children.find(o=>o.isSkinnedMesh)
   const {bones,boneInverses}=figure.skeleton,index=figure.geometry.getAttribute('skinIndex'),pos=figure.geometry.getAttribute('position')
   const weight=figure.geometry.getAttribute('skinWeight'),other=new T.Vector3()
   const transformed=bones.map(()=>new T.Matrix4()),y=bones.map(()=>1)
   const samples=[]
   for(let j=0;j<pos.count;j++){
     if(pos.getY(j)<1.03||bones[index.getX(j)].name==='item-1')samples.push(j)
   }
   const state=initialState(),u=makeUnit({id:kind,kind,x:1.5,z:21.5,yaw},0)
   const p=new T.Vector3()
   const speed=matrix?u.speed*(kind==='nagi'&&pass>2?1.18:1):4.2
   const dt=1/(matrix?[30,60,90][pass%3]:60)
   const pad=matrix?.577*(pass%3):0
   for(let j=0;j<(matrix?Math.ceil((12.6+2*pad)/speed/dt):cross?188:42);j++){
    const t=j*dt
    if(cross)u.x=(i===2?-4.8-pad:7.8+pad)+(i===2?1:-1)*t*speed
    state.time=t;u.anim=motion;u.animTime=t
    actor.update(u,state,dt)
    actor.root.updateMatrixWorld(true)
    for(let m=0;m<bones.length;m++){
      transformed[m].multiplyMatrices(bones[m].matrixWorld,boneInverses[m])
      y[m]=9
    }
    for(const k of samples){
      const m=index.getX(k)
      p.fromBufferAttribute(pos,k).applyMatrix4(transformed[m])
      const w=weight.getY(k)
      if(w)p.lerp(other.fromBufferAttribute(pos,k).applyMatrix4(transformed[index.getY(k)]),w)
      const d=p.y-gradeHeight(p.x,p.z)
      if(y[m]>d)y[m]=d
    }
    let contact=999
    for(let m=0;m<bones.length;m++){
      const label=bones[m].name,key=label.startsWith('foot')?'foot':label.startsWith('item')?'item':'body'
      if(key==='foot')contact=Math.min(contact,y[m])
      if(worst[key]>y[m]){
        worst[key]=+y[m].toFixed(4)
        detail[key]=[label,i,j,pass,+u.x.toFixed(4)]
      }
    }
    if(contact>high.foot)high.foot=+contact.toFixed(4)
   }
   actor.dispose()
  }
  const row={kind,motion,worst,high:high.foot,detail}
  report.push(row)
  console.log(kind,motion,JSON.stringify(row))
 }
}
writeFileSync('tmp/atelier/grade'+(process.argv[2]||'')+'.json',JSON.stringify(report,null,2))
mat.dispose()
