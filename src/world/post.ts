import * as T from 'three/webgpu'
import {Ink, TAU, PI, seeded, type P} from './ink'
import {brass, gold, lacquer, slate, dark, plaster, timber, lantern, house, boat} from './architecture'
import {grass} from './gardens'
import {sortingOffice, freight, ceiling, type Depot} from './ropeway'
import type {Skyline} from './drum'
import type {AreaDef} from '../types'

const plank='#775772',pine='#383956',water='#2385a2',glow='#9affea',
      moon='#d6f0ff',petal='#f4baf4',coral='#f15b58',ocean='#1a435f'
const lamps:Record<string,string>={lanternMoon:moon,lanternTide:'#ffcf63',lanternWind:glow}
export const lampColor=(id:string)=>lamps[id]

  const lanes=[
    [[-.18,18],[-.18,2.16],[-3.24,-.21],[-2.83,-2.973],[.32,-5.62],[-.93,-17]],
    [[-16,2.263],[-.16,2.263],[3.42,.019],[15,.019]],
    [[-14,11.468],[6.69,11.468],[11.32,9.422],[11.32,-8.23],[8.49,-11.675],[-13.68,-11.675]],
    [[-9.58,12.12],[-10.48,1.753],[-11.328,-8.862],[-13.58,-15.245]]
  ]

export function onCauseway(x:number,z:number){
  for(let i=0;i<lanes.length;i++){
    const lane=lanes[i],r=i===0?2:1.51
    for(let j=1;j<lane.length;j++){
      const a=lane[j-1],b=lane[j]
      const dx=b[0]-a[0],dz=b[1]-a[1]
      const t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)))
      if((x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2<r*r)return true
    }
  }
  return false
}

/** Sea-low planked streets. Ground remains at foot level while tide pools
 * have actual openings, an inset floor and the surface below the planks. */
export function postGround(map:AreaDef, outline:[number,number][]){
  const size=2048,span=34,noise=seeded(522)
  const tile=document.createElement('canvas')
  tile.width=tile.height=size
  const g=tile.getContext('2d',{alpha:false})!
  g.scale(size/span,size/span);g.translate(span/2,span/2)
  const grad=g.createLinearGradient(-14,14,12,-16)
  grad.addColorStop(0,'#435975');grad.addColorStop(.5,'#547080');grad.addColorStop(1,'#3c496e')
  g.fillStyle=grad;g.fillRect(-17,-17,34,34)
  function line(x:number,z:number,x2:number,z2:number,c:string,w:number){
    g.beginPath();g.moveTo(x,z);g.lineTo(x2,z2);g.strokeStyle=c;g.lineWidth=w;g.stroke()
  }
  function shape(points:number[][],c:string,w:number) {
    g.beginPath();g.moveTo(points[0][0],points[0][1])
    for(let i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1])
    g.strokeStyle=c;g.lineWidth=w;g.stroke()
  }
  // Wet basalt at the edges, standing shallow water flowing between the cuts.
  for(let k=0;k<74;k++){
    const z=.483*k-17
    let x=-18-noise()
    while(x<17){
      const w=1.3*noise()+.49
      g.fillStyle=['#7ca5b31d','#113c5b22','#244d6514','#86afbd17'][k%4]
      g.beginPath();g.roundRect(x+.034,z+.018,w-.058,.421,.075);g.fill()
      line(x+.115,z+.05,x+w-.119,z+.05,'#98bad121',.021)
      x+=w
    }
  }
  g.lineJoin='round'
  for(let j=0;j<lanes.length;j++){
    const pts=lanes[j],w=j?2.65:3.67
    shape(pts,'#18375299',w+.5)
    shape(pts,'#c99673',w+.248)
    shape(pts,'#483956',w+.106)
    // Each bridge lays its boards perpendicular to its direction of travel.
    for(let k=1;k<pts.length;k++){
      const [x,z]=pts[k-1],dx=pts[k][0]-x,dz=pts[k][1]-z
      const len=Math.hypot(dx,dz),n=Math.ceil(len/.417)
      g.save();g.translate(x,z);g.rotate(Math.atan2(-dx,dz))
      for(let m=-1;m<=n;m++){
        const y=m*len/n
        g.fillStyle=['#8e6974','#95707c','#77576d','#7e6178','#896471'][Math.floor(noise()*5)]
        g.fillRect(-w*.5+.012,y+.014,w-.024,len/n-.033)
        line(-w*.5+.051,y+.033,w*.5-.041,y+.033,'#e3b79888',.031)
        for(const s of [-1,1]){
          g.fillStyle='#423650';g.beginPath();g.arc(s*(w*.5-.177),y+.184,.039,0,TAU);g.fill()
        }
        for(let q=0;q<2;q++){
          const left=(noise()-.5)*(w-1.017)
          line(left,y+.09+.12*q,left+.15+noise()*.58,y+.097+.12*q,'#39295d49',.017)
        }
      }
      g.restore()
    }
  }
  // Stencilled winged letters mark the sorting stops, one with a broken corner.
  for(const [x,z] of [[0,11.55],[-.77,-11.57],[-10.17,2.27],[11.25,-.09]]) {
    g.save();g.translate(x,z);g.rotate(-.137)
    g.fillStyle='#594460';g.fillRect(-.933,-.584,1.866,1.169)
    g.strokeStyle='#f1c58e';g.lineWidth=.053;g.strokeRect(-.906,-.529,1.814,1.063)
    shape([[-.887,-.51],[0,.164],[.887,-.51]],'#f3c891',.049)
    shape([[-.887,.531],[-.236,-.015],[.236,-.015],[.887,.531]],'#d3a476',.041)
    g.beginPath();g.arc(0,.111,.152,0,TAU);g.fillStyle='#ec7860';g.fill()
    g.restore()
  }
  function poolColor(x:number,z:number,r:number,lit:string){
    const light=g.createRadialGradient(x,z,.101,x,z,r)
    light.addColorStop(0,lit+'a0');light.addColorStop(.36,lit+'59');light.addColorStop(1,lit+'00')
    g.fillStyle=light;g.fillRect(x-r,z-r,r*2,r*2)
  }
  for(const p of map.props)poolColor(p.x,p.z,p.r*5.671,lamps[p.id]||'#fb944b')
  for(const o of map.obstacles){
    poolColor(o.x+.31,o.z+.12,o.r*1.624,'#132345')
    if(o.id==='tidepool')poolColor(o.x,o.z,o.r*1.511,'#52d7cc')
  }
  const texture=new T.CanvasTexture(tile)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  const boundary=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
  for(const o of map.obstacles)if(o.id==='tidepool'){
    const p=new T.Path()
    p.absarc(o.x,-o.z,o.r-.224,0,TAU,false)
    boundary.holes.push(p)
  }
  const geometry=new T.ShapeGeometry(boundary,24)
  const uv=geometry.getAttribute('uv')
  for(let j=0;j<uv.count;j++)uv.setXY(j,.5+uv.getX(j)/span,.5+uv.getY(j)/span)
  geometry.rotateX(-PI/2)
  return new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture}))
}

