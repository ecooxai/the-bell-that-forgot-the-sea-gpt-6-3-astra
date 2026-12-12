import {unitLabel} from './foeNames'
import type {HudHooks,Point,Hero} from '../types'
import {MAPS} from '../maps'
import {group,wakeHint,hasSeals,priority,isSupport,linkWard} from '../game/encounters'
import {PARTY,NAMES,heroSkills,PROP_NAMES,COLORS,distance,skillById,clamp} from '../game/codex'
import {button,esc,icon} from './glyph'
import type {PanelModel} from './panels'
export interface ViewModel extends PanelModel {
  hooks:HudHooks
  activeSkill:string
  shift:boolean
  hoverId:string
  hoverSkill:string
  toast:string
  width:number
  height:number
}
const replace=(e:HTMLElement,html:string)=>{
  if(e.dataset.mark!==html){ e.innerHTML=html;e.dataset.mark=html }
}
const tool=(action:string,mark:string,title:string)=>button(action,title,icon(mark),'ao-tool')
const scale=(value:number,max:number)=>Math.round(100*clamp(value/max,0,1))+'%'
const core=():string=>'<div class="ao-barTop">'+
  button('panel:journal','Journey log (J)','<span class="ao-zone"></span><b class="ao-goal"></b>','ao-objective')+
  '<div class="ao-global">'+tool('panel:map','map','Area map (M)')+tool('panel:inventory','bag','Party and pack (I)')+
  tool('panel:guide','info','How to play')+tool('panel:menu','menu','Menu and settings (Esc)')+'</div></div>'+
  '<div class="ao-side">'+tool('follow','aim','Follow party (C)')+tool('panel:log','log','Recent events (L)')+'</div>'+
  '<div class="ao-context"></div><div class="ao-announce" role="status"></div>'+
  '<div class="ao-dock"><div class="ao-callout"></div><div class="ao-party">'+
  button('all','Select all (4)',icon('all')+'<span>All</span>','ao-partyAll')+
  PARTY.map((hero,i)=>button('select:'+hero,NAMES[hero]+' ('+(i+1)+')',
    '<span class="ao-pname"><kbd>'+(i+1)+'</kbd>'+NAMES[hero]+'<small></small></span>'+
    '<i class="ao-meter ao-hp"><i></i></i><i class="ao-meter ao-mp"><i></i></i><span class="ao-badge"></span>',
    'ao-person ao-'+hero)).join('')+button('pause','Tactical pause (Space)','','ao-pause')+'</div>'+
  '<div class="ao-actionbar"><div class="ao-controls"></div><div class="ao-extras"></div></div></div>'
