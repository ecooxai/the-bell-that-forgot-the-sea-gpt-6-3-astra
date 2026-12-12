import type {GameState,Unit,Difficulty} from '../types'

interface Profile {name:string;hp:number;power:number;note:string}
const profile=(name:string,hp:number,power:number,note:string):Profile=>({name,hp,power,note})
const tide=profile('Salt husk',112,10,'Reef Break strikes a circle around the husk. Step away or use Ren’s Bellbreaker. Weak to echo.')
const light=profile('Lost light',76,8,'Hush drains the focus of anyone in its circle. Close in with steel.')
const lantern=profile('Tide lantern',155,10,'The pair opens with two overlapping blasts. Stun or break either lantern to stop both. Stay apart to avoid taking both hits.')
const oar=profile('Oar bearer',236,14,'Charges the farthest party member. Cast Hold Fast as it approaches to turn it toward Ren.')
const archivist=profile('Post warden',230,13,'Opens with a close shockwave. Step clear of the circle or interrupt the windup with Bellbreaker.')
const seal=profile('Brass seal',188,11,'While either seal is lit, the Keeper resists 65% of incoming damage. Destroy both first.')
export const PROFILES:Record<string,Profile>={
  q1:tide,q2:tide,q3:light,
  e1:profile('Mooring guard',218,13,'A cyan link absorbs damage. Stun or destroy the Mending light to cut the link and strip the guard’s barrier.'),
  e2:profile('Mending light',135,9,'Sustains the guard’s shield. Interrupt the blue pulse by stunning this light with Bellbreaker or Aftertone. Steel is effective.'),
  w1:profile('Salt hunter',225,14,'Rushes distant allies. Use Ren’s Hold Fast to draw its attention.'),
  w2:profile('Hollow light',153,11,'Hush opens beneath the back line. Leave the violet circle to keep your focus and speed.'),
  g1:profile('Gate marshal',262,16,'Draws power from the lantern duet. Break the duet before taking on the marshal.'),
  g2:lantern,g3:lantern,
  t0:lantern,t1:oar,t2:oar,t3:lantern,
  kami:profile('The Keeper',1760,19,'Destroy the seals first. Spread apart at the second toll. The last toll calls reinforcements.'),
  b1:{...seal,name:'Brass seal I'},b2:{...seal,name:'Brass seal II'},
  b_echo0:profile('Bell echo',146,12,'A last defence. Strike with echo arts.'),b_echo1:profile('Bell echo',146,12,'A last defence. Strike with echo arts.'),
  p1:{...archivist,note:'Guards the red seal. Attack from outside the circle until it fades or interrupt the Wax light before rushing in.'},p2:profile('Wax light',126,10,'Stamps the floor around the Post warden. Marked heroes take 25% more damage. Interrupt the stamp or keep away.'),p3:light,
  d1:archivist,d2:oar,d3:profile('Dead letter',165,10,'Its first blue pulse can revive fallen guards inside the circle. Escape the circle before defeating them, or silence the Dead letter.')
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
  return isTwinned(u)&&u.active&&u.hp>0&&!u.stunned&&s.units.some(a=>a!==u&&a.active&&isTwinned(a)&&group(a.id)===group(u.id)&&a.hp>0&&!a.stunned)
}
export const wakeHint:Record<string,string>={
  q:'Mio’s Glass Rain → Nagi’s Crosswind.',
  e:'Stun or break the Mending light first.',
  w:'Dodge Hush. Cast Hold Fast near the hunter.',
  g:'Stun either lantern to stop both blasts.',
  t:'Split up or stun either Tide lantern.',
  b:'Destroy both Brass seals to expose the Keeper.',
  p:'Stay outside the seal or stun the Wax light.',
  d:'Stop the Dead letter from reviving guards.'
}

/** Ward strength is shared by damage, inspection and the target picker. */
export function linkWard(s:GameState,u:Unit){
  if(!u.active||!u.hp)return 0
  if(u.id==='e1'&&s.units.some(a=>a.id==='e2'&&a.active&&a.hp>0&&!a.stunned))
    return s.difficulty==='story'?.32:.8
  if(u.id==='g1'||u.id==='t1'||u.id==='t2'){
    const voice=s.units.find(a=>isTwinned(a)&&group(a.id)===group(u.id))
    if(voice&&hasHarmony(s,voice))return s.difficulty==='story'?.18:.52
  }
  return 0
}
export const isSupport=(u:Unit)=>isMender(u)||isTwinned(u)||u.id==='w2'||u.id==='p2'

/** Short instructions follow the live threat, including a silence or a dead
 * support unit. A paused game can show the exact same telegraph indefinitely. */
export function priority(s:GameState){
  const alive=(id:string)=>s.units.find(u=>u.id===id&&u.active&&u.hp>0)
  const linked=alive('e1')
  const light=alive('e2')
  if(linked&&light)return light.stunned?
    {text:'Strike the exposed guard',id:'e1',detail:'The cyan link is down until the Mending light recovers. Finish the light or strike the guard now.'}:
    {text:'Break the Mending light',id:'e2',detail:'The cyan link absorbs '+Math.round(linkWard(s,linked)*100)+'% of incoming damage. Tap the enemy panel to aim at the Mending light. Stun it or break it with steel.'}
  const twins=s.units.find(u=>isTwinned(u)&&hasHarmony(s,u))
  if(twins)return {text:'Break the duet',id:twins.id,detail:'Stun or destroy either linked lantern. Both blasts stop and the guards lose their ward. Otherwise spread the party to avoid overlapping hits.'}
  const recall=alive('d3')
  if(recall&&s.hazards.some(h=>h.owner==='d3'&&h.kind==='mend'))return recall.cooldowns.recall?
    {text:'Interrupt the Dead letter',id:'d3',detail:'This first pulse can revive fallen guards in the blue circle. Interrupt the Dead letter or lure the guards outside.'}:
    {text:'Stop the healing pulse',id:'d3',detail:'Strike the Dead letter with Bellbreaker or mark it and use Aftertone.'}
  if(alive('p2')&&s.hazards.some(h=>h.owner==='p2'&&h.kind==='mark'))
    return {text:'Avoid the wax seal',id:'p2',detail:'The red stamp marks allies for 25% extra damage. Interrupt the Wax light or move clear before impact.'}
  if(alive('w2')&&s.hazards.some(h=>h.owner==='w2'))
    return {text:'Leave the violet circle',id:'w2',detail:'Hush drains focus and slows movement. Send the back line clear. Use Hold Fast as the hunter approaches.'}
}
