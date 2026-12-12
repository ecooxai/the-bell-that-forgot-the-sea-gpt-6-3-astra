import { type Ring, type P, PI, TAU } from './ink'
import { Rig } from './rig'

const line='#30283c', gold='#ffc568', vermilion='#d7373e'
const people={
  nagi:{ skin:'#ffdbbd', shade:'#e99078', hair:'#f3f4fe', low:'#b4c6e0', streak:'#ffffff', eye:'#159491', light:'#62f4df' },
  ren:{ skin:'#bd7652', shade:'#854331', hair:'#272644', low:'#1c1b33', streak:'#525475', eye:'#dd8c37', light:'#ffd55c' },
  mio:{ skin:'#ffcead', shade:'#e58370', hair:'#60365e', low:'#3e294b', streak:'#aa567c', eye:'#944361', light:'#ff8772' },
  scribe:{ skin:'#e5a779', shade:'#a95746', hair:'#ece7d3', low:'#cac1b5', streak:'#fff6e5', eye:'#66505e', light:'#c99470' },
  toma:{ skin:'#c88463', shade:'#9c4f39', hair:'#3d2c3c', low:'#302137', streak:'#865b54', eye:'#19858d', light:'#6bd4d0' },
  ferry:{ skin:'#c97f5f', shade:'#9a4a3d', hair:'#402f3d', low:'#2e2332', streak:'#7e5858', eye:'#327880', light:'#64dcd5' }
}
export type Human=keyof typeof people
export const skin=(kind:Human)=>people[kind].skin