export function lotus(a:Ink,x:number,y:number,z:number,r:number,tone=petal) {
  a.at([x,y,z],0,()=>{
    for(let n=0;n<2;n++)for(let j=0;j<8;j++){
      a.at([0,0,0],(j+n*.5)*TAU/8,()=>{
        a.patch(n?moon:tone,4,5,(u,v)=>{
          const t=u*2-1
          return [.306*t*Math.sin(PI*v)**.65,.032+.512*v*v+.171*v*n+.087*t*t*Math.sin(PI*v),(.955-.327*n)*v]
        },true,.37)
      })
    }
    a.orb(gold,0,.28,0,.246,.144,.246,10)
    a.orb('#fff7bd',0,.415,0,.108,.149,.108,9)
  },[r,r,r])
}

function leaf(a:Ink,x:number,y:number,z:number,r:number,seed:number) {
  a.at([x,y,z],seed,()=>{
    a.patch(seed%2?'#309d8e':'#338b82',20,3,(u,v)=>{
      const t=TAU*u*.911
      return [Math.sin(t)*v,.043*Math.cos(t*3)*v+.073*v*v,Math.cos(t)*v]
    },true,.26)
    for(let j=0;j<5;j++){
      const t=j*TAU*.18+.221
      a.stick('#6ab895',[0,.024,0],[Math.sin(t)*.788,.078+.026*Math.cos(t*3),Math.cos(t)*.788],.015,.004,4)
    }
  },[r,r,r])
}

export function tidepool(a:Ink,r:number,seed:number){
  const noise=seeded(seed)
  a.loft(ocean,[[-.68,r-.105],[-.121,r-.109]],32)
  a.loft(water,[[-.123,r-.119],[-.098,r-.117]],32)
  for(let j=0;j<26;j++){
    const t=TAU*j/26,x=Math.cos(t)*r,z=Math.sin(t)*r
    a.at([x,.006,z],-t,()=>{
      a.box(j%2?'#4c4c65':'#625875',0,0,0,.616,.261,r*.25)
      if(j%4===2)a.box('#b18468',0,.046,0,.693,.221,.177)
    })
    if(j%3===0)grass(a,x,.061,z,.231,.54+noise()*.33,seed+j,true)
    if(j%5===1){
      const l=.57+noise()*.159
      const xx=x*l,zz=z*l,rr=.579+.244*noise()
      leaf(a,xx,-.078,zz,rr,j)
      if(j%2===1)lotus(a,xx,.009,zz,rr*.79)
    }
  }
  for(let j=0;j<7;j++){
    const t=noise()*TAU
    a.ring('#80e3d8',0,-.086,0,(.31+.079*j)*r,.014,15,PI/2,t,.466+noise()*.93)
  }
  leaf(a,0,-.061,0,1.69,seed)
  lotus(a,0,.046,0,1.479)
}

