import {Ink,PI,TAU,seeded,type P,type Section} from './ink'
import {gold,brass,slate,dark,plaster,timber,porcelain,ledge,lantern,bell} from './architecture'

function flower(a:Ink,x:number,y:number,z:number,r:number,c:string){
  for(let j=0;j<5;j++) {
    const q=j*TAU/5,t=(j+1)*TAU/5,u=(q+t)*.5
    a.quad(c,[x,y,z],[x+Math.cos(q)*r*.65,y+r*.3,z+Math.sin(q)*r*.65],
      [x+Math.cos(u)*r,y+r*.52,z+Math.sin(u)*r],
      [x+Math.cos(t)*r*.65,y+r*.3,z+Math.sin(t)*r*.65],true)
  }
  a.orb(gold,x,y+r*.195,z,r*.239,r*.257,r*.223,5)
}

export function grass(a:Ink,x:number,y:number,z:number,w:number,h:number,seed:number,vivid=false){
  const rand=seeded(seed)
  for(let j=0;j<11;j++){
    const t=rand()*TAU,s=Math.sin(t),q=Math.cos(t),d=w*(.19+rand()*.745),length=h*(.48+rand()*.65)
    const c=vivid?['#48aa8d','#41968b','#82cc86','#aadd7b'][j%4]:['#498363','#599862','#78b756','#9ecc64'][j%4]
    const b:P=[x+d*.76*s,y,z+d*.76*q],r=.104*length
    a.quad(c,[b[0]-r*q,b[1],b[2]+r*s],[b[0]+r*q,b[1],b[2]-r*s],
      [b[0]+d*.42*s+r*q,y+.59*length,b[2]+d*.42*q-r*s],
      [b[0]+d*.42*s-r*q,y+.6*length,b[2]+d*.42*q+r*s],true)
    a.quad(c,[b[0]+d*.42*s-r*q,y+.6*length,b[2]+d*.42*q+r*s],
      [b[0]+d*.42*s+r*q,y+.59*length,b[2]+d*.42*q-r*s],
      [b[0]+d*s,y+length,b[2]+d*q],[b[0]+d*s,y+length,b[2]+d*q],true)
  }
}

export function plum(a:Ink,seed:number){
  const rnd=seeded(seed)
  a.loft(ledge,[[0,1.34],[.24,1.29],[.37,1.44],[.464,1.44]],13)
  a.loft('#83ac61',[[.452,1.365],[.557,1.221]],13)
  a.lock('#673d40',[[0,.34,0,.493],[-.23,1.12,.082,.338],[-.108,2.104,-.061,.277],
    [.49,3.06,.05,.189],[.817,3.8,.234,.119],[1.005,4.428,.392,.026]],9)
  for(let j=0;j<8;j++){
    const t=j*TAU/8, x=Math.sin(t),z=Math.cos(t)
    a.lock('#784448',[[-.186,1.062,.039,.262],[x*.421,.614,z*.49,.14],[x*.928,.561,z*1.08,.019]],6)
    grass(a,x*.953,.53,z*.953,.304,.402,seed+j)
    if(j%2)flower(a,x*.962,.774,z*.94,.15,'#ff8c84')
  }
  const bloom=(x:number,y:number,z:number,r:number)=>{
    a.orb('#c55363',x,y-r*.122,z,r,.518*r,.889*r,10,0,5,.14)
    for(let j=0;j<7;j++){
      const t=(j+.1)*TAU/7,m=j===0?0:.641*r
      const px=x+Math.sin(t)*m,pz=z+Math.cos(t)*m
      const rad=r*(.547+.191*rnd()),h=j===0?.43:.157
      const c=['#ff988e','#f98188','#f27678','#ffaea0'][j%4]
      a.orb(c,px,y+r*h,pz,rad,rad*.747,rad*.96,8,0,5,.16)
      for(let k=0;k<6;k++){
        const q=rnd()*TAU,f=rad*(.39+rnd()*.64)
        const xx=px+Math.cos(q)*f,zz=pz+Math.sin(q)*f
        const yy=y+r*h+rad*.727*Math.sqrt(Math.max(0,1-(f/rad)**2))
        const e=.076+rnd()*.064
        a.quad(k%2?'#ffd2b7':'#fff0d8',[xx-e,yy,zz],[xx,yy+.049,zz+e*.48],
          [xx+e,yy+.058,zz],[xx,yy+.093,zz-e*.53],true)
      }
    }
  }
  for(let j=0;j<5;j++){
    const t=j*TAU/5+.31,r=1.59+rnd()*.747
    const x=Math.sin(t)*r,z=Math.cos(t)*r,y=2.84+.343*j
    a.lock('#734348',[[-.169,1.476+j*.149,-.029,.21],[x*.364,2.071+j*.244,z*.34,.177],
      [x*.79,2.264+j*.291,z*.767,.119],[x,y,z,.029]],7)
    bloom(x,y,z,1.01+.187*rnd())
    if(j%2===0) {
      a.stick(timber,[x,y-.24,z],[x,y-.95,z],.018,.018,5)
      lantern(a,x,y-1.187,z,.177,false)
    }
  }
  bloom(.59,4.516,.331,1.356)
  bloom(-.51,3.739,-.471,1.331)
}

