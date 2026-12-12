/** Fast deterministic simulation. Pin a single Quay foe next to the party and
 * use public commands to exercise pause, queue, cooldown and interrupt rules. */
import assert from 'node:assert/strict'
import {Game} from '../src/game'

function setup(){
  const g=new Game()
  g.newGame()
  const s=g.state
  s.partyAI=false
  const enemy=g.unit('q1')!
  Object.assign(enemy,{hp:400,maxHp:400,x:0,z:9.25})
  s.units=s.units.filter(u=>u.faction!=='foe'||u===enemy)
  const tick=(n:number)=>{for(let i=0;i<n;i++)g.advance(1/30)}
  tick(1)
  assert(s.paused&&s.combat)
  assert(g.select('nagi'))
  return {g,s,tick,enemy,nagi:g.unit('nagi')!,ren:g.unit('ren')!,mio:g.unit('mio')!}
}

{
  const {g,s,tick,enemy,nagi}=setup()
  assert(g.clear(true))
  assert.equal(nagi.orders[0].kind,'hold')
  assert(g.attack(enemy.id,true))
  assert.equal(nagi.orders[0].kind,'attack','a queued order must release Hold')
  assert.equal(nagi.orders.length,1)
  assert(g.cast('thread',enemy.id,true))
  assert(g.cast('gale',enemy,true))
  const time=s.time,focus=nagi.mp,hp=enemy.hp
  tick(150)
  assert.equal(s.time,time)
  assert.equal(nagi.mp,focus)
  assert.equal(enemy.hp,hp)
  assert.equal(nagi.orders.length,3)
  assert(g.pause(false));tick(1)
  assert(enemy.hp<hp&&enemy.hp>0,'a queued attack must land')
  assert.equal(nagi.orders[0].spell,'thread','queued attack must advance after one hit')
  assert.equal(nagi.mp,focus)
  tick(12)
  assert(enemy.marked>0&&nagi.mp<focus)
  assert.equal(nagi.orders[0].spell,'gale')
  tick(18)
  assert.equal(nagi.orders.length,0)
  assert.equal(enemy.marked,0)
  assert.equal(s.resonance,1)
  assert(nagi.cooldowns.thread>0&&nagi.cooldowns.gale>0)
  assert(!g.cast('thread',enemy.id),'cooldown must block a direct cast')
  console.log('PASS · Hold → attack → Red Thread → Crosswind, frozen clock and focus, cooldown and Refrain')
}
{
  const {g,tick,enemy,nagi}=setup()
  assert(g.attack(enemy.id))
  g.pause(false);tick(1)
  const hp=enemy.hp
  tick(40)
  assert(enemy.hp<hp&&enemy.hp>0)
  assert.equal(nagi.orders.length,1)
  assert.equal(nagi.orders[0].kind,'attack')
  g.pause(true);g.clear()
  for(let i=0;i<5;i++)assert(g.move({x:2,z:8+i},true))
  assert(!g.move({x:0,z:10},true))
  assert.equal(nagi.orders.length,5)
  g.undo();assert.equal(nagi.orders.length,4)
  g.clear()
  for(let i=0;i<3;i++)assert(g.cast('gale',enemy,true))
  assert(!g.cast('gale',enemy,true),'reserve focus across queued orders')
  assert.equal(nagi.mp,nagi.maxMp)
  assert.equal(nagi.orders.length,3)
  console.log('PASS · persistent final attack, queue limit, undo and reserved focus')
}
{
  const {g,s,tick,enemy,ren,mio}=setup()
  enemy.cooldowns.special=0
  g.pause(false);tick(1)
  assert.equal(s.hazards.length,1)
  const h=s.hazards[0]
  const left=h.left
  g.pause(true);tick(100)
  assert.equal(h.left,left)
  assert(g.cast('clapper',enemy.id))
  g.save()
  assert(g.saveInfo('manual')?.combat)
  g.pause(false);tick(12)
  assert.equal(s.hazards.length,0)
  assert(!s.fx.some(f=>f.id===h.id))
  assert.equal(s.resonance,1)
  assert(ren.cooldowns.clapper>0&&enemy.stunned>0)
  assert(g.load('manual'))
  assert(g.state.paused&&g.state.combat)
  assert.equal(g.state.hazards[0].left,left)
  assert(g.state.fx.some(f=>f.id===h.id&&f.kind==='danger'))
  g.pause(false);tick(12)
  assert.equal(g.state.hazards.length,0)
  assert.equal(g.state.resonance,1)
  assert.equal(g.unit('ren')!.mp,ren.mp)
  assert.equal(g.unit('mio')!.hp,mio.hp)
  console.log('PASS · windup pause, queued Bellbreaker interruption and identical result after manual save/load')
}
{
  const {g,s,tick,nagi,ren,mio}=setup()
  nagi.hp=0
  nagi.stunned=1
  nagi.slowed=4
  assert(g.cast('chime','nagi'))
  assert(!g.cast('chime','q1'))
  g.pause(false);tick(1)
  assert.equal(nagi.hp,Math.ceil(nagi.maxHp*.4))
  assert(nagi.active&&!nagi.stunned&&!nagi.slowed)
  assert.equal(mio.mp,mio.maxMp-16)
  g.pause(true)
  assert(g.tonic('nagi'))
  ren.hp-=50
  assert(!g.tonic('ren'))
  assert.equal(s.itemsCD,12)
  tick(45)
  assert.equal(s.itemsCD,12)
  assert(!g.resonate())
  s.resonance=3
  assert(g.resonate())
  assert.equal(ren.hp,ren.maxHp-26)
  assert.equal(s.resonance,0)
  assert(!g.resonate())
  console.log('PASS · revival, cleansing, tea cooldown, Refrain spending and recovery')
}
