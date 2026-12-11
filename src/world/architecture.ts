import {Ink,PI,TAU, type P, type Section} from './ink'

export const timber='#714034', lacquer='#ba4931', slate='#334960', ridge='#25758a', glint='#6eafa9',
 brass='#edac4e', gold='#ffe699', plaster='#fff0cd', dark='#302c41', porcelain='#ece4ce', ledge='#a49a93'

export function lantern(a:Ink,x:number,y:number,z:number,r:number,coral=true){
  a.at([x,y,z],0,()=>{
    a.loft(coral?'#f76942':'#fff2ba',[[-1.22,.53],[-.88,.86],[-.35,1],[.35,1],[.92,.82],[1.19,.49]],10,0,true,.12)
    for(const s of [-1,1])a.loft(dark,[[s*1.2-.13,.57],[s*1.2+.13,.57]],8)
    a.stick(brass,[0,-1.23,0],[0,-1.87,0],.08,.13,6)
    a.stick(dark,[0,1.21,0],[0,1.96,0],.055,.055,5)
    a.loft(gold,[[-.58,.97],[-.51,.99]],10)
    a.loft(gold,[[.51,.99],[.58,.97]],10)
  },[r,r,r])
}

export function bell(a:Ink,x:number,y:number,z:number,r:number,royal=false){
  a.at([x,y,z],0,()=>{
    const n=royal?36:12,metal=royal?'#18637b':'#af6440'
    a.loft(metal,[[-.82,.98],[-.68,.99],[-.48,.834],[.55,.751],[.804,.631],[.933,.431],[1.05,.245]],n,0,false,.27)
    a.loft(dark,[[-.821,.975],[-.805,.982]],n)
    a.loft(brass,[[-.822,.996],[-.746,1.026],[-.67,1.01],[-.606,.957]],n)
    a.loft(gold,[[-.751,1.034],[-.716,1.031]],n)
    a.loft(brass,[[.48,.766],[.58,.782],[.626,.731]],n)
    a.loft(gold,[[.71,.696],[.742,.688]],n)
    a.stick(dark,[0,-.78,0],[0,-1.09,0],.067)
    a.orb(brass,0,-1.096,0,.175,.208,.175,10)
    a.ring(brass,0,1.095,0,.236,.079,14)
    if(royal){
      a.loft(brass,[[-.414,.845],[-.392,.842]],n)
      a.loft('#6debdc',[[-.348,.84],[-.309,.837]],n)
      for(let j=0;j<12;j++){
        a.at([0,0,0],j*TAU/12,()=>{
          a.stick(brass,[0,.53,.75],[0,-.23,.818],.014,.018,5)
          a.orb(gold,0,.76,.66,.049,.049,.049,6)
          a.at([0,0,0],PI/12,()=>{
            a.ring(brass,0,.066,.815,.149,.018,16)
            a.orb('#84fff0',0,.04,.829,.057,.092,.054,8)
          })
        })
      }
    }
  },[r,r,r])
}

/** Curved hipped roof with an upswept verge at all four corners. */
export function roof(a:Ink,y:number,w:number,d:number,h:number,main=ridge,trim=brass,simple=false) {
  const place=(u:number,v:number,s:number,drop=0):P=>[
    u*w*(.68+.32*v), y+h*(.78*(1-v)**2+.22*(1-v)+(.121+.19*v)*u**4)-drop,
    v*d*s
  ]
  for(const s of [-1,1]){
    a.patch(main,12,5,(u,v)=>place(2*u-1,v,s),true,.09)
    const eave:Section[]=[],stripe:Section[]=[]
    for(let j=-7;j<=7;j++){
      eave.push([...place(j/7,1,s,.063),.09])
      stripe.push([...place(j/7,1.022,s,.013),.038])
    }
    a.path(slate,eave,5)
    a.path(trim,stripe,5)
    if(!simple){
      for(let j=-7;j<=7;j+=1) {
        const rib:Section[]=[]
        for(let k=0;k<=5;k++)rib.push([...place(j/7,k/5,s,-.018),.031])
        a.path(j%2===0?'#2c6075':'#438899',rib,5)
      }
    }
    for(const sign of [-1,1]){
      const edge:Section[]=[]
      for(let k=0;k<=6;k++)edge.push([...place(sign,k/6,s),.094])
      a.path(slate,edge,6)
      a.lock(trim,[[sign*w*.95,y+.22*h,s*d*.97,.051],[sign*w,y+.31*h,s*d,.087],
        [sign*w*1.05,y+.464*h,s*d*1.03,.014]],6)
    }
    a.patch(main,6,5,(u,v)=>{
      const j=u*2-1
      return [s*w*(.68+.32*v), y+h*(.78*(1-v)**2+.22*(1-v)+(.121+.19*v)*j*j),
        d*j*v]
    },true,.1)
    const edge:Section[]=[]
    for(let j=-5;j<=5;j++)edge.push([s*w,y+.31*h*(j/5)**2-.052,d*j/5,.074])
    a.path(slate,edge,6)
  }
  a.lock(slate,[[-w*.72,y+h*1.19,0,.11],[-w*.49,y+h*1.043,0,.108],[0,y+h,0,.104],
    [w*.49,y+h*1.043,0,.108],[w*.72,y+h*1.19,0,.11]],8)
  for(const s of [-1,1])a.orb(trim,s*w*.72,y+h*1.19,0,.116,.163,.116,8)
}

