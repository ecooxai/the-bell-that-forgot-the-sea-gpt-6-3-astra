import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createRenderer, type Backend} from './renderer'
import {readPreferences,dimensions} from './shell/preferences'
import {ITERATION} from './iteration'

const cast=[
  {file:'Nagi',name:'Nagi',role:'Wind courier',swatch:'#117572',
    bio:'A courier with a letter addressed to herself. Her red scarf carries the colours of the harbour post.'},
  {file:'Ren',name:'Ren',role:'Oathguard',swatch:'#35436b',
    bio:'Ren once guarded the bell. His round shield still bears its winged crest, even as he raises his hammer against it.'},
  {file:'Mio',name:'Mio',role:'Echo speaker',swatch:'#8a3555',
    bio:'Mio hears voices in the spaces between tolls. A single red bead hangs at the heart of her tuning staff.'},
  {file:'Keeper',name:'The Keeper',role:'Hollow Belfry',swatch:'#873330',
    bio:'A suit of sacred armour with no one inside. Every paper slip circling its crown holds a name the town has lost.'}
]
const link=(asset:string,showcase=false)=>'./media/models/Aoi-'+asset+'-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS'+(showcase?'-Showcase':'')+'.glb?rev=i08'
const $=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
if(import.meta.env.DEV||new URLSearchParams(location.search).get('preview')==='1'){
  const badge=document.createElement('aside')
  badge.id='iteration';badge.textContent=ITERATION
  document.body.appendChild(badge)
}
const prefs=readPreferences()
const [width,height]=dimensions(prefs)
const surface=$('sky'),status=$('status'),scrub=$<HTMLInputElement>('scrub'),speed=$<HTMLSelectElement>('speed')
let canvas=$<HTMLCanvasElement>('model')
let renderer:T.WebGPURenderer|undefined
let actor:T.Group|undefined,mixer:T.AnimationMixer|undefined
let actions:T.AnimationAction[]=[]
let requestId=0,current=0,active=0,playing=prefs.motion,spinning=false
let yaw=-.18,pitch=.129,zoom=1,position=0,dirty=true,atEnd=false
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,75)
scene.background=new T.Color('#add8e6')
const loader=new GLTFLoader()
const clamp=T.MathUtils.clamp
const buttons:HTMLButtonElement[]=[]
const clipButtons:HTMLButtonElement[]=[]
const role=$('role'),heading=$('name'),bio=$('bio')
const statusText=(message:string,button?:string,click?:()=>void)=>{
  status.hidden=false
  const text=document.createElement('span')
  text.textContent=message
  status.replaceChildren(text)
  if(button&&click){
    const retry=document.createElement('button')
    retry.textContent=button;retry.onclick=click
    status.append(retry)
  }
}
const press=(node:HTMLElement,toggled:boolean)=>node.setAttribute('aria-pressed',String(toggled))

// A painted, translucent grounding ellipse. The model remains the actual
// downloaded GLB, including its rig and portable cel lighting.
const shadow=(()=>{
  const image=document.createElement('canvas')
  image.width=image.height=128
  const g=image.getContext('2d')!,r=g.createRadialGradient(64,64,0,64,64,64)
  r.addColorStop(0,'#205383ba');r.addColorStop(.55,'#25577b65');r.addColorStop(1,'#25577b00')
  g.fillStyle=r;g.fillRect(0,0,128,128)
  const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  mesh.rotation.x=-Math.PI/2
  scene.add(mesh)
  return mesh
})()

function resize(){
  const factor=innerWidth<900?.5:1
  canvas.style.width=width*factor+'px'
  canvas.style.height=height*factor+'px'
  dirty=true
}
new ResizeObserver(resize).observe(surface)
addEventListener('resize',resize)

