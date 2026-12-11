import * as T from 'three/webgpu'
import {MAPS} from '../maps'
import {PI,TAU,seeded} from './ink'

export const rim:[number,number][]=[
  [-12.1,-16.52],[12.1,-16.52],[14.52,-14.1],[14.52,14.1],
  [12.1,16.52],[-12.1,16.52],[-14.52,14.1],[-14.52,-14.1]
]

// Paint broad flagstone courses, inlaid brass, sea-worn wood grain and
// projected shade once, in metres. The map is UV-mapped to the real island.
export function terrace(area:number) {
  const map=MAPS[area], rand=seeded(5770+area)
  const size=2048, span=34, texels=size/span
  const tile=document.createElement('canvas')
  tile.width=tile.height=size
  const g=tile.getContext('2d',{alpha:false})!
  g.scale(texels,texels);g.translate(span/2,span/2)
  g.lineJoin='round'
  const choose=(colors:string[])=>colors[Math.floor(rand()*colors.length)]
  function oval(x:number,z:number,w:number,h:number,t:number,color:string|CanvasGradient) {
    g.beginPath();g.ellipse(x,z,w,h,t,0,TAU);g.fillStyle=color;g.fill()
  }
  function ring(x:number,z:number,r:number,color:string,w:number,start=0,end=TAU) {
    g.beginPath();g.arc(x,z,r,start,end);g.strokeStyle=color;g.lineWidth=w;g.stroke()
  }
  function path(points:number[][],color:string,w:number) {
    g.beginPath();g.moveTo(points[0][0],points[0][1])
    for(let i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1])
    g.lineWidth=w;g.strokeStyle=color;g.stroke()
  }
  function blocks(y:number,h:number,width:number,colors:string[],lit:string,stone:boolean) {
    let x=-20-rand()*1.32
    while(x<18) {
      const w=width*(.72+.51*rand()),rr=stone?.057+.033*rand():.025
      g.fillStyle=choose(colors)
      g.beginPath();g.roundRect(x+.011,y+.011,w-.022,h-.022,rr);g.fill()
      g.strokeStyle=lit;g.lineWidth=.022
      g.beginPath();g.moveTo(x+.04,y+h-.08);g.lineTo(x+.04,y+.092)
      g.lineTo(x+.087,y+.039);g.lineTo(x+w-.1,y+.039);g.stroke()
      if(!stone){
        for(let q=0;q<2;q++) {
          const a=x+.19+rand()*(w-.45),b=y+.094+rand()*(h-.162)
          path([[a,b],[a+.17,b-.012],[Math.min(x+w-.04,a+rand()*1.2),b]],'#8e503425',.017)
        }
        if(w>.85)for(const b of [x+.08,x+w-.08])oval(b,y+h*.5,.023,.023,0,'#77524a77')
      } else if(rand()<.26) {
        const b=x+w-.04
        path([[b,y+.16],[b-.104,y+.18],[b-.084,y+.226],[b-.24,y+.27]],'#736d7b2a',.018)
      }
      x+=w
    }
  }
  if(area===0){
    g.fillStyle='#936450';g.fillRect(-17,-17,34,34)
    for(let j=-43;j<43;j++)blocks(j*.4,.4,3.5,['#dca67a','#cd9167','#dca274','#d89c70','#dfa77a','#e0a575'],'#ffe6ac80',false)
  } else if(area===1){
    const grass=g.createLinearGradient(-11,16,9,-14)
    grass.addColorStop(0,'#71bb86');grass.addColorStop(.6,'#83bf89');grass.addColorStop(1,'#9bc785')
    g.fillStyle=grass;g.fillRect(-17,-17,34,34)
    for(let j=0;j<1450;j++){
      const x=rand()*32-16,z=rand()*34-17
      oval(x,z,.28+rand()*.8,.13+rand()*.57,rand()*.55,choose(['#4c907321','#d8db711a','#25675b16','#d6ef762a']))
      for(let k=0;k<4;k++)
        oval(x+rand(),z+rand()*.59,.008+rand()*.073,.011+rand()*.039,rand()*4,choose(['#e5df8061','#48745a52','#f6ec927a']))
    }
  }else{
    g.fillStyle='#363653';g.fillRect(-17,-17,34,34)
    for(let j=-18;j<18;j++)blocks(j,.999,1.72,['#555573','#505373','#4e5170','#545477','#535374'],'#8193b358',true)
  }
  function roads(){
    g.beginPath()
    const r=area===0?5.17:area===1?4.3:9.2
    g.arc(0,.15,r,0,TAU)
    g.moveTo(-2.6,-17);g.lineTo(2.6,-17);g.bezierCurveTo(1,-5,4,8,2.65,17)
    g.lineTo(-2.45,17);g.bezierCurveTo(-1.55,9,-3,-6,-2.6,-17);g.closePath()
    if(area===0){
      g.roundRect(-8,-3.18,17,6.47,1.84)
      g.moveTo(4.87,10);g.arc(0,10,4.87,0,TAU)
    }else if(area===1){
      for(const s of [-1,1]){
        g.moveTo(s*8.47+3.31,.11);g.arc(s*8.47,.11,3.31,0,TAU)
      }
      g.roundRect(-9,-1.29,18,2.69,.92)
      g.moveTo(3.55,11);g.arc(0,11,3.55,0,TAU)
    }
  }
  if(area!==2){
    roads()
    g.strokeStyle=area===0?'#7c5751':'#678f74';g.lineWidth=.46;g.stroke()
    g.strokeStyle=area===0?'#eac18d':'#b4c597';g.lineWidth=.335;g.stroke()
    g.strokeStyle=area===0?'#8c7160':'#738f7b';g.lineWidth=.084;g.stroke()
    g.save()
    roads();g.clip()
    g.fillStyle=area===0?'#c4a88e':'#8daca0';g.fillRect(-17,-17,34,34)
    const palette=area===0?['#f1d8b5','#ebd2ad','#f2d9b8','#f3dcb9','#efd5b1','#f4dbbc']:
      ['#ccdcc1','#d8dec3','#c8d8bf','#c3d7bf','#d1dcc4']
    for(let j=-25;j<25;j++)blocks(.72*j,.72,1.37,palette,'#fff8d786',true)
    g.restore()
  }
  function seal(x:number,z:number,r:number,mini=false){
    const sea=area===0?'#52999e':area===1?'#5fa595':'#9c6673'
    const dark=area===0?'#806c65':area===1?'#6c9684':'#d79865'
    const gilt=area===0?'#ffe3a0':area===1?'#f6e8af':'#f8bb74'
    g.save();g.translate(x,z);g.scale(r,r)
    g.globalAlpha=mini?.65:.8
    ring(0,0,.99,dark,.014)
    ring(0,0,.956,sea,.046)
    ring(0,0,.922,dark,.009)
    ring(0,0,.864,dark,.006)
    const count=mini?16:32
    for(let j=0;j<count;j++){
      g.rotate(TAU/count)
      path([[0,.867],[0,.981]],dark,.008)
      path([[.009,.934],[.009,.976]],gilt,.007)
      if(j%4===0){
        path([[-.046,.867],[0,.744],[.046,.867]],dark,.011)
        path([[-.02,.866],[0,.817],[.02,.866]],sea,.018)
        oval(0,.956,.031,.031,0,gilt)
        oval(0,.956,.016,.016,0,dark)
      }
    }
    if(!mini){
      g.globalAlpha=.55
      ring(0,0,.478,dark,.009)
      ring(0,0,.419,sea,.018)
      for(let j=0;j<8;j++){
        g.rotate(PI/4)
        path([[-.093,.409],[0,.626],[.093,.409]],dark,.012)
        path([[-.053,.436],[0,.542],[.053,.436]],sea,.014)
      }
      ring(0,0,.174,sea,.032)
      for(const s of [-1,1]){
        path([[s*.146,-.056],[s*.248,-.092],[s*.325,-.19]],sea,.034)
        path([[s*.171,.014],[s*.29,-.013]],sea,.017)
      }
      oval(0,.078,.048,.048,0,dark)
    }
    g.restore()
  }
  if(area===0) {
    seal(0,10,4.35)
    seal(0,.15,4.75)
    seal(0,-8.6,2.02,true)
  }else if(area===1){
    seal(0,11,3.31,true)
    for(const s of [-1,1])seal(s*8.47,.11,3.21)
    seal(0,.15,4.11)
    // Irregular lichen islands dissolve the road edge into grass.
    for(let j=0;j<129;j++) {
      const z=rand()*33-16.5,x=(j%2?1:-1)*(2.2+rand()*2.2)
      if(Math.abs(z)<3.7||z>9&&z<13)continue
      for(let m=0;m<6;m++)oval(x+rand()*.32,z+rand()*.21,.26*rand(),.17*rand(),rand(),'#89c2778a')
    }
  }else{
    g.fillStyle='#7165816b';g.beginPath();g.arc(0,0,9.08,0,TAU);g.fill()
    seal(0,0,8.82)
    for(const r of [9.11,9.22,11.03,11.13,13.27])ring(0,0,r,'#c59272',.045)
    for(let j=0;j<40;j++) {
      const v=TAU*j/40
      path([[Math.sin(v)*9.25,Math.cos(v)*9.25],[Math.sin(v)*11,Math.cos(v)*11]],'#b38d80',.034)
      if(j%2===0)oval(10.16*Math.sin(v),10.16*Math.cos(v),.145,.145,0,'#ecad70')
    }
    for(const s of [-1,1])for(const z of [-16.5,8.9]){
      g.fillStyle='#953d56';g.fillRect(s*1.32-.18,z,.36,7.6)
      g.fillStyle='#e9a35e';g.fillRect(s*1.32-.033,z,.066,7.6)
    }
  }
  function shade(x:number,z:number,r:number,d:number,angle:number,base:string) {
    g.save();g.translate(x,z);g.rotate(angle);g.scale(r,d)
    const fill=g.createRadialGradient(0,0,.27,0,0,1)
    fill.addColorStop(0,base+'91');fill.addColorStop(.63,base+'55');fill.addColorStop(1,base+'00')
    oval(0,0,1,1,0,fill);g.restore()
  }
  for(const o of map.obstacles){
    const {x,z,r}=o
    const tall=['house','wind','ruin','column'].includes(o.id||'')
    if(tall) {
      // The sunlight and the soft silhouette fall along the same axis as
      // the character shader. A hard core is nested inside a feathered edge.
      shade(x+1.43,z-.97,r*1.94,r*1.31,-.58,'#4e4567')
      oval(x+1.59,z-.9,r*1.56,r*.95,-.53,'#48497236')
    }
    if(o.id==='plum'){
      for(let j=0;j<76;j++){
        const f=Math.sqrt(rand())*2.7,t=rand()*TAU
        oval(x+2+f*Math.cos(t),z-1.14+.86*f*Math.sin(t),rand()*.64+.21,.49,rand(),'#52496729')
      }
    }
    shade(x+.21,z-.13,r*1.43,r*1.29,-.42,'#33344e')
    if(o.id==='plum'||area===1)for(let j=0;j<96;j++){
      const f=Math.sqrt(rand())*(r+2.43),t=rand()*TAU
      oval(x+Math.cos(t)*f,z+Math.sin(t)*f,.034+rand()*.046,.017+rand()*.027,t,
        area===1?choose(['#bee470','#f1e88f','#579879','#468368']):choose(['#f699a3','#ffd0bd','#ee8186','#ffe5cc']))
    }
  }
  for(const p of map.props)shade(p.x+.15,p.z-.07,p.r*1.68,p.r*1.36,-.64,'#30334d')
  if(area!==1)for(const [j,[x,z]] of rim.entries()){
    const next=rim[(j+1)%rim.length]
    path([[x,z],next],'#30334180',.83)
    path([[x,z],next],area===2?'#d59c61':'#ffe3a4',.71)
    path([[x,z],next],area===2?'#743c50':'#9c7158',.55)
  }
  const texture=new T.CanvasTexture(tile)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  const geometry=new T.BufferGeometry()
  const pos:number[]=[0,0,0],uv:number[]=[.5,.5],indices:number[]=[]
  const points:[number,number][]=[]
  for(let j=0;j<rim.length;j++){
    const [x,z]=rim[j],[xx,zz]=rim[(j+1)%rim.length]
    const count=area===1?Math.ceil(Math.hypot(xx-x,zz-z)/.695):1
    for(let n=0;n<count;n++){
      const u=n/count,v=x+(xx-x)*u,w=z+(zz-z)*u
      const jitter=area===1?.21+.27*Math.cos(v*1.04+w*.38)+.29*Math.sin(w*1.14+v*.57)+rand()*.36:0
      const angle=Math.atan2(v,w)
      points.push([v+Math.sin(angle)*jitter,w+Math.cos(angle)*jitter])
    }
  }
  for(let j=0;j<points.length;j++){
    const [x,z]=points[j]
    pos.push(x,0,z);uv.push(.5+x/span,.5-z/span)
    indices.push(0,(j+1)%points.length+1,j+1)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture}))
}

export function shadowMaterial() {
  const tile=document.createElement('canvas')
  tile.width=tile.height=128
  const g=tile.getContext('2d')!
  g.translate(64,64)
  function lobe(x:number,z:number,w:number,d:number,angle:number,color:string) {
    g.save();g.translate(x,z);g.rotate(angle);g.scale(w,d)
    const grad=g.createRadialGradient(0,0,.31,0,0,1)
    grad.addColorStop(0,color);grad.addColorStop(.69,color);grad.addColorStop(1,'#39354c00')
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
  }
  lobe(12,-8,45,19,-.58,'#42396158')
  lobe(0,0,30,19,0,'#3d304958')
  for(const s of [-1,1])lobe(s*6.1,1.3,9,11,0,'#38293873')
  const map=new T.CanvasTexture(tile)
  map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({transparent:true,depthWrite:false,map})
}