export function house(a:Ink,variant:number) {
  a.box(ledge,0,.178,0,4.12,.356,3.62)
  a.box(timber,0,.381,0,4.16,.223,3.73)
  a.box(plaster,0,1.63,0,3.83,2.5,3.36)
  for(const s of [-1,1]){
    a.at([0,0,0],s===1?0:PI,()=>{
      for(const x of [-1.875,-.658,.658,1.875]){
        a.box(lacquer,x,1.632,1.702,.143,2.47,.159)
        a.box(slate,x,.616,1.703,.164,.43,.181)
      }
      for(const j of [-1,0,1]){
        const x=j*1.268
        a.box(timber,x,1.45,1.694,1.097,1.947,.093)
        a.box('#ffcf8c',x,1.733,1.753,.926,1.153,.047)
        for(let k=-1;k<=1;k++){
          a.box(timber,x+.209*k,1.726,1.791,.037,1.163,.033)
          a.box(timber,x,1.749+.279*k,1.791,.956,.042,.038)
        }
        if(j===0)a.box(timber,x,1.422,1.806,.072,1.86,.058)
      }
      a.box(timber,0,2.513,1.737,4.287,.155,.239)
      a.box(brass,0,2.443,1.858,4.229,.031,.023)
      for(const side of [-1,1]) {
        const tone=variant%2===0?'#cb4d39':'#207a85'
        a.box(tone,side*.312,2.213,1.853,.598,.462,.032)
        a.ring(plaster,side*.312,2.2,1.877,.104,.019,12)
        lantern(a,side*1.905,2.052,2.066,.211,variant%2!==0)
      }
      a.box(timber,1.95,1.604,0,.14,2.5,.146)
      a.box(timber,1.95,2.456,0,.165,.176,3.735)
      a.box(timber,1.95,.746,0,.172,.107,3.59)
    })
  }
  roof(a,2.633,2.506,2.207,1.264)
  if(variant%2===0){
    a.box(plaster,0,3.96,0,2.705,1.203,1.923)
    for(const sign of [-1,1]){
      for(let k=-2;k<=2;k++)a.box(timber,k*.619,3.981,sign*.977,.098,1.168,.098)
      a.box(timber,0,4.336,sign*.991,2.835,.095,.109)
    }
    roof(a,4.417,1.916,1.436,.993,'#305570')
  }
}

export function stall(a:Ink,variant:number) {
  const color=variant%2?'#e65d43':'#267e90'
  a.box(timber,0,.375,0,2.34,.746,1.343)
  a.box('#d89557',0,.773,0,2.455,.132,1.478)
  for(const x of [-1.17,1.17])for(const z of [-.62,.62]) {
    a.stick(timber,[x,.174,z],[x,2.038,z],.056,.055,7)
    a.stick(brass,[x,1.67,z],[x,1.835,z],.067,.067,7)
  }
  for(let j=0;j<7;j++){
    const c=j%2?plaster:color
    const x=(u:number)=>(j+u-3.5)*.426
    a.patch(c,2,8,(u,v)=>[x(u),2.236-.383*(2*v-1)**2+.064*(x(u)/1.48)**4,2.25*(v-.5)],true)
    for(const s of [-1,1])a.patch(c,7,1,(u,v)=>[x(u),1.858-.064*v-.134*Math.sin(u*PI)*v+.064*(x(u)/1.48)**4,s*1.124],true)
  }
  for(let j=-1;j<=1;j++){
    const x=j*.702
    a.box('#995534',x,.856,.13,.65,.099,.87)
    for(let k=0;k<3;k++)for(let i=0;i<3;i++){
      const r=.099+.014*((i+j+2)%3)
      a.orb(['#df5730','#9ac259','#ffbd3a'][j+1],x+.192*(k-1),.939,.13+.208*(i-1),r,r,r,6)
    }
  }
  for(const x of [-1.171,1.171])lantern(a,x,1.479,.785,.15)
}

