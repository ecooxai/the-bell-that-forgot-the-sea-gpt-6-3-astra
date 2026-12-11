import type {GameState,Hero} from '../types'
import {MAPS} from '../maps'
import {NAMES,PROP_NAMES} from './codex'
export type Objective={text:string;detail:string;id:string}
export interface Quest extends Objective {done:boolean;chapter:string}
export function objective(s:GameState):Objective {
  const f=s.story.flags
  if(s.combat){
    const enemy=s.units.find(u=>u.id===s.target&&u.hp>0&&u.active)??s.units.find(u=>u.faction==='foe'&&u.hp>0&&u.active)
    return {text:enemy?.kind==='warden'?'Silence the Keeper':'Clear the echoes',id:enemy?.id??'',
      detail:'Move out of red circles or interrupt with Bellbreaker. Glass Rain marks a group for Crosswind.'}
  }
  if(s.area===0){
    if(!f.commission)return {text:'Meet the quay scribe',detail:'Take the undeliverable letter to Itsuki beside the market stall.',id:'itsuki'}
    if(!f.heard)return {text:'Question the ferryman',detail:'Visit Ume at the western dock. The empty boat on her ticket matches your letter.',id:'ume'}
    if(!f.ledger)return {text:'Recover the lost ledger',detail:'Find the book by the wind wheel in the northwest. The echoes nearby will defend it.',id:'ledger'}
    if(!f.answered)return {text:'Bring Ume the name',detail:'Return to the western dock. A name only survives if a living person can remember it.',id:'ume'}
    if(f.east&&f.west&&!f.reunited)return {text:'Return the two verses',detail:'Ask Ume to sing the verses at the dock before the final toll.',id:'ume'}
    if(!f.down_q1||!f.down_q2||!f.down_q3)return {text:'Quiet the crossing',detail:'Clear the husks holding the north causeway.',id:['q1','q2','q3'].find(id=>!f['down_'+id])!}
    return {text:'Cross to Glassreed Walk',detail:'Use the north gate. Bring tea and equip a keepsake first if you like.',id:'toGarden'}
  }
  if(s.area===1){
    if(!f.east&&!f.west)return {text:'Recover a verse',detail:'Reach the east or west reed. One verse opens the way. Both could save Toma.',id:'reedEast'}
    if(!f.east||!f.west)return {text:'Find the other verse',detail:'Gather both to take the song back to Ume, or continue to the north gate with one.',id:f.east?'reedWest':'reedEast'}
    if(!f.reunited&&!f.deferred)return {text:'Take the song to Ume',detail:'Go south to Kite Quay for the shared ending, or head north to choose another fate.',id:'toQuay'}
    return {text:'Reach the Hollow Belfry',detail:'Fight through the northern sentries and play the gate’s three notes.',id:'toBelfry'}
  }
  if(!f.keeper)return {text:'Face the Keeper',detail:'Keep Ren between the Keeper and your allies. Disperse when the bell tolls twice.',id:'kami'}
  return {text:'Answer the tide bell',detail:'The northern bell awaits your decision. You can still return to the lower islands.',id:'bell'}
}
export function quests(s:GameState):Quest[] {
  const f=s.story.flags
  const list:Quest[]=[{...objective(s),done:!!s.ending,chapter:'The undeliverable letter'}]
  const add=(chapter:string,text:string,detail:string,id:string,done=false)=>{
    list.push({chapter,text,detail,id,done})
  }
  if(f.heard)add('Ferry for two','A brother on the manifest',
    f.reunited?'Two voices on the quay brought Toma back to his sister.':f.east&&f.west?'Bring both verses back to Ume on Kite Quay.':
    'Read the ledger, then gather both fragments of Toma’s song. Ume still sets two places at supper.',
    s.area===0?'ume':s.area===2?'toWalk':!f.east?'reedEast':!f.west?'reedWest':'toQuay',f.reunited)
  if(f.ledger)add('The clerk’s copy','An extra signature',
    f.confessed?'Itsuki gave you the seal he used to bury a child’s name.':'Show Itsuki the ledger. Someone crossed out your name by hand.',
    s.area===0?'itsuki':s.area===1?'toQuay':'toWalk',f.confessed)
  if(f.enteredWalk)add('A light under salt','East reed · Ren',
    f.east?'Ren heard the first verse in the hollow glass.':'Break the eastern guard and listen at the reed.',
    s.area===1?'reedEast':s.area===0?'toGarden':'toWalk',f.east)
  if(f.enteredWalk)add('A light under salt','West reed · Mio',
    f.west?'Mio found the answering verse in the glass.':'Silence the west bank and listen to the reed.',
    s.area===1?'reedWest':s.area===0?'toGarden':'toWalk',f.west)
  if(f.east||f.west)add('Between crossings','Travel companions',
    'Speak to Ren after the east reed and Mio after the west one. Open their party records while out of danger.',
    '',f.renBond&&f.mioBond)
  if(f.enteredWalk)add('A price beyond gold','The salt oath',
    f.trialClear?'The oath is paid. The crossing is yours.':'At the northern gate, accept a duel with the old ferrymen for shells and a keepsake.',
    s.area===1?'toBelfry':s.area===0?'toGarden':'toWalk',f.trialClear)
  return list
}
export function location(s:GameState,id:string){
  const u=s.units.find(a=>a.id===id)
  return u?u.name:PROP_NAMES[id]??''
}
export function campTitle(s:GameState){return ['The sail loft','Reeds at sundown','Below the bell'][s.area]}
export function epilogue(s:GameState){
  const f=s.story.flags
  const pages={
    shore:{
      title:'Where the sea begins',
      line:'The bell cracks along its seam. A thousand names fly out like startled swallows. Aoi drifts down until the salt sea lifts it from below.',
      after:'There is mud in the kitchens and a bright line of shells across the road. Children find the old steps to the shore. Nobody alive remembers how to swim. Ume has a long summer ahead of her.'
    },
    courier:{
      title:'Postmarked tomorrow',
      line:'Nagi writes her own name in the empty column. By dawn the quay floats higher than the clouds. Ren knows there were three cups. He cannot say who drank from the third.',
      after:'Inside the bell, a courier walks a street of undelivered letters. One by one she finds the right doors. On the last doorstep, someone has left a red scarf and a very ordinary cup of tea.'
    },
    choir:{
      title:'A harbour of voices',
      line:'Ume begins the song from the quay. Ren takes the low note, Mio the high. Nagi folds her letter into a boat and gives it to the rising tide. Even the Keeper remembers the tune.',
      after:'Aoi stays aloft. At every winter tide, each neighbour gives one hour to the bell. Some sing, some read recipes aloud. Toma tells the same terrible joke every year. His sister always laughs first.'
    }
  }
  const key=s.ending as keyof typeof pages
  const end=pages[key]??pages.shore
  const notes=[
    f.reunited?'Ume and Toma repaint their boat. Its new name takes both sides.':
      key==='shore'?'Toma steps ashore in a coat ten winters out of fashion.':'At the ferry, Ume still keeps a place for a brother in the bell.',
    f.renBond?'Ren teaches the new watch to ask who wrote an order before obeying it.':'Ren unscrews the badge from his shield and puts it away.',
    f.mioBond?'Mio opens a school where the first lesson is how to listen.':'Mio keeps the western verse alive in a travelling song.',
    f.confessed?'Itsuki prints the old ledger in his own hand, including his signature.':'The scribe’s last ledger lies sealed on the quay.'
  ]
  return {...end,notes}
}