export function lily(a:Ink,r:number,seed:number){
  const noise=seeded(seed)
  for(let j=0;j<5;j++){
    const t=TAU*j/5,x=Math.sin(t)*r*.621,z=Math.cos(t)*r*.621
    const h=.369+noise()*.389
    a.lock('#50a79c',[[0,0,0,.114],[x*.441,h*.716,z*.432,.087],[x,h,z,.047]],6)
    leaf(a,x,h,z,r*.547,seed+j)
    if(j%2===0)lotus(a,x,h+.021,z,.476)
  }
  a.lock('#58b8a2',[[0,0,0,.145],[.163,1.141,.075,.119],[0,1.93,0,.069]],7)
  lotus(a,0,1.893,0,r*.77)
}

export function envelope(a:Ink,x:number,y:number,z:number,r:number) {
  a.at([x,y,z],0,()=>{
    a.box(plaster,0,0,0,1.366,.886,.063)
    for(const s of [-1,1])a.stick('#bb7f69',[0,-.116,.038],[s*.661,.411,.038],.024,.018,4)
    a.orb(coral,0,-.121,.042,.122,.117,.045,7)
  },[r,r,r])
}

export function mailbox(a:Ink,broken=false){
  a.loft(pine,[[0,.48],[.177,.454],[.225,.287],[.879,.211]],8)
  a.loft(brass,[[.667,.269],[.773,.272]],8)
  a.at([0,.881,0],0,()=>{
    a.box(lacquer,0,.26,0,.874,.646,.655)
    a.box('#953448',0,.566,0,.942,.126,.681)
    a.box(pine,0,.304,.333,.583,.117,.049)
    a.box(brass,0,.388,.36,.628,.037,.051)
    a.box('#fc8347',0,.643,0,.737,.079,.632)
    a.ring(gold,0,.087,.343,.087,.011,12)
    if(broken){
      a.at([.136,.329,.454],0,()=>envelope(a,0,0,0,.291),[1,1,1],1.207,-.12)
      a.at([-.231,.305,.399],0,()=>envelope(a,0,0,0,.239),[1,1,1],1.614,.08)
    }
  },[1,1,1],broken?.37:0,broken?-.312:0)
}

export function wreck(a:Ink,seed:number) {
  a.at([0,.227,0],seed*.103,()=>{
    a.loft('#733e40',[[-.48,.21,.12],[-.287,1.317,.364],[.196,1.843,.627],[.43,1.948,.666]],10)
    a.loft(brass,[[.424,1.973,.697],[.511,1.971,.68]],10)
    a.loft(pine,[[.516,1.794,.617],[.538,1.754,.601]],10)
    a.stick(plank,[-.312,.491,0],[.031,2.627,.159],.086,.067,6)
    a.patch('#f46656',5,6,(u,v)=>[.016-1.151*u*(1-v),2.617-1.45*(1-v)+.186*u,.131+.221*Math.sin(PI*u)],true)
    a.at([.53,.402,0],0,()=>mailbox(a,true),[.68,.68,.68])
  },[1,1,1],.143,-.293)
  for(let j=0;j<6;j++){
    const t=TAU*j/6
    grass(a,1.127*Math.sin(t),0,1.067*Math.cos(t),.421,.696,seed+j,true)
  }
}

