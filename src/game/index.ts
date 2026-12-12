import type {Point, Unit, Order, Formation, Hazard, Counterseal, Difficulty} from '../types'
import {Campaign} from './campaign'
import {BOND_WARD,BOND_SECONDS,REFUND_SECONDS} from './bonds'
import {DIFFICULTIES,group,isHunter,isMender,isSeal,isTwinned,hasHarmony,hasSeals,linkWard,battleCue,openingStamp,HOLD_SECONDS} from './encounters'
import {skillById,clamp,distance,COLORS,armor,makeUnit,PROP_NAMES} from './codex'
import type {School,Skill} from './codex'
import {visible,resolve,steer,separate} from './motion'
import {placeCounterseal} from './counterseal'

const DT=1/30

const position=(p:Point)=>({x:p.x,z:p.z})
const face=(a:Unit,b:Point)=>{if(distance(a,b)>.03)a.yaw=Math.atan2(b.x-a.x,b.z-a.z)}
const positive=(n:number)=>Math.max(0,n)
const alive=(u?:Unit):u is Unit=>!!u&&u.hp>0
const timerKeys=['reload','recovery','stunned','marked','slowed','taunt','ward','buff'] as const
const safePoint=(p:Point)=>Number.isFinite(p.x)&&Number.isFinite(p.z)
export class Game extends Campaign {
  /** All logic, including the wind-up on enemy attacks, advances at 30 Hz. */
  advance(dt:number){
    if(!Number.isFinite(dt))return
    if(this.state.ending){
      const s=this.state,delta=clamp(dt,0,.25)
      s.endingTime+=delta
      if(!s.reducedMotion)for(const u of s.units)u.animTime+=delta
      return
    }
    if(this.frozen)return
    this.residual+=clamp(dt,0,.25)*(this.state.combat?this.state.pace:1)
    while(this.residual>=DT-1e-9){
      this.residual-=DT
      this.tick()
      if(this.frozen){this.residual=0;return}
    }
  }
  setDifficulty(difficulty:Difficulty){
    if(!Object.hasOwn(DIFFICULTIES,difficulty)||this.busy)return false
    this.state.difficulty=difficulty;this.sound('tap')
    this.log(DIFFICULTIES[difficulty].label+' difficulty','note')
    this.checkpoint()
    return true
  }
  private get challenge(){return DIFFICULTIES[this.state.difficulty]}
  private buildResonance(charges=1){
    const s=this.state
    s.combo++
    if(s.resonance<3){
      s.resonance=Math.min(3,s.resonance+charges)
      if(s.resonance===3){this.log('Refrain ready · Restore party health and focus.','rank');this.sound('rank')}
    }
  }
  resonate(){
    const s=this.state
    if(this.busy||!s.combat)return false
    if(s.resonance<3)return this.reject('Rupture a mark or interrupt a cast to charge Refrain.')
    s.resonance=0
    for(const u of this.party()){
      this.heal(u,24)
      u.mp=Math.min(u.mp+18,u.maxMp)
      u.stunned=u.slowed=0
      this.fx('aura',u,'#fce7a4',1.8,.86)
    }
    this.log('Refrain · All standing allies recover health and focus.','spell')
    this.sound('heal');return true
  }
  pause(value=!this.state.paused){
    if(this.busy)return false
    this.state.paused=value
    this.keyboard={x:0,z:0};this.sound('pause')
    return true
  }
  select(id:string,add=false){
    const u=this.unit(id),s=this.state
    if(!u||u.faction!=='party'||this.busy)return false
    if(add&&s.selected.includes(id)){
      if(s.selected.length>1)s.selected=s.selected.filter(k=>k!==id)
    }else s.selected=add?[id,...s.selected]:[id]
    this.sound('tap')
    return true
  }
  selectAll(){
    if(this.busy)return false
    this.state.selected=this.party().map(u=>u.id);this.sound('tap')
    return true
  }
  formation(value:Formation){
    if(this.busy)return false
    this.state.formation=value;this.sound('tap');return true
  }
  direction(x:number,z:number){
    const d=Math.hypot(x,z)
    this.keyboard=!this.frozen&&d>.01&&Number.isFinite(d)?{x:x/d,z:z/d}:{x:0,z:0}
  }
  private order(u:Unit,order:Order,queue=false){
    if(queue&&u.orders.length>=5)return this.reject(u.name+' has five orders already.')
    // Holding has no end time. A new command releases it even in queue mode.
    if(!queue||u.orders[0]?.kind==='hold')u.orders=[]
    u.orders.push(order)
    return true
  }
  clear(hold=false){
    if(this.busy)return false
    for(const u of this.selected()){
      u.orders=hold?[{kind:'hold',...position(u)}]:[]
      u.intent=hold?'Holding position':''
    }
    this.state.target='';this.sound('tap')
    return true
  }
  undo(){
    for(const u of this.selected())u.orders.pop()
    this.sound('tap')
  }
  /** The first selected member occupies the tap. Other members take rows relative to travel. */
  private destinations(dest:Point,units:Unit[],queue:boolean,approaching=false){
    const leader=units.find(u=>u.id===this.state.selected[0])??units[0]
    const from=(queue?leader.orders.at(-1):null)??leader
    const d=distance(dest,from)
    const dx=d>.1?(dest.x-from.x)/d:0,dz=d>.1?(dest.z-from.z)/d:-1
    // Compress only while walking up to a shoreline interaction. Otherwise a
    // spread party can route opposite sides of the same pool and draw patrols.
    const narrow=approaching&&(Math.abs(dest.x)>10||Math.abs(dest.z)>12)
    const form=narrow?'wedge':this.state.formation
    const spacing=form==='spread'?2.95:1.35
    const depth=form==='line'?0:form==='spread'?1.85:1.28
    let n=0
    return units.map(u=>{
      if(u===leader)return resolve(this.state.area,dest,u.r)
      const k=n++?-1:1
      const point=resolve(this.state.area,{x:dest.x+dz*spacing*k-dx*depth,z:dest.z-dx*spacing*k-dz*depth},u.r)
      if(distance(point,dest)>spacing+depth+1.8)return resolve(this.state.area,dest,u.r)
      return point
    })
  }
  move(p:Point,queue=false){
    if(this.busy||!safePoint(p))return false
    const units=this.selected()
    if(!units.length)return this.reject('Select a standing ally.')
    const dest=this.destinations(p,units,queue)
    let ok=false
    units.forEach((u,i)=>{if(this.order(u,{kind:'move',...dest[i]},queue))ok=true})
    if(ok){
      this.fx('ping',resolve(this.state.area,p,.35),'#f7fcff',.83,.8)
      this.sound('move')
    }
    return ok
  }
  // One named hero takes the detour, even when the whole party is selected.
  // The move ends with this stamp, allowing a queued art or normal AI to resume.
  holdGold(queue=false){
    const h=openingStamp(this.state),u=this.leader()
    if(this.busy||!h?.counterseal||!alive(u))return false
    if(!this.order(u,{kind:'move',...position(h.counterseal),counterseal:h.id},queue))return false
    this.state.selected=[u.id]
    this.fx('ping',h.counterseal,'#ffda79',.83,.8)
    this.sound('move')
    return true
  }
  attack(id:string,queue=false){
    const target=this.unit(id)
    if(this.busy||!alive(target)||target.faction!=='foe')return false
    const units=this.selected()
    if(!units.length)return this.reject('Choose a standing ally.')
    let ok=false
    for(const u of units)if(this.order(u,{kind:'attack',target:id,...position(target)},queue))ok=true
    if(ok){this.state.target=id;this.sound('tap')}
    return ok
  }
  use(id:string,queue=false){
    if(this.busy)return false
    const obj=this.object(id)
    if(!obj)return false
    if('faction' in obj&&obj.faction==='foe')return this.attack(id,queue)
    if('faction' in obj&&obj.faction==='party')return this.select(id,queue)
    if(this.state.combat)return this.reject('Finish the encounter first.')
    if(!('faction' in obj)&&!obj.active)return this.reject('Already collected.')
    const units=this.selected()
    if(!units.length)return this.reject('Choose a standing ally.')
    const leader=units.find(u=>u.id===this.state.selected[0])??units[0]
    const dest=this.destinations(obj,units,queue,true)
    let ok=false
    units.forEach((u,i)=>{
      const order:Order=u===leader?{kind:'use',target:id,...position(obj)}:{kind:'move',...dest[i]}
      // The watch post is serviced by the outer causeway. A shortest path
      // around the eastern bank walks into the patrol you are trying to save.
      if(id==='watchPost'&&u.z>-9){
        order.via=[]
        if(u.x>-7&&u.z>-3)order.via.push({x:-8.15,z:-1.55})
        order.via.push({x:-12.73,z:-7.91},{x:-12.74,z:-10.57})
      }
      const accepted=this.order(u,order,queue)
      if(u===leader)ok=accepted
    })
    if(ok){
      this.sound('move')
      this.fx('ping',obj,'#fff1ad',1,.8)
      this.log('Approaching '+('name' in obj?obj.name:PROP_NAMES[id]),'hint')
    }
    return ok
  }
  nearest(){
    const leader=this.leader()
    if(!leader)return
    const candidates=[...this.state.props.filter(p=>p.active&&!this.state.combat),
      ...this.state.units.filter(u=>u.hp>0&&(this.state.combat?u.faction==='foe':u.faction==='friend'))]
    return candidates.sort((a,b)=>distance(a,leader)-distance(b,leader))[0]
  }
  ready(id:string,queue=false){
    const skill=skillById(id)
    if(!skill)return 'Unknown art.'
    const u=this.unit(skill.hero)!
    if(!u.hp)return u.name+' has fallen.'
    if(skill.rank>this.story.rank)return 'Requires rank '+skill.rank+'.'
    if(u.cooldowns[id]>.01&&!queue)return 'Ready in '+Math.ceil(u.cooldowns[id])+'s.'
    const reserved=queue?u.orders.reduce((sum,o)=>sum+(o.spell?this.cost(u,skillById(o.spell)!):0),0):0
    if(u.mp-reserved<this.cost(u,skill))return 'Need '+this.cost(u,skill)+' focus.'
    return ''
  }
  cast(spellId:string,target:string|Point,queue=false){
    if(this.busy)return false
    const spell=skillById(spellId)
    if(!spell)return false
    const why=this.ready(spellId,queue)
    if(why)return this.reject(why)
    const u=this.unit(spell.hero)!
    const obj=spell.aim==='self'?u:typeof target==='string'?this.unit(target):undefined
    if(spell.aim==='foe'&&(!alive(obj)||obj.faction!=='foe'))return this.reject('Choose a living enemy.')
    if(spell.aim==='ally'&&obj?.faction!=='party')return this.reject('Choose an ally, including a fallen one.')
    if(spell.aim==='foe'&&obj)this.state.target=obj.id
    const p=obj??(typeof target==='string'?null:target)
    if(!p||!safePoint(p))return false
    const point=spell.aim==='ground'?resolve(this.state.area,p,.04):position(p)
    const ok=this.order(u,{kind:'spell',spell:spell.id,target:spell.aim==='ground'?undefined:obj?.id,...point},queue)
    if(ok){
      this.sound('tap')
      this.log(u.name+' · '+spell.title+(this.state.paused?' queued':''),'hint')
    }
    return ok
  }
  tonic(id=this.state.selected[0]){
    const u=this.unit(id)
    if(!u||u.faction!=='party'||this.busy)return false
    if(this.story.tonics<1)return this.reject('Out of tide tea.')
    if(this.state.itemsCD>0)return this.reject('Tea ready in '+Math.ceil(this.state.itemsCD)+'s.')
    if(u.hp===u.maxHp&&u.mp===u.maxMp)return this.reject('Already at full strength.')
    this.story.tonics--
    this.state.itemsCD=this.state.combat?12:0
    this.heal(u,66)
    u.mp=Math.min(u.maxMp,u.mp+28);u.stunned=0;u.slowed=0
    this.sound('heal');this.log('Tide tea · '+u.name+' regains health and focus.','loot')
    this.checkpoint()
    return true
  }
  private refresh(u:Unit){
    u.animTime+=DT
    for(const key of timerKeys)u[key]=positive(u[key]-DT)
    for(const key in u.cooldowns)u.cooldowns[key]=positive(u.cooldowns[key]-DT)
    if(u.ward<=0)u.shield=0
    if(!alive(u))return
    if(u.recovery<=0&&u.anim!=='run')this.animate(u,'idle')
    if(u.faction==='party'){
      const regen=(this.state.combat?1.8:6)+(this.has(u,'shell')?1:0)
      u.mp=Math.min(u.maxMp,u.mp+regen*DT)
    }
  }
  private tick(){
    const s=this.state
    s.time+=DT;s.itemsCD=positive(s.itemsCD-DT)
    for(const fx of s.fx)fx.age+=DT
    s.fx=s.fx.filter(fx=>fx.age<fx.duration)
    for(const u of s.units)this.refresh(u)
    this.narrativeBeat()
    if(this.frozen)return
    for(const enemy of this.enemies()){
      if(enemy.active)continue
      const trigger=this.party().some(u=>distance(u,enemy)<(enemy.kind==='warden'?7.4:5.25)&&visible(s.area,u,enemy))
      if(trigger)this.alert(enemy)
      if(this.frozen)return
    }
    this.resolveHazards()
    if(!this.party().length){this.defeat();return}
    // A movement step and the small separation push that follows can each
    // be safe while their combined diagonal cuts inside a ferry corner.
    const previous=s.area===0&&s.units.some(u=>u.z>15)?s.units.map(position):undefined
    const manual=!!(this.keyboard.x||this.keyboard.z)
    for(const u of this.party()){
      if(manual&&s.selected.includes(u.id)){
        u.orders=[]
        if(!this.disabled(u)){
          const d=.38
          this.walk(u,{x:u.x+this.keyboard.x*d,z:u.z+this.keyboard.z*d})
          u.intent='Moving'
        }
      }else this.act(u)
      if(this.frozen)return
    }
    for(const u of this.enemies(true)){
      this.foeTurn(u)
      if(this.frozen)return
    }
    separate(s.area,s.units,previous)
    if(!this.party().length){this.defeat();return}
    if(s.combat&&!this.enemies(true).length)this.victory()
    if(s.target&&!alive(this.unit(s.target)))s.target=''
  }
  private disabled(u:Unit){return u.stunned>0||u.recovery>0||u.hp<=0}
  private alert(enemy:Unit){
    if(!alive(enemy)||enemy.active)return
    const s=this.state
    const first=!s.combat
    if(first){
      for(const u of this.party()){
        u.active=true
        if(u.orders[0]?.kind==='use'||u.orders[0]?.kind==='move')u.orders=[]
        if(u.anim==='run')this.animate(u,'idle')
        u.cooldowns.revived=0
        if(this.flags.resolve&&s.area===2)u.buff=10
        if(this.flags.guardPledge){u.shield=12;u.ward=7}
        if(s.area===2&&this.flags.watchWard){u.shield+=28;u.ward=12;this.fx('ward',u,'#ffd972',1.4,.8)}
      }
      if(s.area===2&&this.flags.watchSong)s.resonance=3
      s.combat=true;s.target=enemy.id;s.paused=s.autoPause
      this.keyboard={x:0,z:0}
      this.sound('danger');this.log(s.paused?'Contact · Give orders, then resume.':'Contact · Pause to give orders.','battle')
    }
    for(const u of this.enemies())if(group(u.id)===group(enemy.id)&&!u.active){
      u.active=true
      u.reload=.6
      const offset=('1230'.indexOf(u.id.at(-1)??'')+1)*.34
      u.cooldowns.special=(isMender(u)?3.3:u.kind==='warden'?2.8:u.kind==='wisp'?3.7:5.4)+offset
      if(isHunter(u))u.buff=5
      if(u.id==='e1')this.protect(u,68,false)
      if(u.kind==='warden'&&this.flags.mercy)u.hp=Math.min(u.hp,Math.round(u.maxHp*.86))
    }
    // Start the warning before the encounter snapshot. Retry and load then
    // preserve both the decision and the entire time available to act.
    this.beginPattern(group(enemy.id))
    const hint=battleCue(s,enemy)
    if(hint)this.log(hint,'tactic')
    if(first){
      // Capture activated foes and player orders so retry resumes in one press.
      const prev=s.paused
      s.paused=true
      this.write('battle')
      s.paused=prev
    }
  }
  private beginPattern(id:string){
    const party=this.party()
    if(!party.length)return
    const start=(u:Unit,p:Point,kind:Hazard['kind'],r:number,seconds:number,power:number,gold?:Counterseal)=>{
      this.hazard(u,p,kind,r,seconds,power,gold)
      u.cooldowns.special=seconds*this.challenge.windup+(this.state.difficulty==='tactics'?4.8:7.5)
    }
    if(id==='e'){
      const guard=this.unit('e1'),light=this.unit('e2')
      if(alive(guard)&&alive(light))start(light,guard,'mend',4.1,4.1,0)
    }
    if(id==='w'){
      const caster=this.unit('w2')
      if(alive(caster)){
        const back=party.reduce((a,b)=>distance(a,caster)>distance(b,caster)?a:b)
        start(caster,back,'drain',2.9,3.65,26)
      }
    }
    if(id==='g'||id==='t'){
      const voices=this.enemies(true).filter(a=>isTwinned(a)&&group(a.id)===id)
      if(voices.length===2){
        // Two distinct circles punish a tight formation. One silence stops the
        // entire song. The pressure on the outer ranks is visible during pause.
        for(const [i,u] of voices.entries())
          start(u,i?party[party.length-1]:party[0],'nova',2.5,id==='t'?4.15:4.5,33)
      }
    }
    if(id==='p'){
      const caster=this.unit('p2'),guard=this.unit('p1')
      if(alive(caster)&&alive(guard)){
        const radius=3.85
        start(caster,guard,'mark',radius,3.5,28,placeCounterseal(this.state.area,party,guard,radius))
        guard.cooldowns.anchor=caster.recovery
      }
    }
    if(id==='d'){
      const letter=this.unit('d3'),a=this.unit('d1'),b=this.unit('d2')
      if(alive(letter)&&alive(a)&&alive(b)){
        const centre={x:(a.x+b.x)/2,z:(a.z+b.z)/2}
        letter.cooldowns.recall=5.2*this.challenge.windup
        start(letter,centre,'mend',5.35,4.65,0)
      }
    }
  }
  private walk(u:Unit,p:Point){
    const speed=u.speed*(u.buff>0?1.35:1)*(u.slowed>0?.5:1)
    if(steer(this.state.area,u,p,speed,DT)){
      this.animate(u,'run');return true
    }
    this.animate(u,'idle')
    return false
  }
  private approach(u:Unit,p:Point,range:number){
    const d=distance(u,p)
    if(d<=range&&(d<=1.6||visible(this.state.area,u,p))){
      face(u,p)
      if(u.anim==='run')this.animate(u,'idle')
      return true
    }
    if(!this.walk(u,p)){
      if(distance(u,p)<range+.18)return true
      u.orders.shift()
    }
    return false
  }
  private act(u:Unit){
    if(this.disabled(u))return
    const first=u.orders[0]
    if(first){
      const target=first.target?this.object(first.target):undefined
      if(first.target&&!target){u.orders.shift();return}
      if(first.via?.length){
        const next=first.via[0]
        u.intent='Following the causeway'
        if(distance(u,next)<.4||!this.walk(u,next))first.via.shift()
        return
      }
      if(first.kind==='hold'){
        u.intent='Holding position';this.animate(u,'idle')
        const target=this.closest(u,this.enemies(true))
        if(target&&distance(u,target)<=u.range+target.r*.4)this.strike(u,target)
        return
      }
      if(first.kind==='move'){
        if(first.counterseal!==undefined){
          const stamp=openingStamp(this.state)
          if(!stamp?.counterseal||stamp.id!==first.counterseal){u.orders.shift();return}
          if(distance(u,stamp.counterseal)<stamp.counterseal.r){
            u.intent='Holding gold';this.animate(u,'idle');return
          }
        }
        u.intent='Moving'
        if(distance(u,first)<.22||!this.walk(u,first)){
          u.orders.shift();this.animate(u,'idle')
        }
        return
      }
      if(first.kind==='use'&&target){
        if(this.state.combat){u.orders.shift();return}
        u.intent='Approaching'
        if(this.approach(u,target,1.52+target.r)){
          u.orders.shift();u.intent=''
          this.interact(target.id)
        }
        return
      }
      if(first.kind==='attack'){
        const foe=this.unit(first.target!)
        if(!alive(foe)){u.orders.shift();return}
        const before=u.reload
        this.attackTurn(u,foe)
        // In a sequence, make one successful attack and continue. The last
        // attack repeats until the foe falls or the player changes orders.
        if(u.orders[0]===first&&u.orders.length>1&&before<=0&&u.reload>0)u.orders.shift()
        return
      }
      if(first.kind==='spell'){
        this.skillTurn(u,first)
        return
      }
      u.orders.shift()
    }
    if(this.state.combat&&this.state.partyAI){
      // On Story only, an idle Mio can keep a struggling party on its feet.
      // An explicit player order always wins over this rescue reaction.
      if(this.state.difficulty==='story'&&u.kind==='mio'&&!this.ready('chime')){
        const ally=this.party(false).find(a=>a.hp/a.maxHp<.34&&distance(a,u)<=7&&visible(this.state.area,a,u))
        if(ally){
          this.order(u,{kind:'spell',spell:'chime',target:ally.id,...position(ally)})
          this.skillTurn(u,u.orders[0])
          return
        }
      }
      const focus=this.unit(this.state.target)
      const enemy=alive(focus)&&focus.active?focus:this.closest(u,this.enemies(true))
      if(enemy){this.attackTurn(u,enemy);return}
    }
    this.animate(u,'idle');u.intent=''
  }
  private attackTurn(u:Unit,t:Unit){
    u.intent='Attacking '+t.name
    if(this.approach(u,t,u.range+t.r*.45))this.strike(u,t)
  }
  private closest(u:Unit,list:Unit[]){
    let best:Unit|undefined,score=Infinity
    for(const other of list){
      const d=distance(u,other)
      if(d<score){score=d;best=other}
    }
    return best
  }
  private strike(u:Unit,t:Unit){
    if(u.reload>0)return
    if(t.faction==='foe')this.alert(t)
    if(this.frozen)return
    face(u,t);u.reload=u.delay/(u.buff>0?1.4:1);u.recovery=.35
    this.animate(u,'attack',true)
    const ranged=u.range>3
    this.fx(ranged?'bolt':'cut',u,COLORS[u.kind],ranged?.25:u.r*2.6,.35,t)
    this.sound(ranged?'magic':'hit')
    this.damage(t,u.power,ranged?'echo':'steel',u)
  }
  private skillTurn(u:Unit,o:Order){
    const skill=skillById(o.spell!)!
    const t=o.target?this.unit(o.target):undefined
    if(skill.aim==='foe'&&!alive(t)){u.orders.shift();return}
    const p=t??o
    u.intent=skill.title
    if(skill.aim!=='self'&&!this.approach(u,p,skill.range+(t?.r??0)*.35))return
    if(u.cooldowns[skill.id]>.01||u.mp<this.cost(u,skill))return
    if(skill.aim==='foe'&&t)this.alert(t)
    if(skill.aim==='ground'&&skill.id!=='shelter'){
      for(const foe of this.enemies())if(distance(foe,p)<=this.radius(u,skill)+foe.r*.35)this.alert(foe)
    }
    if(this.frozen)return
    u.orders.shift();u.mp-=this.cost(u,skill)
    u.cooldowns[skill.id]=this.cooldown(u,skill)
    u.recovery=.55;u.reload=Math.max(u.reload,.4)
    this.animate(u,'cast',true)
    this.execute(u,skill,p,t)
    this.log(u.name+' · '+skill.title,'spell')
  }
  private execute(u:Unit,skill:Skill,p:Point,t?:Unit){
    const radius=this.radius(u,skill)
    const allies=this.party().filter(a=>distance(p,a)<=radius+a.r*.35)
    const foes=this.enemies().filter(a=>distance(p,a)<=radius+a.r*.35)
    const power=(n:number)=>Math.round(n*(1+(this.story.rank-1)*.11)*(this.has(u,'jet')?1.2:1)*(this.flags.windPledge?1.08:1))
    this.sound(skill.id==='chime'?'heal':skill.id==='shelter'||skill.id==='oath'?'shield':'magic')
    switch(skill.id){
      case 'thread':
        if(!t)return
        this.fx('bolt',u,'#ff7373',.33,.42,t)
        this.damage(t,power(22),'echo',u);t.marked=8
        if(this.trained(u,'red'))for(const a of this.enemies())if(distance(t,a)<=3){this.alert(a);a.marked=8}
        break
      case 'gale':
        this.fx('arc',p,'#43ebe5',radius,.58)
        for(const a of foes){
          const marked=a.marked>0
          this.damage(a,power(30),'steel',u)
          if(marked){
            a.marked=0
            this.damage(a,power(30),'true',u)
            this.float(a,'Rupture','#fff295')
            this.buildResonance()
          }
        }
        break
      case 'tempo':
        this.fx('aura',p,'#6ff3ce',radius,1)
        for(const a of allies)a.buff=8
        break
      case 'oath':
        this.fx('ward',u,'#ffc75e',radius,.65)
        this.protect(u,48+(this.trained(u,'tower')?18:0))
        if(this.story.renOath==='door'){
          const companion=allies.filter(a=>a!==u&&a.hp<a.maxHp).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]
          if(companion)this.bondWard(companion,'The first door')
        }
        for(const a of foes){
          this.alert(a);a.taunt=6;a.threat=u.id
        }
        break
      case 'clapper':{
        if(!t)return
        const casting=this.state.hazards.some(h=>h.owner===t.id)
        this.fx('cut',u,'#ffd868',1.9,.55,t)
        this.damage(t,power(this.trained(u,'breaker')?68:34),'steel',u)
        this.interrupt(t,2.6+(this.trained(u,'breaker')?1:0))
        // Cancelling a multi-target cast grants one refund, even if the hit
        // also defeats the caster. A plain stun grants no refund.
        if(casting&&this.story.renOath==='refusal'){
          u.cooldowns.clapper=positive(u.cooldowns.clapper-REFUND_SECONDS)
          this.log('Countermand · Bellbreaker ready '+REFUND_SECONDS+'s sooner.','spell')
          this.float(u,'−'+REFUND_SECONDS+'s','#ffec9b')
        }
        break
      }
      case 'shelter':
        this.fx('ward',p,'#ffe7a2',radius,.85)
        for(const a of allies){
          a.stunned=a.slowed=0
          this.protect(a,40+(this.trained(u,'tower')?18:0))
        }
        break
      case 'chime':{
        if(!t)return
        const wounded=t.hp<t.maxHp
        this.heal(t,54+(this.story.rank-1)*5)
        t.slowed=t.stunned=0
        if(wounded&&this.story.mioSong==='quiet')this.bondWard(t,'Breathing room')
        if(this.trained(u,'choir'))for(const a of this.party())if(a!==t)this.heal(a,24)
        break
      }
      case 'rain':
        this.fx('burst',p,'#92e9ff',radius,.95)
        for(const a of foes){
          this.damage(a,power(this.trained(u,'storm')?42:28),'echo',u)
          a.marked=6;a.slowed=6
        }
        break
      case 'coda':{
        if(!t)return
        const marked=t.marked>0
        this.fx('bolt',u,'#ffafde',.42,.5,t)
        this.damage(t,power(40),'echo',u)
        if(marked){
          this.interrupt(t,1.3)
          for(const a of this.party())a.mp=Math.min(a.maxMp,a.mp+12)
          const extra=this.story.mioSong==='reply'&&this.state.resonance<2
          if(extra)this.log('The answering note · Aftertone adds one extra Refrain charge.','spell')
          this.buildResonance(extra?2:1)
        }
        break
      }
    }
  }
  private heal(u:Unit,n:number){
    const hp=u.hp
    if(!hp){
      u.hp=Math.ceil(u.maxHp*.4)
      u.active=this.state.combat
      this.animate(u,'idle')
    }else u.hp=Math.min(u.maxHp,u.hp+n)
    this.float(u,'+'+(u.hp-hp),'#65ffd6')
    this.fx('heal',u,'#6dffca',1.35,.8)
  }
  private bondWard(u:Unit,source:string){
    // A small bond ward never refreshes, shortens or replaces a stronger one.
    if(u.shield>=BOND_WARD)return
    u.shield=BOND_WARD;u.ward=BOND_SECONDS
    this.fx('ward',u,'#ffda79',1,.75)
    this.log(source+' · '+u.name+' gains '+BOND_WARD+' barrier for '+BOND_SECONDS+'s.','spell')
  }
  private protect(u:Unit,n:number,popup=true){
    u.shield=Math.max(u.shield,n);u.ward=8
    this.fx('ward',u,'#ffda79',1,.7)
    if(popup)this.float(u,'+'+n+' ward','#ffdc92')
  }
  private damage(u:Unit,n:number,school:School,attacker:Unit){
    if(!alive(u))return
    let multiplier=(1-armor(u,school))*(this.has(u,'seal')&&school!=='true'?.78:1)*(u.marked>0?1.25:1)
    if(u.faction==='party'){
      multiplier*=this.challenge.received
      if(u.orders[0]?.kind==='hold')multiplier*=.85
    }else if(u.faction==='foe'){
      multiplier*=this.challenge.damage*(1-linkWard(this.state,u))
      if(u.kind==='warden'&&hasSeals(this.state)){
        multiplier*=.35
        // Story channels blocked force back to a seal. Attacking it directly
        // is still faster. Voyage and Tactician require breaking the link.
        if(this.state.difficulty==='story'){
          const seal=this.enemies(true).find(a=>a.id==='b1'||a.id==='b2')
          if(seal)this.damage(seal,Math.max(1,Math.round(n*.48)),'true',attacker)
        }
      }
      if(isHunter(u)&&u.taunt>0)multiplier*=1.16
    }
    const hit=Math.max(1,Math.round(n*multiplier))
    const previous=u.hp
    const absorbed=Math.min(u.shield,hit)
    u.shield-=absorbed
    u.hp=Math.max(0,u.hp-hit+absorbed)
    if(absorbed===hit)this.float(u,'Guard','#ffdc90')
    else this.float(u,'−'+(hit-absorbed),u.faction==='party'?'#ffb9ad':school==='true'?'#ffed94':'#ffffff')
    // A pursuing hunter commits to its flank unless Ren draws its attention.
    if(u.faction==='foe'&&u.taunt===0&&!(isHunter(u)&&u.cooldowns.hunt>4.5))u.threat=attacker.id
    if(u.hp>0){
      if(u.faction==='party'&&this.state.pauseOnWound&&previous/u.maxHp>.3&&u.hp/u.maxHp<=.3){
        this.state.paused=true;this.keyboard={x:0,z:0}
        this.log(u.name+' is badly hurt. Use tea or Homecoming.','warn')
      }
      if(u.recovery<=0&&u.stunned<=0){
        this.animate(u,'hurt',true)
        u.recovery=.105
      }
      return
    }
    if(this.has(u,'coin')&&!u.cooldowns.revived){
      u.cooldowns.revived=86400;u.hp=Math.round(u.maxHp*.45)
      this.fx('heal',u,'#91fff0',1.65,1)
      this.log(u.name+' spends the Last Fare and stands again.','rank')
      return
    }
    this.animate(u,'dead')
    u.orders=[];u.active=false;u.intent='Fallen';u.stunned=u.shield=u.marked=0
    this.cancelCasts(u)
    if(u.faction==='foe'){
      this.flags['down_'+u.id]=true
      this.log(u.name+' dissolved','kill')
      if((u.id==='b1'||u.id==='b2')&&!hasSeals(this.state))this.log('Both seals are dark. Strike the Keeper.','tactic')
    }else{
      this.log(u.name+' fell · Use Homecoming or tea.','warn')
      if(this.state.selected.includes(u.id)){
        this.state.selected=this.state.selected.filter(id=>id!==u.id)
        if(!this.state.selected.length)this.state.selected=this.party().map(a=>a.id)
      }
    }
  }
  private finishStamp(h:Hazard,result:string){
    for(const ally of this.party()){
      if(ally.orders[0]?.counterseal===h.id)ally.intent=''
      ally.orders=ally.orders.filter(o=>o.counterseal!==h.id)
    }
    this.log(result,'tactic')
  }
  private cancelCasts(u:Unit,held=false){
    const s=this.state
    if(u.id==='e2'){
      const guard=this.unit('e1')
      if(alive(guard)){
        guard.shield=guard.ward=0
        this.float(guard,'Link cut','#91ffe3')
        this.log(u.hp?'The guard is exposed while the light is stunned.':'The Mooring guard’s barrier shatters.','tactic')
      }
    }
    if(u.id==='p2'){
      const guard=this.unit('p1')
      if(guard)guard.cooldowns.anchor=0
    }
    const cancelled=new Set<number>()
    for(const h of s.hazards){
      if(h.owner!==u.id){
        // Either half of a duet can be interrupted. An unrelated solo cast
        // must keep running when the other lantern is disabled.
        if(!isTwinned(u)||h.kind!=='nova'||group(h.owner)!==group(u.id))continue
        const partner=this.unit(h.owner)
        if(!alive(partner)||!isTwinned(partner))continue
        partner.recovery=0;partner.intent=''
        this.float(partner,'Song broken','#fff2a8')
        this.log('Duet broken · Both blasts stop. The guards lose their ward.','tactic')
      }
      if(h.counterseal)this.finishStamp(h,held?'Counterseal held · Stamp stopped, party warded.':'Stamp interrupted.')
      cancelled.add(h.id)
    }
    if(cancelled.size){
      s.hazards=s.hazards.filter(h=>!cancelled.has(h.id))
      s.fx=s.fx.filter(f=>!cancelled.has(f.id))
    }
    return cancelled.size>0
  }
  private interrupt(u:Unit,duration:number){
    if(!alive(u))return
    const cast=this.cancelCasts(u)
    if(cast){this.log(u.name+' interrupted','spell');this.buildResonance()}
    u.stunned=duration*(u.kind==='warden'?.35:1)
    u.recovery=0;u.intent='Stunned'
    this.animate(u,'hurt',true)
    this.float(u,cast?'Interrupt':'Stun','#f8eb82')
  }
  private hazard(u:Unit,p:Point,kind:Hazard['kind'],r:number,total:number,power:number,counterseal?:Counterseal){
    total*=this.challenge.windup
    const fx=this.fx('danger',p,kind==='drain'?'#b888ee':kind==='mend'?'#75eace':'#ff685f',r,total)
    const hazard:Hazard={id:fx.id,kind,owner:u.id,x:p.x,z:p.z,r,total,left:total,power}
    if(counterseal)hazard.counterseal=counterseal
    this.state.hazards.push(hazard)
    this.animate(u,'cast',true);u.recovery=total;u.reload=total+.3
    const title=kind==='drain'?'Hush':kind==='crash'?'Reef break':kind==='mend'?(u.cooldowns.recall?'Recall':'Mending pulse'):kind==='mark'?'Wax seal':isTwinned(u)?'Lantern duet':'Undertow'
    u.intent=title
    if(this.state.hazards.filter(h=>h.owner===u.id).length===1){
      if(!counterseal)this.log(title+(kind==='mend'?' · Interrupt the healer.':' · Move clear or interrupt.'),'danger')
      this.sound('danger')
    }
  }
  private holdStamp(h:Hazard){
    const gold=h.counterseal!
    const inside=this.party().filter(u=>distance(u,gold)<gold.r)
    const defender=inside.find(u=>u.id===gold.holder)??inside[0]
    if(!defender){delete gold.holder;gold.held=0;return false}
    if(defender.id!==gold.holder){gold.holder=defender.id;gold.held=0}
    gold.held+=DT
    if(gold.held<HOLD_SECONDS)return false
    const owner=this.unit(h.owner)
    if(!alive(owner))return false
    this.cancelCasts(owner,true)
    owner.recovery=0;owner.intent=''
    this.fx('ward',gold,'#ffda79',gold.r,.7)
    this.sound('heal')
    for(const ally of this.party())if(ally.shield<18)this.protect(ally,18)
    return true
  }
  private resolveHazards(){
    const s=this.state
    for(const h of s.hazards){
      h.left-=DT
      if(h.counterseal&&this.holdStamp(h))continue
      if(h.left>0)continue
      const owner=this.unit(h.owner)
      if(!alive(owner))continue
      if(h.kind==='mend'){
        this.fx('heal',h,'#75eace',h.r,.7)
        // The Dead letter can recall a guard once, during its opening
        // channel. Other blue pulses heal living allies inside the ring.
        if(owner.id==='d3'&&owner.cooldowns.recall){
          for(const a of s.units)if((a.id==='d1'||a.id==='d2')&&a.hp===0&&distance(a,h)<h.r){
            delete this.flags['down_'+a.id]
            this.heal(a,0);a.intent='';a.reload=1
            this.log(a.name+' returned inside the blue circle.','tactic')
          }
          owner.cooldowns.recall=0
        }
        for(const a of this.enemies(true))if(group(a.id)===group(owner.id)&&distance(a,h)<h.r){
          this.protect(a,40);this.heal(a,26)
        }
        continue
      }
      if(h.counterseal)this.finishStamp(h,this.party().some(u=>distance(u,h)<h.r)?
        'Stamp landed · Marked allies take +25% damage.':'Stamp missed · Everyone clear.')
      this.fx('burst',h,h.kind==='drain'?'#dc9bef':'#ff997b',h.r,.5)
      this.sound('magic')
      for(const u of this.party())if(distance(u,h)<h.r){
        this.damage(u,h.power,h.kind==='crash'?'steel':'echo',owner)
        if(h.kind==='drain'&&u.hp>0)u.mp=positive(u.mp-12)
        if(h.kind==='nova'&&u.hp>0)u.slowed=this.has(u,'stamp')?1:2
        if(h.kind==='mark'&&u.hp>0)u.marked=this.has(u,'stamp')?3.5:7
        if(owner.id==='w2'&&u.hp>0)u.slowed=this.has(u,'stamp')?1.5:3
      }
    }
    s.hazards=s.hazards.filter(h=>h.left>0)
  }
  private foeTurn(u:Unit){
    if(this.disabled(u))return
    const party=this.party()
    if(!party.length)return
    let t=this.unit(u.threat)
    if(!alive(t)||t.faction!=='party'||u.taunt<=0&&(distance(u,t)>u.range+1.5||u.kind==='wisp')){
      t=u.kind==='wisp'?party.reduce((a,b)=>a.hp/a.maxHp<=b.hp/b.maxHp?a:b):this.closest(u,party)!
    }
    if(isHunter(u)&&u.taunt<=0&&!u.cooldowns.hunt){
      t=party.reduce((a,b)=>distance(a,u)>distance(b,u)?a:b)
      u.cooldowns.hunt=8
      u.buff=4
      this.float(u,'Pursuit','#f7e69a')
    }
    if(isHunter(u)&&u.taunt<=0&&u.cooldowns.hunt>4.5){
      const chosen=this.unit(u.threat)
      if(u.cooldowns.hunt<7.99&&alive(chosen))t=chosen
    }
    u.threat=t.id
    if(u.kind==='warden')this.bossPhase(u)
    if(!u.cooldowns.special){
      const inRange=distance(u,t)<(u.kind==='wisp'||u.kind==='warden'?8:3)
      if(inRange){
        face(u,t)
        if(u.kind==='warden'){
          const n=u.hp/u.maxHp
          u.cooldowns.special=n>.62?7.5:n>.28?6:4.4
          if(n<.62&&!u.cooldowns.volley){
            u.cooldowns.volley=12
            for(const a of party)this.hazard(u,a,'nova',1.95,2.35,37)
          }else this.hazard(u,u,'crash',4.35,2.15,62)
        }else if(u.kind==='wisp'){
          const friend=this.enemies(true).find(x=>group(x.id)===group(u.id)&&x.kind==='wraith')
          if(isMender(u)&&friend){
            this.hazard(u,friend,'mend',3.9,2.5,0)
          }else if(isTwinned(u)&&hasHarmony(this.state,u)){
            this.hazard(u,t,'nova',2.6,2.25,34)
            this.float(u,'Duet','#ffeca7')
          }else if(u.id==='p2'){
            this.hazard(u,t,'mark',2.7,2,21)
          }else{
            this.hazard(u,t,'drain',u.id==='w2'?3.2:2.15,2.25,13+5*Math.min(2,this.state.area))
          }
          u.cooldowns.special=isMender(u)||u.id==='w2'?7:9.5
        }else{
          this.hazard(u,u,'crash',u.id==='g1'?3.6:2.65,1.85,19+8*Math.min(2,this.state.area))
          u.cooldowns.special=8.2
        }
        if(this.state.difficulty==='tactics')u.cooldowns.special*=.78
        return
      }
    }
    if(isSeal(u)){
      if(distance(u,t)<8&&visible(this.state.area,u,t))this.strike(u,t)
      else{u.intent='Protecting the Keeper';this.animate(u,'idle')}
      return
    }
    if(u.cooldowns.anchor&&distance(u,t)>u.range+t.r*.45){
      face(u,t);this.animate(u,'idle');u.intent='Guarding the seal';return
    }
    this.attackTurn(u,t)
  }
  private bossPhase(u:Unit){
    if(u.hp<=u.maxHp*.62&&!this.flags.shattered){
      this.flags.shattered=true
      this.log('Second toll · The Keeper targets every ally. Spread out!','danger')
      this.fx('burst',u,'#eac5ff',4,.7)
      if(!this.flags.mercy)this.protect(u,85)
    }
    if(u.hp<=u.maxHp*.28&&!this.flags.flood){
      this.flags.flood=true
      this.log('Last toll · The Keeper calls the drowned.','danger')
      u.power+=8;u.speed+=.65;u.delay=1.28
      const count=this.flags.reunited?1:2
      for(let i=0;i<count;i++){
        const p=resolve(this.state.area,{x:u.x+(i?-2.8:2.8),z:u.z+1.3},.46)
        const add=makeUnit({kind:'wraith',id:'b_echo'+i,...p},1)
        add.active=true;add.cooldowns.special=3.7;add.reload=1.2;add.name='Bell echo'
        this.state.units.push(add)
        this.fx('burst',p,'#f993af',1.3,.9)
      }
    }
  }
  private defeat(){
    this.state.defeat=true
    this.state.paused=false
    this.sound('defeat')
  }
  private victory(){
    const s=this.state
    s.combat=false;s.paused=false
    this.recover(false)
    const defeated=s.units.filter(u=>u.faction==='foe'&&!u.hp&&!this.flags['xp_'+u.id])
    let xp=0,shells=0
    for(const u of defeated){
      this.flags['xp_'+u.id]=true
      xp+=u.kind==='warden'?75:u.kind==='wraith'?18:14
      shells+=u.kind==='warden'?30:6
    }
    this.reward(xp,shells)
    this.sound('victory')
    this.log('Clear · All allies recover some health and focus.','victory')
    this.afterVictory()
    this.checkpoint()
  }
}
