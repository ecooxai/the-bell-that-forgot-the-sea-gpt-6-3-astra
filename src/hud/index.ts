import {SheetFocus} from './focus'
import type {HudHooks,Point,Hero,Formation,GameState,Difficulty,Afterword} from '../types'
import type {Game} from '../game'
import type {SaveSlot} from '../game/engine'
import {COLORS,PARTY,heroSkills,skillById,isHero,clamp} from '../game/codex'
import {SceneUI} from './scene'
import {renderPanel} from './panels'
import type {Panel} from './panels'
import './style.css'

type Pointer={x:number;y:number;startX:number;startY:number;button:number;time:number;moved:boolean}
const el=(t:EventTarget|null)=>t instanceof Element?t:null
const keysToMove=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowRight','ArrowDown','ArrowLeft']
const worldControls='button,[data-act],.ao-sheet,.ao-modal'
const spellKeys=['KeyQ','KeyE','KeyR']

export class Hud{
  panel:Panel=''
  hero:Hero='nagi'
  inspectId=''
  queue=false
  guide='Travel'
  feedback=''
  showEndingText=false
  activeSkill=''
  shift=false
  hoverId=''
  hoverSkill=''
  toast=''
  width=0
  height=0
  private active=false
  private pointers=new Map<number,Pointer>()
  private keys=new Set<string>()
  private scene:SceneUI
  private focus:SheetFocus
  private modal:HTMLElement
  private modalKey=''
  private backStack:Panel[]=[]
  private lastScene=0
  private lastSound=0
  private lastLog=0
  private toastTime=0
  private track=''
  private ctrl=new AbortController()
  private observer:ResizeObserver
  private longPress?:{timer:number;x:number;y:number}
  private suppressClick=0
  private floorLabel?:string
  private tooltip:HTMLElement
  private lastPointer:Point|null=null
  constructor(public mount:HTMLElement,public game:Game,public hooks:HudHooks){
    mount.classList.add('ao-shell')
    mount.innerHTML='<div class="ao-scene"></div><div class="ao-modal" hidden></div>'
    this.modal=mount.querySelector('.ao-modal')!
    this.focus=new SheetFocus(mount,this.modal)
    this.tooltip=document.createElement('div')
    this.tooltip.className='ao-commandTip';this.tooltip.hidden=true
    this.tooltip.setAttribute('role','status');mount.appendChild(this.tooltip)
    this.scene=new SceneUI(mount.querySelector('.ao-scene')!,this)
    const signal=this.ctrl.signal
    mount.addEventListener('click',e=>this.click(e),{signal})
    mount.addEventListener('contextmenu',e=>e.preventDefault(),{signal})
    mount.addEventListener('pointerdown',e=>this.beginPointer(e),{signal})
    mount.addEventListener('pointermove',e=>this.movePointer(e),{signal})
    mount.addEventListener('pointerup',e=>this.endPointer(e),{signal})
    mount.addEventListener('pointercancel',e=>{this.pointers.delete(e.pointerId);this.endPress()},{signal})
    mount.addEventListener('pointerleave',()=>{this.hoverId='';this.hoverSkill='';this.lastPointer=null;this.preview()},{signal})
    mount.addEventListener('wheel',e=>{
      if(this.blocking)return
      e.preventDefault()
      this.hooks.zoom(e.deltaY)
    },{signal,passive:false})
    window.addEventListener('keydown',e=>this.keyDown(e),{signal})
    window.addEventListener('keyup',e=>this.keyUp(e),{signal})
    window.addEventListener('blur',()=>{
      this.release()
      if(this.active&&this.game.state.combat&&!this.blocking)this.game.pause(true)
    },{signal})
    this.observer=new ResizeObserver(()=>this.resize())
    this.observer.observe(mount)
    this.resize()
  }
  private resize(){
    this.width=this.mount.clientWidth;this.height=this.mount.clientHeight
  }
  setActive(active:boolean){
    this.active=active;this.mount.hidden=!active
    this.mount.style.pointerEvents=active?'auto':'none'
    this.release()
    this.track=''
    if(active){this.resize();this.render(0)}
  }
  dispose(){
    this.release();this.observer.disconnect();this.ctrl.abort()
    this.mount.replaceChildren()
  }
  get blocking(){return !!this.panel||this.game.busy||!this.active}
  private release(){
    this.endPress();this.keys.clear();this.pointers.clear();this.shift=false
    this.game.direction(0,0)
  }
  private message(text:string,duration=2.5){this.toast=text;this.toastTime=duration}
  private invalidate(){this.modalKey=''}
  private page(panel:Panel,sub=true){
    if(this.game.busy)return
    if(!this.panel){
      this.game.overlay=true
      this.backStack=[]
    }else if(this.panel!==panel&&sub)this.backStack.push(this.panel)
    this.feedback=''
    this.panel=panel;this.release()
    if(!['targets','inspect'].includes(panel))this.cancelSkill()
    this.invalidate();this.hooks.play('page')
  }
  private closePage(){
    if(!this.panel)return
    this.panel='';this.feedback='';this.backStack=[]
    this.game.overlay=false
    this.invalidate()
  }
  private back(){
    const prev=this.backStack.pop()
    if(prev)this.page(prev,false)
    else this.closePage()
  }
  private cancelSkill(){this.activeSkill='';this.hoverSkill='';this.game.state.preview=undefined}
  private selectedHero(){
    const id=this.game.state.selected[0]
    if(isHero(id))this.hero=id
  }
  private chooseHero(id:string,add=false){
    if(this.activeSkill&&skillById(this.activeSkill)?.aim==='ally'){
      this.apply(id)
      return
    }
    this.cancelSkill()
    if(this.game.select(id,add)){
      this.selectedHero();this.hooks.follow?.()
    }
  }
  private prepare(id:string){
    const g=this.game,skill=skillById(id)
    if(!skill)return
    if(this.activeSkill===id){this.cancelSkill();return}
    const why=g.ready(id,this.queue||this.shift)
    if(why){this.message(why);this.hooks.play('no');return}
    this.cancelSkill()
    if(g.state.selected[0]!==skill.hero)g.select(skill.hero)
    this.selectedHero()
    if(skill.aim==='self'){g.cast(id,skill.hero,this.queue||this.shift);return}
    this.activeSkill=id
    this.hooks.play('tap')
    this.preview()
  }
  private apply(target:string|Point){
    const g=this.game
    const skill=skillById(this.activeSkill)
    if(!skill)return
    if(skill.aim==='ground'&&typeof target==='string')target=g.object(target)??g.leader()
    if(!g.cast(skill.id,target,this.queue||this.shift))return
    this.cancelSkill();this.hooks.follow?.()
  }
  private preview(){
    const s=this.game.state
    const spell=skillById(this.activeSkill)
    if(!spell||spell.aim!=='ground'||!this.lastPointer||this.blocking){s.preview=undefined;return}
    const p=this.hooks.unproject(this.lastPointer.x,this.lastPointer.z)
    s.preview=p?{x:p.x,z:p.z,r:this.game.radius(this.game.unit(spell.hero)!,spell),color:spell.id==='rain'?'#7fe8ff':COLORS[spell.hero]}:undefined
  }
  private interact(id:string,add=this.queue||this.shift){
    const g=this.game
    if(this.activeSkill){this.apply(id);return}
    const unit=g.unit(id)
    if(unit?.faction==='party'){this.chooseHero(id,this.shift);return}
    if(g.use(id,add))this.hooks.follow?.()
  }
  private load(slot:SaveSlot){
    this.closePage()
    if(this.game.load(slot)){this.cancelSkill();this.queue=false;this.hooks.resetCamera()}
  }
  private action(action:string){
    const [cmd,arg]=action.split(':')
    const g=this.game,s=g.state
    switch(cmd){
      case 'panel':
        if(!this.panel)this.selectedHero()
        this.page(arg as Panel)
        break
      case 'select':this.closePage();this.chooseHero(arg,this.shift);break
      case 'unit':this.interact(arg);break
      case 'targetOrder':this.closePage();this.interact(arg);break
      case 'route':this.closePage();this.interact(arg);break
      case 'hero':this.hero=arg as Hero;this.invalidate();this.hooks.play('tap');break
      case 'all':this.closePage();this.cancelSkill();g.selectAll();this.hooks.follow?.();break
      case 'pause':g.pause();break
      case 'follow':this.hooks.resetCamera();this.message('Following party',1.1);break
      case 'camp':this.closePage();g.camp();break
      case 'talk':this.closePage();g.talk(arg as Hero);break
      case 'back':this.back();break
      case 'vista':this.closePage();this.hooks.viewIsland?.();break
      case 'settings':this.closePage();this.hooks.openSettings();break
      case 'exit':this.closePage();this.hooks.openTitle();break
      case 'retry':g.retry();break
      case 'epilogue':this.showEndingText=true;this.invalidate();this.hooks.play('page');break
      case 'visit':this.showEndingText=false;g.visitHarbour(arg as Afterword);this.invalidate();break
      case 'replay':this.showEndingText=false;g.replayEnding();this.invalidate();break
      case 'loadslot':this.load(arg as SaveSlot);break
      case 'saveNow':this.closePage();g.save();break
      case 'choose':g.choose(Number(arg));this.invalidate();break
      case 'inspect':
        if(g.unit(arg)){this.inspectId=arg;this.page('inspect')}
        break
      case 'queue':
        this.queue=!this.queue;this.hooks.play('tap');this.invalidate()
        this.message(this.queue?'Queue on · New orders append':'Queue off · New orders replace')
        break
      case 'togglePause':s.autoPause=!s.autoPause;this.invalidate();break
      case 'wound':s.pauseOnWound=!s.pauseOnWound;this.invalidate();break
      case 'pace':s.pace=s.pace===1?.65:1;this.invalidate();break
      case 'difficulty':g.setDifficulty(arg as Difficulty);this.invalidate();break
      case 'refrain':g.resonate();break
      case 'toggleAI':s.partyAI=!s.partyAI;this.invalidate();break
      case 'formation':g.formation(arg as Formation);this.invalidate();break
      case 'counterseal':
        this.closePage();this.cancelSkill()
        if(g.holdGold(this.queue||this.shift))this.selectedHero()
        break
      case 'hold':{
        const held=g.selected().some(u=>u.orders[0]?.kind==='hold')
        this.closePage();g.clear(!held);this.message(held?'Hold released':'Holding position · 15% less damage');break
      }
      case 'clear':this.closePage();g.clear();this.message('Orders cleared');break
      case 'undo':this.closePage();g.undo();this.message('Last order removed');break
      case 'cancel':this.cancelSkill();break
      case 'skill':this.prepare(arg);break
      case 'prepare':
        this.closePage();this.prepare(arg)
        break
      case 'quickGuide':this.guide='Combat';this.page('guide');break
      case 'guide':this.guide=arg;this.invalidate();break
      case 'tea':this.closePage();g.tonic(arg);break
      case 'equip':
        this.feedback=g.equip(this.hero,s.story.equipped[this.hero]===arg?'':arg)?'Keepsake changed.':'Change keepsakes after the encounter.'
        this.invalidate();break
      case 'train':
        this.feedback=g.train(this.hero,arg)?'Mastery selected.':s.story.rank<3?'Unlocked at rank 3.':'Select a mastery between encounters.'
        this.invalidate();break
    }
  }
  private click(e:MouseEvent){
    if(!this.active)return
    if(performance.now()<this.suppressClick){e.preventDefault();this.suppressClick=0;return}
    const t=el(e.target),act=t?.closest('[data-act]')?.getAttribute('data-act')
    const duplicate=act&&act===this.floorLabel&&e.detail>0
    this.floorLabel=undefined
    if(duplicate){e.preventDefault();return}
    if(act){
      if(this.game.busy&&!t?.closest('.ao-modal'))return
      this.action(act)
    }else if(t===this.modal)this.closePage()
    else if(t?.closest('[data-chart]')){
      const chart=t.closest<SVGSVGElement>('[data-chart]')!
      const matrix=chart.getScreenCTM()
      if(matrix){
        const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse())
        this.closePage()
        this.game.move({x:p.x,z:p.y},this.shift||this.queue)
        this.hooks.follow?.()
      }
    }
    this.render(0)
    if(e.detail>0&&this.active&&!this.blocking)this.focus.fieldFocus()
  }
  private keyDown(e:KeyboardEvent){
    if(!this.active||e.ctrlKey||e.metaKey||e.altKey)return
    const g=this.game,s=g.state
    this.shift=e.shiftKey
    if(this.focus.cycle(e))return
    const control=el(e.target)?.closest('button,input,select,textarea,a[href]')
    if(control&&(['Space','Enter','Tab'].includes(e.code)||e.key.startsWith('Arrow')))return
    const key=e.code,number=Number(key.match(/^(?:Digit|Numpad)([1-9])$/)?.[1]??'0')
    if(e.repeat&&!keysToMove.includes(key))return
    if(s.dialogue){
      if(number){e.preventDefault();g.choose(number-1);this.invalidate();this.render(0)}
      else if((key==='Enter'||key==='Space')&&s.dialogue.options.length===1){
        e.preventDefault();g.choose(0);this.invalidate();this.render(0)
      }
      return
    }
    if(s.ending){
      if((key==='Escape'||key==='Space'||key==='Enter')&&!el(e.target)?.closest('button')){
        e.preventDefault()
        this.action(this.showEndingText?'replay':'epilogue')
        this.render(0)
      }
      return
    }
    if(g.busy)return
    if(key==='KeyV'&&(!this.panel||this.panel==='menu')){e.preventDefault();this.action('vista');return}
    if(key==='Escape'){
      e.preventDefault()
      if(this.panel)this.back()
      else if(this.activeSkill)this.cancelSkill()
      else if(control)this.focus.fieldFocus()
      else this.page('menu')
      this.render(0);return
    }
    if(this.panel){
      const panelkey:Record<string,Panel>={KeyM:'map',KeyJ:'journal',KeyI:'inventory',KeyP:'party',KeyL:'log'}
      if(panelkey[key]===this.panel){e.preventDefault();this.closePage();this.render(0)}
      return
    }
    if(keysToMove.includes(key)){
      e.preventDefault();this.keys.add(key)
      if(!s.paused){this.cancelSkill();this.hooks.follow?.();this.keyboard()}
      return
    }
    if(number&&number<4)this.chooseHero(PARTY[number-1],e.shiftKey)
    else if(number===4)this.action('all')
    else if(spellKeys.includes(key)){
      const spell=heroSkills(g.leader().kind)[spellKeys.indexOf(key)]
      if(spell)this.prepare(spell.id)
    }else switch(key){
      case 'Enter':this.action('panel:menu');break
      case 'KeyK':if(s.combat)this.action('panel:targets');break
      case 'KeyG':this.action('quickGuide');break
      case 'Space':this.action('pause');break
      case 'KeyM':this.action('panel:map');break
      case 'KeyJ':this.action('panel:journal');break
      case 'KeyI':this.action('panel:inventory');break
      case 'KeyL':this.action('panel:log');break
      case 'KeyP':this.action('panel:party');break
      case 'KeyT':this.action('tea');break
      case 'KeyB':this.action('refrain');break
      case 'KeyF':{
        const nearest=g.nearest()
        if(nearest)this.interact(nearest.id)
        break
      }
      case 'KeyC':this.action('follow');break
      case 'KeyH':this.action('hold');break
      case 'KeyY':
        if(this.activeSkill||!s.hazards.some(h=>h.counterseal))return
        this.action('counterseal');break
      case 'KeyX':this.cancelSkill();this.action('clear');break
      case 'KeyZ':this.action('undo');break
      case 'Tab':{
        const idx=PARTY.findIndex(k=>k===s.selected[0])
        this.chooseHero(PARTY[(idx+(e.shiftKey?2:1))%3]);break
      }
      default:return
    }
    e.preventDefault();this.render(0)
  }
  private keyUp(e:KeyboardEvent){
    if(!this.active)return
    this.shift=e.shiftKey;this.keys.delete(e.code)
    this.keyboard()
  }
  private keyboard(){
    const pressed=(a:string,b:string)=>Number(this.keys.has(a)||this.keys.has(b))
    const dx=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')
    const dz=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')
    const angle=this.hooks.facing()
    this.game.direction(dx*Math.cos(angle)+dz*Math.sin(angle),dz*Math.cos(angle)-dx*Math.sin(angle))
  }
  private local(e:PointerEvent){
    const r=this.mount.getBoundingClientRect()
    return {x:e.clientX-r.left,z:e.clientY-r.top}
  }
  private endPress(){
    if(this.longPress)window.clearTimeout(this.longPress.timer)
    this.longPress=undefined
    if(!this.tooltip.hidden){
      this.suppressClick=performance.now()+350
      this.tooltip.hidden=true
    }
  }
  private beginPointer(e:PointerEvent){
    this.floorLabel=undefined
    if(this.blocking)return
    const button=el(e.target)?.closest<HTMLButtonElement>('button[data-act]')
    // Browsers can retarget a touch on adjacent floor to the nearest
    // button, even when the pointer coordinate lies outside its box. Treat
    // the bare deck as ground and capture the click on the playfield.
    const onFloor=button?.classList.contains('ao-label')&&e.pointerType==='touch'&&
      !document.elementFromPoint(e.clientX,e.clientY)?.closest(worldControls)
    if(onFloor)this.floorLabel=button?.dataset.act
    if(!onFloor&&button&&e.pointerType==='touch'&&button.title){
      this.endPress()
      const timer=window.setTimeout(()=>{
        this.tooltip.textContent=button.title
        this.tooltip.hidden=false
      },450)
      this.longPress={timer,x:e.clientX,y:e.clientY}
      return
    }
    if(!onFloor&&el(e.target)?.closest(worldControls))return
    e.preventDefault()
    this.mount.setPointerCapture(e.pointerId)
    this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,
      time:performance.now(),button:e.button,moved:false})
    if(this.pointers.size>1)for(const p of this.pointers.values())p.moved=true
  }
  private movePointer(e:PointerEvent){
    if(this.longPress&&Math.hypot(e.clientX-this.longPress.x,e.clientY-this.longPress.y)>12)this.endPress()
    if(this.blocking)return
    const p=this.pointers.get(e.pointerId)
    if(p){
      const dx=e.clientX-p.x,dy=e.clientY-p.y
      if(Math.hypot(e.clientX-p.startX,e.clientY-p.startY)>6)p.moved=true
      if(p.moved){
        if(this.pointers.size===2){
          const q=[...this.pointers.values()].find(a=>a!==p)!
          const old=Math.hypot(q.x-p.x,q.y-p.y),next=Math.hypot(q.x-e.clientX,q.y-e.clientY)
          this.hooks.zoom((old-next)*3);this.hooks.pan(dx*.5,dy*.5)
        }else if(e.button===1||p.button>0||e.altKey)this.hooks.pan(dx,dy)
        else this.hooks.rotate(dx)
      }
      p.x=e.clientX;p.y=e.clientY
    }
    const a=el(e.target)?.closest<HTMLElement>('[data-act]')?.dataset.act??''
    this.hoverSkill=a.startsWith('skill:')&&e.pointerType==='mouse'?a.slice(6):''
    this.lastPointer=a?null:this.local(e)
    this.hoverId=a.startsWith('unit:')?a.slice(5):this.lastPointer&&!p&&e.pointerType==='mouse'?this.pick(this.lastPointer):''
    this.mount.classList.toggle('ao-point',!!this.hoverId)
    this.preview()
  }
  private endPointer(e:PointerEvent){
    this.endPress()
    const p=this.pointers.get(e.pointerId)
    if(!p)return
    this.pointers.delete(e.pointerId)
    if(this.blocking||p.moved)return
    const local=this.local(e)
    const id=skillById(this.activeSkill)?.aim==='ground'?'':this.pick(local)
    const inspect=p.button===2||performance.now()-p.time>520
    if(inspect&&this.activeSkill)this.cancelSkill()
    else if(inspect&&id&&this.game.unit(id))this.action('inspect:'+id)
    else if(id)this.interact(id)
    else {
      const at=this.hooks.unproject(local.x,local.z)
      if(at){
        if(this.activeSkill)this.apply(at)
        else if(this.game.move(at,this.queue||this.shift))this.hooks.follow?.()
      }
    }
    this.render(0)
  }
  private pick(p:Point){
    const g=this.game,s=g.state
    let id='',best=Infinity
    const consider=(k:string,point:Point,h:number,r:number)=>{
      const a=this.hooks.project(point,.1),b=this.hooks.project(point,h)
      if(!a||!b)return
      const dx=b.x-a.x,dz=b.z-a.z
      const f=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
      const d=Math.hypot(p.x-a.x-f*dx,p.z-a.z-f*dz)
      const radius=clamp((Math.hypot(dx,dz)/h)*r*1.22,14,88)
      const score=d/radius
      if(score<=1&&score<best){id=k;best=score}
    }
    const aim=skillById(this.activeSkill)?.aim
    for(const u of s.units){
      if(u.hp<=0&&!(aim==='ally'&&u.faction==='party'))continue
      if(aim==='foe'&&u.faction!=='foe'||aim==='ally'&&u.faction!=='party')continue
      consider(u.id,u,u.kind==='warden'?3.5:u.kind==='wisp'?1.6:1.82,u.r)
    }
    if(!s.combat&&!aim)for(const a of s.props)if(a.active)consider(a.id,a,a.kind==='bell'?4:a.kind==='gate'?2.5:1.2,Math.max(.4,a.r))
    return id
  }
  private synchronize(s:GameState,dt:number){
    if(this.lastScene!==s.sceneId){
      this.lastScene=s.sceneId;this.showEndingText=false
      this.lastLog=s.log.at(-1)?.id??0
      this.lastSound=0;this.queue=false;this.cancelSkill()
      this.game.overlay=false;this.panel='';this.backStack=[];this.hoverId='';this.toast='';this.toastTime=0
      if(this.game.sessionOnly)this.message('Storage unavailable · Saves last for this tab only.',4)
      this.release();this.selectedHero();this.invalidate()
      this.hooks.follow?.()
    }
    if(this.keys.size&&!this.blocking)this.keyboard()
    if(this.activeSkill&&(!this.game.unit(skillById(this.activeSkill)!.hero)?.hp||this.game.busy))this.cancelSkill()
    const track=s.ending?'ending':s.combat?s.area===2?'boss':'battle':['quay','walk','belfry','post'][s.area]
    if(track!==this.track){this.track=track;this.hooks.changeTrack(track)}
    for(const item of s.sound)if(item.id>this.lastSound){this.lastSound=item.id;this.hooks.play(item.text)}
    if(s.combat&&s.paused&&this.toast==='Journey saved')this.toast=''
    this.toastTime-=dt
    if(this.toastTime<=0)this.toast=''
    for(const item of s.log)if(item.id>this.lastLog){
      this.lastLog=item.id
      if(['danger','warn','victory','rank','zone','loot','banter'].includes(item.kind)||item.kind==='tactic'&&!s.paused)this.message(item.text,item.kind==='danger'?2.1:3)
    }
  }
  render(dt:number){
    if(!this.active)return
    const g=this.game,s=g.state
    this.synchronize(s,dt)
    const key=(s.ending||s.dialogue?.key||(s.defeat?'defeat':this.panel))||'none'
    const changed=this.modalKey!==key
    if(changed){
      this.focus.remember()
      const saveScroll=this.modal.querySelector('.ao-sheet')?.scrollTop??0
      const modal=renderPanel(this)
      this.modalKey=key
      this.modal.innerHTML=modal;this.modal.hidden=!modal
      this.modal.classList.toggle('ao-speaking',!!s.dialogue)
      this.modal.classList.toggle('ao-final',!!s.ending)
      this.modal.classList.toggle('ao-picture',!!s.ending&&!this.showEndingText)
      this.modal.classList.toggle('ao-visit',!!s.afterword&&!this.showEndingText)
      if(modal&&this.feedback){
        const sheet=this.modal.querySelector('.ao-sheet')
        if(sheet)sheet.scrollTop=saveScroll
      }
      if(modal)this.release()
    }
    this.scene.render()
    if(changed)this.focus.restore(key,!this.modal.hidden)
  }
}