function frame(){
  const cw=canvas.clientWidth,ch=canvas.clientHeight
  if(!cw||!ch)return
  const sw=surface.clientWidth,sh=surface.clientHeight,compact=innerWidth<=800
  // The canvas keeps the player's physical resolution and CSS scale.
  // Compose the camera inside the visible window around the fixed controls.
  const top=Math.max(0,(compact?36:52)-Math.max(0,(sh-ch)*.5))
  const bottom=Math.max(0,(compact?67:104)-Math.max(0,(sh-ch)*.5))
  const viewW=Math.min(cw,sw),viewH=Math.min(ch,sh)-top-bottom
  const keeper=current===3,fall=active===5
  const progress=fall?(keeper?T.MathUtils.smoothstep(position,.803,1.316):T.MathUtils.smoothstep(position,.12,.694)):0
  const poseWidth=keeper?3.981-1.265*progress:active===2||active===3?3.55:2.842
  const poseHeight=keeper?4.726-2.697*progress:active===3?3.227:active===2?2.723:2.476
  const span=Math.max(cw*poseWidth/viewW,cw*poseHeight/Math.max(130,viewH))/zoom
  const w=span,h=span*ch/cw
  const elevation=pitch+[.523,.164,.239,.376][current]*progress
  const target=(keeper?1.983:current===1?1.083:1.008)+Math.max(0,1-1/zoom)*(keeper?1.03:.711)
  const offset=progress*[-.888,.096,.191,.063][current]
  const y=T.MathUtils.lerp(target,[.333,.765,.571,.306][current],progress)-(bottom-top)*.5*h/ch
  const x=(current===0?-.119*Math.cos(yaw):0)+offset*Math.sin(yaw)
  const z=offset*Math.cos(yaw)
  camera.left=-w*.5;camera.right=w*.5;camera.top=h*.5;camera.bottom=-h*.5
  camera.position.set(x,y+16*Math.sin(elevation),z+16*Math.cos(elevation))
  camera.lookAt(x,y,z);camera.updateProjectionMatrix()
  if(actor)actor.rotation.y=yaw
  const r=keeper?3.31-1.876*progress:1.636
  shadow.scale.set(r,r*(.747+(current===0?.828:.14)*progress),1)
  shadow.position.set(offset*Math.sin(yaw),-.014,z)
  shadow.rotation.z=yaw
  shadow.visible=!!actor
}
function unmount(model:T.Group){
  model.removeFromParent()
  model.traverse(obj=>{
    const m=obj as T.SkinnedMesh
    if(!m.isMesh)return
    m.geometry?.dispose()
    m.skeleton?.dispose()
    for(const mat of Array.isArray(m.material)?m.material:[m.material]){
      if(mat instanceof T.MeshBasicMaterial)mat.map?.dispose()
      mat.dispose()
    }
  })
}
function setPlay(value:boolean){
  if(atEnd&&value){position=0;atEnd=false}
  playing=value;dirty=true
  $('replay').hidden=!atEnd
  if(atEnd)$('replay').textContent=current===3&&active===5?'Seal released · Replay':'Replay '+actions[active].getClip().name
  $('play').setAttribute('aria-label',playing?'Pause motion':atEnd?'Replay motion':'Play motion')
  $('playMark').toggleAttribute('hidden',value);$('pauseMark').toggleAttribute('hidden',!value)
}
function turn(value:boolean){
  spinning=value;press($('rotate'),value);dirty=true
}
function reset(){
  zoom=1;yaw=-.18;pitch=.129;turn(false)
}
function duration(){return actions[active]?.getClip().duration??1}
function seek(seconds:number){
  position=clamp(seconds,0,duration())
  atEnd=active>1&&position>=duration();dirty=true
}
function selectClip(index:number){
  if(!mixer||!actions[index])return
  active=index
  clipButtons.forEach((b,j)=>press(b,j===index))
  mixer.stopAllAction()
  actions[index].reset().play()
  seek(0);setPlay(playing||prefs.motion)
  scrub.max=String(duration())
  if(index===5)turn(false)
}
async function load(index:number){
  const id=++requestId
  current=index
  const hero=cast[index]
  document.title=hero.name+' · Cast gallery · The Bell That Forgot the Sea'
  role.textContent=hero.role;role.style.color=hero.swatch
  heading.textContent=hero.name;bio.textContent=hero.bio
  buttons.forEach((b,j)=>press(b,j===index))
  const url=link(hero.file)
  $<HTMLAnchorElement>('original').href=url
  $<HTMLAnchorElement>('showcase').href=link(hero.file,true)
  $('weight').textContent=''
  if(!renderer)return
  $('replay').hidden=true
  statusText('Loading '+hero.name+'…')
  if(actor){mixer?.stopAllAction();unmount(actor);actor=undefined;mixer=undefined;actions=[]}
  $('clips').replaceChildren();clipButtons.length=0
  try {
    const response=await fetch(url)
    if(!response.ok)throw new Error('Model file unavailable')
    const bytes=await response.arrayBuffer()
    if(id!==requestId)return
    const data=await loader.parseAsync(bytes,'')
    if(id!==requestId){unmount(data.scene);return}
    $('weight').textContent=(bytes.byteLength/1e6).toFixed(2)+' MB'
    actor=data.scene;scene.add(actor)
    actor.traverse(obj=>{if((obj as T.Mesh).isMesh)obj.frustumCulled=false})
    mixer=new T.AnimationMixer(actor)
    actions=data.animations.map((clip,j)=>{
      const b=document.createElement('button')
      b.textContent=clip.name
      b.onclick=()=>selectClip(j)
      clipButtons.push(b);$('clips').append(b)
      return mixer!.clipAction(clip)
    })
    reset();selectClip(0);status.hidden=true
  }catch(error){
    if(id===requestId){
      console.error(error)
      statusText('The model could not load. Check the connection and try again.','Retry',()=>load(index))
    }
  }
}