export function well(a:Ink){
  a.loft(ledge,[[0,1.437],[.14,1.44],[.214,1.332],[.531,1.243],[.643,1.322]],18)
  a.loft('#63d7ce',[[.641,1.229],[.676,1.217]],20)
  a.ring(plaster,0,.636,0,1.297,.107,30,PI/2)
  a.loft('#438484',[[.666,.418],[.79,.34],[1.238,.19],[1.373,.317]],12)
  a.loft(brass,[[1.29,.27],[1.384,.354],[1.51,.301]],12)
  a.orb('#72f3f0',0,1.605,0,.172,.225,.172,10)
  for(let j=0;j<6;j++){
    const t=j*TAU/6
    a.at([0,0,0],t,()=>{
      a.lock('#a5fcf2',[[0,1.422,.222,.041],[0,1.517,.478,.036],[0,1.351,.687,.031],[0,.678,.927,.027]],6)
      a.ring('#cbfff5',0,.687,.923,.134,.017,12,PI/2)
      if(j%2)grass(a,0,0,1.248,.154,.37,281+j)
    })
  }
}

export function pot(a:Ink,x:number,z:number,seed:number){
  a.at([x,0,z],0,()=>{
    a.loft('#b6573e',[[0,.211],[.144,.286],[.292,.307],[.382,.261],[.427,.311]],10)
    a.loft('#ffc774',[[.329,.307],[.367,.294]],10)
    grass(a,0,.413,0,.254,.445,seed)
    for(let j=0;j<4;j++){
      const t=TAU*j/4
      flower(a,.207*Math.cos(t),.73+j*.029,.21*Math.sin(t),.134,j%2?'#fff2df':'#ff8e62')
    }
  })
}

export function reeds(a:Ink,r:number,seed:number){
  const rand=seeded(seed)
  for(let j=0;j<6;j++){
    const t=TAU*j/6,x=Math.sin(t)*r*.66,z=Math.cos(t)*r*.66
    a.orb(j%2?'#68b796':'#8ac67b',x,.143,z,r*.387,.267,r*.352,7)
    grass(a,x,.126,z,.301,.674,seed+j,true)
    flower(a,x,.49,z,.128,j%2?'#ffe79b':'#fffddd')
  }
  const colors=['#47a9b1','#6cd8cd','#69c4c5','#8fe7e1','#71c6d9']
  for(let j=0;j<19;j++) {
    const t=j*2.39,d=Math.sqrt(j/19)*r*.823, h=1.922+rand()*1.146-d*.909
    const x=Math.cos(t),z=Math.sin(t)
    const pts:Section[]=[
      [x*d*.621,.01,z*d*.621,.096,.066],
      [x*d*.82,h*.48,z*d*.82,.126,.075],
      [x*d*1.07,h*.86,z*d*1.07,.087,.054],
      [x*d*1.323,h,z*d*1.323,.002,.002]]
    a.path(colors[j%5],pts,5,0,true,.29)
    if(j%3===0)a.lock('#fff4b8',[[x*d*.72,h*.263,z*d*.72,.021],[x*d*.99,h*.86,z*d*.99,.016],
      [x*d*1.117,h*1.118,z*d*1.117,.041],[x*d*1.173,h*1.213,z*d*1.173,.002]],5)
  }
}

