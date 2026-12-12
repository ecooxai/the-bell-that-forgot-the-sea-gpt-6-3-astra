import * as T from 'three/webgpu'
import {Ink,PI,TAU} from './ink'
import { bell, brass, gold, dark, plaster, slate, lacquer, timber, roof, lantern } from './architecture'
import { postSignal, lampColor, mailbox } from './post'
import {HarbourLight} from './harbourLight'
import {lastFerry} from './landing'
import {FERRY} from '../ferry'
import type {Prop} from '../types'

function chest(base:Ink,top:Ink) {
  base.box('#733e37',0,.267,0,1.041,.486,.709)
  base.box(dark,0,.51,0,.905,.014,.631)
  for(const s of [-1,1]){
    base.box(brass,s*.433,.26,0,.092,.537,.742)
    base.box(gold,s*.433,.259,.373,.027,.521,.014)
    base.box('#f9bf4c',0,.457,s*.358,1.088,.079,.047)
    base.box('#b57b47',0,.076,s*.358,1.088,.104,.047)
  }
  for(let j=0;j<12;j++)base.orb(j%3?gold:'#51e1c7',.384*Math.cos(j),.52+.022*Math.sin(j),.192*Math.sin(j),.064,.049,.067,7)
  top.at([0,0,.358],0,()=>{
    top.box('#b34c38',0,.094,0,1.035,.216,.705)
    top.box(brass,0,.029,0,1.069,.056,.73)
    for(const s of [-1,1]){
      top.box(brass,s*.427,.126,0,.093,.211,.742)
      top.box(gold,s*.427,.231,0,.031,.013,.697)
    }
    top.box(brass,0,-.012,.377,.183,.206,.051)
    top.orb(dark,0,-.011,.406,.038,.047,.018,8)
  })
}

function memory(base:Ink,top:Ink,ledger:boolean) {
  base.loft('#92836e',[[0,.552],[.115,.559],[.211,.383],[.538,.283],[.712,.469]],9)
  base.loft(slate,[[.609,.374],[.769,.51]],9)
  base.loft(brass,[[.771,.501],[.821,.533]],9)
  if(ledger){
    top.at([0,.13,0],-.091,()=>{
      for(const s of [-1,1])top.at([s*.211,.049,0],0,()=>{
        top.box('#842f3d',0,-.064,0,.448,.036,.577)
        top.box('#ffe5a5',0,-.009,0,.416,.097,.532)
        top.box('#fff7da',0,.044,0,.418,.011,.534)
        for(let n=-2;n<=2;n++)top.box('#9d7764',0,.056,n*.07,.219+.028*Math.sin(n),.008,.015)
      },[1,1,1],0,.266*s)
      top.box('#bb304a',.064,.078,.153,.044,.012,.361)
    },[1,1,1],.411)
    top.lock('#fff1cd',[[.142,.063,-.194,.022],[.277,.433,-.197,.054],[.58,.863,-.183,.014]],6)
  }else{
    top.ring(gold,0,.54,0,.443,.026,28)
    top.loft('#5bcedb',[[.054,.013],[.443,.221],[.66,.158],[.987,.009]],6,0,true,.48)
    top.loft('#c5fff4',[[.46,.221],[.516,.21]],6)
    for(const s of [-1,1])top.lock('#b4fae8',[[s*.041,.012,0,.027],[s*.361,.38,0,.074],[s*.46,.69,0,.002]],6)
  }
}

