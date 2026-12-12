import type {Hero,Unit,Point,FxKind,Anim} from '../types'
import {initialState,PARTY,isHero,nextXP,makeUnit,MASTERIES,relic,clamp} from './codex'
import type {Skill} from './codex'
import {MAPS} from '../maps'
import {resolve} from './motion'

import {deserialize,storagePrefix as KEY,schema} from './persistence'
export type SaveSlot='manual'|'auto'|'battle'|'ending'|'afterword'

export class Engine{
  state=initialState()
  protected residual=0
  protected keyboard:Point={x:0,z:0}
  private memory:Partial<Record<SaveSlot,string>>={}
  private sequence=0
  private lastSaveMs=0
  sessionOnly=false
  overlay=false
  private campaign=0
  protected get flags(){return this.state.story.flags}
  protected get story(){return this.state.story}
  unit(id:string){return this.state.units.find(u=>u.id===id)}
  object(id:string){return this.unit(id)??this.state.props.find(p=>p.id===id)}
  party(living=true){return this.state.units.filter(u=>u.faction==='party'&&(!living||u.hp>0))}
  enemies(active=false){return this.state.units.filter(u=>u.faction==='foe'&&u.hp>0&&(!active||u.active))}
  selected(living=true){return this.party(living).filter(u=>this.state.selected.includes(u.id))}
  leader(){return this.unit(this.state.selected[0])??this.party()[0]??this.party(false)[0]}
  get busy(){return !!(this.state.defeat||this.state.ending||this.state.dialogue)}
  get frozen(){return this.busy||this.state.paused||this.overlay}
  protected next(){return ++this.state.serial}
  sound(text:string){
    const list=this.state.sound
    list.push({id:this.next(),kind:'audio',text})
    if(list.length>24)list.shift()
  }
  log(text:string,kind='note'){
    const list=this.state.log
    list.push({id:this.next(),kind,text})
    if(list.length>80)list.shift()
  }
  reject(text:string){this.sound('no');this.log(text,'warn');return false}
  fx(kind:FxKind,p:Point,color:string,r=1,duration=.55,q:Point=p,text?:string){
    const fx={id:this.next(),kind,x:p.x,z:p.z,color,r,duration,age:0,tx:q.x,tz:q.z,text}
    this.state.fx.push(fx)
    return fx
  }
  float(p:Point,text:string,color='#fffbe8'){this.fx('float',p,color,1,1.05,p,text)}
  animate(u:Unit,anim:Anim,force=false){
    if(force||u.anim!==anim){u.anim=anim;u.animTime=0}
  }
  flag(id:string,journal?:string,xp=0,coins=0){
    if(this.flags[id])return false
    this.flags[id]=true
    if(journal){this.story.journal.unshift(journal);this.log(journal,'quest')}
    if(xp||coins)this.reward(xp,coins)
    return true
  }
  reward(xp:number,coins:number){
    this.story.xp+=xp;this.story.coins+=coins
    this.log([xp?'+'+xp+' XP':'',coins?'+'+coins+' shells':''].filter(Boolean).join('  ·  '),'loot')
    while(this.story.rank<nextXP.length-1&&this.story.xp>=nextXP[this.story.rank+1]){
      this.story.rank++
      this.log('Rank '+this.story.rank+' reached'+(this.story.rank===2?' · New arts learned':this.story.rank===3?' · Choose a mastery for each ally':''),'rank')
      this.sound('rank')
      for(const u of this.party(false)){
        this.recalculate(u)
        if(u.hp>0){u.hp=u.maxHp;u.mp=u.maxMp}
        this.fx('aura',u,'#ffda72',1.1,1.25)
      }
    }
  }
  has(u:Unit,id:string){return isHero(u.kind)&&this.story.equipped[u.kind]===id}
  trained(u:Unit,id:string){return isHero(u.kind)&&this.story.mastery[u.kind]===id}
  cost(u:Unit,spell:Skill){return Math.ceil(spell.cost*(this.has(u,'charm')?.75:1))}
  cooldown(u:Unit,spell:Skill){return spell.cd*(this.has(u,'reed')?.75:1)}
  radius(u:Unit,spell:Skill){return spell.radius+(spell.id==='rain'&&this.trained(u,'storm')?.85:0)}
  recalculate(u:Unit){
    if(!isHero(u.kind))return
    const base=makeUnit({id:u.id,kind:u.kind,x:0,z:0},0)
    const rank=this.story.rank-1, hp=u.maxHp,mp=u.maxMp
    u.maxHp=base.maxHp+14*rank+(this.has(u,'knot')?28:0)+(u.kind==='ren'&&this.flags.renBond?14:0)
    u.maxMp=base.maxMp+6*rank+(this.has(u,'shell')?22:0)+(u.kind==='mio'&&this.flags.mioBond?12:0)
    u.power=base.power+2*rank+(this.has(u,'feather')?5:0)+(this.trained(u,'swift')?4:0)
    u.speed=base.speed*(this.trained(u,'swift')?1.18:1)
    if(u.hp>0)u.hp=clamp(u.hp+u.maxHp-hp,1,u.maxHp)
    u.mp=clamp(u.mp+u.maxMp-mp,0,u.maxMp)
  }
  grant(id:string){
    const item=relic(id)
    if(!item||this.story.gifts.includes(id))return
    this.story.gifts.push(id)
    this.log(item.title+' added to your pack','loot')
    this.sound('loot')
  }
  equip(hero:Hero,id:string){
    if(!isHero(hero)||this.state.combat||this.busy)return this.reject('Swap keepsakes between battles.')
    if(id&&(!relic(id)||!this.story.gifts.includes(id)))return false
    for(const other of PARTY)if(this.story.equipped[other]===id)this.story.equipped[other]=''
    this.story.equipped[hero]=id
    for(const u of this.party(false))this.recalculate(u)
    this.sound('loot');this.checkpoint();return true
  }
  train(hero:Hero,id:string){
    if(!isHero(hero)||this.state.combat||this.busy||this.story.rank<3||!MASTERIES[hero].some(x=>x.id===id))return false
    this.story.mastery[hero]=id;this.recalculate(this.unit(hero)!)
    this.sound('rank');this.checkpoint();return true
  }
  protected read(slot:SaveSlot){
    try{
      const raw=this.memory[slot]??globalThis.localStorage?.getItem(KEY+slot)
      const data=raw?deserialize(raw):null
      if(data&&!!data.state.ending!==(slot==='afterword'))return null
      if(data)this.lastSaveMs=Math.max(this.lastSaveMs,data.at)
      return data
    }catch{return null}
  }
  protected write(slot:SaveSlot){
    const s=this.state
    if(!!s.ending!==(slot==='afterword')||s.defeat)return false
    const at=Math.max(Date.now(),this.lastSaveMs+1)
    this.lastSaveMs=at
    const raw=JSON.stringify({schema,at,state:{...s,preview:undefined,sound:[],fx:s.fx.filter(f=>f.kind==='danger')}})
    this.memory[slot]=raw
    try{
      if(!globalThis.localStorage)throw new Error('No browser storage')
      globalThis.localStorage.setItem(KEY+slot,raw)
      this.sessionOnly=false
      return true
    }catch{
      if(!this.sessionOnly)this.log('Storage unavailable · saves last for this session only.','warn')
      this.sessionOnly=true
      return false
    }
  }
  protected fresh(){
    const id=this.state.sceneId+1
    this.overlay=false
    this.state=initialState()
    this.state.sceneId=id
    this.state.serial=++this.sequence*10000
    this.residual=0
    this.keyboard={x:0,z:0}
    this.campaign=Date.now()
    this.state.story.flags['journey'+this.campaign]=true
    for(const slot of ['battle','ending','afterword'] as const){
      delete this.memory[slot]
      try{globalThis.localStorage?.removeItem(KEY+slot)}catch{}
    }
  }
  protected checkpoint(){return !this.state.combat&&!this.busy&&this.write('auto')}
  save(){
    if(this.busy)return false
    const ok=this.write('manual')
    this.log(ok?'Journey saved':'Browser storage unavailable · saved for this session only',ok?'loot':'warn')
    this.sound(ok?'page':'no')
    return ok
  }
  saveInfo(slot:SaveSlot='manual'){
    const d=this.read(slot)
    return d?{at:d.at,area:MAPS[d.state.area].name,rank:d.state.story.rank,time:d.state.time,combat:d.state.combat}:null
  }
  canContinue(){return !!(this.read('auto')||this.read('manual')||this.read('afterword'))}
  continueGame(){
    const candidates=(['manual','auto','afterword'] as const).map(slot=>({slot,at:this.read(slot)?.at??0}))
    const newest=candidates.sort((a,b)=>b.at-a.at)[0]
    return !!newest.at&&this.load(newest.slot)
  }
  load(slot:SaveSlot='manual'){
    const d=this.read(slot)
    if(!d)return this.reject('No saved journey in that slot.')
    const id=this.state.sceneId+1
    this.overlay=false
    this.state=d.state
    this.campaign=Number(Object.keys(this.flags).find(k=>k.startsWith('journey'))?.slice(7)||0)
    this.state.sceneId=id
    this.state.serial=Math.max(this.state.serial,++this.sequence*10000)
    this.keyboard={x:0,z:0};this.residual=0
    this.log('Returned to '+MAPS[this.state.area].name,'quest')
    this.sound('page')
    return true
  }
  retry(){
    const d=this.read('battle')
    if(d&&d.state.story.flags['journey'+this.campaign]&&d.state.area===this.state.area)return this.load('battle')
    return this.load('auto')
  }
  protected recover(full:boolean){
    for(const u of this.party(false)){
      u.hp=full?u.maxHp:Math.min(u.maxHp,u.hp+Math.ceil(u.maxHp*(u.hp<=0?.35:.2)))
      u.mp=full?u.maxMp:Math.min(u.maxMp,u.mp+Math.round(u.maxMp*.3))
      u.cooldowns={};u.orders=[];u.threat='';u.intent='';u.active=false
      u.shield=u.ward=u.stunned=u.taunt=u.marked=u.slowed=u.recovery=u.buff=u.reload=0
      this.animate(u,'idle')
    }
    this.state.itemsCD=0;this.state.hazards=[]
    this.state.selected=[...PARTY];this.state.target=''
    this.keyboard={x:0,z:0}
  }
  protected travel(area:number,returning=false){
    const map=MAPS[area],s=this.state
    const p=returning?map.returnSpawn:map.spawn
    const party=this.party(false)
    for(let i=0;i<party.length;i++){
      const u=party[i]
      Object.assign(u,resolve(area,{x:p.x+[0,-1.45,1.45][i],z:p.z+(returning?-1:1)*(i?1:0)},u.r))
      u.yaw=returning?0:Math.PI
      u.orders=[];u.intent='';u.threat='';u.active=false
      this.animate(u,'idle')
    }
    s.units=[...party,...map.units.filter(a=>!this.flags['down_'+a.id]).map(a=>makeUnit(a,area))]
    s.area=area;s.sceneId++;s.fx=[];s.hazards=[];s.combat=false
    s.props=map.props.map(a=>({...a,active:!this.flags['used_'+a.id]}))
    s.selected=[...PARTY];s.target='';s.dialogue=null;s.paused=false
    this.keyboard={x:0,z:0}
    this.log(map.name+' · '+map.subtitle,'zone')
    this.sound('gate')
    this.checkpoint()
  }
}
