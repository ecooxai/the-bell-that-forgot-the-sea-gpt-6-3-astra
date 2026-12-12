import {ITERATION} from './iteration'
import {Panorama} from './shell/panorama'
import {Arrival} from './shell/arrival'
import {Scene} from 'three/webgpu'
import {Game} from './game'
import {Hud} from './hud'
import {World} from './world'
import {createRenderer} from './renderer'
import type {Backend} from './renderer'
import {Rig} from './shell/rig'
import {Sound} from './shell/sound'
import {crest} from './shell/bell'
import {readPreferences, savePreferences, dimensions, sizes} from './shell/preferences'
import type {Preferences} from './shell/preferences'
import './shell/style.css'

const element = <T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const stage=element('stage'), shell=element('shell'), mount=element('hud')
const params=new URLSearchParams(location.search)
const icon=document.querySelector<HTMLLinkElement>('link[rel=icon]')
if(icon)icon.href='data:image/svg+xml,'+encodeURIComponent(crest.replaceAll('currentColor','#268b96'))
const debug=import.meta.env.DEV && params.get('debug')==='1'
const rig=new Rig()
const arrival=new Arrival(stage)
const discovered=new Set<number>()
let lastRegionState:object|null=null
const panorama=new Panorama(stage,leavePanorama)
const game=new Game()
const demo=new Game()
// Stage the initial tableau separately. Returning to the menu never mutates a save.
demo.state.selected=[]
demo.state.units=demo.state.units.filter(u=>u.faction==='party')
for(const u of demo.state.units){
  if(u.kind==='nagi')Object.assign(u,{x:.095,z:11.23,yaw:.18})
  if(u.kind==='ren')Object.assign(u,{x:-1.16,z:10.17,yaw:.37})
  if(u.kind==='mio')Object.assign(u,{x:1.24,z:10.2,yaw:-.19})
}
const sound=new Sound()
const scene=new Scene()
let world=new World(scene)
let renderer:Awaited<ReturnType<typeof createRenderer>>['renderer']|null=null
let canvas=element<HTMLCanvasElement>('view')
let prefs=readPreferences()
let lastAudible=[prefs.music||48,prefs.sfx||60]
if(debug){
  const backend=params.get('backend')
  if(backend==='webgl'||backend==='webgpu') prefs.backend=backend
  if(params.get('aa')==='off')prefs.antialias=false
}

type Mode='loading'|'error'|'settings'|'title'|'confirm'|'play'|'panorama'
let mode:Mode='loading'
let inGame=false
let ready=false
let hasSession=false
let last=0
let generation=0
const hud=new Hud(mount,game,{
  project:rig.project,unproject:rig.unproject,zoom:rig.zoom,rotate:rig.rotate,pan:rig.pan,follow:rig.follow,
  facing:rig.facing,resetCamera:rig.resetCamera,
  openSettings,openTitle,viewIsland,changeTrack:sound.changeTrack,play:sound.play
})
hud.setActive(false)

const screen = {
  game, demo, hud, rig, sound, scene, camera:rig.camera, render, frame, manual:false,
  get world(){return world},get renderer(){return renderer},get mode(){return mode},
  get backend(){return prefs.backend},get ready(){return ready},
  play:()=>begin('new')
}
if(debug) Object.assign(window,{aoi:screen})
if(import.meta.env.DEV||params.get('preview')==='1'){
  const badge=document.createElement('aside')
  badge.id='iteration'
  badge.textContent=ITERATION
  stage.appendChild(badge)
}
function resize(){
  let [w,h]=dimensions(prefs)
  if(debug){
    const x=Number(params.get('width')),y=Number(params.get('height'))
    if(x>=240&&x<=4096&&y>=240&&y<=4096){w=x;h=y}
  }
  const mul=innerWidth<900?.5:1
  const sw=w*mul,sh=h*mul,cw=Math.min(sw,innerWidth),ch=Math.min(sh,innerHeight)
  stage.style.width=cw+'px';stage.style.height=ch+'px'
  canvas.style.width=sw+'px';canvas.style.height=sh+'px'
  if(renderer&&(canvas.width!==w||canvas.height!==h))renderer.setSize(w,h,false)
  rig.resize(sw,sh,cw,ch)
  if(mode==='panorama')panorama.resize(rig.camera)
  stage.classList.toggle('wide',cw/ch>1.16&&cw>=620)
  stage.classList.toggle('short',ch<520)
}
resize()
window.addEventListener('resize',resize)

