import type {GameState, Hero, Kind, Spawn, Story, Unit} from '../types'
import {PROFILES} from './encounters'
import {MAPS} from '../maps'

export const PARTY:Hero[]=['nagi','ren','mio']
export const ROLES:Record<Hero,string>={nagi:'Wind courier',ren:'Oathguard',mio:'Echo speaker'}
export const NAMES:Record<Kind,string>={nagi:'Nagi',ren:'Ren',mio:'Mio',scribe:'Itsuki',ferry:'Ume',wraith:'Salt husk',wisp:'Lost light',warden:'The Keeper'}
export const COLORS:Record<Kind,string>={nagi:'#28b7be',ren:'#7588da',mio:'#ec896f',scribe:'#f1b258',ferry:'#f1b258',wisp:'#f78278',wraith:'#eb6a6a',warden:'#cc4170'}
export const isHero=(k:string):k is Hero=>k==='nagi'||k==='ren'||k==='mio'
export const distance=(a:{x:number,z:number},b:{x:number,z:number})=>Math.hypot(a.x-b.x,a.z-b.z)
export const clamp=(x:number,min:number,max:number)=>Math.min(max,Math.max(min,x))
export const nextXP=[0,0,50,135,240,385]
// Health, focus, radius, speed, power, reach and attack interval.
const BASE:Record<Kind,number[]>={
  nagi:[112,60,.38,4.6,12,1.55,.93], ren:[165,50,.45,4.3,13,1.7,1.32], mio:[88,85,.37,4.4,9,6.2,1.22],
  wisp:[50,0,.38,2.55,8,5.3,1.75],wraith:[84,0,.46,2.55,10,1.52,1.5],warden:[680,0,.84,2.12,21,2.2,1.7],
  scribe:[1,0,.43,0,0,0,1],ferry:[1,0,.43,0,0,0,1]
}
export function makeUnit(spawn:Spawn,area:number):Unit {
  const {kind}=spawn
  const faction=isHero(kind)?'party':kind==='scribe'||kind==='ferry'?'friend':'foe'
  const [hp,mp,r,speed,power,range,delay]=BASE[kind]
  const k=faction==='foe'&&kind!=='warden'?1+area*.38:1
  const profile=PROFILES[spawn.id]
  const maxHp=profile?.hp??Math.round(hp*k)
  return {...spawn,name:profile?.name??NAMES[kind],faction,yaw:spawn.yaw??0,hp:maxHp,maxHp,mp,maxMp:mp,
    r,speed:spawn.id==='b1'||spawn.id==='b2'?0:speed,power:profile?.power??Math.round(power*k),range:spawn.id==='b1'||spawn.id==='b2'?8:range,delay,anim:'idle',animTime:0,
    reload:0,recovery:0,shield:0,ward:0,stunned:0,marked:0,slowed:0,taunt:0,buff:0,
    threat:'',intent:'',cooldowns:{},orders:[],active:false}
}
export function initialState():GameState {
  const map=MAPS[0]
  const story:Story={flags:{},journal:[],gifts:[],xp:0,rank:1,coins:12,tonics:3,
    equipped:{nagi:'',ren:'',mio:''},mastery:{nagi:'',ren:'',mio:''}}
  const party=PARTY.map((kind,i)=>makeUnit({kind,id:kind,x:map.spawn.x+[0,-1.52,1.47][i],
    z:map.spawn.z+[0,.9,1.15][i],yaw:[.36,.21,-.31][i]},0))
  return {
    area:0,time:0,difficulty:'voyage',pace:1,resonance:0,pauseOnWound:false,units:[...party,...map.units.map(s=>makeUnit(s,0))],
    props:map.props.map(p=>({...p,active:true})),fx:[],hazards:[],selected:[...PARTY],
    paused:false,combat:false,story,dialogue:null,defeat:false,ending:'',endingTime:0,afterword:'',log:[],
    formation:'wedge',partyAI:true,itemsCD:0,combo:0,target:'',serial:0,sceneId:1,sound:[],autoPause:true
  }
}

