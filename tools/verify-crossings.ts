/** Covers the hidden relay, splitting from the main path and returning through
 * the gate. Every visit uses movement and collision, with no teleports. */
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {valid} from '../src/game/motion'
import type {Formation} from '../src/types'

function route(formation:Formation,choice:'releaseWatch'|'guideWatch'|'late'){
  const g=new Game()
  g.newGame();g.setDifficulty('story');g.formation(formation)
  const tick=(seconds:number)=>{
    for(let i=0;i<seconds*30;i++){
      g.advance(1/30)
      for(const u of g.party())assert(valid(g.state.area,u,u.r),'ally entered a blocker in '+formation)
    }
  }
  const pick=(...keys:string[])=>{
    for(const key of keys){
      const d=g.state.dialogue
      assert(d,'missing scene for '+key)
      assert(g.choose(d.options.findIndex(o=>o.next===key)),'no '+key+' from '+d.key)
    }
  }
  const visited:string[]=[]
  const visit=(id:string,...keys:string[])=>{
    for(let pass=0;pass<6;pass++){
      g.selectAll()
      assert(g.use(id),'command rejected for '+id)
      tick(14)
      if(g.state.dialogue){
        pick(...keys)
        return
      }
      if(!g.state.combat)break
      const contacts=g.enemies(true).map(u=>u.id)
      visited.push(...contacts)
      assert(choice==='late'||!contacts.some(x=>x.startsWith('g')),'Triggered the north watch while heading to '+id+' in '+formation)
      assert(g.pause(false));tick(65)
      assert(!g.state.defeat&&!g.state.combat,'unexpected defeat at '+id)
    }
    throw Error('Unable to reach '+id+' in '+formation+' '+JSON.stringify(g.party().map(u=>[u.id,u.x,u.z,u.intent])))
  }
  if(choice!=='late'){
    visit('redCrane','dispatch','dispatchRoute','close')
    assert(g.state.story.flags.dispatch)
  }
  visit('itsuki','letter','debt','commission','close')
  visit('ume','boat','close')
  visit('ledger','ledger2','close')
  visit('ume','answer','close')
  visit('toGarden','crossWalk')
  visit('reedWest','mioVerse','close')
  if(choice==='late'){
    visit('toBelfry','close')
    assert(visited.includes('g1'))
    visit('toQuay','backQuay')
    visit('redCrane','dispatch')
    assert.match(g.state.dialogue!.line,/lights we put out/)
    pick('dispatchRoute')
    assert.match(g.state.dialogue!.line,/family/)
    pick('close')
    assert(g.quests().some(q=>q.text==='Remember the watch'&&!q.done))
    visit('toGarden','crossWalk')
    const {xp,coins}=g.state.story
    visit('watchPost','close')
    assert.equal(g.state.story.xp,xp+12)
    assert.equal(g.state.story.coins,coins+6)
    assert(g.state.story.flags.lateWatch&&!g.state.story.flags.freedWatch)
    assert(!g.state.story.flags.watchSong&&!g.state.story.flags.watchWard)
    assert(g.epilogue().notes.some(s=>s.includes('families of the watch')))
    assert(!g.use('watchPost'))
    visit('toQuay','backQuay')
    visit('toGarden','crossWalk')
    assert(!g.use('watchPost'))
    assert.equal(g.state.story.xp,xp+12)
    console.log('PASS late dispatch · distinct dialogue, memorial and one-time reward')
    return
  }
  visit('cache1','close')
  const before=g.state.story.xp
  visit('watchPost',choice,'watchHome','close')
  assert.equal(g.state.story.xp-before,46)
  assert.equal(g.enemies().filter(u=>u.id.startsWith('g')).length,0)
  assert(!g.use('watchPost'),'duplicate delivery should be rejected')
  visit('toBelfry','tune1','tune2','tune3','tuned','enterBelfry')
  assert.equal(g.state.area,2)
  assert(g.state.story.flags.west&&!g.state.story.flags.east&&!g.state.story.flags.trialClear)
  visit('toWalk','backWalk')
  assert(!g.enemies().some(u=>u.id.startsWith('g')),'released watch returned')
  visit('reedEast','renVerse','close')
  visit('toQuay','backQuay')
  visit('ume','returnBrother','reunion2','close')
  assert(g.state.story.flags.reunited)
  visit('toGarden','crossWalk')
  visit('toPost','descend','mailbag','close')
  visit('fromPost','upPost')
  visit('toBelfry','enterBelfry')
  visit('bell','keeperLetter','mercy','close')
  assert(g.use('bell'))
  tick(5)
  assert(g.state.paused&&g.state.combat)
  if(choice==='releaseWatch')assert(g.party().every(u=>u.shield===28))
  else assert.equal(g.state.resonance,3)
  assert.equal(g.state.formation,formation)
  assert(!g.state.story.flags.trial)
  console.log('PASS',formation,choice,'· west route, single verse, return for reunion, post lift and boss benefit',visited.join(' '))
}
for(const formation of ['wedge','spread','line'] as const){
  route(formation,'releaseWatch')
  route(formation,'guideWatch')
}
route('wedge','late')