export function postSignal(base:Ink,top:Ink,id:string){
  if(id==='lostMail'){
    mailbox(base)
    top.at([0,1.946,0],-.185,()=>envelope(top,0,0,0,.651),[1,1,1],-.196,.176)
    top.ring(gold,0,1.951,-.053,.624,.024,24)
    return
  }
  const c=lampColor(id)
  base.loft(slate,[[0,.617],[.196,.529],[.281,.374],[.824,.26],[.993,.541]],8)
  base.loft(brass,[[.816,.322],[.908,.487]],8)
  base.loft('#7e5571',[[.987,.417],[1.224,.514],[1.615,.481],[1.874,.318]],8)
  base.loft(pine,[[1.868,.523],[2.042,.284],[2.131,.074]],8)
  base.orb(gold,0,2.144,0,.108,.118,.108,7)
  for(let j=0;j<8;j++)base.at([0,0,0],TAU*j/8,()=>{
    base.lock(brass,[[0,.981,.434,.027],[0,1.271,.543,.026],[0,1.597,.516,.026],[0,1.902,.331,.022]],5)
  })
  top.loft(c,[[.984,.427],[1.224,.526],[1.615,.489],[1.864,.324]],8)
  if(id==='lanternMoon'){
    base.ring(moon,0,1.41,.529,.206,.041,20,0,1.557,4.602)
  }else if(id==='lanternTide'){
    for(const y of [1.317,1.441])base.lock('#ffba50',[[-.23,y,.526,.023],[-.09,y+.06,.539,.027],
      [.105,y-.049,.537,.029],[.207,y,.514,.023]],6)
  }else{
    base.ring(glow,-.091,1.487,.523,.103,.028,17,0,-1.49,4.762)
    base.stick(glow,[-.091,1.384,.532],[.209,1.384,.519],.024,.025,6)
    base.stick(glow,[-.19,1.28,.537],[.147,1.28,.535],.024,.025,6)
  }
}

export function underQuay(a:Ink, clusters?:Skyline[],mat?:T.Material) {
  // Tall stilt foundations and the underside of the harbour, with light
  // finding its way between the streets overhead.
  const rand=seeded(507)
  const depots:Depot[]=[]
  for(let j=0;j<14;j++){
    const t=TAU*j/14+.15,rad=26+rand()*9
    const x=Math.sin(t)*rad,z=Math.cos(t)*rad,y=8.33+rand()*6.44
    depots.push({x,y,z,t})
    const parent=a
    if(clusters)a=new Ink()
    a.at([x,0,z],t,()=>{
      a.loft(ocean,[[-7,2.788],[-2.41,2.34],[y-2.7,1.621],[y-1,1.67],[y,3.324]],8)
      for(const h of [-.81,3.92,y-2.07])a.loft(brass,[[h,2.194],[h+.257,2.27]],8)
      a.loft(pine,[[y-.671,3.21],[y+.457,6.382],[y+.811,6.628]],8)
      a.loft('#5c6176',[[y+.673,6.612],[y+1.021,6.706]],8)

      for(const s of [-1,1]){
        a.stick(plank,[s*1.171,y-4.815,0],[s*5.841,y+.431,0],.327,.372,6)
        const lens=2.314+rand()*3.671
        a.stick(dark,[s*4.07,y+.343,0],[s*4.07,y-lens,0],.031,.029,5)
        lantern(a,s*4.07,y-lens-.55,0,.493,j%2===0)
      }
      if(j%2===1)sortingOffice(a,y,j===7||j===1||j===11)
      if(j%2===0){
        for(let f=-2;f<=2;f++){
          a.lock(f%2?'#78cbe2':'#478dc1',[[f*.56,y+.917,-6.323,.333,.09],[f*.59,y+.344,-6.76,.367,.113],
            [f*.62,-.243,-6.914,.28,.123]],5)
        }
      }
    })
    ceiling(a,depots[j],j)
    if(j===7||j===1)a.at([x,19.886,z],t,()=>house(a,j),[1.778,1.419,1.418])
    if(clusters&&mat)clusters.push({mesh:a.mesh(mat),x,z})
    a=parent
  }
  if(clusters&&mat)freight(depots,clusters,mat)
  for(let j=0;j<9;j++){
    const t=TAU*j/9+.781
    a.at([19.527*Math.cos(t),-.149,21.31*Math.sin(t)],t,()=>{
      leaf(a,0,0,0,2.612,j)
      lotus(a,0,.076,0,1.761,j%2?'#ffc3db':'#94c4f5')
    })
  }
  a.at([-5.5,.014,-21.7],-.69,()=>boat(a,'#ec6257'),[1.33,1.33,1.33])
}

export function paperGliders(mat:T.Material){
  const a=new Ink()
  for(const s of [-1,1]){
    a.quad(moon,[0,.073,.359],[s*.459,.116,-.144],[s*.107,.055,-.211],[0,.014,-.293],true)
    a.quad('#fdebbc',[0,.073,.359],[s*.047,-.074,-.211],[0,-.119,-.326],[0,.019,-.219],true)
    a.stick(coral,[s*.23,.094,.104],[s*.377,.114,-.155],.014,.015,4)
  }
  const mesh=a.mesh(mat)
  return Array.from({length:12},(_,j)=>{
    const m=mesh.clone();m.scale.setScalar(.654+(j%4)*.193);return m
  })
}
