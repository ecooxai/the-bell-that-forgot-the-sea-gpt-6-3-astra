import {MAPS} from '../maps'
import {crest} from './bell'

/**
 * A one-frame handoff lets Chromium paint the destination before constructing
 * its geometry. The following reveal never consumes keyboard or pointer input.
 */
export class Arrival {
  private node=document.createElement('div')
  private area=-1
  pending=false
  constructor(stage:HTMLElement){
    this.node.id='arrival'
    this.node.hidden=true
    this.node.setAttribute('aria-hidden','true')
    this.node.innerHTML='<div><div class="seal">'+crest+'</div><strong></strong><span></span></div>'
    this.node.addEventListener('animationend',this.hide)
    window.addEventListener('pointerdown',this.hide,{capture:true})
    window.addEventListener('keydown',this.hide,{capture:true})
    stage.appendChild(this.node)
  }
  private hide=()=>{this.node.hidden=true}
  reset(){
    this.area=-1
    this.pending=false
    this.hide()
  }
  prepare(area:number,enabled:boolean){
    const changed=this.area!==-1&&this.area!==area
    this.area=area
    if(!enabled){
      this.hide()
      this.pending=false
      return false
    }
    if(!changed)return false
    const dest=MAPS[area]
    this.node.querySelector('strong')!.textContent=dest.name
    this.node.querySelector('span')!.textContent=dest.subtitle
    this.node.classList.remove('ready')
    this.node.hidden=false
    this.pending=true
    return true
  }
  reveal(){
    if(!this.pending)return
    this.pending=false
    this.node.classList.add('ready')
  }
}
