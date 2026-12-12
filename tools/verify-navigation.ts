import assert from 'node:assert/strict'
import {MAPS} from '../src/maps'
import {makeUnit, distance} from '../src/game/codex'
import {steer,valid,resolve} from '../src/game/motion'
import {Game} from '../src/game'

let count=0, corners=0
for(const [i,m] of MAPS.entries()){
  for(const hero of ['nagi','ren','mio'] as const){
    const u=makeUnit({kind:hero,id:hero,...m.spawn},i)
    const cornersIn=[{x:13,z:14},{x:13,z:-14},{x:-13,z:14},{x:-13,z:-14}]
    const steps=[...m.props,...m.units,...cornersIn,...m.props.slice().reverse(),m.spawn,m.returnSpawn]
    for(const p of steps) {
      const dest=resolve(i,p,u.r)
      assert(valid(i,dest,u.r),'resolved target is solid '+JSON.stringify({i,hero,p,dest}))
      let frame=0
      while(distance(u,dest)>.22&&frame++<1000){
        steer(i,u,dest,u.speed,1/30)
        assert(valid(i,u,u.r),'actor intersects solid '+JSON.stringify({i,hero,x:u.x,z:u.z}))
      }
      assert(frame<1000,'no path '+JSON.stringify({i,hero,p,dest,x:u.x,z:u.z}))
      count++
      if(cornersIn.includes(p))corners++
    }
  }
}
console.log('PASS · '+count+' continuous routes · '+corners+' clipped corners · all maps and heroes')
// Ren must reach the exact grid corner around this circular garden ruin.
// Stopping less than a millimetre short can still block the next segment.
{
  const ren=makeUnit({kind:'ren',id:'ren',x:7.024707805626012,z:-10.357854374295874},1)
  const target=resolve(1,{x:17.954517748206854,z:-8.718576626852155},ren.r)
  for(let n=0;n<200&&distance(ren,target)>.22;n++){
    assert(steer(1,ren,target,ren.speed,1/30),'stopped short of the tangent waypoint')
    assert(valid(1,ren,ren.r))
  }
  assert(distance(ren,target)<=.22)
  console.log('PASS · clipped command around northeast garden ruin')
}
const game=new Game()
const step=(n:number)=>{for(let i=0;i<n;i++)game.advance(1/30)}
game.move({x:0,z:-6})
step(300)
assert(game.state.combat&&game.state.paused,'hostile contact did not suspend simulation')
const time=game.state.time
game.cast('rain',{x:-1,z:-7})
game.cast('gale',{x:-1,z:-7})
game.cast('oath','ren')
step(100)
assert.equal(game.state.time,time)
game.pause(false)
step(900)
console.log('Quay test',game.party(false).map(u=>[u.name,u.hp,u.mp]),game.state.combat,game.state.defeat)
console.log('Events',game.state.log.slice(-10).map(e=>e.text))
assert(!game.state.combat&&!game.state.defeat,'party lost tutorial encounter')
assert.equal(game.enemies().length,0,'tutorial left hostiles alive')
