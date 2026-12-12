import type {GameState} from '../types'

/**
 * First-contact composition for the Keeper and its two linked seals.
 * Work in camera basis vectors. For each point a screen-edge inequality is
 * linear in eye distance, so the four outer bounds give an exact fit without
 * a projection loop. This runs once on entry or when the viewport changes.
 */
export function sealComposition(state:GameState,w:number,h:number,yaw:number,pitch:number,fov:number,base:number){
  const short=h<480,small=w<550
  const top=Math.min(h*.28,short?88:small?162:151)
  const bottom=Math.min(h*.46,short?156:small?228:258)
  const edge=Math.min(w*.19,small?48:62)
  const focal=h*.5/Math.tan(fov*Math.PI/360)
  const half=(w/2-edge)/focal,up=(h/2-top)/focal,down=(h/2-bottom)/focal
  const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
  let r=-Infinity,l=Infinity,u=-Infinity,d=Infinity
  for(const actor of state.units){
    if(actor.hp<=0||actor.faction!=='party'&&!['b1','b2','kami'].includes(actor.id))continue
    const right=actor.x*c-actor.z*s, depth=actor.x*s+actor.z*c
    const height=actor.id==='kami'?3.95:actor.faction==='party'?2.18:2.54
    for(const y of [0,height]){
      const toward=y*sp+depth*cp,vertical=y*cp-depth*sp
      r=Math.max(r,right+half*toward);l=Math.min(l,right-half*toward)
      u=Math.max(u,vertical+up*toward);d=Math.min(d,vertical-down*toward)
    }
  }
  if(!Number.isFinite(r))return null
  const distance=Math.max(base,(r-l)/(half*2),(u-d)/(up+down))
  const horizontal=(l+r)/2,lift=(u+d+(down-up)*distance)/2
  return {x:c*horizontal-s*sp*lift,y:cp*lift,z:-s*horizontal-c*sp*lift,distance}
}
