import type {Point} from '../types'
import {FERRY} from '../ferry'
import {clamp} from './codex'

type Zone={x0:number,x1:number,z0:number,z1:number}
// Shrink exposed edges by the actor radius. The internal seams extend
// along the gangway so a whole footprint can turn at each corner.
const cache=new Map<number,Zone[]>()
function zones(r:number){
  let list=cache.get(r)
  if(!list){
    const {top:a,ramp:b,landing:c}=FERRY
    list=[
      {x0:a.x0+r,x1:a.x1-r,z0:a.z0,z1:a.z1-r},
      {x0:b.x0-r,x1:b.x1+r,z0:b.z0+r,z1:b.z1-r},
      {x0:c.x0+r,x1:c.x1-r,z0:c.z0+r,z1:c.z1-r},
    ]
    cache.set(r,list)
  }
  return list
}
export function onDock(p:Point,r:number){
  return zones(r).some(q=>p.x>=q.x0-1e-9&&p.x<=q.x1+1e-9&&p.z>=q.z0-1e-9&&p.z<=q.z1+1e-9)
}
export function nearestDock(p:Point,upper:Point,r:number){
  let best=upper,d=(upper.x-p.x)**2+(upper.z-p.z)**2
  for(const q of zones(r)){
    const x=clamp(p.x,q.x0,q.x1),z=clamp(p.z,q.z0,q.z1)
    const next=(x-p.x)**2+(z-p.z)**2
    if(next<d){best={x,z};d=next}
  }
  return best
}
// Intersect a proposed sweep with the convex cells in path order. Between
// two individually valid points the line must be supported for its full
// length, even at the two inside corners or on a diagonal across the sea.
export function ferrySweep(a:Point,b:Point,r:number){
  const edge=16-r
  if(a.z<=edge&&b.z<=edge)return true
  const dx=b.x-a.x,dz=b.z-a.z
  let start=0,end=1
  if(a.z<=edge)start=(edge-a.z)/dz
  if(b.z<=edge)end=(edge-a.z)/dz
  const cells=zones(r)
  for(let i=0;i<cells.length;i++){
    const q=cells[dx>=0?i:cells.length-1-i]
    let lo=0,hi=1
    if(Math.abs(dx)<1e-10){
      if(a.x<q.x0-1e-9||a.x>q.x1+1e-9)continue
    }else{
      lo=Math.max(lo,((dx>0?q.x0:q.x1)-a.x)/dx)
      hi=Math.min(hi,((dx>0?q.x1:q.x0)-a.x)/dx)
    }
    if(Math.abs(dz)<1e-10){
      if(a.z<q.z0-1e-9||a.z>q.z1+1e-9)continue
    }else{
      lo=Math.max(lo,((dz>0?q.z0:q.z1)-a.z)/dz)
      hi=Math.min(hi,((dz>0?q.z1:q.z0)-a.z)/dz)
    }
    if(lo<=start+1e-9&&hi>=start-1e-9){
      start=Math.max(start,hi)
      if(start>=end-1e-9)return true
    }
  }
  return false
}
