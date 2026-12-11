/** Isolated encounter fixtures for comparing choices with identical equipment.
 * The campaign test separately traverses every encounter through the normal API.
 */
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import type {Difficulty} from '../src/types'
import {distance} from '../src/game/codex'
import {writeFileSync} from 'node:fs'
type Style='basic'|'novice'|'prepared'
const fields=['ledger','reedEast','reedWest','toBelfry','bell']
class Arena extends Game {
  arrange(id:string,difficulty:Difficulty){
    this.newGame()
    this.setDifficulty(difficulty)
    this.state.autoPause=false
    if(id==='ledger')return
    const boss=id==='bell'
    this.reward(boss?260:id==='toBelfry'?180:102,0)
    this.travel(boss?2:1)
    if(boss)this.flag('challenged')
    if(id==='toBelfry'){
      this.state.units=this.state.units.filter(u=>u.faction!=='foe'||u.id.startsWith('g'))
    }
  }
}
function trial(id:string,difficulty:Difficulty,style:Style){
  const game=new Arena()
  game.arrange(id,difficulty)
  game.use(id)
  const s=game.state
  for(let t=0;t<300&&!s.combat;t++)game.advance(1/30)
  assert(s.combat,'contact missing at '+id)
  const start=s.time
  let spells=0,interrupts=0,low=1,phase=0,fallen=0
  for(let tick=0;tick<6000&&s.combat&&!s.defeat;tick++){
    const interval=style==='prepared'?24:55
    const weak=game.party(false).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]
    low=Math.min(low,weak.hp/weak.maxHp)
    fallen=Math.max(fallen,3-game.party().length)
    const foes=game.enemies(true)
    if(!foes.length)break
    const target=foes.find(u=>u.kind==='wisp')??foes[0]
    if(style!=='basic'&&tick%interval===0){
      const cast=(spell:string,t:any)=>{if(!game.ready(spell)&&game.cast(spell,t)){spells++;return true}return false}
      if(style==='prepared'){
        if(weak.hp/weak.maxHp<.33&&s.story.tonics&&s.itemsCD<=0)game.tonic(weak.id)
        if(s.resonance===3&&weak.hp/weak.maxHp<.79)game.resonate()
        const danger=s.hazards.find(h=>h.owner==='kami')??s.hazards[0]
        if(danger&&distance(game.unit('ren')!,game.unit(danger.owner)!)<3){
          if(cast('clapper',danger.owner))interrupts++
        }else if(!cast('oath','ren')&&weak.hp/weak.maxHp<.68)cast('shelter',weak)
        if(weak.hp/weak.maxHp<.69&&cast('chime',weak.id)){}
        else if(danger&&game.unit(danger.owner)?.marked&&cast('coda',danger.owner)){interrupts++}
        else if(!cast('rain',target)&&target.marked>0)cast('coda',target.id)
        if(!(target.marked&&cast('gale',target))&&!cast('thread',target.id))cast('tempo','nagi')
      }else{
        // One deliberate action every 1.83 seconds, as a novice reading the HUD might do.
        if(weak.hp/weak.maxHp<.46&&cast('chime',weak.id)){}
        else if(weak.hp/weak.maxHp<.2&&s.story.tonics>0&&s.itemsCD<=0)game.tonic(weak.id)
        else if(phase%4===0)cast('rain',target)
        else if(phase%4===1)cast('gale',target)
        else if(phase%4===2)cast('oath','ren')
        else cast('thread',target.id)
        phase++
      }
    }
    game.advance(1/30)
  }
  const health=game.party(false).reduce((sum,u)=>sum+u.hp,0)
  return {id,difficulty,style,result:s.defeat?'loss':s.combat?'stalled':'win',duration:+(s.time-start).toFixed(2),spells,interrupts,low:Math.round(100*low),fallen,health}
}
const results=[]
for(const d of ['story','voyage','tactics'] as const)for(const style of ['basic','novice','prepared'] as const){
  const trials=fields.map(id=>trial(id,d,style))
  results.push(...trials)
  console.log(d,style,trials.map(t=>t.result+' '+t.duration+'s').join(' | '))
}
writeFileSync('tmp/balance.json',JSON.stringify(results,null,2))
assert(!results.some(t=>t.result==='stalled'),'a battle stalled')
assert(results.some(t=>t.id==='ledger'&&t.difficulty==='voyage'&&t.style==='basic'&&t.result==='win'))
assert(results.some(t=>t.id==='bell'&&t.difficulty==='voyage'&&t.style==='basic'&&t.result==='loss'))
assert(results.some(t=>t.id==='bell'&&t.difficulty==='story'&&t.style==='novice'&&t.result==='win'))
assert(results.some(t=>t.id==='bell'&&t.difficulty==='voyage'&&t.style==='prepared'&&t.result==='win'))
