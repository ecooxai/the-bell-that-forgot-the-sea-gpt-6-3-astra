import {OATHS,SONGS} from './bonds'
import type {Hero,Option,GameState,Afterword} from '../types'
import {Engine} from './engine'
import {epilogue,objective,quests,campTitle} from './chapters'
import {distance,makeUnit,PARTY,RELICS,relic} from './codex'

const option=(label:string,next:string,note?:string):Option=>({label,next,note})
const leave=option('Leave','close')
const cont=(next:string)=>option('Continue',next)
const end=option('Continue','close')
export class Campaign extends Engine {
  /** The pre-choice save stays untouched. This snapshot is only for replaying
      the chosen ending after a visit to the quay. */
  private ceremony?:GameState
  private finish(key:string){
    const s=this.state
    s.dialogue=null;s.ending=key;s.endingTime=0;s.afterword=''
    s.paused=false;s.hazards=[];s.fx=[];s.combat=false;s.target=''
    s.units=this.party(false)
    for(const u of s.units){
      u.orders=[];u.active=false;u.intent='';this.animate(u,'idle')
    }
    this.keyboard={x:0,z:0}
    this.ceremony=undefined
    this.sound('victory')
    this.write('afterword')
  }
  visitHarbour(view:Afterword='ume'){
    const current=this.state
    if(!current.ending||!['ume','itsuki','party'].includes(view))return false
    if(current.area===2){
      this.ceremony=structuredClone(current)
      this.travel(0)
      if(current.ending==='courier'){
        current.units=current.units.filter(u=>u.id!=='nagi')
      }
      current.units=current.units.filter(u=>u.faction!=='foe')
      current.selected=[]
    }
    const s=this.state
    s.afterword=view;s.endingTime=0;s.fx=[]
    for(const u of this.party(false)){
      const paired=s.ending==='courier'
      const x=u.kind==='nagi'?0:u.kind==='ren'?paired?-.72:-1.39:paired?.72:1.39
      u.x=x;u.z=view==='party'?7.15+(u.kind==='nagi'?.38:0):10.65+(u.kind==='nagi'?0:.75)
      if(view==='itsuki'){u.x=-2+x;u.z=6.65}
      u.yaw=view==='party'?-x*.18-.1:0
    }
    const ume=this.unit('ume'),itsuki=this.unit('itsuki')
    if(ume)ume.yaw=.28
    if(itsuki)itsuki.yaw=-.24
    this.sound('page')
    return true
  }
  replayEnding(){
    if(!this.state.ending)return false
    if(this.state.area===0){
      if(!this.ceremony)return this.load('afterword')
      const id=this.state.sceneId+1
      this.state=structuredClone(this.ceremony)
      this.state.sceneId=id;this.state.sound=[]
    }
    this.state.endingTime=0;this.state.afterword=''
    this.sound('gate')
    return true
  }
  newGame(){
    this.ceremony=undefined
    const autoPause=this.state.autoPause
    this.fresh()
    this.state.autoPause=autoPause
    this.story.journal.push('A boat without oars brought a letter to Kite Quay. It bears my own name and a postmark ten winters old.')
    this.log('A letter addressed to Nagi has washed ashore. Find Itsuki.','quest')
    this.checkpoint()
  }
  objective(){return objective(this.state)}
  quests(){return quests(this.state)}
  epilogue(){return epilogue(this.state)}
  private say(key:string,speaker:string,line:string,...options:Option[]){
    this.state.dialogue={key,speaker,line,options:options.length?options:[end]}
    this.keyboard={x:0,z:0}
  }
  private close(){
    this.state.dialogue=null
    this.checkpoint()
  }
  private spend(id:string){
    const p=this.state.props.find(p=>p.id===id)
    if(p)p.active=false
    this.flags['used_'+id]=true
  }
  private clearGroup(ids:string[]){return ids.every(id=>this.flags['down_'+id])}
  protected interact(id:string){
    if(this.state.combat)return
    const p=this.state.props.find(p=>p.id===id)
    if(p&&!p.active)return
    this.sound('page')
    this.route(id)
  }
  choose(index:number){
    const choice=this.state.dialogue?.options[index]
    if(!choice)return false
    this.sound('page');this.route(choice.next)
    return true
  }
  talk(hero:Hero){
    if(this.busy||this.state.combat||!PARTY.includes(hero))return false
    this.route('talk_'+hero);return true
  }
  camp(){
    if(this.busy||this.state.combat)return this.reject('Make camp between encounters.')
    this.route('camp');return true
  }
  private shop(){
    const options=RELICS.filter(x=>x.price&&!this.story.gifts.includes(x.id)).map(x=>
      option(x.title+' · '+x.price+' shells','buy_'+x.id,x.description))
    options.push(option('Tide tea · 8 shells','buy_tea','Restores health and focus. Can also revive.'))
    this.say('market','Itsuki','I prefer old stamps, but shells will do. You have '+this.story.coins+' shells.',...options,leave)
  }
  private buy(id:string){
    const price=id==='tea'?8:relic(id)?.price
    if(!price||price>this.story.coins){
      this.say('short','Itsuki','A little short, I’m afraid. Try one of the old mooring chests.',option('Back to the stall','market'),leave)
      return
    }
    this.story.coins-=price
    if(id==='tea'){this.story.tonics++;this.sound('loot')}else this.grant(id)
    this.shop()
  }
  private chest(id:string){
    if(this.flags['used_'+id])return this.close()
    const table:Record<string,[string,string]>={
      cache0:['knot','A knot tied by a sailor on her first crossing. The cut ends are still warm.'],
      cache1:['shell','A porcelain ear wrapped in sailcloth. Hold it to your chest and the tide keeps time with your heart.'],
      cache3:['jet','A jet hairpin catches the light. A scrap of red sail still clings to the pin.'],
      cache2:['feather','A kite feather, blue as the water below. Every barb bears the name of someone who made it home.']
    }
    const [gift,line]=table[id]
    this.spend(id)
    if(this.story.gifts.includes(gift))this.reward(0,relic(gift)?.price??22)
    else this.grant(gift)
    this.reward(5,10);this.story.tonics++
    this.say(id,'Mooring chest',line,option('Take '+relic(gift)!.title,'close',relic(gift)!.description+' Also 10 shells and tea.'))
  }
  private route(key:string):void{
    const s=this.state,f=this.flags
    const say=(speaker:string,line:string,...options:Option[])=>this.say(key,speaker,line,...options)
    if(key.startsWith('buy_'))return this.buy(key.slice(4))
    if(key.startsWith('cache'))return this.chest(key)
    if(key.startsWith('sort_')){
      const [,name,letter]=key.split('_')
      const lamp='lantern'+name
      const right=name==='Moon'?'Blue':name==='Wind'?'Red':'White'
      if(letter!==right){
        this.sound('no')
        return say(name+' lamp','The envelope slips straight back out. '+(name==='Moon'?'The moon answers only blue silk.':name==='Wind'?'Blue goes to the moon. Red wax must stay dry.':'The moon wants blue. The tide would spoil the wax.'),
          option('Try a different letter',lamp),leave)
      }
      this.spend(lamp)
      const text=name==='Tide'?'Tide lamp. A child sent a drawing of the quay, with a ship’s rudder underneath.':
        name==='Moon'?'Moon lamp. Itsuki copied the first charter in blue ink before the council changed the wording.':
        'Wind lamp. Toma climbed below the quay and found a cable bound for the mast.'
      this.flag(lamp,text,9,6)
      this.fx('aura',this.object(lamp)!,'#ffdb79',1.7,1.4);this.sound('loot')
      const count=['lanternTide','lanternMoon','lanternWind'].filter(id=>f[id]).length
      return say(name+' lamp',text.slice(text.indexOf('.')+2),option('Read the postmark','close',count+' of 3 letters delivered'+(count===3?' · Open the northern dispatch box.':'')))
    }
    switch(key){
      case 'close':return this.close()
      case 'itsuki':
        if(f.commission){
          const opts=[]
          if(f.ledger&&!f.confessed)opts.push(option('Why is your seal in the ledger?','confront','Ask about the substitution.'))
          if(!f.dispatch)opts.push(option('Why the red paper birds?','lostBird'))
          if(f.answered){
            opts.push(option('What opens the northern gate?','tuneHint'))
            if(!f.lostMail)opts.push(option('Where did the letters go?','lostRoute'))
          }
          opts.push(option('Trade keepsakes and tea','market',this.story.coins+' shells'),option('Rest at the sail loft','inn'),leave)
          return say('Itsuki',f.confessed?'I’ve spent all morning practising my signature. This time it goes on the confession.':'Tell me you found that boat’s owner. The post office is running out of excuses.',...opts)
        }
        return say('Itsuki','A boat with no oars. A letter with no sender. I could send it back, but the sea has never once signed for a delivery.',
          option('The address is mine. Open it.','letter'),option('Then how did it get here?','postmark'))
      case 'postmark':return say('Itsuki','Look under the stamp. That bell means the old route, before we rose above the sea. The last boat left ten winters ago.',cont('letter'))
      case 'letter':return say('The letter','Dear Nagi, you have had my name for ten years. I would quite like it back. My sister is still setting two places at supper.',
        option('I’ve never taken anyone’s name.','debt'),option('What happened ten winters ago?','debt'))
      case 'debt':return say('Itsuki','Every winter the tide bell takes one name to keep Aoi in the air. First the ink goes, then the face. In the end the person goes too. Unless someone remembers.',
        option('Where can we find a witness?','commission'),option('Who decided that was fair?','fair'))
      case 'fair':return say('Ren','The council. A different century, the same signatures. I carried their lists for years without reading a single one.',cont('commission'))
      case 'commission':
        this.flag('commission','Itsuki recognised the old ferry stamp. Find Ume at the western dock.',10)
        return say('Itsuki','Ume still runs the western ferry. Show her the stamp. And Nagi, there is a reason the tide brought this back today. The bell rings again at sunset.',
          option('Find Ume','close','Tap a name to approach. Use the map to locate people and gates.'),option('Browse the stall first','market'))
      case 'lostBird':return say('Itsuki','A red crane means a letter went undelivered. Look behind the plum tree west of the landing. One bird has waited there ten winters.')
      case 'lostRoute':return say('Itsuki','The old post office is still down there, under the islands. Look for the mail lift on the southwest bank of Glassreed Walk. Nobody has gone down since Toma.')
      case 'market':return this.shop()
      case 'inn':
        this.recover(true);this.sound('heal')
        return say('The sail loft','Clean canvas. Plum tea in three chipped cups. For a moment the only bell you can hear belongs to a cat.',option('Fully rested','close'))
      case 'confront':return say('Itsuki','There’s a page missing. Nagi, you were nine. The council drew your name. A ferryman came to me that night with his little sister’s ink and asked to buy your place.',
        option('Tell the quay what you did.','speakTruth','Bright pledge · Skills hit 8% harder.'),option('Help us keep the town safe.','guardTown','Quiet pledge · Begin each fight with a barrier.'))
      case 'speakTruth':case 'guardTown':
        this.flag(key==='speakTruth'?'windPledge':'guardPledge')
        this.flag('confessed','Itsuki admitted replacing my name with Toma’s. He entrusted us with the Keeper’s seal.',18,8)
        this.grant('seal')
        return say('Itsuki',key==='speakTruth'?'Then I’ll nail the ledger to the post office door. Take my seal. Nobody should have to ask me twice.':'The old moorings still hold. I’ll have the harbour hands run out the ropes. Take my seal. They know it.',
          option('Keep the seal','close','Equip it to resist 22% of incoming steel and echo damage.'))
      case 'tuneHint':return say('Itsuki','An old boatman’s round. First you cast off the rope. Then the wind fills the sail. Last the buoy rings you home. Low, high, middle.')
      case 'ume':
        if(f.reunited)return say('Ume','I heard him singing half a mile offshore. Still misses that last note. Best sound in the world.',option('Ask about the gate','tuneHint'),leave)
        if(!f.commission)return say('Ume','That seal on your letter is older than my boat. Ask Itsuki up the quay. He’ll know how to open it.')
        if(!f.heard){
          this.flag('heard','Ume sets supper for two. Find the lost ledger by the northwestern wind wheel.',8)
          return say('Ume','Every night I make two bowls of rice. Every morning I throw one away. Yesterday I thought, if I’m losing my wits, why does the second bowl have someone else’s initials?',
            option('Show her the letter','boat'),option('Ask about the initials','initials'))
        }
        if(!f.ledger)return say('Ume','The blue ledger blew out of my boat. Look for it under the wind wheel, northwest of here. Mind the salt husks.')
        if(!f.answered)return this.route('name')
        if(f.east&&f.west)return this.route('reunion')
        return say('Ume','The reeds on each bank caught half a song. If you bring me both halves, I think I could sing my brother all the way home.',option('Ask about the gate','tuneHint'),leave)
      case 'initials':return say('Ume','Just a T. Cut in with a fish knife. I never could carve a straight line.',cont('boat'))
      case 'boat':return say('Ume','That’s my stamp. I kept the passenger rolls, even after they went blank. The blue ledger blew up to the wind wheel in the northwest. Bring it here.',
        option('I’ll bring it back','close','Space pauses combat. Give each ally an order before resuming.'))
      case 'ledger':
        if(!f.heard)return say('Salt-stiff pages','There are two bowls inked on the cover. The western ferryman might know what they mean.')
        this.flag('ledger','Under the salt, two names share one line. Tell Ume her brother was called Toma.',14)
        this.spend('ledger')
        return say('The ferry ledger','Winter crossing, ten years past. A line pressed so hard the paper tore. Under a smear of blue ink you can read two names.',
          option('Hold it to the light','ledger2'))
      case 'ledger2':return say('Mio','“Nagi, child fare.” Someone struck that out and wrote “Toma, ferryman.” And here, in tiny letters, “Please tell my sister I got the leak fixed.”',
        option('Tell Ume','close'),option('Inspect the seal','ledger3'))
      case 'ledger3':return say('Ren','Itsuki sealed the change himself. He owes you an explanation. We should speak to him before we leave the quay.')
      case 'name':return say('Ume','Toma. Of course. He’s my older brother. He can mend a mast with three nails and a prayer. But he never did fix that leak.',
        option('Read her the last line','answer'),option('Let her read it herself','answer'))
      case 'answer':
        this.flag('answered','Ume remembers Toma. A verse from either reed will open the Hollow Belfry. Both might save him.',20,12)
        return say('Ume','He fixed it. Ten years I’ve been carrying that ridiculous bucket. Take the north causeway. A verse of our ferry song lies in each bank of glass reeds.',
          option('How do we open the gate?','tuneHint'),option('Can we bring him home?','bringHome'),option('Set out','close'))
      case 'bringHome':return say('Ume','One verse buys passage. Two might buy a life. Bring both back to me before you answer the tide bell.')
      case 'reunion':return say('Ume','The low note in my left ear, the high one in my right. It’s like standing between my brother and the sea. Will you sing the last bar?',
        option('Take the last note together','returnBrother'),option('Listen to the water first','listen'))
      case 'listen':return say('Nagi','There’s a knock under the pier. Two more. A boat against the wood. Or someone asking to come in.',cont('returnBrother'))
      case 'returnBrother':
        this.flag('reunited','Ume sang Toma ashore. His Last Fare can revive its bearer. The shared ending is now possible.',36,18)
        this.grant('coin');this.recover(true)
        return say('Toma’s voice','Ume? Is that my bucket? … No, don’t come out here. I’ve got the rope. I’ve got it. Just keep singing.',
          option('Give them the dock','reunion2','Last Fare · Revive once per fight. Party fully rested.'))
      case 'reunion2':return say('Mio','A wet footprint on dry stone. Then another. One voice brought his name back. Think what the whole quay could do for the bell.')
      case 'aimLight':
      case 'lightLeft':
      case 'lightRight': {
        // Keep the envelope shot. Dropping the dialogue resets an unfinished turn.
        const bearing=key==='aimLight'?0:Math.max(-2,(s.dialogue?.bearing??0)+(key==='lightLeft'?-1:1))
        if(bearing===2){
          f.harbourLight=true
          return this.say('lastBoat','Harbour light','The twin marks shine. Now a ferryman can find this quay even in fog.')
        }
        const offset=['Four notches','Three notches','Two notches','One notch'][bearing+2]
        this.say('lastBoat','Harbour light',offset+' left of the twin brass marks.',
          option(bearing===-2?'Left stop reached':'Turn left','lightLeft'),option('Turn right','lightRight'),leave)
        s.dialogue!.bearing=bearing
        return
      }
      case 'lastBoat': {
        const reply=f.harbourLight?[end]:[end,option('Aim the harbour light','aimLight')]
        if(f.reunited){
          this.flag('boatHome','Two cushions on the lower ferry. Ume and Toma are taking the morning crossing together.')
          return say('Lower ferry',f.boatNote?'A red ribbon ties the rope twice. Under the spare cushion, someone has written back. “I did take the seat. She made me row all the way home. — Toma”':'A red ribbon ties the rope twice. Two cushions on the seat. A note in two hands. “Your turn to row tomorrow.” “It’s been my turn for ten years.”',...reply)
        }
        if(f.boatNote)return say('Lower ferry','Your handwriting is still there, folded into the mooring rope. “If you’re reading this, she saved you a seat.”',...reply)
        return say('Lower ferry','One cushion on a bench for two. An envelope under the rope. Inside is a sketch of two bowls, one still steaming.',
          option('Write a line on the back','boatNote','“If you’re reading this, she saved you a seat.”'),option('Fold it back into the rope','close'))
      }
      case 'boatNote':
        this.flag('boatNote','I left a note for the missing passenger at the lower ferry. The gangway starts on the south side of Kite Quay.')
        return say('Nagi','No stamp. No address. I’ll trust the next passenger to open it.',
          option('Continue','close','Reread the note to aim the harbour light.'))
      case 'redCrane':
        return say('Nagi','A red crane in the plum branches. Someone made it out of a dispatch. The date on the wing is the day Toma sailed.',
          option('Unfold the dispatch','dispatch'),option('Leave it in the branches','close'))
      case 'dispatch':
        this.spend('redCrane')
        this.flag('dispatch','I found a discharge order for Kana, Iro and Sen. Deliver it at the second red crane, behind the northwest pool on Glassreed Walk.',9)
        if(this.clearGroup(['g1','g2','g3']))return say('Ren','Kana. Iro. Sen. Those were the lights we put out at the gate. Their relief orders were here the whole time.',option('Take the orders','dispatchRoute'))
        return say('Ren','“Kana, Iro, Sen. Your watch is over. Come home.” I remember their faces. If they’re still guarding the crossing, they’ve been waiting ten years to hear this.',
          option('Take the orders','dispatchRoute'))
      case 'dispatchRoute':
        if(this.clearGroup(['g1','g2','g3']))return say('Ren','The old post still stands behind the northwest pool. There’ll be an address for each family in the guard book. I owe them a letter.',option('Carry the dispatch','close','Optional route · Leave a memorial at the western post.'))
        return say('Ren','Look for another red crane behind the pool in the northwest of Glassreed Walk. Take the outer path past the west reed. If you pass the sentries first, they’ll fight us.',
        option('Carry the dispatch','close','Optional route · Approach the western post before the north gate.'))
      case 'watchPost':
        this.flag('watchFound','A red crane marks the watch post behind the northwestern pool. Its dispatch was sent to the plum tree on Kite Quay.')
        if(!f.dispatch)return say('Ren','This post took orders from the quay. The matching box stands behind the plum tree, west of the sail loft. The last dispatch might still be there.')
        if(this.clearGroup(['g1','g2','g3'])){
          this.spend('watchPost')
          this.flag('lateWatch','Too late to end the watch. We carved Kana, Iro and Sen’s names on the post and sent their letters home.',12,6)
          return say('Nagi','Three addresses, and a letter from Ren for each one. I’ll carve their names on the post. Then I’ll take these envelopes home myself.')
        }
        return say('A voice above the pool','The captain asks who has come to relieve the watch. Three lights wait for your answer.',
          option('Read the orders to all three','releaseWatch','Release the sentries. They will guard you at the final toll.'),
          option('Ask the lanterns to guide the way','guideWatch','Release the sentries. Start the final encounter with Refrain ready.'),
          option('Keep the orders for now','close'))
      case 'releaseWatch':case 'guideWatch':{
        const ward=key==='releaseWatch'
        this.spend('watchPost')
        this.flag(ward?'watchWard':'watchSong')
        const ids=['g1','g2','g3']
        for(const id of ids){
          const sentry=this.unit(id)
          if(sentry)this.fx('aura',sentry,'#fed673',1.8,1.5)
          f['down_'+id]=true
          f['xp_'+id]=true
        }
        s.units=s.units.filter(u=>!ids.includes(u.id))
        this.flag('freedWatch','The watch is relieved. Kana, Iro and Sen left the crossing in peace. '+(ward?'They lend a barrier at the final toll.':'Their lanterns fill Refrain at the final toll.'),46)
        this.sound('rank')
        return say('Kana','Ten years? But I put the kettle on a moment ago. Iro, leave the cups. Sen, would you take my arm? I think I’ve forgotten the way down.',
          option('Walk them to the steps','watchHome'))
      }
      case 'watchHome':
        return say('Mio','The lamps at the gate go dark, one after another. Across the water three little lights are moving toward the quay.',
          option('Leave the post','close',f.watchWard?'Keeper encounter · Each ally gains 28 barrier.':'Keeper encounter · Refrain begins fully charged.'))
      case 'toGarden':
        if(!f.answered)return say('North crossing','The ferry rope needs a witness mark. Finish Ume’s request at the western dock.')
        if(!this.clearGroup(['q1','q2','q3']))return say('North crossing','The causeway sways under the salt husks. Clear the northern path before crossing.')
        return say('North crossing','The causeway stretches over a sheet of cloud. Beyond it, the reeds ring like glasses on a tray.',option('Cross to Glassreed Walk','crossWalk'),leave)
      case 'crossWalk':
        this.flag('enteredWalk','At Glassreed Walk, each bank keeps half a song.')
        this.travel(1);return
      case 'toQuay':return say('South crossing','Ume’s little blue boat is moored on the far side.',option('Return to Kite Quay','backQuay'),leave)
      case 'backQuay':return this.travel(0,true)
      case 'toWalk':return say('South crossing','You can still carry the song back to Ume before the final toll.',option('Return to Glassreed Walk','backWalk'),leave)
      case 'backWalk':return this.travel(1,true)
      case 'reedEast':
        if(!this.clearGroup(['e1','e2']))return say('East reed','Two sentries still hold the waterline.')
        return say('Ren','The reed just spoke in my voice. “By order of the council, surrender one name.” I used to say it so quickly nobody had time to answer.',
          option('Let it finish','renVerse'),option('Offer Ren your hand','renHand'))
      case 'renHand':
        this.flag('renHand')
        return say('Ren','Thank you. Give me a moment. A man can hold up a gate for an hour and still need a hand with a straw.',cont('renVerse'))
      case 'renVerse':
        this.flag('east','East verse. Cast off the rope on the lowest note, then lift the sail on the highest.',24,8)
        this.spend('reedEast')
        return say('A voice in the reed','Cast off low where the dark ropes go. Hoist up high where the white sails fly. The last line trails away like a wave drawn back.',
          option('Carry the east verse','close','Ren has more to say in his party record.'))
      case 'reedWest':
        if(!this.clearGroup(['w1','w2']))return say('West reed','The western sentries have not yet fallen silent.')
        return say('Mio','I heard this song in the shrine nursery. They told us the missing notes were for the dead. But listen to the breath between them.',
          option('Breathe with her','mioVerse'),option('Who taught you?','mioPast'))
      case 'mioPast':
        this.flag('mioPast')
        return say('Mio','A man with a leaking boat. He paid for his tea with songs. I couldn’t remember his face until Ume said his name.',cont('mioVerse'))
      case 'mioVerse':
        this.flag('west','West verse. After the high sail, the buoy calls the boat home on the middle note.',24,8)
        this.spend('reedWest')
        return say('Two voices','Hoist up high where the white sails fly. Then halfway down, hear the buoy call home. Mio is still singing when the reed falls quiet.',
          option('Carry the west verse','close','Mio has more to say in her party record.'))
      case 'toPost':
        return say('The mail lift','A bell pull disappears below the stone. A notice is pinned to the rope. “Sunken Post. Undelivered letters kept until the end of the world.”',
          option('Ride down to the Sunken Post','descend','Optional crossing · Two patrols and a lost mail route.'),
          option('Read the faded notice','postHint'),leave)
      case 'postHint':return say('Route notice','Three lamps, three letters. Carry one letter to each lamp. No red wax near water. No cloth in the wind. The moon answers only blue silk.')
      case 'descend':
        this.flag('postVisit','Below the islands, a mail boat lies wrecked. Sort its three letters at the Tide, Wind and Moon lamps.')
        this.travel(3)
        if(!f.postWelcome){
          this.flag('postWelcome')
          return say('Mio','We’re under the whole harbour. See the marks on the beams? I thought those were cracks. They’re the ribs of a ship.',
            option('Unfold the mail sack','mailbag'))
        }
        return
      case 'mailbag':return say('Nagi','Three letters survived. A fold of white paper, a strip of blue silk and a knot of red wax. The postmaster left instructions under the lid.',
        option('Read the route notice','postHint'),option('Look for the lamps','close'))
      case 'fromPost':return say('The mail lift','A draft carries the scent of sun-warmed reeds down the cable.',option('Rise to Glassreed Walk','upPost'),leave)
      case 'upPost':return this.travel(1)
      case 'lanternTide':case 'lanternMoon':case 'lanternWind':{
        const name=key.slice(7)
        const options=[]
        if(!f.lanternTide)options.push(option('A fold of white paper','sort_'+name+'_White'))
        if(!f.lanternMoon)options.push(option('A strip of blue silk','sort_'+name+'_Blue'))
        if(!f.lanternWind)options.push(option('A knot of red wax','sort_'+name+'_Red'))
        options.push(leave)
        return say(name+' lamp','No red wax near water. No cloth in the wind. The moon answers only blue silk. Which letter belongs here?',...options)
      }
      case 'lostMail':
        if(!f.lanternTide||!f.lanternMoon||!f.lanternWind)return say('Dead letters','Three brass locks seal the dispatch box. Deliver one letter to each lamp to turn the keys.')
        if(!this.clearGroup(['d1','d2','d3']))return say('Dead letters','The north patrol still guards the dispatch box.')
        return say('Ren','I think this is Aoi’s charter. There’s a ship’s drawing on the back, with little houses along the deck. That one in the corner is the post office.',
          option('Read the original charter','charter'))
      case 'charter':return say('Articles of passage','For every winter spent at anchor, the town shall pay one name to the tide. No fare is charged to a vessel under sail.',
        option('Turn over the final page','charter2'))
      case 'charter2':
        this.spend('lostMail')
        this.flag('lostMail','The original charter calls Aoi a ship. A vessel under sail owes no names. We can now raise the sails at the tide bell.',32,16)
        this.grant('stamp');this.sound('rank')
        return say('Toma’s handwriting','Nagi, if the first letter reached you, this one is for everyone. Aoi has a keel. It has a rudder. I checked. All it needs now is the nerve to leave.',
          option('Take the charter north','close','Fourth ending unlocked · Wear the postmark to shorten hostile effects.'))
      case 'sails':return say('Ren','The charter is right. If we sail, the debt ends. But this is the safest anchorage on the coast. We may never see it again.',
        option('Raise every sail in Aoi','finish_sails'),option('Wait for calmer water','bell'))
      case 'toBelfry':{
        if(!f.east&&!f.west)return say('Glass gate','The gate has no handle. A reed on each bank hums part of a tune. Bring at least one verse.')
        if(!this.clearGroup(['g1','g2','g3']))return say('Glass gate',f.dispatch?'Three sentries guard this crossing. Ren can relieve them at the watch post behind the northwest pool.':'Three sentries guard the crossing. A red paper crane is tucked under one of the gate hinges.')
        const options=[]
        if(!f.tuned)options.push(option('Play the ferry song','tune1','Fit three notes to the verses in your journal.'))
        else options.push(option('Enter the Hollow Belfry','enterBelfry'))
        if(!f.trialClear)options.push(option('Challenge the old ferrymen','trial','Optional battle · Win a keepsake and 24 shells.'))
        if(f.east&&f.west&&!f.reunited)options.push(option('Take the song to Ume first','close','Return through the southern gate.'))
        options.push(leave)
        return say('Glass gate',f.tuned?'The path to the bell lies open. No one has to go alone.':'Three bells hang from the lintel. A scratched inscription reads, “No fares after sunset. Songs accepted in lieu of payment.”',...options)
      }
      case 'tune1':
        return say('First note','The boat is tied to the dock. The ferryman reaches down for the rope.',
          option('Low','tune2'),option('Middle','dissonance'),option('High','dissonance'),leave)
      case 'tune2':
        return say('Second note','The rope falls away. The sail catches a gust, bright against the clouds.',
          option('Low','dissonance'),option('Middle','dissonance'),option('High','tune3'),leave)
      case 'tune3':
        return say('Last note','At the mouth of the harbour the buoy swings between sky and sea.',
          option('Low','dissonance'),option('Middle','tuned'),option('High','dissonance'),leave)
      case 'dissonance':return say('Mio','Wait. We start with the rope down low. The sail goes all the way up. Then the buoy calls us halfway home.',
        option('Try the first note again','tune1'),leave)
      case 'tuned':
        this.flag('tuned','The ferry song opened the Hollow Belfry. The way back remains open.',18)
        this.sound('rank')
        return say('Glass gate','Low, high, middle. The glass turns clear and the whole sea comes into view.',option('Cross to the Hollow Belfry','enterBelfry'),option('Stay in the garden','close'))
      case 'trial':
        return say('The old ferrymen','Once, the tide ran against us for seven days and seven nights. We rowed in shifts. Our question is simple. Who takes the oar when you fall?',
          option('Stand together','trialStart','Four echoes · Rest and equip your party before accepting.'),leave)
      case 'trialStart':
        this.flags.trial=true
        s.dialogue=null;s.paused=false
        for(const [i,x] of [-6.3,-2.3,2.3,6.3].entries()){
          const u=makeUnit({kind:i===0||i===3?'wisp':'wraith',id:'t'+i,x,z:i===0||i===3?-11:-9.65,yaw:Math.PI},2)
          s.units.push(u);this.fx('burst',u,'#b7e8ff',1.6,1)
        }
        this.log('The old ferrymen rise.','battle')
        return
      case 'enterBelfry':
        if(!f.reunited)this.flags.deferred=true
        this.flag('enteredBelfry','The Keeper guards the bell. Win the right to decide what happens to Aoi.')
        this.travel(2);return
      case 'keeperIntro':return say('The Keeper','Nagi of Kite Quay. Nine years old. Paid in full. Your receipt is ten winters overdue.',
        option('You sent the letter.','keeperLetter'),option('What have you done with Toma?','keeperToma'))
      case 'keeperToma':return say('The Keeper',f.reunited?'A woman with a very loud voice took him away. I can still hear her singing.':'I kept him as I keep them all. A hundred thousand people sleeping with their teeth against the brass.',
        cont('keeperLetter'))
      case 'keeperLetter':return say('The Keeper','Toma folded the paper. I sent it. I have been keeping this city aloft for four hundred years. I am so very tired of writing receipts.',
        option('We can take the weight together.','mercy','The Keeper yields some strength and its second barrier.'),option('Then stand aside.','resolve','The party begins this fight with haste.'))
      case 'mercy':case 'resolve':
        this.flag('challenged','The Keeper sent Toma’s letter. It wants this winter to be the last.')
        if(key==='mercy')this.flag('mercy')
        else this.flag('resolve')
        return say('The Keeper','There is one order I cannot disobey. Guard the bell. Please make it quick.',
          option('Face the Keeper','close','Break both flying Brass seals first. Spread out at the second toll.'))
      case 'bell':{
        if(!f.keeper)return say('The tide bell','A hand of hammered bronze covers the clapper. Face the Keeper first.')
        const choices=[option('Break the bell','shore','Free all names. Aoi must return to the sea.'),
          option('Sign the ledger','courier','Spare the city. Nagi takes the Keeper’s place.')]
        if(f.reunited)choices.push(option('Ask the harbour to sing','choir','Let every neighbour share the burden.'))
        else choices.push(option('Find another way','otherWay','The two verses can still reach Ume.'))
        if(f.lostMail)choices.push(option('Unroll the original charter','sails','Give up the anchorage. Sail Aoi into open water.'))
        choices.push(leave)
        s.dialogue=null;this.write('ending')
        return say('Nagi','The bell is warm. Under my hand, thousands of voices wait for me to decide what their names are worth.',...choices)
      }
      case 'otherWay':return say('Mio','A name survives if someone remembers it. Gather both verses from the reeds and bring them back to Ume. If there’s a third way, it starts on the quay.')
      case 'shore':return say('Ren',f.guardPledge?'Itsuki has the old moorings ready. It’ll be a hard landing. I’ll go first.':'The sea has had four centuries to forget us. We might lose the lower houses. We’ll have to build them again.',
        option('Let the city down','finish_shore'),option('Take your hand away','bell'))
      case 'courier':return say('Mio','If you sign, I’ll forget you. Give me one thing to remember, even if I never know who gave it to me.',
        option('Leave her the red scarf','finish_courier'),option('Take your hand away','bell'))
      case 'choir':return say('Ume, from the quay','Nagi! Tell that great brass fool the entire harbour is here. Half of us can’t carry a tune. Will that do?',
        option('Count them in','finish_choir'),option('Wait a moment','bell'))
      case 'finish_shore':case 'finish_courier':case 'finish_choir':case 'finish_sails':
        return this.finish(key.slice(7))
      case 'camp':{
        const used=f['rested_'+s.area]
        const choices=[option(used?'Brew tea for the party':'Share a meal',used?'teaCamp':'rest',used?'Use 1 tide tea to recover fully.':'Restore the whole party once in this area.')]
        for(const hero of PARTY)choices.push(option('Talk to '+this.unit(hero)!.name,'talk_'+hero))
        choices.push(leave)
        return say(campTitle(s),'Ren unfolds a small square of oilcloth. Mio has brought a stove, two spoons and a third spoon that is mostly handle.',...choices)
      }
      case 'rest':case 'teaCamp':
        if(key==='teaCamp'){
          if(!this.story.tonics)return say('Ren','No tea left. Itsuki sells it on the quay.')
          this.story.tonics--
        }
        this.flags['rested_'+s.area]=true;this.recover(true);this.sound('heal')
        return say(campTitle(s),['A brass kettle sings on the quay. Ren catches Nagi stealing the largest plum and very carefully looks away.',
          'Salt collects on your boots as the soup simmers. Mio sets aside a fourth bowl for a man she almost remembers.',
          'The broth tastes faintly of copper. Three spoons tap three bowls, low, high, middle.',
          'Ink beads on the oilcloth. Somewhere in the hold a paper bird unfolds itself with a sigh.'][s.area],option('Return fully rested','close'))
      case 'talk_nagi':
        return say('Nagi',f.ledger?'Ten years since a stranger bought me a life. I spent most of today wondering how to repay him. Now I think I’ll start by learning how he takes his tea.':
          'You know what people write at the bottom of letters? “Forgive my handwriting.” As though the people who love them wouldn’t know a single crooked stroke anywhere.')
      case 'talk_ren':
        if(this.story.renOath)return say('Ren',OATHS[this.story.renOath].later)
        if(!f.east&&!f.renBond)return say('Ren','A shield should be just wide enough for two. Any wider, and you stop looking at the person beside you.')
        return say('Ren',f.renBond?'I promised to change what I do with this shield. Where would you start?':
          f.renHand?'Your hand was shaking when you helped me. I thought I was the only one afraid. How do I face the families on those lists?':'I stood at a hundred doors carrying the council’s lists. I remember the paint on each one. I can’t remember what I told myself.',
          option('Start with the first door.','renBond',OATHS.door.note),
          option('The next order is yours to refuse.','renFuture',OATHS.refusal.note),
          option('Let’s think it over.','close'))
      case 'renBond':case 'renFuture':{
        if(this.story.renOath||s.combat)return this.close()
        const oath=key==='renBond'?'door':'refusal'
        const choice=OATHS[oath]
        this.story.renOath=oath
        if(this.flag('renBond','Ren made a new oath. He gains 14 maximum health.',10))this.recalculate(this.unit('ren')!)
        this.story.journal.unshift('Ren · '+choice.title+'. '+choice.note)
        return say('Ren',choice.reply,option('Stand with Ren','close',choice.title+' · '+choice.note))
      }
      case 'talk_mio':
        if(this.story.mioSong)return say('Mio',SONGS[this.story.mioSong].later)
        if(!f.west&&!f.mioBond)return say('Mio','Put your ear to a reed and you’ll hear a voice. The shrine calls it a miracle. I call it a very long conversation.')
        return say('Mio',f.mioBond?'I kept the tune we made. There’s room at the end for one more note, if you want it.':
          f.mioPast?'Toma’s face came back when I sang. How many other people are waiting behind the notes?':'Every nursery song I know ends with a breath. What if each of those silences once had a name?',
          option('Then let’s write a new ending.','mioSong',SONGS.reply.note),
          option('Let the silence be part of it.','mioQuiet',SONGS.quiet.note),
          option('Let’s listen a little longer.','close'))
      case 'mioSong':case 'mioQuiet':{
        if(this.story.mioSong||s.combat)return this.close()
        const song=key==='mioSong'?'reply':'quiet'
        const choice=SONGS[song]
        this.story.mioSong=song
        if(this.flag('mioBond','Mio shared her song. She gains 12 maximum focus.',10))this.recalculate(this.unit('mio')!)
        this.story.journal.unshift('Mio · '+choice.title+'. '+choice.note)
        return say('Mio',choice.reply,option('Keep the tune','close',choice.title+' · '+choice.note))
      }
      default:return this.close()
    }
  }
  protected afterVictory(){
    const s=this.state,f=this.flags
    if(s.area===0&&this.clearGroup(['q1','q2','q3']))this.flag('crossingClear','The northern causeway is safe. Follow the blue ledger to the wind wheel.')
    if(s.area===1&&f.trial&&!f.trialClear&&this.clearGroup(['t0','t1','t2','t3'])){
      this.flag('trialClear','The old ferrymen yielded their oars. A little silver reed lay between them.',16,24)
      if(!this.story.gifts.includes('reed'))this.grant('reed')
      else this.reward(0,36)
      this.recover(true)
    }
    if(s.area===2&&f.down_kami){
      this.flag('keeper','The Keeper laid down its guard. The final choice is ours.')
      this.recover(true)
      this.log('The tide bell is within reach.','quest')
    }
  }
  protected narrativeBeat(){
    if(!this.state.combat&&this.state.area<2){
      if(this.state.area===0&&this.flags.commission&&!this.flags.dispatch&&!this.flags.birdHint&&
        this.party().some(u=>u.x< -2.4&&u.z>5.5&&u.z<10.5)){
        this.flag('birdHint','Nagi spotted a red paper bird under the plum tree, west of the sail loft on Kite Quay.')
        this.log('Nagi · Something red is caught in the plum tree.','banter')
      }
      if(this.state.area===1&&this.flags.dispatch&&!this.flags.trailHint&&
        this.party().some(u=>u.x< -6.5&&u.z< -2.5)){
        this.flag('trailHint')
        this.log('Ren · Follow the cranes behind the pool.','banter')
      }
      const id=this.state.area===0?'redCrane':'watchPost'
      const p=this.state.props.find(item=>item.id===id)
      if(p?.active&&!this.flags['seen_'+id]&&this.party().some(u=>distance(u,p)<4.2)){
        this.flags['seen_'+id]=true
        this.log('A red paper crane marks a courier box.','hint')
      }
    }
    if(this.state.area===2&&!this.flags.challenged&&!this.state.combat&&this.party().some(u=>u.z<5.2)){
      for(const u of this.party())u.orders=[]
      this.route('keeperIntro')
    }
  }
}
