import {OATHS,SONGS} from './bonds'
import type {GameState,Unit} from '../types'
import {MAPS} from '../maps'
import {NAMES,PARTY,MASTERIES,relic,skillById,clamp,isHero} from './codex'
import {PROFILES,isSeal,HOLD_SECONDS} from './encounters'
import {resolve,valid as walkable} from './motion'

/** Keep the v1 storage keys so the deployed chapter can read its original saves. */
export const storagePrefix='aoi-bell-v1-'
export const schema=2
export type Save={schema:number;at:number;state:GameState}
const finite=(n:number)=>Number.isFinite(n)&&Math.abs(n)<1e13
const num=(n:number)=>finite(n)&&n>=0
const bounded=(v:unknown,n:number)=>Array.isArray(v)&&v.length<=n
const id=(value:string)=>typeof value==='string'&&/^[a-zA-Z0-9_]*$/.test(value)&&value.length<48
const point=(value:{x:number,z:number})=>value&&finite(value.x)&&finite(value.z)
function saneUnit(u:Unit){
  const knownFaction=['party','friend','foe'].includes(u.faction)
  if(!u||!id(u.id)||!Object.hasOwn(NAMES,u.kind)||!knownFaction||!point(u))return false
  if(!finite(u.yaw)||typeof u.name!=='string'||u.name.length>64||typeof u.intent!=='string')return false
  if(![u.hp,u.maxHp,u.mp,u.maxMp,u.r,u.speed,u.power,u.range,u.delay,u.reload,u.recovery,u.shield,
    u.ward,u.stunned,u.marked,u.slowed,u.taunt,u.buff,u.animTime].every(num))return false
  if(u.r>1.4||u.r<=0||!u.maxHp||u.hp>u.maxHp||u.mp>u.maxMp)return false
  if(!u.cooldowns||typeof u.cooldowns!=='object'||Object.values(u.cooldowns).some(v=>!num(v)))return false
  if(!bounded(u.orders,5)||!u.orders.every(o=>point(o)&&['move','attack','use','spell','hold'].includes(o.kind)&&
    (o.counterseal===undefined||o.kind==='move'&&num(o.counterseal))&&
    (!o.via||bounded(o.via,4)&&o.via.every(point))&&(!o.target||id(o.target))&&(o.kind!=='spell'||skillById(o.spell??'')?.hero===u.kind)))return false
  return isHero(u.kind)?u.id===u.kind&&u.faction==='party':u.faction!=='party'
}
function valid(d:Save) {
  if(!d||![1,schema].includes(d.schema)||!num(d.at)||!d.state)return false
  const s=d.state,f=s.story
  if(!f||!f.flags||typeof f.flags!=='object'||Array.isArray(f.flags)||Object.keys(f.flags).length>500)return false
  // Earlier saves earned only the flat bond rewards. Keep them neutral
  // until the player chooses an oath or a song through dialogue.
  if(f.renOath!==undefined&&(f.flags.renBond!==true||typeof f.renOath!=='string'||!Object.hasOwn(OATHS,f.renOath)))return false
  if(f.mioSong!==undefined&&(f.flags.mioBond!==true||typeof f.mioSong!=='string'||!Object.hasOwn(SONGS,f.mioSong)))return false
  if(!Number.isInteger(s.area)||!MAPS[s.area]||s.defeat||s.dialogue)return false
  if(s.ending&&(!['shore','courier','choir','sails'].includes(s.ending)||s.area!==2||s.combat||!f.flags.keeper))return false
  if(![s.time,s.serial,s.sceneId,s.itemsCD,f.rank,f.xp,f.coins,f.tonics].every(num))return false
  if(f.rank<1||f.rank>5||!Number.isInteger(f.rank)||!f.equipped||!f.mastery)return false
  if(!bounded(f.journal,300)||f.journal.some(x=>typeof x!=='string'||x.length>1000))return false
  if(!bounded(f.gifts,40)||f.gifts.some(x=>!relic(x)))return false
  if(!bounded(s.log,100)||s.log.some(e=>!e||typeof e.text!=='string'||!id(e.kind)||!num(e.id)))return false
  if(!bounded(s.units,64)||!s.units.every(saneUnit)||new Set(s.units.map(u=>u.id)).size!==s.units.length)return false
  if(!PARTY.every(hero=>s.units.some(u=>u.id===hero&&u.kind===hero)&&(!f.equipped[hero]||f.gifts.includes(f.equipped[hero]))&&
    (!f.mastery[hero]||MASTERIES[hero].some(x=>x.id===f.mastery[hero]))))return false
  if(!s.units.some(u=>u.faction==='party'&&u.hp>0))return false
  if(!bounded(s.hazards,32)||s.hazards.some(h=>!point(h)||!id(h.owner)||!num(h.r)||!num(h.left)||!num(h.total)||!num(h.power)))return false
  // Legacy, in-flight stamps have no counterseal. Never add one on load.
  for(const h of s.hazards)if(h.counterseal!==undefined){
    const c=h.counterseal
    if(s.area!==3||h.owner!=='p2'||h.kind!=='mark'||!point(c)||!num(h.id)||!num(c.r)||c.r<1||c.r>1.4||
      !walkable(s.area,c,c.r)||!num(c.held)||c.held>=HOLD_SECONDS||c.holder!==undefined&&!isHero(c.holder))return false
  }
  if(!bounded(s.selected,3)||!s.selected.every(isHero)||!bounded(s.props,32))return false
  if(!['wedge','line','spread'].includes(s.formation)||!id(s.target))return false
  return true
}
/** Parse untrusted local data and rebuild asset-derived state from current map definitions. */
export function deserialize(raw:string):Save|null{
  try{
    if(!raw||raw.length>2_000_000)return null
    const d=JSON.parse(raw) as Save
    if(!valid(d))return null
    const s=d.state
    s.afterword='';s.endingTime=0
    if(!['story','voyage','tactics'].includes(s.difficulty))s.difficulty='voyage'
    if(s.pace!==.65)s.pace=1
    s.resonance=num(s.resonance)?clamp(s.resonance,0,3):0
    s.pauseOnWound=!!s.pauseOnWound
    if(!s.selected.length)s.selected=s.units.filter(u=>u.hp>0&&u.faction==='party').map(u=>u.id)
    if(!s.combat)s.hazards=[]
    s.preview=undefined;s.sound=[]
    s.fx=s.hazards.map(h=>({id:h.id,kind:'danger',age:h.total-h.left,duration:h.total,x:h.x,z:h.z,
      tx:h.x,tz:h.z,color:h.kind==='drain'?'#b888ee':h.kind==='mend'?'#75eace':'#ff685f',r:h.r}))
    s.props=MAPS[s.area].props.map(p=>({...p,active:!s.story.flags['used_'+p.id]}))
    for(const u of s.units){
      const profile=PROFILES[u.id]
      if(profile&&(u.id==='t0'||u.id==='t3'))u.name=profile.name
      if(profile&&d.schema===1&&!s.combat){
        u.hp=u.hp>0?Math.ceil(u.hp/u.maxHp*profile.hp):0
        u.maxHp=profile.hp;u.power=profile.power;u.name=profile.name
      }
      if(profile&&isSeal(u)){u.name=profile.name;u.speed=0;u.range=8}
      Object.assign(u,resolve(s.area,u,u.r))
    }
    d.schema=schema
    return d
  }catch{return null}
}