export function mill(a:Ink) {
  a.loft(ledge,[[0,1.91],[.28,1.942],[.406,1.782]],14)
  a.loft(plaster,[[.34,1.731],[2.26,1.447],[4.8,1.175],[5.3,1.12]],14)
  for(const y of [.753,2.74,4.816]){
    const r=1.89-y*.133
    a.loft(timber,[[y-.124,r],[y,r+.024]],14)
  }
  for(let j=0;j<7;j++)a.at([0,0,0],j*TAU/7,()=>{
    a.stick(lacquer,[0,.388,1.714],[0,5.003,1.153],.072,.072,7)
    a.box(slate,0,1.63,1.604,.449,.805,.117)
  })
  roof(a,5.133,1.942,1.771,1.277,'#b64638')
  a.stick(timber,[0,3.74,.17],[0,3.74,1.992],.203,.255)
}

export function rotor(a:Ink,r:number) {
  a.at([0,0,0],0,()=>{
    for(let j=0;j<5;j++)a.at([0,0,0],0,()=>{
      a.stick(timber,[0,0,0],[0,1,0],.031,.017,6)
      a.patch(plaster,4,6,(u,v)=>[-u*(.071+.224*v),.176+v*.792,
        -.065*Math.sin(u*PI)*Math.sin(v*PI)+.081*u*v],true)
      a.patch('#df6243',3,2,(u,v)=>[-u*(.267+.023*v),.85+v*.095,.011+.081*u*v],true)
    },[1,1,1],0,TAU*j/5)
    a.orb(brass,0,0,.004,.132,.132,.123,11)
    a.orb(slate,0,0,.093,.071,.071,.056,9)
  },[r,r,r])
}

export function tower(a:Ink) {
  a.loft('#776774',[[0,4.51],[1.2,4.17],[2.22,3.15]],8)
  for(let j=0;j<3;j++){
    const y=2+j*3.56,w=2.89-j*.59
    a.box(plaster,0,y+1.37,0,w*1.82,2.89,w*1.56)
    for(let k=0;k<4;k++) a.at([0,0,0],k*PI/2,()=>{
      const z=w*(k%2?.922:.798)
      a.box(lacquer,0,y+2.21,z,w*1.94,.27,.27)
      a.box(slate,0,y+.24,z,w*2.08,.28,.31)
      for(let n=-2;n<3;n++)a.box(lacquer,w*n*.378,y+1.164,z,.153,2.08,.207)
    })
    roof(a,y+2.47,w*1.413,w*1.112,1.81,'#285e78',brass,true)
  }
  a.stick(brass,[0,12.466,0],[0,16.787,0],.278,.03)
  for(let j=0;j<5;j++)a.loft(brass,[[13.044+j*.47,.69-j*.1],[13.205+j*.47,.29-j*.04]],9)
}

export function boat(a:Ink,color:string) {
  a.loft('#603640',[[-.74,.37,.18],[-.477,1.694,.438],[-.044,2.365,.667],[.137,2.596,.702]],12)
  a.loft(brass,[[.098,2.592,.727],[.162,2.633,.734]],12)
  a.loft('#b37246',[[.162,2.476,.674],[.196,2.437,.658]],12)
  for(const s of [-1,1]){
    a.lock(brass,[[s*1.97,-.07,0,.09],[s*2.512,.134,0,.142],[s*2.897,.68,0,.048]],6)
    a.stick(timber,[0,.253,0],[s*.51,.58,s*2.051],.057,.032,6)
    a.patch(plaster,4,4,(u,v)=>[(-1+2*u)*(1.37-.84*v),.211+v*.433+.153*Math.sin(u*PI),s*(.597+v*1.589)],true)
  }
  a.stick(timber,[-.242,.09,0],[-.085,4.038,0],.074,.037,7)
  const sail=(u:number,v:number,s:number):P=>[-.164+.08*v+s*u*(s>0?2.02:1.298)*(1-.935*v),
    .563+v*3.288+.322*u*(1-v),.32*Math.sin(PI*v)*Math.sin(PI*u)-.051*u]
  for(const s of [-1,1]){
    a.patch(s===1?color:plaster,6,8,(u,v)=>sail(u,v,s),true,.13)
    a.patch(gold,2,8,(u,v)=>{const p=sail(.94+.06*u,v,s);p[2]+=.018;return p},true)
  }
  a.orb(brass,-.085,4.031,0,.088)
  a.lock(color,[[-.079,3.924,0,.12,.044],[-.757,3.821,.052,.138,.047],[-1.461,4.003,.012,.004]],6)
}