function show(next:Mode,html=''){
  if(mode==='panorama')panorama.close()
  mode=next
  if(next!=='play')arrival.reset()
  stage.dataset.mode=mode
  shell.hidden=next==='play'||next==='panorama'
  shell.innerHTML=html
  hud.setActive(next==='play')
  if(!shell.hidden){
    shell.scrollTop=0
    shell.querySelector<HTMLButtonElement>('[data-focus]')?.focus({preventScroll:true})
  }
}
function action(id:string,fn:()=>void,quiet=false){
  element(id).addEventListener('click',()=>{
    sound.start()
    if(!quiet)sound.play('tap')
    fn()
  })
}
function loading(){
  show('loading','<div class="entry"><div class="seal">'+crest+'</div><p class="eyebrow">Across the sky of Aoi</p><span class="progress"></span></div>')
}
function failure(backend:Backend,detail:string){
  ready=false
  const gpu=backend==='webgpu'
  const copy=gpu?'Try the WebGL 2 renderer to continue on this device.':'Check hardware acceleration or try a different renderer.'
  show('error',`<section class="sheet"><div class="seal">${crest}</div>
    <p class="eyebrow">Graphics</p><h2>${gpu?'WebGPU':'WebGL 2'} unavailable</h2>
    <p>${copy}</p><details><summary>Technical details</summary><small id="technical"></small></details>
    <div class="actions">
      <button id="switch" class="primary" data-focus>Use ${gpu?'WebGL 2':'WebGPU'}</button>
      <button id="retry">Retry</button><button id="options">Settings</button>
    </div><a class="mediaLink" href="./showcase.html">Watch the films without a 3D renderer →</a></section>`)
  element('technical').textContent=detail.slice(0,200)
  action('switch',()=>void initialize({...prefs,backend:gpu?'webgl':'webgpu'}))
  action('retry',()=>void initialize(prefs))
  action('options',openSettings)
}
async function initialize(next:Preferences){
  const attempt=++generation
  ready=false
  loading()
  prefs=next
  stage.classList.toggle('reduced',!prefs.motion)
  sound.volume(prefs.music,prefs.sfx)
  if(renderer){
    renderer.onDeviceLost=()=>{}
    world.dispose()
    renderer.dispose()
    world=new World(scene)
    renderer=null
  }
  const nextCanvas=canvas.cloneNode(false) as HTMLCanvasElement
  canvas.replaceWith(nextCanvas);canvas=nextCanvas
  resize()
  const timeout=window.setTimeout(()=>{
    if(generation!==attempt)return
    generation++
    failure(next.backend,'The graphics device took too long to respond.')
  },18000)
  try{
    const result=await createRenderer(canvas,prefs.backend,prefs.antialias)
    if(attempt!==generation){result.renderer.dispose();return}
    renderer=result.renderer
    renderer.onDeviceLost=()=>{
      if(attempt===generation)failure(prefs.backend,'The graphics device disconnected. Retry to restore this session.')
    }
    resize()
    rig.update(inGame?game.state:demo.state,0,!inGame,!prefs.motion)
    render(0)
    if(attempt!==generation)return
    ready=true
    if(!debug)savePreferences(prefs)
    if(debug && params.has('play') && !hasSession)begin('new')
    else if(inGame)show('play')
    else openTitle()
    last=performance.now()
  }catch(error) {
    if(attempt===generation)failure(next.backend,error instanceof Error?error.message:String(error))
  }finally{clearTimeout(timeout)}
}
function openTitle(){
  inGame=false
  sound.changeTrack('quay')
  const resume=hasSession||game.canContinue()
  show('title',`<div class="front">
    <div class="logo"><div class="seal">${crest}</div>
      <h1>The Bell <em>That Forgot the Sea</em></h1>
      <span class="tide" aria-hidden="true">◆</span>
    </div>
    <nav class="titleActions" aria-label="Main menu">
      <button id="play" class="primary" data-focus>${resume?(hasSession?'Resume':'Continue'):'Begin voyage'} <span aria-hidden="true">→</span></button>
      <div class="secondary">${resume?'<button id="fresh">New voyage</button>':''}<button id="options">Settings</button>
      <a id="cast" href="./gallery.html" ${hasSession?'target="_blank" rel="noopener" aria-label="Character gallery, opens in a new tab"':'aria-label="Character gallery"'}>Gallery</a>
      <button id="mute">${prefs.music||prefs.sfx?'Sound on':'Sound off'}</button></div>
    </nav></div>`)
  action('play',()=>begin(hasSession?'resume':resume?'continue':'new'))
  if(resume)action('fresh',()=>{
    show('confirm',`<section class="sheet"><p class="eyebrow">New voyage</p><h2>Return to Kite Quay?</h2>
      <p>Starting again will replace your previous adventure when the next save is made.</p>
      <div class="actions"><button id="keep" data-focus>Go back</button><button id="replace" class="primary">Start again</button></div></section>`)
    action('keep',openTitle);action('replace',()=>begin('new'))
  })
  action('options',openSettings)
  action('mute',()=>{
    const on=prefs.music||prefs.sfx
    if(on)lastAudible=[prefs.music,prefs.sfx]
    prefs={...prefs,music:on?0:lastAudible[0],sfx:on?0:lastAudible[1]}
    sound.volume(prefs.music,prefs.sfx)
    sound.play('tap')
    if(!debug)savePreferences(prefs)
    element('mute').textContent=on?'Sound off':'Sound on'
  },true)
}
function begin(which:'new'|'resume'|'continue'){
  if(!ready)return
  if(which==='new'){discovered.clear();game.newGame()}
  if(which==='continue'&&!game.continueGame()){
    show('confirm','<section class="sheet"><h2>Save unavailable</h2><p>The saved voyage could not be opened in this browser.</p><button id="keep" data-focus>Return to menu</button></section>')
    action('keep',openTitle);return
  }
  hasSession=true;inGame=true
  discovered.add(game.state.area);lastRegionState=game.state
  show('play')
  rig.update(game.state,0,false,!prefs.motion)
  hud.render(0)
}
function viewIsland(){
  if(mode!=='play'||game.busy)return
  show('panorama')
  panorama.open(rig.camera,game.state,prefs.motion)
  sound.play('page')
}
function leavePanorama(){
  if(mode!=='panorama')return
  show('play')
  render(0)
  last=performance.now()
  sound.play('tap')
}
function closeSettings(){
  sound.volume(prefs.music,prefs.sfx)
  if(!ready)failure(prefs.backend,'No graphics device is active.')
  else if(inGame)show('play')
  else{
    openTitle()
    element('options').focus({preventScroll:true})
  }
}
function openSettings(){
  const draft={...prefs}
  const option=(value:string,label:string,chosen:boolean)=>'<option value="'+value+'" '+(chosen?'selected':'')+'>'+label+'</option>'
  const slider=(key:'music'|'sfx',name:string)=>`<label>${name}
    <input id="${key}" type="range" min="0" max="100" value="${draft[key]}"></label>`
  show('settings',`<section class="sheet" role="dialog" aria-modal="true" aria-label="Settings">
    <p class="eyebrow">Voyage settings</p><h2>Display & sound</h2>
    <label>Renderer <select id="backend" data-focus>${option('webgpu','WebGPU',draft.backend==='webgpu')}${option('webgl','WebGL 2',draft.backend==='webgl')}</select></label>
    <label>Resolution <select id="size">${sizes.map(({title},i)=>option(String(i),title,draft.size===i)).join('')}</select></label>
    <label>Orientation <select id="orientation">${option('portrait','Portrait',!draft.landscape)}${option('landscape','Landscape',draft.landscape)}</select></label>
    <small id="pixels"></small>
    <label for="antialias">Anti-aliasing <input type="checkbox" id="antialias" ${draft.antialias?'checked':''}></label>
    ${slider('music','Music')}${slider('sfx','Effects')}
    <label for="motion">Camera motion <input type="checkbox" id="motion" ${draft.motion?'checked':''}></label>
    <label for="introductions">Island introductions <input type="checkbox" id="introductions" ${draft.introductions?'checked':''}></label>
    <label for="closeups">Dialogue close-ups <input type="checkbox" id="closeups" ${draft.closeups?'checked':''}></label>
    <a class="mediaLink" href="./showcase.html" target="_blank" rel="noopener" aria-label="Films and downloads, opens in a new tab">Films &amp; downloads ↗</a>
    <div class="actions"><button id="back">Cancel</button><button id="apply" data-focus class="primary">Apply</button></div>
  </section>`)
  const value=(id:string)=>element<HTMLInputElement>(id).value
  function update(){
    draft.backend=value('backend') as Backend
    draft.size=Number(value('size'))
    draft.landscape=value('orientation')==='landscape'
    draft.music=Number(value('music'));draft.sfx=Number(value('sfx'))
    draft.motion=element<HTMLInputElement>('motion').checked
    const intro=element<HTMLInputElement>('introductions')
    intro.disabled=!draft.motion
    draft.introductions=intro.checked
    draft.antialias=element<HTMLInputElement>('antialias').checked
    draft.closeups=element<HTMLInputElement>('closeups').checked
    const [w,h]=dimensions(draft)
    element('pixels').textContent=w+' × '+h+' pixels'+(innerWidth<900?' · Shown at half size':' · Shown at native size')+(draft.size===5?' · High GPU load':'')
    sound.volume(draft.music,draft.sfx)
  }
  shell.querySelector('.sheet')?.addEventListener('input',update)
  element('sfx').addEventListener('change',()=>sound.play('page'))
  update()
  action('back',closeSettings)
  action('apply',()=>{
    update()
    if(!ready||prefs.backend!==draft.backend||prefs.antialias!==draft.antialias)void initialize(draft)
    else{
      prefs=draft
      stage.classList.toggle('reduced',!prefs.motion)
      if(!debug)savePreferences(draft)
      resize()
      closeSettings()
    }
  })
}
window.addEventListener('pointerdown',()=>stage.classList.remove('keyboard'),{capture:true})
window.addEventListener('keydown',event=>{
  if(event.key==='Tab'||event.key==='Enter'||event.key==='Escape'||event.key.toLowerCase()==='k')stage.classList.add('keyboard')
  if(event.key==='Tab'&&(mode==='settings'||mode==='confirm')){
    const actions=Array.from(shell.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled),input:not(:disabled),a[href]'))
    const current=actions.indexOf(document.activeElement as HTMLElement)
    if(actions.length){
      event.preventDefault()
      const step=event.shiftKey?-1:1
      const target=actions[(current+step+actions.length)%actions.length]
      target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})
    }
    return
  }
  if(event.defaultPrevented||event.repeat ||event.key!=='Escape')return
  if(mode==='settings')closeSettings()
  else if(mode==='confirm')openTitle()
})
window.addEventListener('pointerdown',()=>sound.start(),{once:true})
window.addEventListener('keydown',()=>sound.start(),{once:true})
document.addEventListener('visibilitychange',()=>{
  last=performance.now()
  sound.suspend(document.hidden)
})