function gate(base:Ink,top:Ink,isNorth:boolean) {
  base.loft(slate,[[0,1.61],[.106,1.532]],20)
  base.loft('#307484',[[.105,1.451],[.131,1.433]],24)
  base.ring(gold,0,.136,0,1.392,.029,30,PI/2)
  for(const s of [-1,1]){
    const x=s*1.248
    base.loft('#585565',[[0,.241,.241,x],[.571,.223,.223,x]],9)
    base.stick(lacquer,[x,.339,0],[x,isNorth?3.372:1.593,0],.145,.128,10)
    base.stick(brass,[x,.529,0],[x,.696,0],.171,.171,10)
    if(isNorth){
      base.stick(brass,[x,2.463,0],[x,2.699,0],.165,.165,10)
      lantern(base,x,2.218,.379,.179,false)
    }else lantern(base,x,1.721,0,.183,false)
  }
  if(isNorth) {
    base.box(lacquer,0,2.793,0,3.717,.144,.258)
    base.box(lacquer,0,3.143,0,3.922,.228,.312)
    base.box(gold,0,3.258,0,3.952,.049,.332)
    base.box(slate,0,2.921,.178,.601,.664,.134)
    base.ring(gold,0,2.924,.254,.188,.029,18)
    roof(base,3.293,2.309,.766,.521,'#215673',brass,true)
    const chain=(u:number)=>[u,2.626-.297*(1-u*u),.014] as [number,number,number]
    for(let n=-5;n<5;n++){
      const x=n*.216,p=chain(x)
      base.stick(brass,p,chain(x+.216),.019,.019,5)
      if(n%2===0)base.box(plaster,x,p[1]-.103,.044,.086,.174,.045)
    }
  }
  top.ring('#70eeed',0,0,0,1.132,.041,36,PI/2)
  top.ring('#eaecd8',0,0,0,.916,.021,32,PI/2)
  for(let j=0;j<4;j++)top.at([0,0,0],j*PI*.5,()=>{
    top.orb(gold,0,.014,.931,.099,.051,.109,7)
  })
}


/** Four visible paper folds on each wing carry the harbour's red dispatches.
 * The same silhouette at a distant watch post connects the two clues. */
function dispatch(base:Ink,top:Ink,watch:boolean){
  const red='#f53f3e',pink='#ff7456',shadow='#ad1f43',edge='#ffe493'
  if(watch){
    base.loft('#586b73',[[0,.526],[.122,.521],[.224,.389],[.263,.371]],7)
    base.loft('#f3e7c3',[[.241,.331],[.862,.236],[.929,.381]],8)
    base.loft('#457880',[[.714,.291],[.829,.271]],8)
    base.loft(brass,[[.826,.281],[.87,.301]],8)
    base.loft(slate,[[.909,.387],[1.031,.393]],8)
    base.ring(edge,0,1.04,0,.269,.026,16,PI/2)
  }else base.at([0,0,0],.423,()=>mailbox(base),[.781,.781,.781])
  top.at([0,0,0],.894,()=>{
    top.loft(shadow,[[-.121,.012,.023],[-.047,.131,.177],[.054,.141,.176],[.131,.051,.087]],4)
    for(const s of [-1,1]){
      const wing:[number,number,number]=[.645*s,.403,-.194]
      top.quad(red,[0,.032,.173],[s*.19,-.012,-.091],wing,wing,true)
      top.quad(pink,[0,.032,.173],wing,[s*.085,.138,-.004],[s*.085,.138,-.004],true)
      top.quad(shadow,[0,.046,-.192],wing,[s*.19,-.012,-.091],[s*.19,-.012,-.091],true)
      top.quad(edge,[s*.23,.15,.042],[s*.278,.18,.022],wing,wing,true)
    }
    top.lock(red,[[0,-.01,.082,.092,.078],[0,.308,.308,.038,.036],[0,.361,.396,.046,.069],[0,.286,.528,.005]],4,.003)
    top.lock(pink,[[0,-.014,-.062,.091,.087],[0,.079,-.225,.063,.056],[0,.293,-.598,.002]],4,.003)
    top.lock(edge,[[0,.354,.397,.035,.026],[0,.281,.536,.003]],4)
    top.path(edge,[[0,.079,-.124,.019],[0,.161,-.036,.018],[0,.073,.09,.015]],5)
  })
}