function indexForHash(){
  return Math.max(0,cast.findIndex(c=>c.file.toLowerCase()===location.hash.slice(1).toLowerCase()))
}
cast.forEach((hero,index)=>{
  const b=document.createElement('button')
  b.textContent=hero.file
  b.style.setProperty('--swatch',hero.swatch)
  b.onclick=()=>{
    if(current===index&&actor){reset();return}
    history.replaceState(null,'','#'+hero.file.toLowerCase())
    void load(index)
  }
  buttons.push(b);$('characters').append(b)
})
addEventListener('hashchange',()=>load(indexForHash()))
$('play').onclick=()=>setPlay(!playing)
$('replay').onclick=()=>{setPlay(true);$('play').focus({preventScroll:true})}
$('rotate').onclick=()=>turn(!spinning)
$('reset').onclick=reset
$('smaller').onclick=()=>{zoom=clamp(zoom/1.21,.63,2.96);dirty=true}
$('larger').onclick=()=>{zoom=clamp(zoom*1.21,.63,2.96);dirty=true}
scrub.oninput=()=>{seek(+scrub.value);setPlay(false)}

const pointers=new Map<number,{x:number,y:number}>()
const pinch=()=>{
  const [a,b]=[...pointers.values()]
  return b?Math.max(6,Math.hypot(a.x-b.x,a.y-b.y)):0
}
surface.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return
  surface.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  turn(false)
})
surface.addEventListener('pointermove',e=>{
  const point=pointers.get(e.pointerId)
  if(!point)return
  const d=pinch(),dx=e.clientX-point.x,dy=e.clientY-point.y
  point.x=e.clientX;point.y=e.clientY
  if(d)zoom=clamp(zoom*pinch()/d,.63,2.96)
  else{
    yaw+=dx*.012
    pitch=clamp(pitch+dy*.008,-.411,1.134)
  }
  dirty=true
})
for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,e=>pointers.delete((e as PointerEvent).pointerId))
surface.addEventListener('wheel',e=>{
  e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.00137),.63,2.96);dirty=true
},{passive:false})
surface.addEventListener('keydown',e=>{
  switch(e.key){
    case 'ArrowLeft':yaw-=Math.PI/12;break
    case 'ArrowRight':yaw+=Math.PI/12;break
    case 'ArrowUp':pitch=clamp(pitch+.152,-.411,1.134);break
    case 'ArrowDown':pitch=clamp(pitch-.152,-.411,1.134);break
    case ' ':setPlay(!playing);break
    case '+':case '=':$('larger').click();break
    case '-':$('smaller').click();break
    case 'Home':reset();break
    default:return
  }
  turn(false);e.preventDefault()
})
let previous=0
function draw(now:number){
  const dt=Math.min(.05,Math.max(0,(now-previous)*.001))
  previous=now
  if(renderer&&actor&&mixer&&!document.hidden&&(dirty||spinning||playing)){
    if(spinning)yaw+=dt*.647
    if(playing){
      position+=dt*Number(speed.value)
      if(position>=duration()){
        if(active>1){position=duration();atEnd=true;setPlay(false)}
        else position%=duration()
      }
    }
    mixer.setTime(Math.max(0,Math.min(position,duration()-.00001)))
    frame()
    renderer.render(scene,camera)
    const readout=position.toFixed(2)+' / '+duration().toFixed(2)+' s'
    if($('time').textContent!==readout)$('time').textContent=readout
    scrub.value=String(position)
    dirty=false
  }
  requestAnimationFrame(draw)
}
async function boot(backend:Backend){
  await load(indexForHash())
  statusText('Starting '+(backend==='webgpu'?'WebGPU':'WebGL 2')+'…')
  try{
    const result=await createRenderer(canvas,backend,prefs.antialias)
    renderer=result.renderer
    renderer.setSize(width,height,false)
    resize()
    $('backend').textContent=(result.actual==='webgpu'?'WebGPU':'WebGL 2')+'  ·  '+width+' × '+height
    requestAnimationFrame(draw)
    await load(current)
  }catch{
    const next=backend==='webgpu'?'webgl':'webgpu'
    $('backend').textContent='Graphics unavailable'
    statusText(backend==='webgpu'?'WebGPU could not start here. Choose WebGL 2 to view the models.':'WebGL 2 could not start here. The turntable and downloads are still available.',
      next==='webgl'?'Use WebGL 2':'Try WebGPU',()=>{
        const fresh=canvas.cloneNode(false) as HTMLCanvasElement
        canvas.replaceWith(fresh);canvas=fresh
        void boot(next)
      })
  }
}
const query=new URLSearchParams(location.search).get('backend')
void boot(query==='webgpu'||query==='webgl'?query:prefs.backend)
