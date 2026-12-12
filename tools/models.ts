/**
 * Portable, self-contained versions of Aoi's in-game skinned characters.
 * Run via tools/models.mjs on the development server. No art inputs are read.
 */
import * as T from 'three/webgpu'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeUnit, initialState, NAMES} from '../src/game/codex'
import {Actor,strideLength} from '../src/world/actors'
import {inkMaterial} from '../src/world/ink'
import {createRenderer} from '../src/renderer'
import type {Kind,Anim} from '../src/types'
import type {Backend} from '../src/renderer'

const credits='GPT-6.3 Astra · ChatGPT Subagents'
const tools='WTRuby  /  Three.js  /  WebGPU'
const game='The Bell That Forgot the Sea'
const subjects=['nagi','ren','mio','warden'] as Kind[]
const clips:{name:string,anim:Anim,duration:number,steps:number,loop?:boolean}[]=[
  {name:'Idle',anim:'idle',duration:3.89,steps:119,loop:true},
  {name:'Run',anim:'run',duration:.505,steps:30,loop:true},
  {name:'Attack',anim:'attack',duration:.58,steps:32},
  {name:'Cast',anim:'cast',duration:.7667,steps:45},
  {name:'Hurt',anim:'hurt',duration:.4333,steps:23},
  {name:'Fall',anim:'dead',duration:1.41,steps:50}
]
// Individual downloads use the character's actual unmodified cadence.
// The single four-actor clip needs one common duration for all tracks.
function specsFor(kind?:Kind){
  if(!kind||kind==='warden')return clips
  const speed=makeUnit({id:kind,kind,x:0,z:0},0).speed
  return clips.map(spec=>spec.anim==='run'?{...spec,duration:strideLength(kind)/speed}:spec)
}
const label=(kind:Kind)=>kind==='warden'?'Keeper':NAMES[kind]
const key=(kind:Kind,bone:string)=>label(kind)+'_'+bone.replace(/-1$/,'_R').replace(/1$/,'_L')
const skin=(g:T.Group)=>g.children.find((o:any)=>o.isSkinnedMesh) as T.SkinnedMesh
const filename=(name:string,showcase:boolean)=>'Aoi-'+name+'-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS'+(showcase?'-Showcase':'')+'.glb'

/** Renderers that don't support TSL still get the two-value cel palette.
 * Preserve silhouette geometry and evaluate the soft colour band at bind pose. */
