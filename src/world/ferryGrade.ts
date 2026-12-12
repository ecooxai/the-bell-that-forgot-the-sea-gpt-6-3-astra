import {FERRY,floorAt} from '../ferry'

const {ramp}=FERRY
const middle=(ramp.z0+ramp.z1)*.5
/** Only footprints and decal edges can slightly overhang the rail.
 * Extend the nearby plane to those vertices instead of snapping to sea
 * level. Actor centres and picking always use the actual walkable floor. */
export function gradeHeight(x:number,z:number){
  if(z<17.76)return 0
  return floorAt(0,Math.max(ramp.x0,Math.min(ramp.x1,x)),middle)
}
export function gradeAt(x:number,z:number){
  if(z<ramp.z0-.5||z>ramp.z1+.5)return 0
  return (gradeHeight(x+.207,z)-gradeHeight(x-.207,z))/.414
}
