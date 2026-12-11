/** Reads v1 from the actual initial release under tmp/legacy. See src/game/README.md. */
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {Game as Legacy} from '../tmp/legacy/src/game'
import {storagePrefix,deserialize,schema} from '../src/game/persistence'
const store=new Map<string,string>()
let deny=false
const storage={
  setItem(k:string,v:string){if(deny)throw Error('quota denied');store.set(k,v)},
  getItem(k:string){if(deny)throw Error('access denied');return store.get(k)},
  removeItem(k:string){if(deny)throw Error('access denied');store.delete(k)}
}
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage})
const advance=(g:Legacy|Game,sec:number)=>{for(let i=0;i<30*sec;i++)g.advance(1/30)}
const legacy=new Legacy()
legacy.newGame()
legacy.use('itsuki')
advance(legacy,2)
for(const k of ['letter','debt','commission','close']){
  const d=legacy.state.dialogue!
  legacy.choose(d.options.findIndex(o=>o.next===k))
}
legacy.selectAll()
legacy.use('ume')
advance(legacy,4)
legacy.choose(0);legacy.choose(0)
legacy.move({x:-3,z:-6})
advance(legacy,3)
assert(legacy.state.paused&&legacy.state.combat)
legacy.cast('thread','q1');legacy.cast('rain',{x:-3,z:-7})
legacy.select('ren')
assert(legacy.save())
const manual=storagePrefix+'manual',auto=storagePrefix+'auto'
const raw=store.get(manual)!
assert.equal(JSON.parse(raw).schema,1)
const g=new Game()
assert(g.canContinue());assert(g.load())
assert.deepEqual(g.state.story,legacy.state.story)
assert.deepEqual(g.state.units,JSON.parse(raw).state.units)
assert.deepEqual(g.state.selected,['ren'])
assert.equal(g.state.paused,true)
assert.equal(g.state.difficulty,'voyage')
assert.equal(g.state.resonance,0)
g.pause(false);advance(g,2)
assert(g.state.time>legacy.state.time)
assert(g.unit('nagi')!.cooldowns.thread>0)
assert(g.unit('mio')!.cooldowns.rain>0)
assert(g.save())
assert.equal(JSON.parse(store.get(manual)!).schema,schema)
const restored=new Game()
assert(restored.load())
for(const k of ['area','time','selected','combat','paused','units','hazards','story','formation','resonance','difficulty'] as const){
  assert.deepEqual(restored.state[k],JSON.parse(store.get(manual)!).state[k],k)
}
console.log('PASS · initial release v1 save to current schema · exact paused encounter and orders restored')
const source=JSON.parse(store.get(manual)!)
const cases=['not json','{}','null','[]',JSON.stringify({...source,schema:99})]
for(const mutator of [
  (s:any)=>s.units[0].hp='no',
  (s:any)=>s.units[0].orders=[{kind:'spell',spell:'unknown',x:0,z:0}],
  (s:any)=>s.units.splice(0,1),
  (s:any)=>s.area=999,
  (s:any)=>s.story.flags=null,
  (s:any)=>s.story.gifts=['unknown'],
  (s:any)=>s.story.mastery.ren='bogus',
  (s:any)=>s.log=[{kind:'"><script>',id:1,text:'x'}],
  (s:any)=>s.props=null
]){
  const d=structuredClone(source)
  mutator(d.state)
  cases.push(JSON.stringify(d))
}
for(const raw of cases)assert.equal(deserialize(raw),null,'accepted corrupt data')
const good=store.get(auto)
store.set(manual,'broken')
const fallback=new Game()
assert(!fallback.load())
assert(fallback.continueGame())
assert.equal(store.get(auto),good)
assert.equal(store.get(manual),'broken')
console.log('PASS · rejected '+cases.length+' malformed saves without erasing a valid slot')
deny=true
const temporary=new Game()
temporary.newGame()
assert(temporary.sessionOnly)
assert(!temporary.save())
temporary.move({x:-1,z:7})
advance(temporary,1)
assert(temporary.load())
assert.equal(temporary.state.time,0)
assert(temporary.state.log.some(e=>e.text.includes('session only')))
deny=false
console.log('PASS · denied browser storage retains tab-local save and shows the warning')
const retry=new Game()
retry.newGame();retry.setDifficulty('tactics');retry.move({x:0,z:-6});advance(retry,5)
assert(retry.state.combat&&retry.state.paused)
const checkpoint=structuredClone(retry.state)
retry.state.partyAI=false;retry.pause(false);advance(retry,95)
assert(retry.state.defeat)
assert(retry.retry());assert(retry.state.paused&&retry.state.combat)
assert.deepEqual(retry.state.units,checkpoint.units)
retry.cast('gale',{x:0,z:-6});retry.pause(false);advance(retry,2)
assert(!retry.state.paused,'retry paused twice')
assert(retry.unit('nagi')!.cooldowns.gale>0)
console.log('PASS · defeat returns to first contact, accepts revised orders and resumes once')