export class SceneUI{
  private labels:HTMLElement
  private lines:SVGSVGElement
  private nodes=new Map<string,HTMLElement>()
  private zones:HTMLElement
  private goal:HTMLElement
  private context:HTMLElement
  private status:HTMLElement
  private party:HTMLElement[]
  private all:HTMLElement
  private pause:HTMLElement
  private actions:HTMLElement
  private extras:HTMLElement
  private callout:HTMLElement
  private actor=''
  private skillButtons:HTMLElement[]=[]
  private currentSet=new Set<string>()
  private used:[number,number,number,number][]=[]
  constructor(public root:HTMLElement,private m:ViewModel){
    this.root.innerHTML='<svg class="ao-lines"></svg><div class="ao-labels"></div><div class="ao-hud">'+core()+'</div>'
    const get=<T extends Element=HTMLElement>(s:string)=>root.querySelector<T>(s)!
    this.lines=get<SVGSVGElement>('.ao-lines')
    this.labels=get('.ao-labels')
    this.zones=get('.ao-zone');this.goal=get('.ao-goal')
    this.context=get('.ao-context');this.status=get('.ao-announce')
    this.party=PARTY.map(k=>get('.ao-'+k));this.all=get('.ao-partyAll');this.pause=get('.ao-pause')
    this.actions=get('.ao-controls');this.extras=get('.ao-extras')
    this.callout=get('.ao-callout')
  }
  private distantFoe(){
    const m=this.m,s=m.game.state
    if(!s.combat)return ''
    const important=priority(s)?.id
    const score=(id:string)=>id===important?3:id==='b1'||id==='b2'?2:id===s.target?1:0
    const foes=m.game.enemies(true).sort((a,b)=>score(b.id)-score(a.id))
    for(const u of foes){
      const p=m.hooks.project(u,1)
      const w=m.width,h=m.height
      // A target tucked behind the compact menu needs the same alternative
      // as a target beyond the camera edge.
      const marker=p&&p.x>w-100?m.hooks.project(u,u.kind==='wisp'?1.96:2.13):undefined
      const underMenu=marker&&marker.z<66
      if(p&&!underMenu&&p.x>=0&&p.z>=0&&p.x<w&&p.z<h)continue
      const angle=p?Math.atan2(p.z-h*.5,p.x-w*.5):Math.PI*.5
      const arrow=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(angle*4/Math.PI)+8)%8]
      const name=unitLabel(u)
      return button('panel:targets','Off screen · '+name+' · Open target list',
        '<span aria-hidden="true">'+arrow+'</span> '+esc(name)+' · Target list','ao-distant')
    }
    return ''
  }
  private refreshDock(){
    const m=this.m,g=m.game,s=g.state,quest=g.objective()
    const focus=g.leader()
    this.root.classList.toggle('ao-inBattle',s.combat)
    this.root.classList.toggle('ao-stopped',s.paused)
    this.root.classList.toggle('ao-targeting',!!m.activeSkill)
    const title=MAPS[s.area].name
    replace(this.zones,esc(title))
    replace(this.goal,esc(quest.text))
    this.all.classList.toggle('is-selected',s.selected.length>1)
    for(let i=0;i<3;i++){
      const el=this.party[i],u=g.unit(PARTY[i])!
      el.classList.toggle('is-selected',s.selected.includes(u.id))
      el.classList.toggle('is-fallen',u.hp===0)
      el.classList.toggle('is-hurt',u.hp/u.maxHp<.32)
      el.style.setProperty('--hp',scale(u.hp,u.maxHp))
      el.style.setProperty('--mp',scale(u.mp,u.maxMp))
      const hp=el.querySelector('small')!
      const hpText=u.hp?String(u.hp):'KO'
      if(hp.textContent!==hpText)hp.textContent=hpText
      const badge=el.querySelector<HTMLElement>('.ao-badge')!
      const msg=u.orders.length>1?String(u.orders.length):u.stunned>0?'!':u.shield>0?'◇':''
      if(badge.textContent!==msg)badge.textContent=msg
    }
    replace(this.pause,s.paused?icon('play')+'<span>Resume</span>':icon('pause')+'<span>Pause</span>')
    this.pause.setAttribute('aria-label',s.paused?'Resume (Space)':'Pause (Space)')
    const hero=focus.kind as Hero
    const skills=heroSkills(hero)
    if(hero!==this.actor){
      this.actor=hero
      this.actions.innerHTML=skills.map((a,i)=>button('skill:'+a.id,a.title+' · '+a.body,
        '<div class="ao-artIcon">'+icon(a.id)+'<em></em></div><span>'+esc(a.title)+'<small></small></span><kbd>'+['Q','E','R'][i]+'</kbd>','ao-art')).join('')
      this.skillButtons=Array.from(this.actions.querySelectorAll<HTMLElement>('.ao-art'))
    }
    for(let i=0;i<skills.length;i++){
      const skill=skills[i],el=this.skillButtons[i]
      const cd=Math.ceil(focus.cooldowns[skill.id]||0)
      const locked=s.story.rank<skill.rank
      const active=m.activeSkill===skill.id
      const cost=g.cost(focus,skill)
      el.classList.toggle('is-active',active)
      el.classList.toggle('is-muted',!!(cd||locked||focus.mp<cost||!focus.hp))
      el.classList.toggle('is-cooling',cd>0)
      replace(el.querySelector('small')!,locked?'Rank '+skill.rank:cost+' focus')
      replace(el.querySelector('em')!,locked?icon('lock'):cd?cd+'':'')
    }
    replace(this.extras,button('tea','Tide tea · heal or revive selected ally',icon('tea')+'<span>'+(s.itemsCD>0?Math.ceil(s.itemsCD)+'s':s.story.tonics)+'</span>','ao-tea')+
      (s.combat||s.paused?button('queue','Append orders (Shift)',icon('queue')+'<span>Queue</span>','ao-queue '+(m.queue||m.shift?'is-active':'')):button('camp','Camp',icon('camp')+'<span>Camp</span>','ao-camp'))+
      button('panel:orders','Tactical orders',icon(s.formation)+'<span>Orders</span>','ao-orders'))
    const target=g.unit(s.target)??(s.combat?g.enemies(true)[0]:undefined)
    const queued=m.queue||m.shift
    const focused=target?.active&&target.hp>0
    let context=''
    if(s.combat||s.paused){
      const sealed=hasSeals(s)
      const clock=sealed&&!s.paused?'Break the seals':s.paused?'Tactical pause':'In battle'
      context+='<div class="ao-clock"><i></i>'+clock+(queued?' · Queue':'')+'</div>'
      if(focused)context+=button('panel:targets','Choose a target · '+unitLabel(target),'<span>'+esc(unitLabel(target))+'</span><b>'+target.hp+' / '+target.maxHp+'</b>'+icon('target'),'ao-target')
    }
    if(s.combat){
      const ready=s.resonance===3
      context+='<div class="ao-refrain">'+button('refrain',ready?'Refrain · Recover health and focus (B)':'Charge Refrain with interrupts or ruptures',
        icon('star')+'<span>Refrain</span><b>'+s.resonance+'/3</b>',ready?'is-ready':'')+'</div>'
    }
    replace(this.context,context)
    const skill=skillById(m.activeSkill||m.hoverSkill)
    if(skill){
      const aim=skill.aim==='foe'?'Choose a foe':skill.aim==='ally'?'Choose an ally':skill.aim==='ground'?'Choose a location':'Cast on self'
      replace(this.callout,'<div class="ao-tip"><div><b>'+esc(skill.title)+' · '+aim+'</b><small>'+esc(skill.body)+'</small>'+(skill.aim==='foe'?this.distantFoe():'')+'</div>'+
        (m.activeSkill?button('cancel','Cancel targeting',icon('close'),'ao-round'):'')+'</div>')
    }else if(s.combat&&s.paused){
      const foe=focused?target:g.enemies(true)[0]
      let hint=wakeHint[group(foe?.id??'')]??'Give each ally an order.'
      if(s.area===2&&!hasSeals(s))hint='Spread out. Ren’s Bellbreaker can interrupt.'
      const urgent=priority(s)
      if(s.hazards.length&&!urgent)hint='Step clear or use Ren’s Bellbreaker.'
      if(urgent){
        if(urgent.id==='e1')hint='The link is down. Strike the guard now.'
        if(urgent.id==='e2')hint='Tap the target panel for the Mending light.'
        if(urgent.id==='d3')hint='Interrupt with Bellbreaker or Aftertone.'
      }else if(s.area!==2&&s.area!==0&&!s.hazards.length){
        hint=foe?.kind==='wisp'?'Close in with steel attacks.':'Use echo arts against armoured guards.'
      }
      const queued=g.party().filter(u=>u.orders.length).map(u=>u.name+' · '+u.orders.length)
      const distant=this.distantFoe()
      const summary=queued.length?queued.join('   /   '):distant?'':'Choose an ally and an art, then resume.'
      replace(this.callout,'<div class="ao-tip ao-tactic"><div><b>'+esc(hint)+'</b>'+
        (summary?'<small>'+summary+'</small>':'')+distant+'</div></div>')
    }else if(!s.story.flags.commission&&s.area===0&&s.time<14&&!s.combat){
      replace(this.callout,'<div class="ao-hint">Tap Itsuki to talk · Drag to orbit</div>')
    }else replace(this.callout,'')
    if(this.status.textContent!==m.toast)this.status.textContent=m.toast
    this.status.hidden=!m.toast
  }
  private label(id:string,p:Point,content:string,cls:string,action='',width=0){
    const {width:w,height:h}=this.m
    if(p.x<-24||p.z<-20||p.x>w+24||p.z>h+20)return
    if(cls.includes('ao-label')){
      const top=h<480?57:w<550?72:106
      if(p.z<top&&(p.x<w*.34||p.x>w*.72))return
      if(p.z>h-(h<480?84:w<550?125:156))return
    }
    this.currentSet.add(id)
    let e=this.nodes.get(id)
    if(!e){
      e=document.createElement(action?'button':'span')
      if(action)e.dataset.act=action
      this.nodes.set(id,e);this.labels.appendChild(e)
    }
    if(e.className!==cls)e.className=cls
    replace(e,content)
    let x=p.x,y=p.z
    if(width){
      x=clamp(x,width/2+2,w-width/2-2)
      if(cls.includes('hostile')&&y<66&&w<=550){
        x=Math.min(x,w-58-width/2)
        y=Math.max(y,30)
      }
      const d=h<400?18:w<550?21:26
      for(let n=0;n<3;n++){
        if(this.used.some(([a,b,c])=>Math.abs(y-b)<d&&Math.abs(x-a)<(c+width)/2+2)){
          y-=d+2
        }else break
      }
      this.used.push([x,y,width,d])
    }
    e.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-100%)'
  }
  private drawLabels(){
    const {hooks,game:g,hoverId,width:w,height:h}=this.m,s=g.state
    this.currentSet.clear();this.used=[]
    const project=hooks.project
    const objective=g.objective().id
    for(const u of s.units){
      const party=u.faction==='party',foe=u.faction==='foe',friend=u.faction==='friend'
      const upper=u.kind==='warden'?3.72:u.id==='b1'||u.id==='b2'?2.24:u.kind==='wisp'?1.96:u.kind==='ren'?2.32:2.13
      const p=project(u,u.hp<=0?.72:upper)
      if(!p)continue
      if(u.hp<=0){
        if(party)this.label('ko'+u.id,p,u.name+' · KO','ao-ko','unit:'+u.id,70)
        continue
      }
      if(friend){
        if(s.combat)continue
        this.label('npc'+u.id,p,icon('talk')+esc(u.name),'ao-label '+(u.id===objective?'ao-current':''),'unit:'+u.id,83)
      }else if(foe||s.combat||u.id===hoverId||this.m.activeSkill==='chime'){
        const display=unitLabel(u)
        const showName=foe&&u.active&&(display!==u.name||isSupport(u))||u.id==='b1'||u.id==='b2'||u.id===hoverId||u.id===s.target||party&&this.m.activeSkill==='chime'||u.kind==='warden'
        const name=showName?'<b>'+esc(display)+'</b>':''
        const ward=foe?linkWard(s,u):0
        const status=u.stunned>0?'Stun':ward?'Ward '+Math.round(100*ward)+'%':u.marked>0?'Mark':u.shield>0?'+'+u.shield:u.slowed>0?'Slow':u.kind==='warden'&&hasSeals(s)?'Sealed':u.buff>0?'Haste':''
        const bars='<i><i style="width:'+scale(u.hp,u.maxHp)+'"></i></i>'
        const cls='ao-status '+(foe?'hostile':'friendly')+(u.id===s.target?' ao-aimed':'')
        this.label('hp'+u.id,p,name+bars+(status?'<small>'+status+'</small>':''),cls,'unit:'+u.id,showName?84:44)
      }
    }
    for(const item of s.props){
      if(!item.active||s.combat)continue
      let p=project(item,item.kind==='bell'?4:item.kind==='gate'?2.6:1.45)
      if(!p)continue
      let under=false
      if(item.kind==='gate'){
        const projected=p
        const blocked=g.party().some(a=>{
          const head=project(a,1.1),feet=project(a,0)
          return head&&feet&&Math.abs(head.x-projected.x)<(w<550?76:92)&&Math.abs(head.z-projected.z)<Math.abs(feet.z-head.z)+30
        })
        if(blocked){
          const ground=project(item,.02)
          if(ground){p={x:ground.x,z:ground.z+(w<550?41:63)};under=true}
        }
      }
      const target=item.id===objective
      const near=distance(g.leader(),item)<6
      if(item.kind==='crane'&&!near&&item.id!==hoverId)continue
      const named=target||near||item.id===hoverId
      this.label('p'+item.id,p,icon(item.kind)+(named?esc(PROP_NAMES[item.id]):''),'ao-label '+(target?'ao-current':'')+(named?'':' ao-small')+(under?' ao-under':''),'unit:'+item.id,named?113:28)
    }
    const goal=g.object(objective)
    const tagged=this.currentSet.has('p'+objective)||this.currentSet.has('npc'+objective)
    if(goal&&!tagged&&!s.combat&&!this.m.activeSkill&&h>=420&&w>=290){
      const projected=project(goal,.95)
      if(projected){
        const x=projected.x-w/2,y=projected.z-h/2
        const left=w/2-(w<550?62:90),top=h/2-(w<550?108:152)
        const bottom=h/2-(w<550?182:236)
        const k=Math.min(left/(Math.abs(x)||1),Math.max(20,y<0?top:bottom)/(Math.abs(y)||1),1)
        const angle=5*Math.round(Math.atan2(x,-y)*36/Math.PI)
        const label='name' in goal?unitLabel(goal):PROP_NAMES[goal.id]
        if(k<1&&label)this.label('nav_'+objective,{x:w/2+x*k,z:h/2+y*k},
          '<span style="transform:rotate('+angle+'deg)">'+icon('navigate')+'</span>'+esc(label),
          'ao-waypoint','unit:'+objective)
      }
    }
    for(const f of s.fx){
      if(f.kind!=='float')continue
      const p=project(f,2.25+f.age*1.4)
      if(!p)continue
      p.x+=((f.id%7)-3)*6
      this.label('fl'+f.id,p,'<span style="color:'+f.color+';opacity:'+clamp((1-f.age/f.duration)*2,0,1)+'">'+esc(f.text??'')+'</span>','ao-float','',32)
    }
    for(const a of s.hazards){
      const p=project(a,.22)
      if(p)this.label('ha'+a.id,p,(a.kind==='mend'?'Heal ':'')+a.left.toFixed(1),'ao-count'+(a.kind==='mend'?' ao-mending':''))
    }
    for(const [id,node]of this.nodes)if(!this.currentSet.has(id)){node.remove();this.nodes.delete(id)}
    if(s.paused&&!this.m.panel){
      const paths=[]
      for(const u of g.party()){
        let start=project(u,.08)
        for(const o of u.orders){
          const p=project((o.target&&g.object(o.target))||o,.08)
          if(!p||!start)continue
          const color=COLORS[u.kind]
          paths.push('<path d="M'+start.x+' '+start.z+'L'+p.x+' '+p.z+'" stroke="'+color+'" stroke-width="2.5" stroke-dasharray="5 4"/><circle cx="'+p.x+'" cy="'+p.z+'" r="6" fill="'+color+'" stroke="white" stroke-width="1.5"/>')
          start=p
        }
      }
      const html=paths.join('')
      if(this.lines.dataset.paths!==html){this.lines.innerHTML=html;this.lines.dataset.paths=html}
    }else if(this.lines.dataset.paths){
      this.lines.replaceChildren();this.lines.dataset.paths=''
    }
  }
  render(){
    const busy=this.m.game.busy||!!this.m.panel
    this.root.hidden=busy
    if(!busy){this.refreshDock();this.drawLabels()}
  }
}
