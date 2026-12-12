import type {Hero,MioSong,RenOath,Story} from '../types'
import type {Skill} from './codex'

export const BOND_WARD=18
export const BOND_SECONDS=8
export const REFUND_SECONDS=2

interface Bond {
  title:string
  skill:string
  note:string
  reply:string
  later:string
  after:string
  harbour:string
}

export const OATHS:Record<RenOath,Bond>={
  door:{
    title:'The first door',skill:'oath',
    note:'Hold Fast gives the most wounded nearby companion an 18-point ward for 8s.',
    reply:'Green paint. A little brass fish for a knocker. I’ll go back, tell them who I was, and ask what they need.',
    later:'I practised my apology on the way here. It took all morning. I think I’ll start by listening.',
    harbour:'Ren left his paintbrush here. The handle’s still green.',
    after:'Ren knocks on the green door. The woman inside hands him a brush. By evening they have painted the fence to match.'
  },
  refusal:{
    title:'Countermand',skill:'clapper',
    note:'Interrupt a cast with Bellbreaker to cut its cooldown by 2s.',
    reply:'Then I refuse to carry one more list of names. Give me the order in writing. I want to keep the first one I disobey.',
    later:'I used to read the council’s orders twice. Now I turn the paper over and write down who would pay the price.',
    harbour:'Ren returned my last order. I’ve framed it.',
    after:'Ren pins his first refused order to the watch-house door. By spring the other guards have filled the space around it.'
  }
}

export const SONGS:Record<MioSong,Bond>={
  reply:{
    title:'The answering note',skill:'coda',
    note:'Aftertone on a marked foe gives one extra Refrain charge, up to three.',
    reply:'Try it again. Lower this time. There, that’s it. I sing the opening and you get the last note.',
    later:'Do you ever find yourself humming half a tune? I keep hearing the other half from the next boat over.',
    harbour:'Mio taught us a tune that needs two boats.',
    after:'Mio sings half a song from the ferry. The far shore answers in three different keys. She keeps all three.'
  },
  quiet:{
    title:'Breathing room',skill:'chime',
    note:'Homecoming gives its wounded or revived target an 18-point ward for 8s.',
    reply:'All right. Two notes, then room for somebody else to answer. I like how long we can wait.',
    later:'I held the silence for a whole minute today. I could hear a child breathing in the back row.',
    harbour:'Mio saves one quiet bar for the gulls.',
    after:'Mio leaves an empty bar in the school song. In its first performance, a shy boy at the back sings his name.'
  }
}

export function bondFor(story:Story,hero:Hero):Bond|undefined{
  if(hero==='ren'&&story.renOath)return OATHS[story.renOath]
  if(hero==='mio'&&story.mioSong)return SONGS[story.mioSong]
}

export function skillText(story:Story,skill:Skill){
  const bond=bondFor(story,skill.hero)
  if(bond?.skill!==skill.id)return skill.body
  switch(skill.id){
    case 'oath':return 'Ren gains '+(story.mastery.ren==='tower'?66:48)+' barrier for 8s and provokes nearby foes for 6s. '+bond.note
    case 'clapper':return (story.mastery.ren==='breaker'?'Double damage. Stun for 3.6s. ':'Stun for 2.6s. ')+bond.note
    case 'coda':return 'Hit a marked foe to interrupt and restore 12 focus to allies. Gain 2 Refrain charges, plus 1 for interrupting. Maximum 3.'
    case 'chime':return 'Heal '+(54+(story.rank-1)*5)+' or revive at 40% health. Clear slow and stun. '+bond.note
    default:return skill.body
  }
}
