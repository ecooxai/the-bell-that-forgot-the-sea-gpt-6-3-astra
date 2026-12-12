import {bondFor} from './bonds'
import type {GameState} from '../types'
import {PROP_NAMES} from './codex'
import {priority} from './encounters'
export type Objective={text:string;detail:string;id:string}
export interface Quest extends Objective {done:boolean;chapter:string}
export function objective(s:GameState):Objective {
  const f=s.story.flags
  if(s.combat){
    const seals=s.units.filter(u=>u.hp>0&&(u.id==='b1'||u.id==='b2'))
    if(seals.length)return {
      text:seals.length===2?'Break both Brass seals':'Break the last Brass seal',
      detail:'While a Brass seal remains, the Keeper resists 65% of damage. Strike the two linked totems with steel first.',
      id:seals[0].id
    }
    const urgent=priority(s)
    if(urgent)return urgent
    const enemy=s.units.find(u=>u.id===s.target&&u.hp>0&&u.active)??s.units.find(u=>u.faction==='foe'&&u.hp>0&&u.active)
    return {text:enemy?.kind==='warden'?'Silence the Keeper':'Clear the echoes',id:enemy?.id??'',
      detail:'Leave red circles or use Ren’s Bellbreaker to interrupt. Mio’s Glass Rain marks foes for Nagi’s Crosswind.'}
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
    return {text:'Reach the Hollow Belfry',detail:f.tuned?'The northern gate stands open. Cross to the bell.':f.down_g1&&f.down_g2&&f.down_g3?'Play the three notes at the north gate. The reeds hold the tune.':f.dispatch?'Relieve the sentries at the western post or fight at the gate, then play the three notes.':'Pass the northern sentries and play the gate’s three notes.',id:'toBelfry'}
  }
  if(s.area===3){
    const lamp=['lanternTide','lanternMoon','lanternWind'].find(id=>!f[id])
    if(lamp)return {text:'Light the '+lamp.slice(7)+' lamp',detail:'Sort the three undelivered letters. Keep red wax dry. Keep cloth out of the wind. Moonlight answers blue silk.',id:lamp}
    if(!f.lostMail)return {text:'Open the dispatch box',detail:'The three postmarks have turned the locks. Read the last letter on the north pier.',id:'lostMail'}
    return {text:'Return to the surface',detail:'Take the charter back up the mail lift in the south.',id:'fromPost'}
  }
  if(!f.keeper)return {text:'Face the Keeper',detail:'Break both Brass seals before attacking the Keeper. Spread out at the second toll.',id:'kami'}
  return {text:'Answer the tide bell',detail:'The northern bell awaits your decision. You can still return to the lower islands.',id:'bell'}
}
export function quests(s:GameState):Quest[] {
  const f=s.story.flags
  const list:Quest[]=[{...objective(s),done:!!s.ending,chapter:'The undeliverable letter'}]
  const add=(chapter:string,text:string,detail:string,id:string,done=false)=>{
    list.push({chapter,text,detail,id,done})
  }
  const lostWatch=f.down_g1&&f.down_g2&&f.down_g3&&!f.freedWatch
  if(f.dispatch||f.watchFound)add('A late delivery',lostWatch?'Remember the watch':'Relieve the watch',
    f.freedWatch?'The three sentries have gone home. Their last blessing travels to the Keeper with us.':
    f.lateWatch?'We returned the letters and carved three names by the pool.':
    f.dispatch&&lostWatch?'Leave the letters at the watch post, behind the northwestern pool on Glassreed Walk.':
    f.dispatch?'Take the outer path past the western reed to the red crane behind the northwestern pool. Avoid the sentries.':
    'Collect the unsent dispatch from the red crane under the plum tree, west of the sail loft on Kite Quay.',
    s.area===0?(f.dispatch?'toGarden':'redCrane'):s.area===1?(f.dispatch?'watchPost':'toQuay'):s.area===2?'toWalk':'fromPost',
    f.freedWatch||f.lateWatch)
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
    s.story.renOath&&s.story.mioSong?'Ren chose an oath and Mio found her song. Their promises are in the party records.':
      s.story.renOath?'Speak to Mio after the west reed. Open her record outside battle.':
      s.story.mioSong?'Speak to Ren after the east reed. Open his record outside battle.':
      'Speak to Ren after the east reed and Mio after the west one. Open their party records while out of danger.',
    '',!!(s.story.renOath&&s.story.mioSong))
  if(f.enteredWalk)add('A price beyond gold','The salt oath',
    f.trialClear?'The oath is paid. The crossing is yours.':'At the northern gate, accept a duel with the old ferrymen for shells and a keepsake.',
    s.area===1?'toBelfry':s.area===0?'toGarden':'toWalk',f.trialClear)
  if(f.enteredWalk)add('Below the islands','The Sunken Post',
    f.lostMail?'The charter unlocks a fourth decision at the tide bell.':
    s.area===3?'No red wax near water. No cloth in the wind. The moon answers only blue silk.':
    'Find the old mail lift on the southwest bank of Glassreed Walk. Toma left a second letter below the islands.',
    s.area===3?objective(s).id:s.area===0?'toGarden':s.area===2?'toWalk':'toPost',f.lostMail)
  if(s.area===3)for(const q of list)if(q.chapter!=='Below the islands'&&q.chapter!=='The undeliverable letter'&&q.id)q.id='fromPost'
  return list
}
export function location(s:GameState,id:string){
  const u=s.units.find(a=>a.id===id)
  return u?u.name:PROP_NAMES[id]??''
}
export function campTitle(s:GameState){return ['The sail loft','Reeds at sundown','Below the bell','Between the beams'][s.area]}
export function epilogue(s:GameState){
  const f=s.story.flags
  const pages={
    sails:{
      title:'No fare under sail',
      line:'Ren pulls the mooring pin. A hundred thousand names fly out of the bell and take hold of the ropes. For the first time in four centuries, Aoi turns its bow to the wind.',
      after:'The horizon changes every morning. So does the address of the post office. Nagi invents a stamp with a little blank square for the latitude. On calm days the Keeper sits outside and watches the gulls.'
    },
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
      key==='sails'?'Toma signs on as navigator. Ume takes the helm.':key==='shore'?'Toma steps ashore in a coat ten winters out of fashion.':'At the ferry, Ume still keeps a place for a brother in the bell.',
    bondFor(s.story,'ren')?.after??(f.renBond?'Ren teaches the new watch to ask who wrote an order before obeying it.':'Ren unscrews the badge from his shield and puts it away.'),
    bondFor(s.story,'mio')?.after??(f.mioBond?'Mio opens a school where the first lesson is how to listen.':'Mio keeps the western verse alive in a travelling song.'),
    f.confessed?'Itsuki prints the old ledger in his own hand, including his signature.':'The scribe’s last ledger lies sealed on the quay.'
  ]
  if(f.freedWatch)notes.push('Kana, Iro and Sen finally finish that pot of tea. The cups survived the wait.')
  if(f.lateWatch)notes.push('Three letters reach the families of the watch. Their names remain on the western post.')
  if(f.lostMail&&key!=='sails')notes.push('Nagi’s copy of the charter hangs in the post office, where any child can read it.')
  return {...end,notes}
}

