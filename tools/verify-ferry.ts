/** Deterministic 30 Hz route and persistence regression. The UI exercise
 * uses a normal clock in verify-ferry-ui.mjs. */
import assert from 'node:assert/strict'
import type {Formation,Hero} from '../src/types'
import {Game} from '../src/game'
import {PARTY} from '../src/game/codex'
import {FERRY,floorAt} from '../src/ferry'
import {valid,visible} from '../src/game/motion'
import {ferrySweep} from '../src/game/ferryMotion'
import {deserialize,storagePrefix} from '../src/game/persistence'

const store=new Map<string,string>()
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k),
  removeItem:(k:string)=>store.delete(k)
}})
const height=(u:{x:number,z:number})=>floorAt(0,u.x,u.z)
const point=(u:{x:number,z:number})=>({x:u.x,z:u.z})
const forms:Formation[]=['line','wedge','spread']
const setUp=(form:Formation,id:Hero)=>{
  const g=new Game()
  g.newGame();assert(g.formation(form))
  if(g.state.selected[0]!==id){g.select(id,true);g.select(id,true)}
  assert.equal(g.leader()!.id,id)
  assert.equal(g.selected().length,3)
  return g
}
let maxChange=0,swings=0
function tick(g:Game){
  const prev=g.party().map(point)
  g.advance(1/30)
  assert(!g.state.combat)
  g.party().forEach((u,i)=>{
    assert(valid(0,u,u.r),'Body touches a solid')
    assert(ferrySweep(prev[i],u,u.r),'Step cuts a corner '+JSON.stringify([prev[i],point(u)]))
    const change=Math.abs(height(u)-height(prev[i]))
    maxChange=Math.max(maxChange,change)
    assert(change<.12,'Unexpected height change '+u.id+' '+change)
    swings++
  })
}
const saveLoad=(g:Game)=>{
  const data=(game:Game)=>game.party().map(u=>[u.id,u.x,u.z,height(u),u.orders])
  const before=data(g)
  assert(g.save())
  const next=new Game()
  assert(next.continueGame())
  assert.deepEqual(before,data(next))
  assert.deepEqual(g.state.selected,next.state.selected)
  assert.equal(g.state.formation,next.state.formation)
  assert.equal(g.state.paused,next.state.paused)
  return next
}

assert(!visible(0,{x:8,z:15},{x:8,z:22}),'Sight line over the void')
assert(!ferrySweep({x:-6,z:17},{x:2,z:22},.4))
assert(!ferrySweep({x:-1,z:22},{x:7,z:19},.4))
assert(ferrySweep({x:-1,z:22},{x:10,z:19},.4))
assert(ferrySweep({x:-5,z:22},{x:8,z:22},.4))
assert(ferrySweep({x:9,z:22},{x:-4,z:22},.4))
assert.equal(floorAt(0,-3,21.5),0)
assert.equal(floorAt(0,1.5,21.5),FERRY.y/2)
assert.equal(floorAt(0,6,21.5),FERRY.y)
assert.equal(floorAt(1,11,21),0)
for(const area of [1,2,3])assert(!valid(area,{x:1,z:21},.4))

for(const form of forms)for(const id of PARTY){
  let g=setUp(form,id)
  assert(g.use('lastBoat'))
  let saved=false,down=0,up=0
  for(;!g.state.dialogue&&down<400;down++){
    tick(g)
    const y=height(g.leader()!)
    if(!saved&&y< -1.9&&y> -3.4){
      assert(g.pause(true))
      g=saveLoad(g)
      assert.equal(g.leader()!.orders[0].target,'lastBoat')
      assert(g.pause(false))
      saved=true
    }
  }
  assert(saved)
  assert.equal(g.state.dialogue?.key,'lastBoat')
  assert.match(g.state.dialogue!.line,/One cushion/)
  assert(g.party().every(u=>height(u)===FERRY.y))
  assert(g.choose(0));assert(g.choose(0))
  assert(g.state.story.flags.boatNote)
  for(let i=0;i<60;i++)tick(g)
  g=saveLoad(g)
  assert(g.state.story.flags.boatNote)
  assert(g.use('lastBoat'));tick(g)
  assert.match(g.state.dialogue!.line,/handwriting/)
  assert(g.choose(0))
  assert(g.use('itsuki'))
  for(;!g.state.dialogue&&up<400;up++)tick(g)
  assert.equal(g.state.dialogue?.key,'itsuki')
  assert(g.party().every(u=>height(u)===0&&u.z<=16))
  assert.equal(g.state.story.xp,0)
  console.log('PASS',form,id,'descent',down,'ascent',up,'ticks · order, pause, slope and landing reload')
}

for(const form of forms)for(const id of PARTY){
  const g=setUp(form,id)
  // Deliberate changes of direction and spacing around the two inner elbows.
  for(const [x,z] of [[-5.5,15],[-5.5,18],[-3.5,21.5],[-2,22],[0,21],[4,21.5],[9,21],[11.5,23.5],
    [6.2,19.6],[3,22],[0,21],[-3,20],[-5.4,18],[-5,14],[0,10]]){
    assert(g.move({x,z}))
    let left=180
    while(g.party().some(u=>u.orders.length)&&left-->0)tick(g)
    assert(left>0,'Formation stalled '+JSON.stringify({form,id,x,z}))
  }
  assert(g.party().every(u=>height(u)===0&&u.z<16))
}
console.log('PASS · 135 group moves,',swings,'continuous body sweeps · peak height step',maxChange.toFixed(4))
{
  const g=setUp('line','ren')
  assert(g.save())
  const old=JSON.parse(store.get(storagePrefix+'manual')!)
  old.state.props=old.state.props.filter((p:{id:string})=>p.id!=='lastBoat')
  for(const version of [1,2]){
    old.schema=version
    const resumed=deserialize(JSON.stringify(old))!
    assert(resumed.state.props.find(p=>p.id==='lastBoat')?.active)
    assert.deepEqual(resumed.state.units.map(point),old.state.units.map(point))
  }
  console.log('PASS · upper positions preserved and mooring added on both old schemas')
}