/** A manual render updates meshes and uniforms but never moves the camera. */
function render(dt:number){
  if(!renderer)return
  const state=inGame?game.state:demo.state
  world.update(state,dt,rig.camera)
  renderer.render(scene,rig.camera)
}
let lastDialogue:object|null=null
let lastSize=''
function frame(dt:number){
  if(!ready)return
  if(mode==='panorama'){
    if(panorama.finished()){leavePanorama();return}
    const view=panorama.view(game.state,dt)
    world.update(view,dt,panorama.camera)
    panorama.depth(scene.fog)
    renderer?.render(scene,panorama.camera)
    return
  }
  if(mode==='play'){
    if(!arrival.pending)game.advance(dt)
    const s=game.state
    const first=!discovered.has(s.area)&&s===lastRegionState
    discovered.add(s.area)
    lastRegionState=s
    const free=prefs.motion&&!screen.manual&&!s.ending&&!s.dialogue&&!s.combat&&!s.paused
    if(first&&free&&prefs.introductions){
      // Establish the destination once per voyage. Use the ordinary travel
      // camera immediately on resume, including after a skip or resize.
      rig.update(s,0,false,!prefs.motion)
      show('panorama')
      panorama.open(rig.camera,s,true,true)
      return
    }
    if(arrival.prepare(s.area,free))return
  }
  if(!inGame&&prefs.motion){
    demo.state.time+=dt
    for(const u of demo.state.units)u.animTime+=dt
  }
  const dialogue=mode==='play'?game.state.dialogue:null
  // Measure new text before choosing a shot, including the first frame.
  // During ordinary play update projected labels after the camera moves.
  if(dialogue){
    hud.render(dt)
    if(lastDialogue!==dialogue||lastSize!==innerWidth+'x'+innerHeight){
      const sheet=mount.querySelector<HTMLElement>('.ao-dialogue')
      if(sheet){
        const area=mount.getBoundingClientRect()
        rig.conversation.room=(sheet.getBoundingClientRect().top-area.top)/Math.max(1,area.height)
        lastSize=innerWidth+'x'+innerHeight
        lastDialogue=dialogue
      }
    }
  }else lastDialogue=null
  rig.conversation.enabled=prefs.closeups
  rig.update(inGame?game.state:demo.state,dt,!inGame,!prefs.motion)
  render(dt)
  if(mode==='play'){
    if(!dialogue)hud.render(dt)
    sound.finale(game.state.ending,game.state.endingTime,game.state.afterword)
    arrival.reveal()
  }
}
function animate(t:number){
  requestAnimationFrame(animate)
  if(document.hidden||screen.manual||!ready||mode==='settings'||mode==='confirm'){last=t;return}
  if(mode==='title'&&t-last<32)return
  const dt=Math.min(Math.max((t-last)/1000,0),.1)
  last=t
  try{frame(dt)}catch(error){
    console.error(error)
    failure(prefs.backend,error instanceof Error?error.message:String(error))
  }
}
void initialize(prefs)
requestAnimationFrame(animate)
