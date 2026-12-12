import {strict as assert} from 'node:assert'
import {Game} from '../src/game'
import {PROFILES} from '../src/game/encounters'
import {unitLabel} from '../src/hud/foeNames'

const game=new Game()
const a=game.unit('q1')!,b=game.unit('q2')!
assert.equal(unitLabel(a),'Salt husk A')
assert.equal(unitLabel(b),'Salt husk B')
a.hp=0
assert.equal(unitLabel(b),'Salt husk B')
game.state.units=game.state.units.filter(u=>u.hp>0)
assert.equal(unitLabel(b),'Salt husk B')
assert.equal(b.name,'Salt husk','underlying story or save name changed')
assert.equal(unitLabel(game.unit('itsuki')!),'Itsuki')

for(const [at,ids] of [['Tide lantern',['g2','g3','t0','t3']],['Oar bearer',['t1','t2']],['Bell echo',['b_echo0','b_echo1']],['Post warden',['p1','d1']]] as const){
  ids.forEach((id,i)=>assert.equal(unitLabel({id,name:PROFILES[id].name}),at+' '+String.fromCharCode(65+i)))
}
for(const id of ['q3','d2','b1','b2','kami'])assert.equal(unitLabel({id,name:PROFILES[id].name}),PROFILES[id].name)
console.log('PASS enemy letters remain stable after death and removal, including delayed spawns')

import {deserialize,schema} from '../src/game/persistence'
const trial = new Game()
;(trial as any).travel(1)
;(trial as any).route('trialStart')
assert.equal(unitLabel(trial.unit('t0')!), 'Tide lantern C')
trial.unit('t3')!.name='Lantern bearers'
const restored=deserialize(JSON.stringify({schema,at:Date.now(),state:trial.state}))
assert.ok(restored)
assert.equal(unitLabel(restored.state.units.find(u=>u.id==='t3')!), 'Tide lantern D')
console.log('PASS ferrymen and previous saves match the encounter cue')
