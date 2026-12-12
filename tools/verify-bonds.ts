/** Deterministic unit and save tests. The separate browser test reopens the
 * unmodified campaign earned by the release 06 reviewer. */
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {OATHS,SONGS} from '../src/game/bonds'
import {afterword} from '../src/game/chapters'
import {deserialize,storagePrefix} from '../src/game/persistence'
import type {RenOath,MioSong} from '../src/types'

const store=new Map<string,string>()
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k),
  removeItem:(k:string)=>store.delete(k)
}})
const step=(g:Game,n:number)=>{for(let j=0;j<n;j++)g.advance(1/30)}
const pick=(g:Game,k:string)=>{
  const d=g.state.dialogue!
  assert(d)
  assert(g.choose(d.options.findIndex(o=>o.next===k)),d.key+' → '+k)
}
function ready(legacy=false){
  const g=new Game()
  g.newGame();g.reward(150,0)
  g.flag('east');g.flag('west')
  if(legacy){
    g.flag('renBond');g.flag('mioBond')
    for(const u of g.party())g.recalculate(u)
  }
  return g
}
function stats(g:Game){
  return [g.state.story.xp,...g.party().flatMap(a=>[a.hp,a.maxHp,a.mp,a.maxMp])]
}
function choose(g:Game,oath:RenOath,song:MioSong){
  assert(g.talk('ren'))
  assert.equal(g.state.dialogue!.options.length,3)
  pick(g,oath==='door'?'renBond':'renFuture');pick(g,'close')
  assert(g.talk('mio'))
  assert.equal(g.state.dialogue!.options.length,3)
  pick(g,song==='reply'?'mioSong':'mioQuiet');pick(g,'close')
  assert.equal(g.state.story.renOath,oath)
  assert.equal(g.state.story.mioSong,song)
}
for(const oath of ['door','refusal'] as const)for(const song of ['reply','quiet'] as const){
  const g=ready()
  const before=stats(g)
  assert(g.talk('ren'));pick(g,'close')
  assert(g.talk('mio'));pick(g,'close')
  assert.deepEqual(stats(g),before)
  assert.equal(g.state.story.renOath,undefined)
  assert.equal(g.state.story.mioSong,undefined)
  choose(g,oath,song)
  assert.equal(g.state.story.xp,170)
  assert.equal(g.unit('ren')!.maxHp,165+28+14)
  assert.equal(g.unit('mio')!.maxMp,85+12+12)
  const after=stats(g)
  for(const who of ['ren','mio'] as const){
    assert(g.talk(who));assert.equal(g.state.dialogue!.options.length,1);pick(g,'close')
  }
  assert.deepEqual(stats(g),after)
  assert(g.save())
  const restored=new Game()
  assert(restored.load())
  assert.deepEqual(stats(restored),after)
  assert.equal(restored.state.story.renOath,oath)
  assert.equal(restored.state.story.mioSong,song)
  restored.state.ending='courier'
  const notes=restored.epilogue().notes
  assert(notes.includes(OATHS[oath].after)&&notes.includes(SONGS[song].after))
  restored.state.afterword='ume'
  assert(afterword(restored.state).text.endsWith(SONGS[song].harbour))
  restored.state.afterword='itsuki'
  assert(afterword(restored.state).text.endsWith(OATHS[oath].harbour))
  console.log('PASS',oath,song,'· defer, choose, retain, restore and hear both afterword replies')
}
for(const schema of [1,2]){
  const g=ready(true)
  g.unit('ren')!.hp-=38;g.unit('mio')!.mp-=23
  const before=stats(g)
  assert(g.save())
  const key=storagePrefix+'manual'
  const d=JSON.parse(store.get(key)!)
  d.schema=schema
  store.set(key,JSON.stringify(d))
  const next=new Game()
  assert(next.load())
  assert.deepEqual(stats(next),before)
  assert(!next.state.story.renOath&&!next.state.story.mioSong)
  choose(next,'refusal','quiet')
  assert.deepEqual(stats(next),before)
  for(const field of ['renOath','mioSong']){
    d.state.story[field]='unknown'
    assert.equal(deserialize(JSON.stringify(d)),null)
    delete d.state.story[field]
  }
  console.log('PASS legacy schema',schema,'· pending choice, no repeated XP, HP or focus, malformed fields rejected')
}
function combat(oath:RenOath,song:MioSong,flute=false){
  const g=ready()
  choose(g,oath,song)
  if(flute){g.grant('reed');g.equip('ren','reed')}
  const s=g.state
  const enemy=g.unit('q1')!
  Object.assign(enemy,{hp:600,maxHp:600,x:0,z:9.5})
  s.units=s.units.filter(a=>a.faction==='party'||a===enemy)
  s.partyAI=false;step(g,1)
  assert(s.combat&&s.paused)
  assert(!g.talk('ren')&&!g.talk('mio'))
  assert(!g.camp())
  return {g,s,enemy,n:g.unit('nagi')!,r:g.unit('ren')!,m:g.unit('mio')!}
}
for(const oath of ['door','refusal'] as const){
  const {g,m,n,r}=combat(oath,'reply')
  n.hp-=38;m.hp-=64;r.hp-=135
  assert(g.cast('oath','ren'));g.pause(false);step(g,1)
  assert.equal(r.shield,48)
  assert.equal(m.shield,oath==='door'?18:0)
  assert.equal(m.ward,oath==='door'?8:0)
  assert.equal(n.shield,0)
}
{
  const {g,m,n}=combat('door','quiet')
  n.hp-=35;n.shield=44;n.ward=12;m.hp-=1
  assert(g.cast('oath','ren'));g.pause(false);step(g,1)
  assert.equal(n.shield,44)
  assert(n.ward>11.9)
  assert.equal(m.shield,0)
}
for(const cast of [true,false])for(const flute of [true,false])for(const oath of ['door','refusal'] as const){
  const {g,enemy,s,r}=combat(oath,'quiet',flute)
  if(cast)enemy.cooldowns.special=0
  g.pause(false);step(g,1)
  assert.equal(!!s.hazards.length,cast)
  assert(g.cast('clapper',enemy.id))
  step(g,1)
  assert(!s.hazards.length)
  assert.equal(r.cooldowns.clapper,(flute?5.25:7)-(cast&&oath==='refusal'?2:0))
  assert.equal(r.mp,r.maxMp-17)
}
console.log('PASS defensive oath targeting, existing wards, timed interrupt and real flute cooldown')
for(const song of ['quiet','reply'] as const){
  for(const hurt of [0,45,999]){
    const {g,n}=combat('door',song)
    n.hp=Math.max(0,n.hp-hurt)
    assert(g.cast('chime','nagi'));g.pause(false);step(g,1)
    assert(n.hp>0)
    assert.equal(n.shield,hurt&&song==='quiet'?18:0)
  }
  for(const mark of [true,false])for(const cast of [true,false]){
    const {g,s,enemy}=combat('door',song)
    enemy.marked=mark?4:0
    if(cast)enemy.cooldowns.special=0
    g.pause(false);step(g,1);assert(g.cast('coda',enemy.id))
    step(g,1)
    assert.equal(s.resonance,mark?1+Number(cast)+Number(song==='reply'):0)
    assert.equal(!!s.hazards.length,cast&&!mark)
  }
}
{
  const {g,s,enemy}=combat('door','reply')
  enemy.marked=4;s.resonance=2
  assert(g.cast('coda',enemy.id));g.pause(false);step(g,1)
  assert.equal(s.resonance,3)
  assert(g.resonate());assert.equal(s.resonance,0)
}
console.log('PASS Homecoming shields wounded and revived targets, marked Aftertone cadence and cap')
