import {FERRY, floorAt} from '../ferry'
import {brass, dark, gold, lacquer, plaster, slate, timber, lantern} from './architecture'
import {Ink,PI,type P} from './ink'
import {mooring, pile, shed} from './ferrySteps'

const {top,landing,ramp,y}=FERRY
const quayLip=16.52
const cedar='#bc865c',planks=['#c48a59','#c99163','#c18a5c','#ca9261']
const edge='#f1b467',salt='#187f83',rope='#dea763',oak='#744340'
const berthZ=landing.z1+1.755
const berthX=(landing.x0+landing.x1)/2
const centre=(a:number,b:number)=>(a+b)*.5
const centreZ=centre(ramp.z0,ramp.z1)

// The top face of every plank lies on the exact surface used by steering
// and picking. The dark seams and brass strips are all below a centimetre.
function planked(a:Ink,w:number,d:number,n:number,route=false){
  a.box('#503d4a',0,-.267,0,w,.343,d)
  const pitch=w/n
  for(let j=0;j<n;j++){
    const x=(j+.5)*pitch-w/2
    a.box(planks[(j+j*j/3|0)%planks.length],x,-.074,0,pitch-.014,.148,d)
    a.box('#dfa064',x+pitch*.448,.002,0,.023,.004,d-.019)
    for(const s of [-1,1]){
      const k=.5*d-.232
      if(j%2===0){
        const z=k-.159
        a.orb('#8a594a',x,.003,s*z,.026,.005,.026,6)
      }
    }
  }
  for(const s of [-1,1]){
    a.box(oak,0,-.164,s*(d/2-.051),w+.023,.288,.182)
    a.box(route?salt:timber,0,.004,s*(d/2-.161),w,.009,.277)
    a.box(edge,0,.008,s*(d/2-.273),w,.006,.034)
  }
  if(route){
    // The line at the edges matches the ferry crest and stays out of the
    // centre, where the player's selection markers need the most contrast.
    for(const s of [-1,1])for(let j=-1;j<=1;j++){
      const x=.29*w*j,z=s*(d/2-.162)
      a.box(edge,x,.011,z,.863,.006,.047)
      a.orb(gold,x-.455,.014,z,.047,.008,.047,7)
      a.orb(gold,x+.455,.014,z,.047,.008,.047,7)
    }
  }
}
type Foot=[number,number]
function rail(a:Ink,from:Foot,to:Foot,n:number,cable=false){
  const [x,z]=from,dx=to[0]-x,dz=to[1]-z
  const point=(u:number,h:number):P=>{
    const xx=x+dx*u,zz=z+dz*u
    return [xx,floorAt(0,xx,zz)+h,zz]
  }
  for(let j=0;j<n;j++){
    const u=j/n,v=(j+1)/n
    const [x,y,z]=point(u,0)
    pile(a,x,z,y+.721)
    if(cable){
      a.lock(rope,[[...point(u,.546),.035],[...point(.5*(u+v),.349),.031],[...point(v,.546),.036]],6)
    }else{
      a.stick(oak,point(u,.575),point(v,.575),.075,.075,7)
      a.stick(rope,point(u,.278),point(v,.278),.033,.033,5)
    }
    a.stick(slate,point(u,-.289),point(v,-.289),.132,.132,6)
    if(j%2===0)a.stick(oak,point(u,-.218),point(v,-2.714),.119,.153,6)
  }
}

function emblem(a:Ink,x:number,y:number,z:number,r:number,t:number){
  // A painted winged ferry and a wayfinding chevron on each turn.
  a.at([x,y+.009,z],t,()=>{
    a.loft('#196e78',[[-.007,1],[0,1]],36)
    a.ring(edge,0,.004,0,.916,.024,36,PI/2)
    a.ring('#53bdb5',0,.004,0,.808,.016,32,PI/2)
    a.quad(plaster,[-.584,.014,-.005],[.584,.014,-.005],[.419,.014,.186],[-.427,.014,.186],true)
    a.quad(plaster,[-.053,.018,-.538],[-.053,.018,-.069],[-.431,.018,-.069],[-.431,.018,-.069],true)
    a.quad(edge,[.034,.018,-.609],[.034,.018,-.069],[.447,.018,-.069],[.447,.018,-.069],true)
    for(const s of [-1,1])a.stick(gold,[s*.327,.018,.349],[0,.018,.562],.026,.026,6)
  },[r,.384,r])
}

function pierLight(a:Ink,x:number,z:number){
  const h=floorAt(0,x,z)
  a.at([x,h,z],0,()=>{
    a.stick(timber,[0,-.128,0],[0,1.162,0],.092,.088,7)
    a.stick(brass,[0,.908,0],[0,1.041,0],.128,.129,8)
    lantern(a,0,1.316,0,.183,false)
    a.loft('#1c6571',[[1.54,.244],[1.618,.214],[1.736,.056]],8)
    a.orb(brass,0,1.757,0,.052,.058,.052,7)
  })
}

/** From the southern promenade, an open elbow leads to a sloping gangway
 * and lower berth. The ramp is continuous, with no invisible step faces. */