export function pool(a:Ink,r:number,seed:number) {
  const rand=seeded(seed)
  a.loft('#4b8079',[[0,r],[.108,r*.986]],21)
  a.loft('#38b7b2',[[.108,r*.908],[.134,r*.928]],24)
  a.ring('#b8c4a2',0,.153,0,r*.961,.134,32,PI/2)
  for(let j=0;j<13;j++){
    const t=j*TAU/13
    const x=Math.cos(t)*r,z=Math.sin(t)*r
    if(j%3!==1){
      const h=.09+.166*rand()
      a.orb(j%2?'#b2bca4':'#91ab90',x,h*.653,z,.36,h,.32,8)
      grass(a,x,h*.57,z,.141,.414,seed+j,true)
    }
    if(j%4===0){
      a.orb('#57a962',x*.67,.139,z*.67,.257,.027,.209,9)
      flower(a,x*.657,.188,z*.657,.181,'#ff9cad')
    }
  }
  a.ring('#9defdb',0,.146,0,r*.65,.014,32,PI/2,.237,3.826)
  a.ring('#cffbe7',0,.146,0,r*.458,.019,32,PI/2,2.713,3.108)
  a.loft('#d3cdad',[[.132,.59],[.322,.499],[.417,.482],[.491,.536]],9)
  a.loft('#56adb2',[[.495,.312],[1.159,.19],[1.305,.296]],7)
  a.loft(brass,[[1.159,.241],[1.34,.381]],8)
  a.orb('#a0fff2',0,1.432,0,.188,.211,.188,10)
  for(const s of [-1,1])a.lock('#baf7ea',[[s*.268,1.31,0,.041],[s*.535,1.197,0,.044],[s*.669,.14,0,.031]],6)
}

export function ruin(a:Ink,r:number,seed:number) {
  const high=seed%2?3.41:2.37
  a.loft('#859984',[[0,r],[.241,r],[.347,r*.864]],8)
  a.loft('#cfceae',[[.341,r*.826],[.54,r*.823],[.596,r*.657]],8)
  a.loft('#e4dfbe',[[.519,.74],[high,.621],[high+.162,.741]],9)
  for(let j=0;j<8;j++) {
    const t=j*TAU/8,x=Math.sin(t),z=Math.cos(t)
    a.stick('#a1b6a6',[.71*x,.61,.71*z],[.606*x,high,.606*z],.055,.048,6)
    if(j%2===0)grass(a,x*.993,.199,z*.999,.386,.497,seed+j,true)
  }
  a.loft('#557f7d',[[high-.299,.701],[high-.119,.766]],9)
  a.loft(brass,[[high-.154,.771],[high-.091,.78]],9)
  a.loft('#d8d3b9',[[high-.029,.697],[high+.14,.886],[high+.23,.878]],9)
  for(let j=0;j<4;j++){
    const t=TAU*j/4+.411
    a.at([0,0,0],t,()=>{
      a.orb('#8bbd72',.121,high+.287,.378,.5,.173,.344,8)
      a.lock('#579a75',[[.02,high+.269,.239,.118],[0,high+.23,.857,.119],[-.067,high-.381,.772,.091],
        [.036,high-.966,.698,.059],[-.091,high-1.572,.713,.016]],5)
      for(let k=0;k<5;k++){
        const x=k%2?.103:-.117
        a.orb(k%2?'#5d9d69':'#a7c86c',x,high+.138-k*.242,.821,.147,.181,.082,6)
      }
      flower(a,-.123,high+.381,.55,.154,'#fff1bb')
    })
  }
}

