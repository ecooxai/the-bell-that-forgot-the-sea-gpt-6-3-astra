import {MathUtils,PerspectiveCamera, Fog} from 'three/webgpu'
import {MAPS} from '../maps'
import type {GameState} from '../types'
import './panorama.css'

/** Scenic orbit on a separate camera. No tactical selection, position,
 * queue, paused state or player camera input is rewritten while here. */
export class Panorama{
  readonly camera=new PerspectiveCamera()
  private layer=document.createElement('section')
  private exit:HTMLButtonElement
  private yaw=0
  private tilt=0
  private elapsed=0
  private idle=0
  private ratio=1
  private moving=false
  private zoom=1
  private introduction=false
  private until=0
  private pointer?:{id:number;x:number;y:number;moved:boolean}
  constructor(private stage:HTMLElement,private leave:()=>void){
    const node=this.layer
    node.id='panorama';node.hidden=true
    node.setAttribute('role','dialog')
    node.setAttribute('aria-label','Island view')
    node.innerHTML='<button type="button">← Return</button><div><strong></strong><span>Drag to orbit · Tap to return</span></div>'
    this.exit=node.querySelector('button')!
    this.exit.addEventListener('click',()=>this.leave())
    node.addEventListener('pointerdown',e=>{
      if(e.target!==node||e.button!==0)return
      if(this.pointer){this.pointer.moved=true;return}
      node.setPointerCapture(e.pointerId)
      this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
      this.idle=0
    })
    node.addEventListener('pointermove',e=>{
      const p=this.pointer
      if(!p||p.id!==e.pointerId)return
      const dx=e.clientX-p.x,dy=e.clientY-p.y
      if(!p.moved&&Math.hypot(dx,dy)<6)return
      p.moved=true;p.x=e.clientX;p.y=e.clientY
      this.turn(dx*4.2/node.clientWidth,dy*1.2/node.clientHeight)
    })
    node.addEventListener('pointerup',e=>{
      if(this.pointer?.id!==e.pointerId)return
      const tap=!this.pointer.moved
      this.pointer=undefined
      if(tap)this.leave()
    })
    node.addEventListener('pointercancel',()=>this.pointer=undefined)
    node.addEventListener('wheel',e=>{
      e.preventDefault()
      this.zoom=MathUtils.clamp(this.zoom*Math.exp(e.deltaY*.001),.68,1.25)
      this.turn(0,0)
    },{passive:false})
    window.addEventListener('keydown',e=>{
      if(node.hidden||e.ctrlKey||e.metaKey||e.altKey)return
      if(this.introduction||['Escape','KeyV'].includes(e.code)){
        e.preventDefault();e.stopImmediatePropagation()
        if(!e.repeat)this.leave()
      }else if(e.key.startsWith('Arrow')){
        e.preventDefault()
        this.turn(e.key==='ArrowRight'?.13:e.key==='ArrowLeft'?-.13:0,e.key==='ArrowUp'?.073:e.key==='ArrowDown'?-.073:0)
      }else if(e.key==='Tab'){
        e.preventDefault()
        this.exit.focus()
      }
    },{capture:true})
    stage.appendChild(node)
  }
  private turn(x:number,y:number){
    this.moving=false
    this.yaw-=x
    this.tilt=MathUtils.clamp(this.tilt+y,.244,1.02)
    this.layer.classList.add('quiet')
  }
  resize(source:PerspectiveCamera){
    this.camera.copy(source)
    this.camera.userData.islandView=true
    this.camera.fov=48
    this.camera.updateProjectionMatrix()
    this.ratio=this.stage.clientWidth/Math.max(1,this.stage.clientHeight)
  }
  finished(){return this.introduction&&this.until>0&&performance.now()>=this.until&&!this.pointer}
  open(source:PerspectiveCamera,state:GameState,motion:boolean,introduction=false){
    this.introduction=introduction
    this.until=0
    this.exit.textContent=introduction?'Skip view  →':'← Return'
    this.layer.querySelector('span')!.textContent=introduction?MAPS[state.area].subtitle:'Drag to orbit · Tap to return'
    this.layer.hidden=false
    this.layer.classList.remove('quiet')
    this.layer.querySelector('strong')!.textContent=MAPS[state.area].name
    this.pointer=undefined
    this.resize(source)
    this.elapsed=0;this.idle=0;this.zoom=1
    this.yaw=[.51,-.61,.34,-.39][state.area]??.4
    this.tilt=state.area===3?.54:.36
    this.moving=motion
    this.exit.focus({preventScroll:true})
  }
  close(){
    this.layer.hidden=true
    this.pointer=undefined
  }
  depth(fog:unknown){
    if(!(fog instanceof Fog))return
    // Keep the middle of the board readable from an offshore viewpoint.
    // The normal game resets its own fog distances on the next world update.
    const range=this.camera.position.length()
    fog.near=Math.max(fog.near,range-7)
    fog.far=Math.max(fog.far,range+66)
  }
  view(state:GameState,dt:number){
    if(this.introduction&&!this.until)this.until=performance.now()+1600
    if(this.moving&&!this.pointer)this.yaw+=dt*(this.introduction?.104:.053)
    this.idle+=dt
    if(this.idle>4.25)this.layer.classList.add('quiet')
    if(!state.reducedMotion)this.elapsed+=dt
    const range=(state.area===3?39:state.area===0?49:46)*this.zoom*MathUtils.clamp(.94/this.ratio,.88,1.44)
    const arm=range*Math.cos(this.tilt)
    const camera=this.camera
    // Do not let the orbit pass through a distant tower or flying skiff.
    const near=Math.max(.08,range-(state.area===0?32:25))
    if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
    camera.position.set(Math.sin(this.yaw)*arm,range*Math.sin(this.tilt),Math.cos(this.yaw)*arm)
    camera.lookAt(0,state.area===3?1.6:1.2,0)
    camera.updateMatrixWorld(true)
    return {...state,time:state.time+this.elapsed,selected:[],preview:undefined}
  }
}
