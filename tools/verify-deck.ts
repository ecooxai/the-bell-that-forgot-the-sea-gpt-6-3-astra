/** Validate finite plane intersections, camera transforms and paused selection
 * using the same coordinates as the walking footprint and visible deck. */
import {strict as assert} from 'node:assert'
import {Ray,Vector3} from 'three/webgpu'
import {ferryHit} from '../src/shell/deck'
import {Rig} from '../src/shell/rig'
import {Game} from '../src/game'
import {floorAt,FERRY} from '../src/ferry'
import type {Point} from '../src/types'

const near=(a:number,b:number,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b)
const ray=(x:number,y:number,z:number,dx=0,dy=-1,dz=0)=>new Ray(new Vector3(x,y,z),new Vector3(dx,dy,dz).normalize())
const same=(hit:Point|null,x:number,z:number)=>{
  assert.ok(hit,'No ground hit at '+[x,z]);near(hit.x,x);near(hit.z,z)
}
assert.equal(ferryHit(ray(2,8,18)),null,'Do not click through empty sea')
assert.equal(ferryHit(ray(-5,-.2,20)),null,'No floor behind the camera')
assert.equal(ferryHit(ray(8,4,27)),null)
assert.equal(ferryHit(ray(.7,4,8,0,1)),null)
// The upper deck must win if a ray also continues down to the lower deck.
same(ferryHit(ray(9,2,9,0,-1,2)),9,13)
same(ferryHit(ray(9,2,23)),9,23)
let cases=0
for(const w of [390,900,1280,844]){
  const h=w===844?390:w===390?844:w===1280?720:1200
  const scale=w<900?.5:1
  const fw=900*scale,fh=1200*scale
  const rw=Math.min(w,fw),rh=Math.min(h,fh)
  const rig=new Rig(),g=new Game(),s=g.state
  s.selected=['nagi']; s.paused=false
  rig.resize(fw,fh,rw,rh)
  const lead=g.unit('nagi')!
  for(const [x,z] of [[-5,15],[-5,19],[-3,21.5],[-2.5,21.5],[1.5,21.5],[5.8,21.5],[6,21.5],[9,23],[12,24.6]]){
    Object.assign(lead,{x,z})
    for(const yaw of [.23,-.5,1.33,3.14,4.72]){
      rig.update(s,.02,false,true)
      rig.rotate((rig.facing()-yaw)*Math.max(450,rw)/4.1)
      rig.update(s,.02,false,true)
      const head=rig.project(lead,1.7)!,feet=rig.project(lead,0)!
      assert.ok(head.z<feet.z&&feet.z<rh*.7&&head.z>rh*.24)
      same(rig.unproject(feet.x,feet.z),x,z)
      const expected=new Vector3(x,floorAt(0,x,z)+.62,z).project(rig.camera)
      near((1+expected.x)*fw/2-(fw-rw)/2,rw/2)
      near((1-expected.y)*fh/2-(fh-rh)/2,rh/2)
      cases++
    }
  }
  s.paused=true;rig.update(s,.05,false,true)
  const lock=rig.camera.matrixWorld.toArray()
  s.selected=['ren'];rig.update(s,.05,false,true)
  assert.deepEqual(rig.camera.matrixWorld.toArray(),lock)
  s.paused=false;rig.update(s,.05,false,true)
  assert.notDeepEqual(rig.camera.matrixWorld.toArray(),lock)
  s.area=1;Object.assign(lead,{x:8,z:21});s.selected=['nagi']
  rig.update(s,.05,false,true)
  const p=rig.project(lead,0)!
  same(rig.unproject(p.x,p.z),lead.x,lead.z)
}
near(floorAt(0,1.5,21),FERRY.y/2)
console.log('PASS',cases,'projected positions across the approach, ramp and landing at five yaws and four viewports. Pause preserves elevation and heading.')
