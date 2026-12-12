import type {Bone} from 'three/webgpu'
import type {Kind} from '../types'

const phase=(time:number,a:number,b:number)=>{
  const t=Math.min(1,Math.max(0,(time-a)/(b-a)))
  return t*t*(3-2*t)
}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t

/**
 * Personal recovery poses. The knight takes his weight on a bent knee, the
 * courier rolls away from the blow, and the singer sinks against her sleeve.
 * End poses and secondary motion are sampled from this same rig for GLB.
 */
export function settle(kind:Kind,B:Record<string,Bone>,time:number){
  const brace=phase(time,.043,.261)
  const down=phase(time,.067,kind==='nagi'?.661:.768)
  const settle=phase(time,.359,.956)
  const hip=phase(time,.037,.617)
  const drop=phase(time,.123,.713)
  const impact=Math.sin(Math.PI*phase(time,.462,.864))
  const pose=(bone:string,x:number,y=0,z=0,f=down)=>{
    const r=B[bone].rotation
    r.set(lerp(r.x,x,f),lerp(r.y,y,f),lerp(r.z,z,f),'YXZ')
  }
  const root=B.root,hips=B.hips
  const anchorFoot=(s:number,thigh:number,toe:number,ankle:number)=>{
    const leg=B['leg'+s],shin=B['shin'+s],foot=B['foot'+s]
    const angle=lerp(leg.rotation.x,thigh,Math.sqrt(hip))
    leg.rotation.x=angle
    const knee=hips.position.y-.014-.411*Math.cos(angle)-.012*Math.sin(angle)
    const elevation=lerp(.11,ankle,hip)+(kind==='ren'&&s<0?.043*Math.sin(Math.PI*hip):0)
    const shinAngle=(kind==='mio'?-1:1)*Math.acos(Math.max(-1,Math.min(1,(knee-elevation)/.3783)))-.039
    shin.rotation.x=shinAngle-angle
    foot.rotation.x=toe*hip-shinAngle
  }
  if(kind==='ren'){
    root.position.y=0
    hips.position.y=.91-.369*hip-.006*impact
    hips.position.z=-.049*drop
    pose('root',0,0,0,1)
    pose('hips',0,-.082,.019)
    pose('spine',.539+.123*impact,-.066,.137)
    pose('head',.46+.133*impact,.211,-.219,settle)
    pose('cape',-.094-.071*impact,-.086,.164)
    pose('leg-1',-.214,0,-.101,hip)
    pose('shin-1',2.086,0,0,hip)
    pose('foot-1',-.594,0,0,hip)
    pose('leg1',-1.425,.168,.169,hip)
    pose('shin1',1.397,0,0,hip)
    pose('foot1',.039,.12,-.153,hip)
    anchorFoot(-1,-.214,1.278,.244)
    anchorFoot(1,-1.425,.03,.117)
    pose('hem1',-1.041,.081,.091)
    pose('hem-1',-.124,-.136,-.062)
    pose('arm-1',-.416,.324,-.491,brace)
    pose('elbow-1',-.338,0,0,brace)
    pose('hand-1',0,0,.131,brace)
    pose('item-1',.344-.152*impact,-.227,.307,brace)
    pose('arm1',-.345,.138,.381,brace)
    pose('elbow1',-.799,0,0,brace)
    pose('hand1',0,-.193,-.125,brace)
    pose('item1',.328,-.183,-.198,brace)
  }else if(kind==='mio'){
    root.position.y=0
    hips.position.y=.91-.64*hip
    hips.position.z=-.217*drop
    pose('root',0,.042,0,1)
    pose('hips',0,-.286,-.024)
    pose('spine',.42+.118*impact,.264,-.417)
    pose('head',.461,.187,.244,settle)
    pose('tail',-.769,-.121,.239,settle)
    pose('leg-1',-1.752,-.074,-.086,hip)
    pose('shin-1',.648,0,0,hip)
    pose('foot-1',.226,-.187,.041,hip)
    pose('leg1',-1.926,.479,.191,hip)
    pose('shin1',.908,0,0,hip)
    pose('foot1',.013,.386,.179,hip)
    anchorFoot(-1,-1.752,-.88,.144)
    anchorFoot(1,-1.926,-1.005,.145)
    pose('hem-1',-1.632,.026,.073,Math.sqrt(hip))
    pose('hem1',-1.667,.296,.039)
    pose('arm-1',-.987,.394,-.193,brace)
    pose('elbow-1',-.578,0,0,brace)
    pose('hand-1',0,0,.116,brace)
    pose('item-1',2.614-.191*settle,-.437,.016,brace)
    pose('arm1',.202,-.047,.016,brace)
    pose('elbow1',-.181,0,0,brace)
    pose('hand1',.119,.156,-.126,brace)
  }else if(kind==='nagi'){
    pose('root',-1.533*down,-.128*down,-.048*down,1)
    root.position.y=.283*down+.081*impact
    pose('hips',0,-.534,.053)
    pose('spine',.134,-.211,.167)
    pose('head',.078,-.109,-.123,settle)
    pose('tail',-.326,-.886,.149,settle)
    pose('leg-1',-.489,-.08,-.289,hip)
    pose('shin-1',1.139,0,0,hip)
    pose('foot-1',-.254,-.174,.101,hip)
    pose('leg1',.213,.059,.012,hip)
    pose('shin1',.257,0,0,hip)
    pose('foot1',.209,.184,-.009,hip)
    pose('arm-1',-.255,.264,-.644,drop)
    pose('elbow-1',-.217,0,0,drop)
    pose('hand-1',0,0,.141)
    pose('item-1',1.046,-1.304,.462)
    pose('arm1',-.434,-.489,.353)
    pose('elbow1',-1.196,0,-.471)
    for(const s of [-1,1])pose('ribbon'+s,-.853,-.401,.263,drop)
  }
}
