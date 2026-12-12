import type {Rig} from './rig'

/** A relaxed hand hanging parallel to the side of the body. The two rows
 * of knuckles curl independently, and the thumb fans out for a gesture.
 * Each hero carries their equipment in the opposite hand. */
export function freePalm(a:Rig,color:string){
  a.loft(color,[[-.081,.023,.044,-.004,-.002],[-.063,.03,.052],
    [-.04,.032,.051],[-.019,.038,.045],[.018,.04,.039]],11,.0025)
}

export function freeDigits(a:Rig,color:string,x:number){
  a.part('thumb','hand1',[x-.019,.74,.029],()=>{
    a.lock(color,[[.008,.009,-.003,.018],[-.006,-.011,.012,.019],
      [-.016,-.029,.022,.014],[-.019,-.046,.023,.012],[-.02,-.052,.022,.006]],7,.0017)
  })
  a.part('fingers','hand1',[x,.699,0],()=>{
    for(let j=0;j<4;j++){
      const z=(j-1.5)*.024,r=[.0118,.0134,.0142,.0134][j]
      const tip=[-.053,-.068,-.076,-.07][j]
      const curl=.015+.003*(3-j)
      a.path(color,[[.001,.008,z,r*1.24],[-.002,-.006,z,r*1.19],
        [-.005,-.019,z*1.061,r],[-.006,-.026,z*1.082,r*.94],
        [-.008,-.034,z*1.117,r*.949],[-.009,-.041,z*1.15,r*.894],
        [-curl*.806,tip+.009,z*1.26,r*.808],[-curl,tip+.003,z*1.3,r*.669],
        [-curl-.001,tip,z*1.302,r*.36]],7,.0014)
    }
  })
  a.part('tips','fingers',[x-.007,.665,0])
  a.flex('fingers','tips',.01)
}

export function gripWrist(a:Rig,color:string,w:number){
  a.loft(color,[[-.085,.03*w,.03*w],[-.055,.045*w,.045*w],
    [-.029,.041*w,.044*w],[.02,.04*w,.041*w]],11,.0026)
}

/** Fingers close around an actual handle. Attaching this surface to the
 * carried joint keeps all four fingers in contact throughout the swing,
 * even when the hand turns to counterbalance a change in blade angle. */
export function hold(a:Rig,color:string,w:number,s:number,upright:boolean){
  a.at([0,0,0],0,()=>{
    if(upright){
      a.loft(color,[[-.044,.02,.029,s*.033],[-.024,.024,.042,s*.034],
        [.024,.024,.042,s*.033],[.052,.017,.027,s*.029]],9,.0019)
      for(let j=0;j<4;j++){
        const y=(j-1.5)*.024,r=.0128+(j===2?.001:j===0?-.001:0)
        a.lock(color,[[s*.039,y,.006,r*1.27],[s*.024,y,.032,r*1.11],
          [-s*.006,y,.038,r],[-s*.03,y-.002,.02,r],[-s*.034,y-.002,-.001,r*.8],
          [-s*.032,y-.002,-.007,r*.39]],7,.0014)
      }
      a.lock(color,[[s*.022,.041,-.022,.018],[-s*.004,.035,-.036,.016],
        [-s*.034,.021,-.027,.014],[-s*.042,.01,-.006,.012],[-s*.04,.005,0,.007]],7,.0016)
    }else{
      a.loft(color,[[-.016,.023,.049,-.034],[.007,.028,.052,-.031],
        [.032,.032,.046,-.02],[.049,.021,.034,-.015]],10,.0021)
      for(let j=0;j<4;j++){
        const z=(j-1.5)*.025,r=(j===0?.0125:.0137)
        a.lock(color,[[-.044,.001,z,r*1.184],[-.035,-.028,z,r*1.095],
          [-.011,-.042,z,r],[.02,-.039,z,r],[.036,-.019,z,r*.965],
          [.036,-.009,z,r*.65]],7,.00155)
      }
      a.lock(color,[[-.023,.027,.033,.019],[.01,.039,.039,.018],
        [.037,.022,.03,.017],[.046,-.001,.018,.014],[.044,-.011,.01,.008]],7,.0016)
    }
  },[w,w,w])
}
