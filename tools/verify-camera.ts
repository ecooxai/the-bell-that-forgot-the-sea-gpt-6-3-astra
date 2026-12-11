import {Game} from '../src/game'
import {Rig} from '../src/shell/rig'
import {distance} from '../src/game/codex'
import assert from 'node:assert/strict'
for(const [rw,rh,vw,vh] of [[900,1200,900,1200],[450,600,390,600],[600,450,600,390],[240,320,240,320]]){
  const game=new Game(),rig=new Rig()
  rig.resize(rw,rh,vw,vh)
  const tick=(n=150)=>{
    for(let i=0;i<n;i++){
      game.advance(1/30)
      rig.update(game.state,1/30,false)
    }
  }
  const target=()=>rig.project(game.unit('q1')!,1)!
  game.newGame()
  game.select('nagi')
  game.move({x:-4,z:-7})
  tick()
  assert(game.state.paused&&game.state.combat)
  const p=target()
  game.select('ren');rig.follow()
  tick()
  assert(distance(p,target())<.02,'selection shifted the paused scene')
  rig.pan(-60,18);tick()
  const dragged=target()
  assert(distance(p,dragged)>24,'manual pan failed')
  game.select('mio');rig.follow();tick(200)
  assert(distance(dragged,target())<.02,'manual offset was lost')
  rig.rotate(55);rig.zoom(170);tick()
  assert(distance(dragged,target())>8,'manual camera motion blocked')
  const rotated=target()
  rig.resetCamera();tick()
  assert(distance(rotated,target())>10,'explicit focus failed')
  const focused=target()
  game.select('nagi');game.pause(false);tick(12)
  assert(distance(focused,target())>20,'follow did not resume')
  console.log('PASS',vw+'x'+vh,'pause locks framing, explicit camera controls remain active and normal follow resumes')
}
