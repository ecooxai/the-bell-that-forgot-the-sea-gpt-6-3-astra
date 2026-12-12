/** Repeated, in-engine articulation checks. Reports signed floor distance in
 * model metres, sampling the full weighted skin at sixty steps per second. */
import * as T from 'three/webgpu'
import {initialState,makeUnit} from '../src/game/codex'
import {Actor} from '../src/world/actors'
import {inkMaterial} from '../src/world/ink'
import type {Kind,Anim} from '../src/types'

export function contact(){
  const report:any[]=[]
  const mat=inkMaterial()
  for(const kind of ['nagi','ren','mio'] as Kind[]){
    for(const anim of ['idle','run','attack','cast','hurt','dead'] as Anim[]){
      const state=initialState()
      const unit=makeUnit({id:kind,kind,x:0,z:0,yaw:0},0)
      const actor=new Actor(kind,mat)
      const figure=actor.root.children.find((c:any)=>c.isSkinnedMesh) as T.SkinnedMesh
      const {bones,boneInverses}=figure.skeleton
      const index=figure.geometry.getAttribute('skinIndex')
      const points=figure.geometry.getAttribute('position')
      const weight=figure.geometry.getAttribute('skinWeight'),other=new T.Vector3()
      const transform=bones.map(()=>new T.Matrix4())
      const low=bones.map(()=>1000),at=bones.map(()=>-1)
      const current=low.slice()
      const watch:number[][]=[]
      const staged:any[]=[]
      const p=new T.Vector3()
      const dt=1/60
      for(let frame=-12;frame<(anim==='dead'?80:anim==='idle'?141:anim==='run'?63:44);frame++){
        unit.anim=frame<0&&anim!=='run'?'idle':anim
        unit.animTime=Math.max(0,dt*frame)
        state.time=(frame+12)*dt
        actor.update(unit,state,dt)
        if(frame<0)continue
        actor.root.updateMatrixWorld(true)
        for(let j=0;j<bones.length;j++){
          transform[j].multiplyMatrices(bones[j].matrixWorld,boneInverses[j])
          current[j]=1000
        }
        for(let j=0;j<points.count;j++){
          const k=index.getX(j)
          p.fromBufferAttribute(points,j).applyMatrix4(transform[k])
          const w=weight.getY(j)
          if(w)p.lerp(other.fromBufferAttribute(points,j).applyMatrix4(transform[index.getY(j)]),w)
          if(p.y<current[k])current[k]=p.y
        }
        for(let j=0;j<bones.length;j++){
          if(current[j]<low[j]){low[j]=current[j];at[j]=frame}
        }
        if(anim==='dead'&&frame%4===0)staged.push({frame,y:Object.fromEntries(bones.map((b,j)=>[b.name,+current[j].toFixed(3)]))})
        if(anim==='run') watch.push([frame,...['foot-1','foot1','item-1'].map(key=>+current[bones.findIndex(b=>b.name===key)].toFixed(4))])
      }
      const distances=Object.fromEntries(bones.flatMap((b,j)=>low[j]<-.032||b.name.startsWith('foot')||b.name==='item-1'?[[b.name,[+low[j].toFixed(4),at[j]]]]:[]))
      report.push({kind,anim,distances,watch,staged})
      actor.dispose()
    }
  }
  mat.dispose()
  return report
}
