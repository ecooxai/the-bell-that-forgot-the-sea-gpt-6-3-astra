/** The south ferry occupies an extension of the original Kite Quay footprint.
 * Its three non-overlapping elevations give each floor point one height. */
export const FERRY={
  top:{x0:-8,x1:-3,z0:15,z1:23.5},
  ramp:{x0:-3,x1:6,z0:19.5,z1:23.5},
  landing:{x0:6,x1:13.5,z0:18.5,z1:25.5},
  y:-4.68
} as const

export function floorAt(area:number,x:number,z:number):number{
  if(area!==0||z<=16)return 0
  const {ramp,landing,y}=FERRY
  if(x>=landing.x0&&x<=landing.x1&&z>=landing.z0&&z<=landing.z1)return y
  if(x>ramp.x0&&x<ramp.x1&&z>=ramp.z0&&z<=ramp.z1)return y*(x-ramp.x0)/(ramp.x1-ramp.x0)
  return 0
}