export function ferryDeck(a:Ink){
  const width=top.x1-top.x0,length=top.z1-quayLip
  a.at([centre(top.x0,top.x1),0,centre(quayLip,top.z1)],-PI/2,()=>planked(a,length,width,16,true))
  const run=ramp.x1-ramp.x0,angle=Math.atan2(y,run)
  a.at([centre(ramp.x0,ramp.x1),y/2,centreZ],0,()=>{
    const path=Math.hypot(run,y)
    planked(a,path,ramp.z1-ramp.z0,27,true)
    for(const s of [-1,1]){
      a.box(oak,0,-.358,1.634*s,path,.282,.361)
      a.box(brass,0,-.29,1.818*s,path,.068,.052)
    }
  },[1,1,1],0,angle)
  a.at([berthX,y,centre(landing.z0,landing.z1)],0,()=>{
    planked(a,landing.x1-landing.x0,landing.z1-landing.z0,19)
    for(const s of [-1,1])a.box('#a66a52',0,-.364,s*3.477,7.491,.183,.17)
  })
  // A low rail defines every outside edge. No rails cross the three
  // walkable joins. The visible quay opening matches the top rectangle.
  rail(a,[-12.023,16.369],[top.x0,16.369],2)
  rail(a,[top.x1,16.369],[12.035,16.369],6)
  rail(a,[top.x0,16.369],[top.x0,top.z1],3)
  rail(a,[top.x0,top.z1],[top.x1,top.z1],2)
  rail(a,[top.x1,16.369],[top.x1,ramp.z0],2)
  rail(a,[ramp.x0,ramp.z0],[ramp.x1,ramp.z0],4)
  rail(a,[ramp.x0,ramp.z1],[ramp.x1,ramp.z1],4)
  rail(a,[landing.x0,ramp.z0],[landing.x0,landing.z0],1)
  rail(a,[landing.x0,landing.z0],[landing.x1,landing.z0],3)
  rail(a,[landing.x1,landing.z0],[landing.x1,landing.z1],3)
  rail(a,[landing.x1,landing.z1],[landing.x0,landing.z1],3,true)
  rail(a,[landing.x0,landing.z1],[landing.x0,ramp.z1],1)
  pile(a,landing.x0,ramp.z1,y+.721)
  for(const x of [top.x0,top.x1])pierLight(a,x,16.369)
  for(const z of [ramp.z0,ramp.z1])pierLight(a,ramp.x1,z)
  emblem(a,centre(top.x0,top.x1),0,17.873,.866,0)
  emblem(a,centre(top.x0,top.x1),0,centreZ,1.196,PI/2)
  emblem(a,berthX,y,centreZ,1.253,-PI/2)
  // The covered ferry sits just below its berth. The old lines are
  // permanently attached. The rescue adds a third tie at the note post.
  mooring(a,berthX,berthZ,0,'#d05249')
  for(const s of [-1,1]){
    const x=berthX+s*3.734
    a.lock('#e0ae6a',[[x,y+.439,landing.z1,.05],[x-s*.089,-5.616,berthZ-.958,.044],
      [x-s*.46,-5.833,berthZ,.042]],6)
  }
}

/** The office occupies an inaccessible side spur behind the rail. Keep it a
 * separate batch so the tactical camera can open a view through its roof. */
export function ticketOffice(a:Ink){
  const x=landing.x1+2.226,z=centre(landing.z0,landing.z1)
  a.at([x,y,z],-PI/2,()=>{
    a.box(dark,0,-.274,0,5.648,.479,4.449)
    a.box(cedar,0,-.084,0,5.722,.164,4.468)
    shed(a,lacquer)
  })
  for(const s of [-1,1])for(const j of [-1,1])pile(a,x+s*1.776,z+j*2.331,y+.539)
}

/** The wax seal and the post are readable from both sides of the pier.
 * The red bow and a second passenger cushion appear after Toma comes home. */
export function lastFerry(base:Ink,restored:Ink,x:number,z:number){
  base.loft(timber,[[0,.269],[.182,.256],[.783,.217],[.941,.282]],10)
  base.loft(slate,[[.816,.273],[.953,.309],[1.026,.298]],10)
  base.loft(brass,[[.843,.292],[.914,.309]],10)
  for(let j=0;j<3;j++)base.ring(rope,0,.513+j*.084,0,.237,.046,18,PI/2)
  base.at([0,1.197,0],-.427,()=>{
    base.box('#b27b50',0,0,0,.669,.454,.054)
    base.box(plaster,0,0,0,.636,.417,.076)
    for(const s of [-1,1]){
      for(const j of [-1,1])base.stick('#a56d51',[0,-.059,j*.047],[s*.282,.177,j*.047],.011,.01,6)
      base.orb(lacquer,0,-.047,s*.054,.068,.068,.022,8)
    }
  },[1,1,1],-.391,-.171)
  for(const j of [-1,1]){
    restored.lock('#ed4b38',[[0,.656,.251,.04],[.167*j,.771,.271,.076],[.287*j,.743,.261,.058],
      [.223*j,.623,.296,.051],[.081*j,.639,.297,.033]],6)
    restored.lock('#c33133',[[0,.664,.26,.033],[.128*j,.563,.303,.063],[.163*j,.328,.291,.031]],6)
  }
  restored.orb('#ffba57',0,.66,.314,.069,.069,.053,8)
  const bx=berthX-x,bz=berthZ-z
  restored.lock('#ffca74',[[0,.541,.105,.052],[.384,.294,.716,.047],[1.301,-.817,bz-.763,.047],[bx+2.447,-1.079,bz,.047]],7)
  base.box('#256b76',bx-2.471,-.908,bz,.49,.123,.971)
  base.box('#ffc966',bx-2.471,-.839,bz,.316,.024,.066)
  restored.box('#ce4438',bx+2.471,-.908,bz,.49,.123,.971)
  restored.box('#ffc966',bx+2.471,-.839,bz,.316,.024,.066)
}