export function column(a:Ink,r:number,seed:number) {
  const h=seed%3===0?3.876:5.658
  a.loft('#473c5a',[[0,r],[.329,r],[.428,r*.766],[.769,r*.739]],8)
  a.loft(brass,[[.47,r*.772],[.577,r*.777]],8)
  a.loft('#7f485a',[[.71,.84],[h-.828,.651],[h-.537,.812]],12)
  a.loft(slate,[[.692,.868],[1.03,.815]],12)
  a.loft(gold,[[1.027,.828],[1.124,.837]],12)
  for(let j=0;j<6;j++)a.at([0,0,0],TAU*j/6,()=>{
    a.stick('#432f47',[0,1.119,.787],[0,h-.712,.634],.052,.063,6)
    a.stick(brass,[0,1.158,.833],[0,h-.71,.702],.011,.023,5)
    if(j%2===0){
      a.orb('#ecae6c',0,h-.81,.729,.208,.208,.106,8)
      bell(a,0,h-1.531,.969,.294)
    }
  })
  a.loft('#544566',[[h-.752,.786],[h-.421,1.011],[h-.208,1.07]],8)
  a.loft(brass,[[h-.292,1.106],[h-.162,1.147]],8)
  a.loft(slate,[[h-.155,1.017],[h+.131,1.165]],8)
  a.ring(brass,0,h+.84,0,.732,.091,22)
  a.orb('#ff875c',0,h+.858,0,.268,.404,.269,9)
}

export function brazier(a:Ink){
  a.loft(slate,[[-.028,1.011],[.211,.981],[.283,.571],[.984,.478],[1.283,.853]],9)
  for(let j=0;j<5;j++)a.at([0,0,0],TAU*j/5,()=>{
    a.lock(brass,[[0,.215,.793,.066],[0,.448,.539,.061],[0,.907,.518,.069],
      [0,1.193,.751,.067],[0,1.281,.844,.052]],6)
  })
  a.loft(brass,[[.231,.785],[.362,.544]],9)
  a.loft(brass,[[1.221,.819],[1.406,.882]],12)
  for(let j=0;j<7;j++){
    const t=TAU*j/7
    const x=Math.cos(t),z=Math.sin(t)
    a.lock(j%2?'#ff6547':'#ff9a45',[[x*.269,1.374,z*.264,.219],[x*.401,1.688,z*.406,.197],
      [x*.411+.229,2.162+.221*Math.sin(j),z*.432,.003]],6)
  }
  a.lock(gold,[[0,1.311,0,.324],[.146,1.699,0,.318],[-.084,2.113,.01,.182],[.239,2.561,.042,.001]],7)
}

/** The western colonnade lies outside the walking limit. Shallow stones
 * underfoot pick out the forgotten courier route without blocking orders. */
export function dispatchWalk(a:Ink){
  const x=-14.498
  for(let j=0;j<5;j++) {
    const z=-5.772-2.311*j,h=j===4?1.148:2.392
    a.at([x,0,z],PI/2,()=>{
      a.loft('#497474',[[-.642,.443],[.195,.478],[.305,.398]],7)
      a.loft('#d6dfbb',[[.261,.302],[h-.231,.221],[h-.144,.312],[h,.341]],8)
      a.loft('#44757d',[[h-.578,.248],[h-.466,.277]],8)
      a.loft(brass,[[h-.471,.286],[h-.381,.275]],8)
      if(j<3){
        a.ring('#ece6cb',1.155,h-.074,0,1.166,.174,18,0,-PI/2,PI)
        a.ring('#407779',1.155,h-.074,.072,1.187,.081,17,0,-PI/2,PI)
      }
      if(j<4){
        a.box('#a32143',0,h-.782,.263,.312,.61,.021)
        a.box('#ff6656',0,h-.797,.283,.277,.597,.026)
        a.at([0,h-.726,.302],0,()=>a.box('#ffe69f',0,0,0,.145,.145,.015),[1,1,1],0,PI/4)
      }else grass(a,0,h+.013,0,.309,.45,399,true)
    })
  }
  for(let j=0;j<19;j++){
    const t=j/18,x=-12.93+.796*Math.cos(t*5.79),z=-4.349-9.338*t
    if(Math.hypot(x+12,z+6.7)<.986||Math.hypot(x+11.9,z+13.3)<.612)continue
    a.at([x,.009,z],.14*Math.sin(j),()=>{
      a.loft(j%3?'#d9d9ad':'#d2cd9f',[[-.032,.481,.208],[.007,.458,.194]],7)
      if(j%3===1)a.path('#ae5153',[[-.109,.022,.064,.024],[0,.022,-.062,.025],[.109,.022,.064,.023]],5)
    })
  }
}
