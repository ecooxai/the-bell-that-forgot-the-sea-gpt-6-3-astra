/**
 * Controlled simulations of the opening used in the second independent review.
 * Every run holds enemy HP, rank, party position, targeting mode and inventory
 * constant between two plans. The full route tests exercise real map travel.
 */
import {Game} from '../src/game'
import {distance} from '../src/game/codex'
import {linkWard,priority} from '../src/game/encounters'
import {resolve,valid} from '../src/game/motion'
import type {Difficulty,Point} from '../src/types'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'

const formations={
  w:{area:1,from:{x:0,z:11.4},dest:'reedWest',rank:2,alt:'w2'},
  e:{area:1,from:{x:0,z:1.2},dest:'reedEast',rank:4,alt:'e2'},
  g:{area:1,from:{x:0,z:2.5},dest:'toBelfry',rank:4,alt:'g2'},
  p:{area:3,from:{x:7.5,z:10.6},dest:'lanternMoon',rank:4,alt:'p2'},
  d:{area:3,from:{x:-10.3,z:-9.53},dest:'lanternWind',rank:5,alt:'d3'},
  t:{area:1,from:{x:0,z:-12.6},dest:'toBelfry',rank:5,alt:'t0'}
} as const
type Encounter=keyof typeof formations
class Fixture extends Game{
  arrange(name:Encounter,prepared:boolean,difficulty:Difficulty){
    this.newGame()
    this.setDifficulty(difficulty)
    const {area,rank,from,dest}=formations[name]
    this.reward([0,0,50,135,240,385][prepared?rank:name==='t'||name==='g'?3:2],0)
    this.travel(area)
    this.state.units=this.state.units.filter(u=>u.faction==='party'||(name!=='t'&&u.id.startsWith(name)))
    this.party().forEach((u,i)=>{
      u.x=from.x+[0,-1.43,1.43][i]
      u.z=from.z+(name==='t'?-1:1)*(i?1:0)
      Object.assign(u,resolve(area,u,u.r))
      assert(valid(area,u,u.r))
    })
    if(prepared){
      this.flag('windPledge')
      this.grant('seal');this.grant('knot');this.equip('nagi','seal');this.equip('ren','knot')
      if(name!=='w'){
        this.flag('mioBond');this.grant('shell');this.equip('mio','shell')
      }
      if(name==='p'||name==='d'||name==='t'){
        this.flag('renBond');this.grant('coin');this.equip('mio','coin')
        this.train('nagi','red');this.train('ren','breaker');this.train('mio','choir')
      }
    }
    if(name==='t'){
      this.flag('west')
      this.flag('down_g1');this.flag('down_g2');this.flag('down_g3')
    }
    assert(this.use(dest))
    for(let frame=0;frame<600&&!this.state.combat;frame++){
      this.advance(1/30)
      const d=this.state.dialogue
      if(d){
        assert(name==='t','arrived before contact at '+name)
        const next=d.key==='toBelfry'?'trial':'trialStart'
        assert(this.choose(d.options.findIndex(o=>o.next===next)))
      }
    }
    assert(this.state.combat&&this.state.paused,'missed contact '+name)
    for(const u of this.state.units)assert(valid(area,u,u.r),'invalid spawn '+u.id)
  }
}
const record=(g:Game)=>g.enemies(true).map(u=>[u.id,u.hp,u.shield,...[u.x,u.z].map(v=>+v.toFixed(2))])
const cast=(g:Game,spell:string,t:string|Point,queue=false)=>assert(g.cast(spell,t,queue),'invalid '+spell)
function open(g:Game,foe:string){
  g.selectAll();g.attack(foe)
  cast(g,'rain',foe)
  cast(g,'oath','ren')
  cast(g,'thread',foe)
  cast(g,'gale',foe,true)
  cast(g,'clapper',foe,true)
  g.selectAll();g.pause(false)
}
function encounter(key:Encounter,prepared:boolean,counter:boolean,difficulty:Difficulty){
  const g=new Fixture()
  g.arrange(key,prepared,difficulty)
  const s=g.state,start=s.time,initial=record(g)
  const focus=counter?formations[key].alt:key==='t'?'t1':g.enemies(true)[0].id
  open(g,focus)
  const casts=new Set<string>()
  let damage=0,leftAt4=0,stopped=false
  const at4:any[]=[]
  for(let i=0;i<2100&&s.combat&&!s.defeat;i++){
    const hp=g.party(false).map(a=>a.hp)
    g.advance(1/30)
    g.party(false).forEach((u,j)=>damage+=Math.max(0,hp[j]-u.hp))
    for(const h of s.hazards)casts.add(h.owner+'/'+h.kind)
    if(i===119){at4.push(...record(g));leftAt4=g.enemies(true).reduce((n,u)=>n+u.hp,0)}
    if(i===2099)stopped=true
  }
  return {key,difficulty,prepared,counter,focus,time:+(s.time-start).toFixed(2),damage,leftAt4,
    result:s.defeat?'lost':stopped?'unresolved':'win',casts:[...casts],initial,at4}
}
const results:ReturnType<typeof encounter>[]=[]
for(const name of Object.keys(formations) as Encounter[]){
  for(const prepared of [true,false]){
    const a=encounter(name,prepared,false,'voyage'),b=encounter(name,prepared,true,'voyage')
    assert.deepEqual(a.initial,b.initial)
    results.push(a,b)
    const display=(r:typeof a)=>r.result+' '+r.time+'s hp@4 '+r.leftAt4+' hurt '+r.damage+' '+r.casts.join(' ')
    console.log(name,prepared?'ready':'lean',display(a),'→',display(b))
  }
}
writeFileSync('tmp/'+(process.env.REPORT||'counters')+'.json',JSON.stringify(results,null,2))

