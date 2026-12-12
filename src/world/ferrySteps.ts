import {Ink, PI, type P} from './ink'
import {roof, timber, slate, brass, plaster, lantern, lacquer, gold} from './architecture'

const copper='#ba7051',wood='#9a5842',keel='#463b4a',cedar='#b87956'
const pierY=-4.686, seaY=-6.71

/** The two ferry landings lie below the walkable quay. The stair flights
 * descend west along the side of the upper pier, clear of its main piles. */
function stairs(a:Ink){
  const steps=18, run=.348, rise=(4.686-.66)/steps
  const joint=(j:number,s:number,h:number):P=>[j*run,-.66-j*rise+h,s*.893]
  for(let j=0;j<=steps;j++){
    const [x,y]=joint(j,0,0)
    a.box(j%2?cedar:copper,x,y-.097,0,run+.007,.19,1.95)
    a.box(wood,x+run*.38,y-.143,0,.072,.238,1.93)
    for(const s of [-1,1]){
      if(j%3===0){
        a.stick(timber,joint(j,s,-.347),joint(j,s,.824),.062,.071,6)
        a.stick(brass,joint(j,s,.717),joint(j,s,.838),.082,.083,6)
      }
    }
  }
  for(const s of [-1,1]){
    a.stick(keel,joint(0,s,-.227),joint(steps,s,-.227),.163,.173,7)
    a.stick(timber,joint(0,s,.69),joint(steps,s,.69),.074,.074,6)
    for(const j of [4,12]){
      const [x,y,z]=joint(j,s,-.186)
      a.stick(keel,[x,y,z],[x,-7,z],.124,.167,6)
    }
  }
}
function pile(a:Ink,x:number,z:number,h:number){
  a.stick(keel,[x,seaY-.8,z],[x,h,z],.206,.152,7)
  a.stick(copper,[x,h-.27,z],[x,h,z],.181,.184,7)
  a.stick(brass,[x,h-.069,z],[x,h+.02,z],.19,.192,7)
}
function deck(a:Ink,x:number,z:number,n:number,depth:number){
  const width=n*.579
  a.box(keel,x,pierY-.371,z,width-.054,.465,depth-.137)
  for(let j=0;j<n;j++){
    const u=x-width/2+(j+.5)*.579
    a.box(j%4===0?'#bd8159':cedar,u,pierY-.09,z,.563,.17,depth+.051*Math.cos(j))
  }
  for(const s of [-1,1]){
    const k=z+s*(depth*.5-.142)
    a.box(copper,x,pierY-.223,k,width,.236,.377)
    for(let j=0;j<=4;j++)pile(a,x+(width-.37)*(j*.25-.5),k,pierY+.413)
    a.stick(timber,[x-width*.496,pierY-.09,k],[x-width*.321,seaY-.088,k],.109,.128,6)
    a.stick(timber,[x+width*.496,pierY-.09,k],[x+width*.321,seaY-.088,k],.109,.128,6)
  }
}
function shed(a:Ink,accent:string){
  a.box(slate,0,.146,0,4.441,.291,2.876)
  a.box(wood,0,.273,0,4.696,.138,2.964)
  a.box(plaster,0,1.227,-.979,4.04,1.918,.211)
  for(const s of [-1,1]){
    const x=s*2.026
    for(const z of [-1.061,1.157]){
      a.box(timber,x,1.312,z,.223,1.96,.232)
      a.box(brass,x,.558,z,.249,.134,.252)
    }
    a.box(wood,x,1.543,-.297,.178,.159,2.421)
    a.box(accent,x,1.232,-.496,.183,1.767,1.112)
    a.box(timber,x,1.852,-.323,.196,.123,1.487)
    a.box(plaster,x,1.389,-.183,.207,.525,.652)
    a.box('#8d5044',x,1.387,-.217,.222,.552,.054)
    a.box(timber,s*1.014,.614,-.436,1.734,.542,.533)
    a.box(cedar,s*1.014,.884,-.436,1.821,.117,.579)
    lantern(a,s*1.712,1.634,1.463,.263,s<0)
  }
  a.box(wood,0,2.164,0,4.498,.177,2.542)
  for(let j=-2;j<=2;j++){
    const x=j*.614
    a.box(accent,x,1.706,1.363,.591,.79,.036)
    a.box(gold,x,1.379,1.392,.576,.043,.042)
  }
  a.ring(plaster,0,1.782,1.411,.21,.037,16)
  roof(a,2.183,2.837,1.811,1.166,'#1e637d','#e4a260',true)
}
function mooring(a:Ink,x:number,z:number,bearing:number,accent:string){
  // Long low ferry, broad canopy, narrow wake and two tied lines.
  a.at([x,seaY+.294,z],bearing,()=>{
    a.loft('#55404b',[[-.902,1.219,.536],[-.283,3.374,.826],[.151,3.654,.986],[.46,3.748,.951]],12)
    a.loft(copper,[[.426,3.781,.984],[.571,3.806,.964]],12)
    a.loft(timber,[[.567,3.417,.848],[.631,3.647,.885]],12)
    for(const s of [-1,1]){
      a.lock(brass,[[s*2.821,.447,0,.067],[s*3.588,.591,0,.124],[s*4.054,1.184,0,.028]],6)
      a.box(cedar,s*2.477,.732,0,.354,.149,1.24)
      for(const t of [-1,1]){
        const x=1.698*s,z=.677*t
        a.stick(wood,[x,.461,z],[x,2.007,z],.073,.062,6)
      }
      a.box(wood,0,1.884,s*.818,3.842,.163,.166)
      a.box(accent,0,1.717,s*.816,3.663,.342,.099)
      a.box(gold,0,1.575,s*.819,3.747,.057,.122)
      a.lock('#96e4df',[[s*3.779,-.281,0,.014],[s*3.042,-.281,.692,.031],[s*1.42,-.281,1.152,.038],[s*.336,-.281,1.183,.01]],5)
    }
    a.patch('#e9cf9e',9,3,(u,v)=>[(v*2-1)*2.017,1.873+.42*Math.sin(PI*u),(u*2-1)*.941],true)
    for(const s of [-1,1])a.path(accent,Array.from({length:9},(_,j)=>[s*2.043,1.874+.428*Math.sin(PI*j/8),(j/4-1)*.953,.046]),5)
    lantern(a,1.721,1.31,0,.231)
  })
}

