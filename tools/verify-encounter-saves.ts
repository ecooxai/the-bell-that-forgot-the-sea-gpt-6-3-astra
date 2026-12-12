/** Requires an archive of the project's own release 05 under
 * tmp/release05-gameplay. The README gives the exact extraction command. */
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {Game as Release05} from '../tmp/release05-gameplay/src/game'
import {linkWard} from '../src/game/encounters'
import {valid} from '../src/game/motion'
const store=new Map<string,string>()
Object.defineProperty(globalThis,'localStorage',{value:{
  setItem:(key:string,v:string)=>store.set(key,v),
  getItem:(key:string)=>store.get(key),
  removeItem:(key:string)=>store.delete(key)
},configurable:true})
class Garden extends Game {
  go(){this.newGame();this.reward(60,0);this.travel(1)}
}
class OldGarden extends Release05 {
  go(){this.newGame();this.reward(60,0);this.travel(1)}
}
const step=(game:Game|Release05,n:number)=>{for(let i=0;i<n;i++)game.advance(1/30)}
function contact(g:Garden|OldGarden){
  g.go()
  assert(g.use('reedEast'))
  step(g,210)
  assert(g.state.combat&&g.state.paused)
  assert(g.unit('e1')!.active&&g.unit('e2')!.active)
}
function reload(g:Game|Release05){
  const s=g.state
  assert(g.save())
  const next=new Game()
  assert(next.load())
  assert.deepEqual(next.state.hazards,s.hazards)
  assert.deepEqual(next.state.units,JSON.parse(JSON.stringify(s.units))) // Optional undefined targets have no JSON representation.
  assert.deepEqual(next.state.selected,s.selected)
  assert.equal(next.state.target,s.target)
  for(const unit of next.state.units)assert(valid(1,unit,unit.r),'invalid restored position '+unit.id)
  for(const h of next.state.hazards){
    const fx=next.state.fx.find(f=>f.id===h.id&&f.kind==='danger')!
    assert(fx&&Math.abs(fx.age+ h.left-h.total)<1e-9)
    assert.equal(fx.color,'#75eace')
  }
  return next
}
{
  const g=new Garden()
  contact(g)
  assert(g.cast('rain','e2'))
  assert(g.cast('coda','e2',true))
  g.pause(false);step(g,10);g.pause(true)
  const hazard=g.state.hazards[0]
  assert(hazard.total>hazard.left&&hazard.left>0)
  const loaded=reload(g)
  assert.equal(linkWard(loaded.state,loaded.unit('e1')!),.8)
  assert.equal(loaded.unit('mio')!.orders.length,2)
  const left=loaded.state.hazards[0].left
  step(loaded,120)
  assert.equal(loaded.state.hazards[0].left,left)
  loaded.pause(false)
  for(let n=0;n<118&&loaded.unit('e2')!.stunned<=0;n++)step(loaded,1)
  assert(loaded.unit('e2')!.stunned>0)
  loaded.pause(true)
  const silent=reload(loaded)
  assert.equal(linkWard(silent.state,silent.unit('e1')!),0)
  assert.equal(silent.unit('e1')!.shield,0)
  assert.equal(silent.state.hazards.length,0)
  assert(!silent.state.fx.some(f=>f.kind==='danger'))
  silent.pause(false)
  step(silent,1)
  assert.equal(linkWard(silent.state,silent.unit('e1')!),0)
  console.log('PASS · active pulse, remaining seconds, queued arts and cyan ring survive reload')
  console.log('PASS · a second load during stun preserves the broken link and cancelled hazard')
}
{
  const g=new OldGarden()
  contact(g)
  g.selectAll();assert(g.attack('e2'))
  assert(g.cast('rain','e2'))
  assert(g.cast('thread','e2'))
  assert(g.cast('gale','e2',true))
  assert(g.cast('clapper','e2'))
  assert.equal(g.state.hazards.length,0)
  const fresh=reload(g)
  fresh.pause(false);step(fresh,1)
  assert(!fresh.state.paused&&!fresh.state.hazards.length,'loading should not restart first contact')
  step(fresh,900)
  assert(!fresh.state.combat&&!fresh.state.defeat)
  console.log('PASS · active release 05 save keeps positions and orders, resumes once and clears the encounter')
}
