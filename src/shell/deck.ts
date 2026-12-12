import {FERRY} from '../ferry'
import type {Ray} from 'three/webgpu'
import type {Point} from '../types'

const {top,ramp,landing,y}=FERRY
const slope=y/(ramp.x1-ramp.x0)
type Bounds={x0:number;x1:number;z0:number;z1:number}
const inside=(p:Point,r:Bounds)=>p.x>=r.x0-1e-7&&p.x<=r.x1+1e-7&&p.z>=r.z0-1e-7&&p.z<=r.z1+1e-7

/** Intersect the three finite floor surfaces in the same coordinates as the
 * world mesh. A ray can hit a second surface farther on, notably when looking
 * back up the slope from the ferry. The nearest positive distance wins. */
export function ferryHit({origin:o,direction:d}:Ray):Point|null{
  let distance=Infinity,hit:Point|null=null
  const surface=(time:number,bounds?:Bounds)=>{
    if(!(time>=0&&time<distance))return
    const p={x:o.x+d.x*time,z:o.z+d.z*time}
    if(bounds?!inside(p,bounds):p.z>16.52&&!inside(p,top))return
    distance=time;hit=p
  }
  surface(-o.y/d.y)
  surface((slope*(o.x-ramp.x0)-o.y)/(d.y-slope*d.x),ramp)
  surface((y-o.y)/d.y,landing)
  return hit
}
