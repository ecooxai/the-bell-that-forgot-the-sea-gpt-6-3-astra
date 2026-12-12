/** Deterministic lower Post branch comparisons. Input positions approximate
 * the earned Tide-pier departure. The rank, equipment and special conditions
 * here are controlled fixtures, not claims about the experience on arrival. */
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {distance,nextXP} from '../src/game/codex'
import {openingStamp,priority} from '../src/game/encounters'
import {valid} from '../src/game/motion'
import {deserialize,schema} from '../src/game/persistence'
import type {Difficulty,Formation} from '../src/types'

class Post extends Game{
  arrive(rank=3,form:Formation='wedge',level:Difficulty='voyage'){
    this.newGame()
    assert(this.setDifficulty(level))
    this.reward(nextXP[rank],0)
    this.travel(3);this.formation(form)
    if(rank===5){
      this.grant('knot');this.equip('ren','knot')
      this.grant('seal');this.equip('nagi','seal')
      this.train('nagi','red');this.train('ren','breaker');this.train('mio','choir')
    }
    const pier=[[7.36,10.56],[7.22,8.22],[8.14,10.88]]
    this.party().forEach((u,i)=>{
      [u.x,u.z]=pier[i]
      assert(valid(3,u,u.r))
    })
    assert(this.use('lanternMoon'))
    this.until(()=>this.state.combat)
    const h=openingStamp(this.state),c=h?.counterseal
    assert(this.state.paused&&h&&c)
    assert(valid(3,c,c.r)&&distance(c,h)>c.r+h.r)
    assert(this.party().every(u=>distance(u,c)>c.r))
    assert.equal(priority(this.state)?.text,'Foil the stamp')
    return this
  }
  until(done:()=>boolean,n=300){
    while(!done()&&n-->0)this.advance(1/30)
    assert(done(),'Timed out at '+this.state.time)
  }
  leavePost(){this.travel(1)}
  stampResult(){return this.state.log.filter(e=>/^(Counterseal held|Stamp (interrupted|landed|missed))/.test(e.text))}
  finish(){
    const stamp=openingStamp(this.state)!
    this.pause(false)
    this.until(()=>!openingStamp(this.state))
    assert(!this.state.fx.some(f=>f.id===stamp.id))
    assert(!this.party().some(u=>u.orders.some(o=>o.counterseal!==undefined)))
    assert(!priority(this.state)?.hint.includes('gold'))
    assert.equal(this.stampResult().length,1)
    return this.stampResult()[0].text
  }
}

for(const form of ['wedge','spread','line'] as const)for(const rank of [2,3,5]){
  const g=new Post().arrive(rank,form)
  const opening=structuredClone(openingStamp(g.state))
  const start=g.state.time,initialXP=g.state.story.xp
  for(const hold of [false,true]){
    assert.deepEqual(openingStamp(g.state),opening)
    if(hold){
      assert(g.holdGold())
      assert.deepEqual(g.state.selected,['nagi'])
      assert.deepEqual(g.party().map(u=>u.orders.length),[1,0,0])
    }
    const result=g.finish()
    const secs=(g.state.time-start).toFixed(2)
    assert.match(result,hold?/Counterseal held/:/Stamp landed/)
    if(hold)assert(g.party().every(u=>u.shield===18&&u.ward===8&&!u.marked))
    else assert(g.party().some(u=>u.marked===7))
    assert.equal(g.state.story.xp,initialXP)
    const hp=g.party(false).map(u=>u.hp)
    g.until(()=>!g.state.combat||g.state.defeat,1200)
    assert(!g.state.defeat&&g.state.story.xp===initialXP+46)
    assert.equal(g.stampResult().length,1)
    assert(!openingStamp(g.state))
    console.log(form,rank,hold?'gold':'rush',secs,hp.join('/'),'clear',(g.state.time-start).toFixed(2))
    assert(g.retry())
  }
}
for(const level of ['story','voyage','tactics'] as const){
  const g=new Post().arrive(3,'wedge',level)
  const stamp=openingStamp(g.state)!
  assert.equal(stamp.total,3.5*({story:1.32,voyage:1,tactics:.86})[level])
  assert(g.select('mio')&&g.move(stamp.counterseal!))
  assert.match(g.finish(),/Counterseal held/)
  assert(g.party().every(u=>u.shield===18&&u.ward===8))
}
for(const lethal of [false,true]){
  const g=new Post().arrive()
  if(lethal)g.unit('p2')!.hp=1
  assert(g.cast('clapper','p2'))
  assert.match(g.finish(),/Stamp interrupted/)
  assert(g.party().every(u=>!u.shield&&!u.marked))
  assert.equal(!g.unit('p2')!.hp,lethal)
}
{
  const g=new Post().arrive()
  g.state.partyAI=false
  assert.match(g.finish(),/Stamp missed/)
  assert(g.party().every(u=>!u.shield&&!u.marked))
  assert(g.retry()&&g.state.paused)
  const c=openingStamp(g.state)!.counterseal!
  assert.equal(c.held,0)
  assert(g.holdGold()&&g.cast('thread','p1',true))
  g.pause(false)
  g.until(()=>c.held>.14)
  g.pause(true)
  const snapshot=structuredClone(openingStamp(g.state))
  g.save();assert(g.load())
  assert.deepEqual(openingStamp(g.state),snapshot)
  assert(g.state.paused)
  assert.match(g.finish(),/Counterseal held/)
  g.until(()=>g.unit('nagi')!.cooldowns.thread>0)
  assert(g.retry()&&g.state.paused)
  assert.equal(openingStamp(g.state)?.counterseal?.held,0)
  assert.equal(g.stampResult().length,0)
  const raw={schema,at:1,state:structuredClone(g.state)}
  const h=openingStamp(raw.state)!
  h.counterseal!.held=42
  assert.equal(deserialize(JSON.stringify(raw)),null)
  delete h.counterseal
  g.state=deserialize(JSON.stringify(raw))!.state
  assert(!openingStamp(g.state)&&!g.holdGold())
  assert.equal(g.state.hazards[0].left,3.5)
  g.pause(false);g.until(()=>!g.state.hazards.length)
  assert(g.party().some(u=>u.marked===7))
  assert(g.retry())
  g.leavePost()
  assert(!openingStamp(g.state)&&!g.holdGold())
}
{
  const g=new Post().arrive()
  const c=openingStamp(g.state)!.counterseal!
  g.holdGold();g.pause(false);g.until(()=>c.held>.14)
  const hero=g.unit('nagi')!
  hero.hp=0;hero.orders=[]
  assert.match(g.finish(),/Stamp landed/)
  assert(g.party(false).every(u=>u.shield===0))
}
{
  const g=new Post().arrive()
  const r=g.unit('ren')!,m=g.unit('mio')!
  r.shield=38;r.ward=5
  m.hp=0
  const start=g.state.time
  g.holdGold()
  assert.match(g.finish(),/Counterseal held/)
  assert.equal(m.shield,0)
  assert.equal(r.shield,38)
  assert(Math.abs(r.ward-5+g.state.time-start)<1e-6)
  assert.equal(g.unit('nagi')!.shield,18)
}
console.log('PASS counterseal, entry formations, retry, queue, old and new saves, Story, interruption, death, ward precedence')
