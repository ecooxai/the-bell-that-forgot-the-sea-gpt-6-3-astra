import type {GameState,Unit,Difficulty} from '../types'

interface Profile {name:string;hp:number;power:number;note:string}
const profile=(name:string,hp:number,power:number,note:string):Profile=>({name,hp,power,note})
const tide=profile('Salt husk',112,10,'Reef Break strikes a circle around the husk. Step away or use Bellbreaker. Weak to echo.')
const light=profile('Lost light',76,8,'Hush drains the focus of anyone in its circle. Close in with steel.')
const lantern=profile('Tide lantern',155,10,'Two lanterns channel a crossing song. Kill or stun one to break the harmony.')
const oar=profile('Oar bearer',236,14,'Charges the farthest party member. Provoke it with Hold Fast or stand between it and Mio.')
const archivist=profile('Post warden',230,13,'Protects the sorting floor. Casts a binding wave. Step clear before it crests.')
const seal=profile('Brass seal',188,11,'While either seal is lit, the Keeper resists 65% of incoming damage. Destroy both first.')
export const PROFILES:Record<string,Profile>={
  q1:tide,q2:tide,q3:light,
  e1:profile('Mooring guard',218,13,'A light on the east bank restores its barrier. Break the light to cut the link.'),
  e2:profile('Mending light',135,9,'Renews the Mooring guard’s barrier. Interrupt the blue pulse with Bellbreaker or Aftertone.'),
  w1:profile('Salt hunter',225,14,'Rushes distant allies. Use Ren’s Hold Fast to draw its attention.'),
  w2:profile('Hollow light',153,11,'Drains focus from distant allies and slows them. Keep your party apart.'),
  g1:profile('Gate marshal',262,16,'Sweeps a broad area around itself. Watch for the red circle.'),
  g2:lantern,g3:lantern,
  t0:lantern,t1:oar,t2:oar,t3:lantern,
  kami:profile('The Keeper',1760,19,'Destroy the seals first. Spread apart at the second toll. The last toll calls reinforcements.'),
  b1:{...seal,name:'Brass seal I'},b2:{...seal,name:'Brass seal II'},
  b_echo0:profile('Bell echo',146,12,'A last defence. Strike with echo arts.'),b_echo1:profile('Bell echo',146,12,'A last defence. Strike with echo arts.'),
  p1:archivist,p2:profile('Wax light',126,10,'A red seal follows a distant target. Step clear to avoid a mark.'),p3:light,
  d1:archivist,d2:oar,d3:profile('Dead letter',165,10,'Mends the two front guards. Interrupt the blue pulse before it reaches them.')
}
export const DIFFICULTIES:Record<Difficulty,{label:string;note:string;damage:number;received:number;windup:number}>={
  story:{label:'Story',note:'Gentler hits and longer warnings. An idle Mio heals in emergencies. Hitting the Keeper also damages its seals.',damage:1.36,received:.58,windup:1.32},
  voyage:{label:'Voyage',note:'Standard encounters. Use marks, healing and interrupts.',damage:1,received:1,windup:1},
  tactics:{label:'Tactician',note:'Stronger foes, shorter warnings and more frequent attacks.',damage:.92,received:1.22,windup:.86}
}
export function group(id:string){return id==='kami'?'b':id[0]}
export function isSeal(u:Unit){return u.id==='b1'||u.id==='b2'}
export function isTwinned(u:Unit){return ['g2','g3','t0','t3'].includes(u.id)}
export function isHunter(u:Unit){return ['w1','t1','t2','d2'].includes(u.id)}
export function isMender(u:Unit){return u.id==='e2'||u.id==='d3'}
export function hasSeals(s:GameState){return s.units.some(u=>(u.id==='b1'||u.id==='b2')&&u.hp>0)}
export function hasHarmony(s:GameState,u:Unit){
  return isTwinned(u)&&s.units.some(a=>a!==u&&isTwinned(a)&&group(a.id)===group(u.id)&&a.hp>0&&!a.stunned)
}
export const wakeHint:Record<string,string>={
  q:'Use Glass Rain, then Crosswind on the marks.',
  e:'Break the Mending light to strip the guard’s barrier.',
  w:'The Salt hunter rushes distant allies. Provoke it.',
  g:'Silence one Tide lantern to weaken the other.',
  t:'Separate your party and break the lantern duet.',
  b:'Destroy both Brass seals to expose the Keeper.',
  p:'Evade the red seal to avoid being marked.',
  d:'Interrupt the Dead letter’s mending pulse.'
}