const step=(g:Game,n:number)=>{for(let i=0;i<n;i++)g.advance(1/30)}
const fixture=(key:Encounter)=>{
  const g=new Fixture()
  g.arrange(key,false,'voyage')
  g.selectAll();g.clear();g.state.partyAI=false
  return g
}
for(const prepared of [true,false]){
  const find=(key:Encounter,counter:boolean)=>results.find(r=>r.key===key&&r.prepared===prepared&&r.counter===counter)!
  const blind=find('e',false),light=find('e',true)
  assert(blind.result==='lost'&&light.result==='win')
  assert(blind.damage>light.damage&&blind.leftAt4>light.leftAt4)
  assert(find('g',true).damage<find('g',false).damage)
}
assert(results.every(r=>r.result!=='unresolved'))
{
  const g=fixture('e'),s=g.state
  assert.equal(priority(s)?.id,'e2')
  const guard=g.unit('e1')!,light=g.unit('e2')!
  assert.equal(linkWard(s,guard),.8)
  const start=structuredClone(s.hazards)
  step(g,180);assert.deepEqual(s.hazards,start)
  cast(g,'rain',light);cast(g,'coda',light.id,true)
  g.pause(false)
  for(let i=0;i<120&&!light.stunned;i++)step(g,1)
  assert(light.stunned>0&&light.hp>0)
  assert.equal(s.hazards.length,0)
  assert.equal(linkWard(s,guard),0)
  assert.equal(guard.shield,0)
  assert.equal(priority(s)?.id,'e1')
  step(g,50)
  assert.equal(linkWard(s,guard),.8)
  assert(g.retry())
  assert(g.state.paused)
  assert.deepEqual(g.state.hazards,start)
  console.log('PASS cyan link interrupted by marked Aftertone, temporary exposure, exact paused retry')
}
{
  const g=fixture('e')
  g.state.partyAI=true
  open(g,'e1');step(g,180)
  assert(g.state.combat&&!g.state.defeat)
  g.pause(true);g.selectAll()
  assert(g.attack('e2'))
  g.pause(false);step(g,1100)
  assert(!g.state.combat&&!g.state.defeat)
  console.log('PASS retargeting the Mending light six seconds into a wrong opening recovers the fight')
}
for(const key of ['g','t'] as const){
  const g=fixture(key),s=g.state
  const voices=s.hazards.filter(h=>h.kind==='nova')
  const guard=g.unit(key==='g'?'g1':'t1')!
  assert.equal(voices.length,2)
  assert.equal(linkWard(s,guard),.52)
  const voice=g.unit(voices[1].owner)!
  cast(g,'clapper',voice.id);g.pause(false)
  for(let i=0;i<120&&!voice.stunned;i++)step(g,1)
  assert(voice.stunned>0)
  assert(!s.hazards.some(h=>voices.includes(h)))
  assert(!s.fx.some(f=>voices.some(h=>h.id===f.id)))
  assert.equal(linkWard(s,guard),0)
  assert(s.log.some(l=>l.text.includes('Duet broken')))
  console.log('PASS',key,'Bellbreaker on a single voice stops both hazards and drops the ward')
}
for(const moved of [false,true]){
  const g=fixture('w'),s=g.state
  const h=s.hazards.find(a=>a.owner==='w2')!
  const rear=g.party().find(a=>distance(a,h)<.01)!
  assert(h&&rear)
  if(moved){
    g.select(rear.id)
    assert(g.move({x:rear.x+4.7,z:rear.z+1.15}))
  }
  const ren=g.unit('ren')!,hunter=g.unit('w1')!
  g.pause(false);step(g,1)
  if(moved){
    for(let i=0;i<70&&distance(ren,hunter)>4.8;i++)step(g,1)
    assert(distance(ren,hunter)<5.5)
    cast(g,'oath','ren');step(g,1)
    assert(hunter.taunt>0&&hunter.threat==='ren')
  }
  while(h.left>0&&s.time<25)step(g,1)
  assert.equal(rear.slowed>0,!moved)
  assert.equal(rear.mp<rear.maxMp,!moved)
  console.log('PASS',moved?'evaded Hush and intercepted with Hold Fast':'stationary rear ally slowed and lost focus',rear.id)
}
for(const interrupted of [false,true]){
  const g=fixture('p'),s=g.state
  const h=s.hazards.find(a=>a.owner==='p2')!
  assert(h)
  if(interrupted)cast(g,'clapper','p2')
  else{g.select('nagi');assert(g.move(h))}
  g.pause(false);step(g,116)
  assert(!s.hazards.some(a=>a.owner==='p2'))
  assert.equal(g.unit('nagi')!.marked>0,!interrupted)
  if(interrupted)assert(s.log.some(l=>l.text.includes('Wax light interrupted')))
  console.log('PASS',interrupted?'stunned Wax light before impact':'entering the stamp marks the courier')
}
for(const interrupted of [false,true]){
  const g=new Fixture()
  g.arrange('d',true,'voyage')
  const s=g.state
  assert.equal(priority(s)?.id,'d3')
  open(g,interrupted?'d3':'d1')
  step(g,146)
  if(interrupted)assert(!s.hazards.some(h=>h.owner==='d3'))
  const returned=s.log.filter(l=>l.text.includes('returned inside the blue circle'))
  assert.equal(returned.length,interrupted?0:1)
  if(!interrupted)assert(!s.story.flags.down_d1&&g.unit('d1')!.active)
  const before=s.story.xp
  step(g,1200)
  assert(!s.defeat&&!s.combat)
  assert.equal(s.story.xp-before,50,'a revived enemy must only award experience once')
  console.log('PASS',interrupted?'Dead letter stopped before Recall':'opening Recall revives one fallen guard with no duplicate XP')
}