function tideBell(base:Ink,top:Ink) {
  base.loft('#40344e',[[0,2.537],[.211,2.521],[.382,2.298]],22)
  base.loft('#973e51',[[.358,2.346],[.581,2.076]],22)
  base.ring(brass,0,.566,0,1.981,.056,32,PI/2)
  for(const s of [-1,1]){
    const x=2.535*s
    base.loft(slate,[[0,.512,.512,x],[.631,.478,.478,x],[.789,.422,.422,x]],9)
    base.stick(lacquer,[x,.593,0],[x,5.97,0],.332,.272,10)
    for(const h of [1,1.39,4.59,5.244])base.stick(brass,[x,h,0],[x,h+.121,0],.362,.359,10)
    base.lock(gold,[[0,5.557,0,.047],[s*1.38,4.861,0,.061],[s*2.561,5.376,0,.043]],6)
    bell(base,s*3.596,4.893,0,.416)
    base.stick(timber,[s*3.596,5.433,0],[s*3.596,6.062,0],.044,.044)
  }
  base.box(lacquer,0,5.671,0,7.983,.322,.528)
  base.box(gold,0,5.879,0,8.11,.092,.489)
  roof(base,6.004,4.471,2.376,1.537,'#503957',brass)
  base.ring(gold,0,4.28,-.697,3.026,.113,48)
  base.ring('#ff8555',0,4.28,-.697,2.843,.033,48)
  bell(top,0,-2.201,0,1.69,true)
}

export class Landmark {
  root=new T.Group()
  moving:T.Mesh
  fixed:T.Mesh
  light?:HarbourLight
  private restY=0
  private note:T.Mesh
  private open=0
  constructor(public prop:Prop,mat:T.Material){
    const base=new Ink(),top=new Ink(),gem=new Ink()
    switch(prop.kind){
      case 'mooring':
        lastFerry(base,top,prop.x,prop.z)
        this.light=new HarbourLight(base,mat,prop)
        this.root.add(this.light.root)
        break
      case 'crane':dispatch(base,top,prop.id==='watchPost');this.restY=prop.id==='watchPost'?1.26:1.46;break
      case 'chest':chest(base,top);this.restY=.51;break
      case 'memory':
        if(lampColor(prop.id)||prop.id==='lostMail')postSignal(base,top,prop.id)
        else {memory(base,top,prop.id==='ledger');this.restY=.81}
        break
      case 'gate':gate(base,top,prop.z<0);this.restY=.185;break
      case 'bell':tideBell(base,top);this.restY=5.69;break
    }
    this.fixed=base.mesh(mat)
    this.moving=top.mesh(mat)
    this.moving.position.y=this.restY
    if(prop.kind==='chest')this.moving.position.z=-.358
    this.root.position.set(prop.x,prop.kind==='mooring'?FERRY.y:0,prop.z)
    gem.loft('#fff4ad',[[-.139,.009],[0,.105],[.16,.009]],5)
    gem.ring('#f9c460',0,0,0,.184,.011,16)
    this.note=gem.mesh(mat)
    this.root.add(this.fixed,this.moving,this.note)
  }
  update(time:number,dt:number,active:boolean,reunited=false) {
    const kind=this.prop.kind
    if(kind==='mooring'){
      this.moving.visible=reunited
    }else if(kind==='chest'){
      this.open=T.MathUtils.lerp(this.open,active?0:1,1-Math.exp(-12*dt))
      this.moving.rotation.x=-this.open*1.98
    }else if(lampColor(this.prop.id)){
      this.moving.visible=!active
    }else if(kind==='crane'){
      this.moving.position.y=this.restY+.069*Math.cos(time*2.47)
      this.moving.rotation.set(.08*Math.sin(time*1.43),.311*Math.sin(time*1.271),.088*Math.cos(time*1.865))
      this.moving.visible=active
    }else if(kind==='memory'){
      this.moving.position.y=this.restY+(active?.091+.038*Math.sin(time*2.49):0)
      this.moving.rotation.y=this.prop.id==='ledger'?.135:time*.683
      this.moving.visible=active||this.prop.id==='ledger'
    }else if(kind==='gate'){
      this.moving.rotation.y=.49*time
      this.moving.position.y=this.restY+Math.sin(time*1.71)*.026
    }else this.moving.rotation.z=.095*Math.sin(time*1.186)
    this.note.visible=active&&kind!=='bell'
    this.note.position.y=(kind==='mooring'?1.767:kind==='crane'?2.247:kind==='gate'?1.44:kind==='memory'?(this.prop.id==='lostMail'?2.93:2.578):1.14)+Math.sin(time*2.783)*.115
    this.note.rotation.y=time*1.04
  }
}