function pigment(g:T.BufferGeometry){
  const p=g.getAttribute('pigment'),n=g.getAttribute('normal')
  const rgb=new Float32Array(p.count*3)
  const shadow=[.64,.69,.81],sun=[1,.99,.955],rim=[.12,.1,.075]
  for(let i=0;i<p.count;i++){
    const len=Math.hypot(n.getX(i),n.getY(i),n.getZ(i))
    if(len<.000001)n.setXYZ(i,0,1,0)
    else if(Math.abs(len-1)>.000001)n.setXYZ(i,n.getX(i)/len,n.getY(i)/len,n.getZ(i)/len)
    const key=-.46*n.getX(i)+.8*n.getY(i)+.38*n.getZ(i)
    const f=T.MathUtils.smoothstep(key,.08,.14),r=T.MathUtils.smoothstep(key,.79,.91)
    const intensity=Math.max(.82,.95+.09*n.getY(i))
    for(let k=0;k<3;k++){
      const l=T.MathUtils.lerp(shadow[k],sun[k],f)
      rgb[i*3+k]=Math.min(1,p.getComponent(i,k)*(l*intensity+rim[k]*r))
    }
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.deleteAttribute('pigment')
  return g
}

function character(kind:Kind){
  const base=inkMaterial()
  const actor=new Actor(kind,base)
  const figure=skin(actor.root)
  actor.update(makeUnit({id:kind,kind,x:0,z:0,yaw:0},0),initialState(),0)
  const m=new T.MeshBasicMaterial({vertexColors:true})
  m.name=label(kind)+' · cel pigments'
  figure.material=m
  pigment(figure.geometry)
  base.dispose()
  actor.root.name=label(kind)
  figure.name=label(kind)+'_Body'
  figure.frustumCulled=false
  for(const b of figure.skeleton.bones)b.name=key(kind,b.name)
  return actor.root
}

function motion(kind:Kind,spec:typeof clips[number]){
  const mat=inkMaterial(),actor=new Actor(kind,mat),state=initialState()
  const unit=makeUnit({id:kind,kind,x:0,z:0,yaw:0},0)
  const {name,anim,duration,steps,loop}=spec
  const dt=duration/steps
  if(anim==='run')unit.speed=strideLength(kind)/duration
  const joints=skin(actor.root).skeleton.bones
  const sample=joints.map(b=>({
    name:key(kind,b.name),
    position:[] as T.Vector3[],scale:[] as T.Vector3[],quaternion:[] as T.Quaternion[]
  }))
  const times:number[]=[]
  // One warm-up stride removes any filtering transient in a loop.
  for(let j=-(anim==='run'?steps:6);j<=steps;j++){
    const t=j*dt
    state.time=t
    unit.anim=j<0&&anim!=='run'?'idle':anim
    unit.animTime=Math.max(0,t)
    actor.update(unit,state,dt)
    if(j<0)continue
    times.push(t)
    const closure=loop?T.MathUtils.smoothstep(j/steps,anim==='run'?.948:.864,1):0
    joints.forEach((b,i)=>{
      const s=sample[i]
      const q=b.quaternion.clone().normalize(),p=b.position.clone(),w=b.scale.clone()
      if(anim==='run'||anim==='attack'||anim==='cast'){
        // Blinks are a portrait/idle detail. Baking one into a short loop
        // would retrigger it with every stride.
        if(b.name.startsWith('eyes'))w.setScalar(1)
        else if(b.name.startsWith('lid'))w.setScalar(.001)
      }
      if(closure){
        q.slerp(s.quaternion[0],closure)
        p.lerp(s.position[0],closure)
        w.lerp(s.scale[0],closure)
      }
      if(j>0&&q.dot(s.quaternion[j-1])<0)q.set(-q.x,-q.y,-q.z,-q.w)
      s.position.push(p);s.quaternion.push(q);s.scale.push(w)
    })
  }
  const tracks:T.KeyframeTrack[]=[]
  for(const s of sample){
    for(const channel of ['position','quaternion','scale'] as const){
      const values=s[channel]
      // Retain constant channels. In Fall the closed eyelids are static
      // through the whole clip, yet differ from the asset's standing pose.
      const track=channel==='quaternion'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
      tracks.push(new track(s.name+'.'+channel,times,values.flatMap(v=>v.toArray())).optimize())
    }
  }
  actor.dispose();mat.dispose()
  return new T.AnimationClip(name,duration,tracks)
}

function placard(width:number,title:string){
  const group=new T.Group()
  group.name='Credits'
  const card=document.createElement('canvas')
  card.width=1600;card.height=268
  const g=card.getContext('2d',{alpha:false})!
  g.fillStyle='#000';g.fillRect(0,0,card.width,card.height)
  g.fillStyle='#fff';g.textAlign='center'
  g.font='bold 76px sans-serif'
  g.fillText(credits,800,104,1510)
  g.font='51px sans-serif'
  g.fillText(title+'     ·     '+tools,800,196,1490)
  const map=new T.CanvasTexture(card)
  map.colorSpace=T.SRGBColorSpace
  const panel=new T.MeshBasicMaterial({map})
  panel.name='Creator label · unlit'
  const h=width*card.height/card.width
  for(const side of [1,-1]){
    const plane=new T.Mesh(new T.PlaneGeometry(width,h),panel)
    plane.rotation.y=side===1?0:Math.PI
    plane.position.set(0,-.166-h*.5,side*.041)
    group.add(plane)
  }
  const body=new T.Mesh(new T.BoxGeometry(width,h,.078),new T.MeshBasicMaterial({color:0}))
  body.position.y=-.166-h*.5
  group.add(body)
  return group
}

function plinth(x:number,wide:boolean){
  const g=new T.Group()
  g.position.x=x
  g.name='Quay stage'
  for(const [y,h,r,c] of [[-.053,.084,.831,0x293650],[-.107,.026,.812,0xe6a140],[-.143,.048,.77,0x1f2642]]) {
    const body=new T.Mesh(new T.CylinderGeometry(r,r,h,48),new T.MeshBasicMaterial({color:c}))
    body.position.y=y
    g.add(body)
  }
  if(wide){g.scale.x=1.58;g.scale.z=1.36}
  return g
}
async function send(file:string,body:ArrayBuffer|Blob){
  const response=await fetch('/__aoi_models/'+file,{method:'POST',body})
  if(!response.ok)throw new Error('Could not store '+file)
}
function inspect(scene:T.Group,animations:T.AnimationClip[]){
  const report:{name:string,vertices:number,triangles:number,bones:number,blended:number}[]=[]
  const joints=new Set<string>()
  scene.traverse(node=>{
    if((node as any).isBone)joints.add(node.name)
    if(!(node as any).isSkinnedMesh)return
    const skinned=node as T.SkinnedMesh
    const attr=skinned.geometry.attributes
    if(!attr.color||!attr.skinWeight||!attr.skinIndex)throw new Error('Missing skin attributes')
    let blended=0
    for(let j=0;j<attr.position.count;j++){
      let sum=0
      for(let c=0;c<4;c++){
        const index=attr.skinIndex.getComponent(j,c),weight=attr.skinWeight.getComponent(j,c)
        if(weight<0||index<0||index>=skinned.skeleton.bones.length)throw new Error('Unbound skin vertex')
        sum+=weight
      }
      if(Math.abs(sum-1)>.0001)throw new Error('Non-normalised joint weights')
      if(attr.skinWeight.getX(j)>.001&&attr.skinWeight.getY(j)>.001)blended++
    }
    if(/^(Mio|Nagi)_/.test(node.name)&&!blended)throw new Error('Lost knuckle deformation')
    report.push({name:node.name,vertices:attr.position.count,triangles:skinned.geometry.index!.count/3,bones:skinned.skeleton.bones.length,blended})
    for(const k in attr)for(const c of attr[k].array)if(!Number.isFinite(c))throw new Error('Nonfinite vertex '+k)
  })
  if(!report.length||animations.length!==clips.length)throw new Error('Lost rig or animation')
  const expected=specsFor(report.length===1?subjects.find(k=>report[0].name===label(k)+'_Body'):undefined)
  const summaries=animations.map((clip,i)=>{
    if(clip.name!==expected[i].name||Math.abs(clip.duration-expected[i].duration)>.0001)throw new Error('Incorrect clip timing')
    for(const track of clip.tracks){
      const joint=track.name.split('.')[0]
      if(!joints.has(joint))throw new Error('No bone for '+track.name)
      if(!track.validate())throw new Error('Invalid track '+track.name)
    }
    if(clip.name==='Cast'||clip.name==='Run'){
      for(const mesh of report)if(mesh.blended){
        for(const finger of ['thumb','fingers','tips']){
          const key=mesh.name.replace('_Body','_'+finger)+'.quaternion'
          const track=clip.tracks.find(t=>t.name===key)
          const rest=animations[0].tracks.find(t=>t.name===key)
          if(!track||!rest)throw new Error('Missing animated hand '+key)
          // A running thumb remains curled for the duration of the stride.
          // Constant tracks can optimise to two keys. Measure their actual
          // rotation against Idle rather than demanding redundant keys.
          const bind=new T.Quaternion().fromArray(rest.values)
          const turn=new T.Quaternion()
          let arc=0
          for(let j=0;j<track.values.length;j+=4){
            arc=Math.max(arc,bind.angleTo(turn.fromArray(track.values,j)))
          }
          if(arc<.045)throw new Error('Lost '+clip.name+' hand angle '+key+' '+arc)
        }
      }
    }
    return {name:clip.name,duration:+clip.duration.toFixed(4),tracks:clip.tracks.length}
  })
  return {meshes:report,animations:summaries}
}

export async function buildModels(){
  const library=new Map<Kind,T.AnimationClip[]>()
  for(const k of subjects)library.set(k,clips.map(c=>motion(k,c)))
  const results:any[]=[]
  const write=async(kinds:Kind[],showcase:boolean)=>{
    const title=kinds.length>1?'Cast':label(kinds[0])
    const file=filename(title,showcase)
    const root=new T.Group()
    root.name='Aoi_'+title
    root.userData={title:game,createdBy:credits,tools,source:'Full-detail in-game rig with portable bind-pose vertex lighting',axes:'Y up, +Z forward',units:'metres'}
    kinds.forEach((k,i)=>{
      const puppet=character(k)
      puppet.position.x=kinds.length===1?0:[-3.25,-1.312,.802,3.156][i]
      root.add(puppet)
      if(showcase)root.add(plinth(puppet.position.x,k==='warden'))
    })
    if(showcase)root.add(placard(kinds.length>1?9.84:kinds[0]==='warden'?4.11:3.07,title==='Cast'?game:title))
    root.updateMatrixWorld(true)
    const specs=specsFor(kinds.length===1?kinds[0]:undefined)
    const animations=specs.map((spec,i)=>spec.duration!==clips[i].duration?
      motion(kinds[0],spec):
      new T.AnimationClip(spec.name,spec.duration,kinds.flatMap(k=>library.get(k)![i].tracks)))
    const buffer=await new GLTFExporter().parseAsync(root,{binary:true,trs:true,onlyVisible:false,animations}) as ArrayBuffer
    const reloaded=await new GLTFLoader().parseAsync(buffer,'')
    const summary=inspect(reloaded.scene,reloaded.animations)
    if(summary.meshes.length!==kinds.length)throw new Error('Lost cast member')
    await send(file,buffer)
    results.push({file,bytes:buffer.byteLength,...summary})
  }
  for(const k of subjects){await write([k],false);await write([k],true)}
  await write(subjects,true)
  return results
}

type ReviewOptions={action:string,backend:Backend,width:number,height:number,start:number,end:number,fps:number,time:number}

async function bitmap(canvas:HTMLCanvasElement,name:string){
  const png=name.endsWith('.png')
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(
    b=>b?resolve(b):reject(new Error('Frame unavailable')) ,png?'image/png':'image/jpeg',.968))
  await send(name,blob)
}