export type School='steel'|'echo'|'true'
export type Aim='foe'|'ground'|'ally'|'self'
export interface Skill{
  id:string; hero:Hero; title:string; aim:Aim; rank:number; cost:number; cd:number
  range:number; radius:number; body:string
}
export const SKILLS:Skill[]=[
  {id:'thread',hero:'nagi',title:'Red Thread',aim:'foe',rank:1,cost:12,cd:4,range:5,radius:0,
    body:'Mark a foe for 8s and deal 22 echo damage. All attacks hit marked enemies 25% harder.'},
  {id:'gale',hero:'nagi',title:'Crosswind',aim:'ground',rank:1,cost:19,cd:6,range:4.8,radius:2.8,
    body:'Cut a circle for 30 steel damage. Consume each mark for 30 extra damage that ignores armour.'},
  {id:'tempo',hero:'nagi',title:'Tailwind',aim:'self',rank:2,cost:24,cd:15,range:0,radius:5.6,
    body:'All allies within 5.6 gain 8s of haste. Run 35% faster and strike 40% more often.'},
  {id:'oath',hero:'ren',title:'Hold Fast',aim:'self',rank:1,cost:15,cd:9,range:0,radius:5.5,
    body:'Gain a 48-point barrier for 8s. Call nearby enemies to attack Ren for 6s.'},
  {id:'clapper',hero:'ren',title:'Bellbreaker',aim:'foe',rank:1,cost:17,cd:7,range:2.4,radius:0,
    body:'Smash for 34 steel damage. Interrupt a cast and stun for 2.6s. The Keeper recovers sooner.'},
  {id:'shelter',hero:'ren',title:'Shelter',aim:'ground',rank:2,cost:24,cd:12,range:6,radius:3.7,
    body:'Give all allies in the circle a 40-point barrier for 8s. Halt slows and stun.'},
  {id:'chime',hero:'mio',title:'Homecoming',aim:'ally',rank:1,cost:16,cd:4,range:7,radius:0,
    body:'Heal an ally for 54 health, or bring them back with 40% health. Removes slow and stun.'},
  {id:'rain',hero:'mio',title:'Glass Rain',aim:'ground',rank:1,cost:25,cd:9,range:7,radius:3.1,
    body:'Shower a circle for 28 echo damage. Mark and slow all foes caught inside for 6s.'},
  {id:'coda',hero:'mio',title:'Aftertone',aim:'foe',rank:2,cost:20,cd:8,range:7.5,radius:0,
    body:'Pierce for 40 echo damage. On a marked foe, interrupt its cast and restore 12 focus to each ally.'}
]
export const skillById=(id:string)=>SKILLS.find(s=>s.id===id)
export const heroSkills=(hero:string)=>SKILLS.filter(s=>s.hero===hero)
export interface Relic{ id:string; title:string; description:string; price?:number }
export const RELICS:Relic[]=[
  {id:'stamp',title:'First postmark',description:'Halve the duration of hostile marks and slows.'},
  {id:'knot',title:'Sailor’s knot',description:'+28 maximum health.'},
  {id:'shell',title:'Porcelain ear',description:'+22 maximum focus. Recover 1 extra focus per second.'},
  {id:'feather',title:'Kite feather',description:'+5 weapon power.'},
  {id:'seal',title:'Keeper’s seal',description:'Absorb 22% of steel and echo damage.'},
  {id:'coin',title:'Last fare',description:'Revive once per fight at 45% health.'},
  {id:'reed',title:'Reed flute',description:'Shorten all skill cooldowns by 25%.',price:36},
  {id:'jet',title:'Jet hairpin',description:'Deal 20% more skill damage.',price:42},
  {id:'charm',title:'Moonstone',description:'Shrink the cost of skills by 25%.',price:34},
]
export const relic=(id:string)=>RELICS.find(r=>r.id===id)
export const MASTERIES:Record<Hero,Relic[]>={
  nagi:[
    {id:'red',title:'Knotwork',description:'Red Thread marks all enemies within 3 of the target.'},
    {id:'swift',title:'Tailfeather',description:'Permanent +18% speed and +4 weapon power.'}
  ],ren:[
    {id:'tower',title:'Breakwater',description:'Add 18 to Ren’s own Hold Fast barrier and to every Shelter barrier.'},
    {id:'breaker',title:'Iron tongue',description:'Bellbreaker hits twice as hard. Stun lasts an extra second.'}
  ],mio:[
    {id:'choir',title:'Choir',description:'Homecoming also heals every other living ally for 24.'},
    {id:'storm',title:'Stormglass',description:'Glass Rain leaves a larger circle and deals 50% more damage.'}
  ]
}
export const armor=(u:Unit,school:School)=>{
  if(school==='true')return 0
  if(u.kind==='wisp')return school==='echo'?.46:-.18
  if(u.kind==='wraith')return school==='steel'?.28:-.24
  if(u.kind==='warden')return school==='steel'?.22:.12
  if(u.kind==='ren')return school==='steel'?.18:.08
  if(u.kind==='mio')return school==='steel'?0:.22
  return .08
}
export function effectList(u:Unit) {
  const entries:string[]=[]
  if(u.hp<=0)entries.push('Fallen')
  if(u.marked>0)entries.push('Marked '+Math.ceil(u.marked)+'s')
  if(u.stunned>0)entries.push('Stunned '+Math.ceil(u.stunned)+'s')
  if(u.slowed>0)entries.push('Slow '+Math.ceil(u.slowed)+'s')
  if(u.shield>0)entries.push('Barrier '+u.shield)
  if(u.buff>0)entries.push('Haste '+Math.ceil(u.buff)+'s')
  if(u.taunt>0)entries.push('Provoked '+Math.ceil(u.taunt)+'s')
  return entries
}
export const PROP_NAMES:Record<string,string>={
  lastBoat:'Lower ferry',redCrane:'Red crane',watchPost:'Watch post',ledger:'Lost ledger',cache0:'Dockside chest',cache1:'Glass chest',cache2:'Votive chest',
  toGarden:'Glassreed Walk',toQuay:'Kite Quay',reedEast:'East reed',reedWest:'West reed',
  toBelfry:'Hollow Belfry',toWalk:'Glassreed Walk',bell:'The tide bell',
  toPost:'The Sunken Post',fromPost:'Glassreed Walk',cache3:'Sunken chest',lanternTide:'Tide lamp',
  lanternMoon:'Moon lamp',lanternWind:'Wind lamp',lostMail:'Dead letters'
}
