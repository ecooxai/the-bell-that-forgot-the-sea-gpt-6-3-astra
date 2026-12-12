import * as T from 'three/webgpu'
import {FERRY} from '../ferry'
import type {Point} from '../types'
import {Ink,type P} from './ink'
import {brass,slate,dark,gold,ridge} from './architecture'

const glintDuration=.94
const step=.336,origin:P=[.933,1.275,.163],yaw=-.32,pitch=.64
const onArc=(angle:number,r:number,h:number):P=>[Math.sin(angle)*r,h,-Math.cos(angle)*r]

/** A pair of notches on a ship's quadrant. The brass arm anchors the
 * instrument to the mooring. Only its hood and beam pivot as a unit. */
export class HarbourLight {
  root=new T.Group()
  private lamp:T.Mesh
  private beam:T.Mesh
  private lit:T.Mesh
  private glint:T.Mesh
  private answer:T.Mesh
  private echo:T.Mesh
  private angle=0
  private elapsed=glintDuration
  private aiming=false
  constructor(base:Ink,mat:T.Material,post:Point){
    const hood=new Ink(),beam=new Ink(),lit=new Ink(),glint=new Ink()
    const joint:P=[origin[0],.884,origin[2]]
    base.stick(slate,[0,.884,0],joint,.067)
    base.stick(brass,[.098,.59,0],joint,.034)
    base.stick(brass,joint,origin,.073)
    const dial=new T.Group()
    dial.position.set(...origin)
    dial.rotation.set(pitch,yaw,0,'YXZ')
    base.at(origin,yaw,()=>{
      for(let i=-10;i<10;i++){
        const a=i*.086,b=a+.086
        base.quad(ridge,onArc(a,.12,-.086),onArc(a,.976,-.086),onArc(b,.976,-.086),onArc(b,.12,-.086),true)
        base.stick(slate,onArc(a,.962,-.084),onArc(b,.962,-.084),.047,.047,6)
        base.stick(brass,onArc(a,.981,-.052),onArc(b,.981,-.052),.019,.019,6)
      }
      for(const s of [-1,1])base.stick(brass,[0,-.086,0],onArc(s*.86,.98,-.086),.025)
      for(let i=-2;i<=2;i++)base.at([0,0,0],-step*i,()=>{
        if(i<2)base.box('#9fd9ce',0,-.057,-.865,.035,.025,.131)
        else for(const s of [-1,1])base.box(brass,s*.061,-.028,-.829,.051,.039,.214)
      })
      base.loft(dark,[[-.13,.121],[-.078,.192],[-.037,.197]],10)
      base.loft(brass,[[-.038,.197],[-.004,.176]],10)
    },[1,1,1],pitch)
    hood.loft(slate,[[0,.144],[.093,.154],[.154,.089]],10)
    hood.orb(brass,0,.151,0,.059,.052,.059,8)
    hood.stick(dark,[0,.067,0],[0,.067,-.213],.088,.123)
    hood.stick(brass,[0,.067,-.185],[0,.067,-.238],.127,.127)
    hood.stick(gold,[0,.067,-.239],[0,.067,-.251],.098,.098)
    beam.quad('#ffba32',[-.016,.04,-.235],[.016,.04,-.235],[.084,.014,-.737],[-.084,.014,-.737],true)
    beam.stick('#fff7b2',[0,.055,-.233],[0,.028,-.741],.009,.033)
    beam.orb('#ffffdc',0,.018,-.739,.075,.041,.075)
    for(const s of [-1,1])lit.box('#ffffc0',s*.061,.009,-.833,.056,.03,.217)
    glint.orb('#ffffe7',0,0,0,.041,.049,.205,4,0,2)
    glint.orb('#ffffe7',0,0,0,.159,.049,.034,4,0,2)
    this.lamp=hood.mesh(mat)
    this.beam=beam.mesh(mat)
    this.lit=lit.mesh(mat)
    this.glint=glint.mesh(mat)
    this.glint.position.set(0,.058,-.949)
    this.lamp.add(this.beam,this.lit,this.glint)
    dial.add(this.lamp)
    // The cap of the last railing pile answers across the gap.
    const rail=new Ink(),{x1,z0,z1}=FERRY.landing
    rail.orb('#ffce57',0,.012,0,.165,.094,.165,9)
    rail.orb('#fffedb',0,.068,0,.124,.092,.124,9)
    this.answer=rail.mesh(mat)
    this.answer.position.set(x1-post.x,.741,z1-(z1-z0)/3-post.z)
    this.echo=this.glint.clone()
    this.echo.position.set(0,.144,0)
    this.echo.rotation.copy(dial.rotation)
    this.answer.add(this.echo)
    this.root.add(dial,this.answer)
  }
  update(bearing:number|undefined,solved:boolean,reduced:boolean,dt:number){
    const target=solved?2:bearing??0
    if(solved&&this.aiming)this.elapsed=0
    this.aiming=bearing!==undefined
    // Scene time stops during dialogue. Only a live turn uses display time.
    // A restored save starts at its final bearing, without another answer.
    const delta=target-this.angle
    if(reduced||(!this.aiming&&this.elapsed>=glintDuration))this.angle=target
    else this.angle+=Math.sign(delta)*Math.min(Math.abs(delta),dt*4.2)
    this.lamp.rotation.y=-this.angle*step
    this.beam.visible=solved||this.aiming
    this.lit.visible=solved&&this.angle===2
    if(reduced||!solved)this.elapsed=glintDuration
    else if(this.lit.visible)this.elapsed=Math.min(glintDuration,this.elapsed+dt)
    this.glint.visible=this.lit.visible&&this.elapsed<glintDuration
    this.answer.visible=this.lit.visible
    this.echo.visible=this.glint.visible
    if(this.glint.visible){
      const pulse=Math.sin(this.elapsed*2*Math.PI/glintDuration)**2
      this.glint.scale.setScalar(pulse)
      this.echo.scale.setScalar(1.33*pulse)
    }
  }
}