export function face(a:Rig,k:Human) {
  const c=people[k], man=k==='ren'||k==='scribe'||k==='toma', old=k==='scribe'
  const h=1.657
  const rings:Ring[]=[
    [-.228, .024,.054,0,.087],[-.21,man?.093:.078,.107,0,.056],
    [-.173, man?.154:.127,.155,0,.019],[-.126,.166,.184,0,.006],
    [-.077,.188,.196,0,.004],[-.014,.2,.2],[.046,.202,.201],
    [.14,.185,.182],[.19,.145,.138],[.224,.076,.082],[.232,.02,.025]
  ]
  // Project every brush stroke onto the actual cheek profile.
  const front=(x:number,y:number,offset:number):P=>{
    let j=0
    while(j<rings.length-2&&y>rings[j+1][0])j++
    const l=rings[j],r=rings[j+1],f=(y-l[0])/(r[0]-l[0])
    const value=(i:number)=>(l[i]||0)*(1-f)+(r[i]||0)*f
    const z=value(4)+value(2)*Math.sqrt(Math.max(0,1-(x/value(1))**2))
    return [x,y,z+offset]
  }
  function stroke(col:string,x:number,y:number,w:number,thickness:number,arch:number,slope:number,offset:number) {
    a.patch(col,10,1,(u,v)=>{
      const t=u*2-1
      return front(x+t*w,y+arch*(1-t*t)+slope*t+thickness*(v-.5)*(.2+.8*Math.sqrt(1-t*t)),offset)
    })
  }
  function oval(col:string,x:number,y:number,w:number,h:number,at:number) {
    a.patch(col,12,2,(u,v)=>front(x+w*Math.cos(TAU*u)*v,y+h*Math.sin(TAU*u)*v,at),true)
  }
  a.part('head','spine',[0,h,0],()=>{
    a.loft(c.skin,rings,36,.004,true,.045)
    for(const s of [-1,1]) {
      a.orb(c.skin,s*.197,-.065,-.005,.033,.052,.028,10,.003)
      a.orb(c.shade,s*.218,-.067,.003,.014,.03,.018,8)
      if(k!=='scribe'){
        a.orb(gold,.218*s,-.105,.018,.014,.015,.012,8)
        if(k==='mio'||k==='nagi')a.path(k==='mio'?vermilion:'#1a9f9e',[[s*.22,-.112,.02,.006],[s*.223,-.148,.018,.015],[s*.22,-.176,.015,.002]],6)
      }
      if(!man) {
        const blush=k==='ferry'?'#bd684f':'#ffb49a'
        oval(blush,s*.127,-.079,.028,.009,.003)
        for(let j=0;j<3;j++)stroke(c.shade,s*(.116+j*.011),-.079,.002,.0022,0,s*.003,.004)
      } else if(old){
        stroke(c.shade,s*.119,-.061,.027,.003,-.004,-s*.001,.003)
      }
    }
    // A small wedge gives the nose a real profile in a side view.
    a.loft(c.skin,[[-.117,.012,.009,0,.187],[-.102,.019,.016,0,.195],
      [-.091,.013,.018,0,man?.207:.198],[-.055,.008,.005,0,.197]],10)
    a.stick(c.shade,[-.006,-.105,.207],[.006,-.106,.207],.0013,.0008,5)
    if(k==='ren'||k==='toma'){
      a.loft('#442f3f',[[-.234,.033,.06,0,.082],[-.221,.093,.113,0,.05],[-.193,.14,.154,0,.018],[-.178,.124,.131,0,.025]],20,.002)
      a.lock(c.hair,[[0,-.174,.18,.016,.003],[0,-.191,.174,.019,.008],[0,-.22,.16,.004,.002]],6)
    }
    if(old){
      a.loft(c.hair,[[-.32,.015,.026,0,.114],[-.272,.087,.084,0,.078],[-.196,.141,.154,0,.041],[-.166,.157,.166,0,.028]],16,.003)
      for(const s of [-1,1]){
        a.lock(c.hair,[[0,-.126,.19,.014],[s*.043,-.135,.184,.026],[s*.086,-.14,.161,.013],[s*.1,-.13,.149,.001]],8)
        a.at([s*.084,-.036,.197],s*.3,()=>{
          a.ring('#a4763a',0,0,0,.054,.005,22)
          a.stick('#a4763a',[s*.052,0,0],[s*.077,.002,-.157],.005)
        })
      }
      a.stick(gold,[-.03,-.023,.218],[.03,-.023,.218],.005)
    }

    // Crown cap ends high over the face and low at the nape.
    function crown(u:number,v:number,factor=1):P {
      const t=u*TAU,edge=1.265+(man||k==='ferry'?.86:1.24)*Math.min(1,1.12*(1-Math.cos(t)))
      const angle=.014+(1-v)*edge
      return [Math.sin(t)*Math.sin(angle)*.231*factor,.022+Math.cos(angle)*.244*factor,
        Math.cos(t)*Math.sin(angle)*.229*factor-.012]
    }
    a.patch(c.hair,36,11,crown,true,.17)
    a.orb(c.hair,0,.251,-.013,.052,.019,.052,10)
    if(k==='ferry')a.orb(c.hair,0,.133,-.029,.213,.129,.207,20)
    // Ink accent on the crown, broken into separate glints like painted cels.
    if(!old) for(const [s,w] of [[.045,.061],[.115,.023],[.78,.103],[.72,.042]]){
      a.patch(c.streak,6,1,(u,v)=>crown(s+w*u,.55+.016*Math.sin(PI*u)+.045*v*Math.sin(PI*u),1.009),true)
    }
    const short=man||k==='ferry'
    for(let j=0;j<9;j++) {
      const f=j/8,t=(short?1.92:1.32)+f*(TAU-(short?3.84:2.64)),x=Math.sin(t),z=Math.cos(t)
      const tail=k==='mio'?.22:k==='nagi'?.1:.027
      a.lock(j%3===0?c.low:c.hair,[
        [x*.141,.165,z*.146-.016,.039,.035],
        [x*.194,.072,z*.197-.02,.062,.05],
        [x*(short?.174:.208)-.008,-.046,z*.207-.027,.061,.044],
        [x*(short?.154:.188)-.016,-.118-tail*.55,z*.177-.033,.041,.031],
        [x*(short?.122:.169)-.043,-.15-tail*(.62+.44*Math.sin(j*2.3)),z*.199-.037,.002,.002]
      ],7,.002)
    }
    for(const s of [-1,1]){
      if(short){
        a.lock(c.hair,[[s*.095,.181,.039,.063,.061],[s*.169,.095,.048,.069,.071],
          [s*.194,.026,.056,.04,.043],[s*.191,-.057,.067,.003,.006]],8,.002)
      } else {
        a.lock(c.hair,[
          [s*.117,.194,.066,.069,.055],[s*.177,.101,.092,.063,.051],
          [s*.19,.02,.096,.045,.05],[s*.178,-.065,.111,.031,.038],
          [s*.185,-.15,.105,.022,.026],
          [s*.152,-(k==='mio'?.349:.21),.127,.001]
        ],9,.003)
      }
    }
    // Off-centre, swept sets of bangs. Each lock has a separate bevel.
    const fringe=(x1:number,x2:number,y2:number,width:number,dip:number,col=c.hair)=>{
      const pts=[0,.28,.6,.82,1].map((u,i)=>{
        const x=x1+(x2-x1)*(u*(1.7-.7*u))+Math.sin(u*PI)*dip
        const y=.236+(y2-.236)*u
        const z=.245*Math.sqrt(Math.max(.076,1-(x/.245)**2-((y-.014)/.266)**2))
        return [x,y,z-.007,width*[.44,1,.8,.48,.025][i],.031*[.8,1,.88,.58,.12][i]] as [number,number,number,number,number]
      })
      a.lock(col,pts,9,.0022)
    }
    if(k==='nagi'){
      fringe(-.061,-.168,-.002,.057,-.016)
      fringe(.028,.154,.005,.065,.011)
      fringe(.025,.088,.043,.055,.025)
      fringe(-.011,-.083,.005,.061,-.029)
      fringe(.03,-.004,-.014,.052,.008)
      a.orb(vermilion,.159,.187,-.14,.077,.064,.085,12,.003)
      a.ring(gold,.172,.184,-.111,.045,.008,16)
      a.path('#f4f8ff',[[.027,.233,-.01,.017],[.058,.293,.012,.015],[.105,.308,.015,.009],[.134,.29,.008,.001]],7,.0019)
      for(const z of [0,.026])a.path(gold,[[-.201,.011+z,.125,.006],[-.156,.049+z,.17,.006]],7)
    } else if(k==='mio'){
      for(let j=0;j<5;j++)fringe((j-2)*.025,(j-2)*.066,.033-.009*(j%2),.049,.009)
      for(const s of [-1,1]) {
        a.orb(c.hair,s*.164,.141,-.156,.122,.123,.113,15,.004)
        a.ring(vermilion,s*.199,.142,-.113,.09,.013,24,PI*.3)
      }
      a.at([-.215,.066,.164],-.77,()=>{
        for(let j=0;j<5;j++)a.at([0,0,0],0,()=>a.orb('#ffcb9a',0,.034,0,.022,.034,.017,8,.0015),[1,1,1],0,j*TAU/5)
        a.orb('#ed6344',0,0,.014,.024,.024,.018,10)
        a.path(gold,[[0,0,0,.004],[0,-.132,0,.004],[0,-.15,0,.017],[0,-.197,0,.002]],7)
      })
    } else {
      if(k!=='ferry')for(let j=0;j<4;j++) fringe((j-2)*.031,(j-2)*.068-.031,old?.121-.012*j:.076-.006*j,.057,.045)
      if(k==='ren'){
        a.orb(c.hair,0,.189,-.174,.114,.108,.095,12,.004)
        a.ring(gold,0,.185,-.127,.091,.009,18,PI*.14)
        a.lock(c.hair,[[.114,.179,.053,.054],[.157,.093,.135,.049],[.149,.036,.154,.021],[.138,-.005,.169,.002]],8,.002)
      }
      if(k==='toma'){
        a.loft('#3d7a81',[[.1,.254,.249,0,-.015],[.146,.238,.236,0,-.016],[.177,.211,.221,0,-.014]],28,.003)
        a.loft('#ffd282',[[.12,.252,.247,0,-.015],[.13,.246,.244,0,-.015]],28)
        a.path(c.streak,[[-.177,.068,.126,.01],[-.166,.027,.124,.012],[-.157,-.043,.133,.002]],6)
        a.orb(c.hair,.017,.081,-.23,.127,.114,.094,11,.003)
        a.lock('#296575',[[.088,.123,-.184,.021],[.204,.098,-.232,.045],[.289,.044,-.299,.004]],6,.002)
        a.path(c.shade,[[-.119,.02,.169,.005],[-.096,-.024,.196,.004],[-.071,-.078,.193,.002]],6)
      }
      if(k==='ferry'){
        a.orb(c.hair,0,.072,-.211,.14,.12,.108,12,.004)
        a.loft('#dd633e',[[.076,.255,.243,0,-.014],[.125,.243,.237,0,-.014],[.145,.229,.224,0,-.014]],28,.002)
        a.loft('#ffe9c4',[[.095,.253,.246,0,-.014],[.103,.254,.245,0,-.014]],28)
      }
    }
  })
  // Separate features allow a true blink, a small speaking aperture and
  // a change of expression. Every line follows the curved cheek surface.
  if(k==='ferry'){
    a.part('tears','head',[0,h,0],()=>{
      // A single trail on Ume's camera-side cheek. All points follow
      // the actual cheek surface rather than a flat transparent card.
      a.lock('#95e4f1',[[...front(-.119,-.041,.009),.0063],[...front(-.119,-.064,.009),.0056],
        [...front(-.117,-.089,.008),.0037],[...front(-.109,-.123,.008),.0067]],6)
      const p=front(-.108,-.124,.009)
      a.orb('#c8fdff',...p,.009,.014,.009,8)
      a.orb('#ffffff',p[0]-.003,p[1]+.004,p[2]+.006,.004,.006,.004,6)
    })
  }
  if(k==='ferry'||k==='toma'){
    a.part('relief','head',[0,h,0],()=>{
      stroke('#73343b',0,-.139,.051,.009,-.018,.001,.007)
      stroke('#efac86',0,-.16,.021,.004,-.002,0,.006)
    })
  }
  a.part('mouth','head',[0,h-.149,.179],()=>{
    a.at([0,.149,-.179],0,()=>{
      stroke(man?'#5a3437':'#803e43',0,-.149,man?.047:.035,.0055,old?-.006:-.004,k==='nagi'?.002:0,.004)
    })
  })
  a.part('voice','head',[0,h-.151,.188],()=>{
    a.orb('#713142',0,0,0,man?.034:.029,.019,.006,12)
    a.orb('#db6867',.001,-.009,.003,.019,.007,.004,10)
  })
  for(const s of [-1,1]){
    const rise=old?-.012:man?.017:k==='mio'?-.003:.006
    a.part('brow'+s,'head',[s*.086,h+.035,.178],()=>{
      a.at([-s*.086,-.035,-.178],0,()=>{
        stroke(old?'#ebe7d1':man?c.hair:'#663f49',s*.086,.035,.059,man?.02:.01,.012,s*rise,.008)
      })
    })
    a.part('lid'+s,'head',[0,h-.022,0],()=>{
      a.at([0,.022,0],0,()=>{
        stroke(line,s*.083,-.022,man?.044:.051,.009,-.009,s*.003,.012)
      })
    })
    a.part('eyes'+s,'head',[0,h-.023,0],()=>{
      a.at([0,.023,0],0,()=>{
        const x=s*.083,y=-.025,w=man?.045:.05,height=man?.021:k==='ferry'?.025:.033
        const eye=(u:number,v:number,depth:number)=>{
          const t=u*2-1,q=Math.sqrt(Math.max(0,1-t*t))
          return front(x+t*w,y+q*height*(v*1.95-.83)+s*t*(old?-.004:.006),depth)
        }
        a.patch('#fff6ec',14,4,(u,v)=>eye(u,v,.0045))
        const r=height*.81
        oval('#352840',x-s*.004,y+.002,r*1.07,height*.957,.006)
        oval(c.eye,x-s*.004,y+.001,r*.88,height*.834,.0075)
        oval(c.light,x-s*.004,y-height*.36,r*.745,height*.385,.0088)
        oval('#30263f',x-s*.004,y+.006,r*.515,height*.647,.01)
        oval('#ffffff',x-s*.004-r*.44,y+height*.467,r*.286,r*.296,.0117)
        oval('#fff8d5',x-s*.004+r*.39,y-height*.441,r*.133,r*.13,.012)
        a.patch(line,12,1,(u,v)=>{
          const t=u*2-1,p=eye(u,1,.013)
          p[1]+=(v-.32)*(.005+.005*(1+s*t))
          return p
        })
        const end=eye(s===1?.97:.03,1,.012)
        a.path(line,[[x+s*.034,y+height*.834,.178,.0056], [...end,.0048],
          [end[0]+s*.016,end[1]+.008,end[2]-.014,.001]],6)
        stroke('#583038',x+s*.02,y-height*.742,.022,.003,-.002,.005*s,.009)
      })
    })
  }
  if(k==='nagi')a.part('tail','head',[.162,h+.188,-.152],()=>{
    a.lock(c.hair,[[0,0,0,.045],[.052,.06,-.063,.099,.072],[.097,.021,-.144,.115,.082],
      [.107,-.087,-.198,.097,.071],[.142,-.217,-.23,.059,.035],[.214,-.288,-.21,.003]],12,.004)
    a.path(c.low,[[0,0,0,.042],[.018,-.018,-.141,.076,.053],[.015,-.111,-.18,.052,.031],
      [.067,-.193,-.229,.005]],8,.003)
  })
  if(k==='mio')a.part('tail','head',[0,h-.03,-.167],()=>{
    for(let j=0;j<5;j++){
      const x=(j-2)*.079
      a.path(j%2===0?c.hair:c.low,[[x,0,.008,.09,.061],[x*1.04,-.19,-.025,.088,.074],
        [x*.96,-.448,-.066,.071,.063],[x*1.24,-.674,-.097,.059,.051],
        [x*1.43-.053,-.841+Math.abs(x)*1.29,-.143,.001]],9,.003)
    }
  })
}
