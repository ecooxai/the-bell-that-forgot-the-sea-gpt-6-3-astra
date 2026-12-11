import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {distance,PARTY} from '../src/game/codex'
import {valid} from '../src/game/motion'
import type {Unit} from '../src/types'

let g = new Game()
const store=new Map<string,string>()
Object.defineProperty(globalThis,'localStorage',{value:{
  setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k),
  removeItem:(k:string)=>store.delete(k)
},configurable:true})
const trace=(name:string)=>console.log(name,Math.round(g.state.time)+'s','map '+g.state.area,'rank '+g.state.story.rank,
  'HP '+g.party(false).map(u=>u.hp).join('/'),'at',g.leader()?.x.toFixed(1),g.leader()?.z.toFixed(1),g.state.dialogue?.key??'')
const stateDump=()=>JSON.stringify(g.state.units.map(u=>[u.id,u.hp,u.x.toFixed(1),u.z.toFixed(1),u.intent,u.orders[0]?.kind]))
const step=(frames:number)=>{
  for(let n=0;n<frames;n++){
    g.advance(1/30)
    for(const u of g.party(false))assert(valid(g.state.area,u,u.r),'collision '+stateDump())
  }
}
const pick=(...keys:string[])=>{
  for(const k of keys){
    const d=g.state.dialogue
    assert(d,'No dialogue for '+k)
    const index=d.options.findIndex(o=>o.next===k)
    assert(index>=0,'No '+k+' in '+d.key+' · '+d.options.map(o=>o.next).join(','))
    assert(g.choose(index))
  }
}
let battles=0
const fight=()=>{
  assert(g.state.combat,'fight() outside encounter')
  battles++
  trace('Battle '+battles)
  if(g.state.paused)g.pause(false)
  let peak=0
  for(let n=0;n<360&&g.state.combat&&!g.state.defeat;n++){
    const enemies=g.enemies(true)
    peak=Math.max(peak,enemies.length)
    const focus=enemies.find(u=>u.kind==='wisp')??enemies[0]
    if(!focus)break
    const hurt=g.party(false).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]
    if(hurt.hp/hurt.maxHp<.56&&!g.ready('chime'))g.cast('chime',hurt.id)
    else if(!g.ready('rain'))g.cast('rain',focus)
    else if(focus.marked>0&&!g.ready('coda'))g.cast('coda',focus.id)
    if(!g.ready('oath'))g.cast('oath','ren')
    else if(g.state.hazards.length&&!g.ready('clapper'))g.cast('clapper',g.state.hazards[0].owner)
    else if(hurt.hp/hurt.maxHp<.7&&!g.ready('shelter'))g.cast('shelter',hurt)
    if(focus.marked&&!g.ready('gale'))g.cast('gale',focus)
    else if(!g.ready('thread'))g.cast('thread',focus.id)
    else if(!g.ready('tempo'))g.cast('tempo','nagi')
    if(hurt.hp/hurt.maxHp<.29&&g.state.itemsCD===0&&g.state.story.tonics>0)g.tonic(hurt.id)
    if(g.state.paused)g.pause(false)
    step(8)
  }
  assert(!g.state.defeat,'defeat '+stateDump())
  assert(!g.state.combat,'battle timed out '+stateDump())
  trace('Won '+peak+' foes')
}
const visit=(id:string)=>{
  g.selectAll()
  assert(g.use(id),'Could not use '+id)
  for(let n=0;n<1200;n++){
    step(1)
    if(g.state.dialogue?.key==='keeperIntro'){
      pick('keeperLetter','mercy','close')
      g.selectAll();g.use(id)
    }
    if(g.state.dialogue){trace('Visit '+id);return}
    if(g.state.combat){
      fight()
      if(g.state.dialogue)return
      g.selectAll()
      if(!g.use(id))throw Error('target gone '+id)
    }
  }
  throw Error('visit timed out '+id+' '+stateDump())
}
g.newGame()
visit('itsuki');pick('letter','debt','commission','close')
visit('ume');pick('boat','close')
visit('cache0');pick('close');assert(g.equip('ren','knot'))
visit('ledger');pick('ledger2','ledger3','close')
visit('itsuki');pick('confront','speakTruth','close')
visit('ume');pick('answer','bringHome','close')
visit('toGarden');pick('crossWalk')
visit('reedEast');pick('renHand','renVerse','close')
assert(g.talk('ren'));pick('renBond','close')
visit('reedWest');pick('mioVerse','close')
assert(g.talk('mio'));pick('mioSong','close')
visit('cache1');pick('close');g.equip('mio','shell')
assert(g.train('ren','breaker'));assert(g.train('nagi','red'));assert(g.train('mio','choir'))
assert(g.save())
const saved=g.state
g=new Game();assert(g.continueGame());assert.deepEqual(g.state.story,saved.story);assert.deepEqual(g.state.units,saved.units)
visit('toQuay');pick('backQuay')
visit('ume');pick('returnBrother','reunion2','close')
g.equip('nagi','coin')
visit('toGarden');pick('crossWalk')
visit('toBelfry');pick('trial','trialStart');step(25);fight()
visit('toBelfry');pick('tune1','dissonance','tune1','tune2','tune3','tuned','enterBelfry')
visit('cache2');pick('close')
visit('bell');pick('choir','finish_choir')
assert.equal(g.state.ending,'choir')
for(const end of ['shore','courier']){
  assert(g.load('ending'))
  visit('bell');pick(end,'finish_'+end);assert.equal(g.state.ending,end)
}
assert(g.state.story.flags.trialClear)
assert(g.state.story.flags.reunited)
console.log('PASS',battles,'battles · all endings · rank',g.state.story.rank,'· combos',g.state.combo)