/** The lines below play over actual locations six months later. Salvaging the
 * charter and bringing the ferryman home affect more than the result card. */
export function afterword(s:GameState){
  const f=s.story.flags
  const lines:Record<string,[string,string,string]>={
    shore:[
      'I used to carry people between islands. Now I teach them to swim. My brother volunteered to be the first pupil. He sank like a stone.',
      f.confessed?'I keep the ledger open on the counter. Yesterday a girl found her grandmother’s name and marched straight out to find the woman herself.':'The salt has washed the ink from half my ledgers. I find I can bear that. Everyone is still here.',
      'Nagi, the stairs go all the way into the sea. Let’s walk down and see who can stand the cold longest. Ren has already lost.'
    ],
    courier:[
      f.reunited?'My brother mended the leak again. We both know somebody helped him home. Neither of us can quite picture who.':'A bowl of rice for Toma. A cup of tea for someone else. I don’t remember when I started pouring it.',
      'The same letter arrived three mornings in a row. No signature. Just a red thread and a note that says, “You missed a door.”',
      'I found three spoons in my pack. For weeks I meant to put one away. Today I asked Mio to make another bowl instead.'
    ],
    choir:[
      'My brother’s first turn at the bell was last Tuesday. He sang every verse twice. The whole quay begged for a shorter winter.',
      'I take the first hour on Mondays. I read the names from the ledger, slowly. Anybody who wants to can come in and correct me.',
      'Listen. That’s the school on the far pier taking its turn. They’ve put the multiplication tables to music.'
    ],
    sails:[
      'We crossed a flock of flying fish at dawn. Toma says we’re the first ferry ever to take a mountain for a passenger.',
      'New rule. Address your letters to a person, never a place. On a good day we pass three different places before lunch.',
      'We used to send letters over the horizon. Tomorrow I get to carry one there myself. I still haven’t decided what to pack.'
    ]
  }
  const view=s.afterword||'ume'
  const i=view==='ume'?0:view==='itsuki'?1:2
  const callback=view==='ume'?bondFor(s.story,'mio'):view==='itsuki'?bondFor(s.story,'ren'):undefined
  return {
    place:['The ferry','Post office','The travellers'][i],
    speaker:['Ume','Itsuki',s.ending==='courier'?'Ren':s.ending==='sails'?'Nagi':'Mio'][i],
    text:lines[s.ending][i]+(callback?' '+callback.harbour:''),index:i
  }
}