/** Side-by-side keel braces visually connect sky docks and salt water.
 * A second, occupied band of roofs at a lower datum breaks the cutaway
 * silhouette of the play court without changing its collision surface. */
export function ferrySteps(a:Ink){
  for(const j of [-2,-1,0,1,2]){
    const x=5.36*j
    for(const s of [-1,1]){
      a.at([x,0,s*16.47],s===1?0:PI,()=>{
        a.lock(keel,[[0,-6.91,-3.142,.496],[0,-4.122,-1.23,.557],[0,-2.753,-.223,.658],[0,-.276,.047,.531]],7)
        a.lock(wood,[[0,-4.716,-1.586,.179],[0,-3.882,-.477,.373],[0,-.241,.462,.326]],6)
        a.box(brass,0,-.729,.479,.786,.201,.271)
      })
    }
  }
  a.at([-3.358,0,19.517],0,()=>stairs(a))
  deck(a,7.837,19.596,18,4.237)
  a.at([5.797,pierY,19.408],-.024,()=>shed(a,lacquer))
  mooring(a,7.842,23.381,.014,'#dd5641')
  for(const side of [-1,1]){
    const x=7.836+side*3.373
    a.path('#dbac6d',[[x,pierY+.27,21.541,.056],[x+side*.021,-5.774,22.674,.042],[x,-5.837,23.396,.043]],5)
  }
  // Smaller west berth, behind the mill in the opening harbour view.
  a.at([-19.019,0,6.792],PI*.5,()=>stairs(a))
  deck(a,-19.26,-2.008,12,4.926)
  a.at([-19.818,pierY,-1.688],-PI*.5,()=>shed(a,'#208c8b'))
  mooring(a,-24.431,-1.972,PI*.5,'#388c91')
  a.path('#dbac6d',[[-22.516,pierY+.281,-4.317,.052],[-23.6,-5.814,-4.271,.05],[-24.41,-5.794,-5.182,.052]],5)
  // Two rows of timber beds carry the upper town above the tide.
  for(const z of [-14.61,14.61]){
    a.box(keel,0,-4.75,z*.956,22.37,.733,1.424)
    for(let j=0;j<4;j++){
      const x=(j-1.5)*5.36
      a.path(timber,[[x-2.615,-6.867,z*.921,.311],[x-1.32,-5.318,z*.953,.273],[x,-4.893,z*.961,.31],
        [x+1.32,-5.318,z*.953,.281],[x+2.615,-6.867,z*.921,.302]],7)
    }
  }
  // Side struts carry the upper wharf and its smaller cargo jetties.
  for(const s of [-1,1])for(const z of [-12,-6.8,-.9,5.8,11.6]){
    const x=s*14.42
    a.lock(keel,[[x*.789,-7.31,z,.536],[x*.96,-2.879,z,.653],[x,-1.37,z,.658],[x,-.196,z,.44]],7)
    a.lock(wood,[[x*.834,-4.86,z,.19],[x,-2.23,z,.273],[x*1.033,-.129,z,.273]],5)
    a.box(brass,x*1.03,-.539,z,.389,.158,.579)
  }
}