export async function reviewModels(options:ReviewOptions){
  const {action,backend,width,height,start,end,fps}=options
  const canvas=document.querySelector('canvas')!
  const {renderer}=await createRenderer(canvas,backend)
  renderer.setSize(width,height)
  const scene=new T.Scene()
  scene.background=new T.Color('#add8e6')
  const camera=new T.OrthographicCamera(-2,2,2,-2,.03,90)
  type Puppet={model:T.Group,mixer:T.AnimationMixer,actions:T.AnimationAction[],report:ReturnType<typeof inspect>}
  const loaded=new Map<string,Puppet>()
  const acquire=async(title:string,withCredits=false)=>{
    const file=filename(title,withCredits)
    if(!loaded.has(file)){
      const response=await fetch('/__aoi_models/'+file)
      const {scene:model,animations}=await new GLTFLoader().parseAsync(await response.arrayBuffer(),'')
      const report=inspect(model,animations)
      const mixer=new T.AnimationMixer(model)
      const actions=animations.map(clip=>mixer.clipAction(clip))
      model.traverse(o=>{if((o as T.Mesh).isMesh)o.frustumCulled=false})
      loaded.set(file,{model,mixer,actions,report})
    }
    return loaded.get(file)!
  }
  const frame=(w:number,y:number,elevation=.057,x=0)=>{
    camera.left=-w*.5;camera.right=w*.5
    camera.top=.5*w*height/width;camera.bottom=-camera.top
    camera.position.set(x,y+16*elevation,16)
    camera.lookAt(x,y,0)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  const pose=(p:Puppet,a:number,t:number,motion=0,x=0)=>{
    p.model.position.set(x,0,0)
    p.model.rotation.y=a
    scene.add(p.model)
    p.mixer.stopAllAction()
    p.actions[motion].reset().play()
    p.mixer.setTime(t)
    p.model.updateMatrixWorld(true)
  }
  const files:string[]=[]
  const save=async(name:string)=>{
    renderer.render(scene,camera)
    await bitmap(canvas,name)
    files.push(name)
  }
  const wait=requestAnimationFrame
  await new Promise<void>(resolve=>wait(()=>resolve()))
  if(action==='review'){
    for(const [name,showcase,w,y] of [
      ['Nagi',false,4.28,1.029],['Ren',false,4.36,1.078],['Mio',false,4.23,.977],
      ['Keeper',false,8.09,1.939],['Nagi',true,5.271,.72],['Keeper',true,9.692,1.36],['Cast',true,10.672,1.103]
    ] as const){
      const model=await acquire(name,showcase)
      for(const angle of showcase?[0]:[0,Math.PI*.5,Math.PI]){
        scene.clear()
        pose(model,angle,.823)
        frame(w,y,.071)
        await save(name+(showcase?'-Showcase':'')+'-'+Math.round(angle*180/Math.PI)+'.png')
      }
    }
    for(const i of [1,2,3,4,5]){
      scene.clear()
      const model=await acquire('Nagi')
      pose(model,.637,[0,.172,.19,.331,.067,1.37][i],i)
      frame(4.886,i===5?.38:1.095,i===5?.774:.079)
      await save('Nagi-'+clips[i].name+'.png')
    }
    for(const name of ['Ren','Mio','Keeper']){
      scene.clear()
      const model=await acquire(name)
      pose(model,.637,1.379,5)
      frame(4.196,name==='Ren'?.849:.43,name==='Keeper'?.62:.315)
      await save(name+'-Fall.png')
    }
    // Inspect the round-tripped skin, not a fresh in-memory character.
    for(const who of ['Nagi','Ren','Mio']){
      const loaded=await acquire(who)
      for(const index of who==='Ren'?[0]:[0,1,3]){
        scene.clear()
        const grip=who==='Ren'||index===0&&who==='Nagi'
        pose(loaded,grip?-1.53:0,index===1?.217:index===3?.34:.98,index)
        const joint=loaded.model.getObjectByName(who+(grip?'_item_R':'_fingers'))!
        const focus=joint.getWorldPosition(new T.Vector3())
        if(!grip)focus.y-=.023
        frame(.419,focus.y)
        camera.position.set(grip?-.41:.529,.113,.515).add(focus)
        camera.lookAt(focus)
        camera.updateMatrixWorld(true)
        await save(who+'-Hand-'+clips[index].name+'.png')
      }
    }
  }else if(action==='film'){
    const party=await Promise.all(['Nagi','Ren','Mio'].map(n=>acquire(n)))
    const keeper=await acquire('Keeper')
    const shadow=document.createElement('canvas')
    shadow.width=shadow.height=128
    const brush=shadow.getContext('2d')!
    const falloff=brush.createRadialGradient(64,64,0,64,64,64)
    falloff.addColorStop(0,'#315a80a0');falloff.addColorStop(.59,'#315a8057');falloff.addColorStop(1,'#315a8000')
    brush.fillStyle=falloff;brush.fillRect(0,0,128,128)
    const map=new T.CanvasTexture(shadow)
    map.colorSpace=T.SRGBColorSpace
    const flat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
    const stamps=Array.from({length:4},()=>new T.Mesh(new T.PlaneGeometry(1,1),flat))
    const shade=(j:number,x:number,w:number)=>{
      const s=stamps[j]
      s.rotation.x=-Math.PI*.5
      s.position.set(x,-.013,0);s.scale.set(w,w*.694,1)
      scene.add(s)
    }
    const step=(p:number)=>p-.128*Math.sin(p*Math.PI*2)
    for(let i=start;i<end;i++){
      scene.clear()
      const t=i/fps
      if(t<10){
        const a=step(t/10)*Math.PI*2
        party.forEach((p,j)=>{
          const x=[-1.754,.033,1.911][j]
          pose(p,a,t+.164*j,0,x)
          shade(j,x,1.49)
        })
        frame(6.22,1.03,.119,-.128*Math.cos(a))
      }else if(t<16){
        const a=step((t-10)/6)*Math.PI*2
        pose(keeper,a,t)
        shade(0,0,3.49)
        frame(9.638,1.876,.141)
      }else{
        party.forEach((p,j)=>{
          const x=[-3.143,-1.269,.749][j]
          pose(p,.12*(1.7-j),t+.24*j,0,x)
          shade(j,x,1.61)
        })
        pose(keeper,-.341,t,0,3.16)
        shade(3,3.16,3.13)
        frame(10.124,1.812,.159)
      }
      await save('frame'+String(i).padStart(4,'0')+'.jpg')
    }
    if(start===0){
      const card=document.createElement('canvas')
      card.width=width;card.height=1000-height
      const g=card.getContext('2d',{alpha:false})!
      g.fillStyle='#000';g.fillRect(0,0,card.width,card.height)
      g.fillStyle='#fff';g.textAlign='center'
      g.font='bold 52px sans-serif'
      g.fillText(credits,width*.5,card.height*.456,width*.941)
      g.font='32px sans-serif'
      g.fillText(game+'     /     '+tools,width*.5,card.height*.779,width*.931)
      await bitmap(card,'credits.png')
    }
  }else throw new Error('Unknown action '+action)
  renderer.dispose()
  return files
}
