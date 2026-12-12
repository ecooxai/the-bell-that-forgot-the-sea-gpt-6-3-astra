import type {Counterseal,Point,Unit} from '../types'
import {clamp,distance} from './codex'
import {directWalk,valid} from './motion'

// A flank the party can walk to without crossing water. Reject both the
// stamp itself and the line of a straight charge from any party member.
export function placeCounterseal(area:number,party:Unit[],stamp:Point,redRadius:number){
  let best:Counterseal|undefined,score=Infinity
  const clearCharge=(p:Point,u:Unit,r:number)=>{
    const x=stamp.x-u.x,z=stamp.z-u.z
    const k=clamp(((p.x-u.x)*x+(p.z-u.z)*z)/(x*x+z*z||1),0,1)
    return Math.hypot(p.x-u.x-k*x,p.z-u.z-k*z)>r+.45
  }
  for(const r of [1.4,1.1]){
    for(const u of party)for(const d of [3,2.5,3.75,4.5])for(let i=0;i<24;i++){
      const angle=i*Math.PI/12
      const p={x:u.x+d*Math.cos(angle),z:u.z+d*Math.sin(angle)}
      if(distance(p,stamp)<redRadius+r+.17||!valid(area,p,r)||!directWalk(area,u,p))continue
      if(party.some(a=>distance(a,p)<2.1||!clearCharge(p,a,r)))continue
      // Favour a short sideways diversion that is reachable even when
      // another hero is selected. Prefer a full circle on the wider planks.
      const cost=party.reduce((sum,a)=>sum+Math.abs(distance(a,p)-3)+(directWalk(area,a,p)?0:5),0)
        +Math.abs(distance(p,stamp)-redRadius-r)*.45
      if(cost<score){best={...p,r,held:0};score=cost}
    }
    if(best)return best
  }
}
