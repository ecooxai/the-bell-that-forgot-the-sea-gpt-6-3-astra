import type {Point, Unit} from '../types'
import {MAPS} from '../maps'
import {FERRY,floorAt} from '../ferry'
import {ferrySweep,nearestDock,onDock} from './ferryMotion'
import {isSeal} from './encounters'
import {clamp,distance} from './codex'

// Navigation is exact against the same circular footprints drawn by the scene.
// Grid nodes are used only to search around corners. Steering follows the
// furthest visible waypoint and always checks the continuous sweep.
const STEP=.5, NX=57, NZ=Math.ceil((FERRY.landing.z1+16)/STEP)+1, SIZE=NX*NZ
const gridPoint=(i:number)=>({x:i%NX*STEP-14,z:Math.floor(i/NX)*STEP-16})
const cell=(p:Point)=>Math.round((p.x+14)/STEP)+NX*Math.round((p.z+16)/STEP)
const dirs=[1,-1,NX,-NX,NX+1,NX-1,1-NX,-1-NX]
type Circle=Point&{r:number}
const walls=MAPS.map(m=>[...m.obstacles,...m.props.filter(p=>p.r>0)])
const opaque=MAPS.map(m=>m.obstacles.filter(p=>p.id!=='pool'&&p.id!=='tidepool'&&p.id!=='reed'&&p.id!=='well'))
function segmentFree(area:number,a:Point,b:Point,walls:Circle[],r:number){
  if(area===0&&a!==b&&!ferrySweep(a,b,r))return false
  const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz
  for(const c of walls) {
    const k=d2?clamp(((c.x-a.x)*dx+(c.z-a.z)*dz)/d2,0,1):0
    const sx=a.x+k*dx-c.x, sz=a.z+k*dz-c.z
    if(sx*sx+sz*sz<(r+c.r)**2-1e-7)return false
  }
  return true
}
export const visible=(area:number,a:Point,b:Point)=>segmentFree(area,a,b,opaque[area],0)
export const directWalk=(area:number,u:Unit,dest:Point)=>segmentFree(area,u,dest,walls[area],u.r)
export function valid(area:number,p:Point,r:number){
  const land=Math.abs(p.x)<=14-r&&Math.abs(p.z)<=16-r&&Math.abs(p.x)+Math.abs(p.z)<=28-r*1.415
  return (land||area===0&&p.z>16-r&&onDock(p,r))&&segmentFree(area,p,p,walls[area],r)
}
function bounds(area:number,p:Point,r:number){
  let x=clamp(p.x,-14+r,14-r), z=clamp(p.z,-16+r,16-r)
  const cross=(Math.abs(x)+Math.abs(z)+r*1.415-28)/2
  if(cross>0){x-=Math.sign(x)*cross;z-=Math.sign(z)*cross}
  return area===0&&p.z>16-r?nearestDock(p,{x,z},r):{x,z}
}
export function resolve(area:number,p:Point,r:number):Point{
  let {x,z}=bounds(area,p,r)
  for(let i=0;i<7;i++){
    for(const c of walls[area]){
      const d=Math.hypot(x-c.x,z-c.z)
      if(d<r+c.r){
        const k=(c.r+r+.005)/(d||1)
        x=c.x+(d?x-c.x:1)*k
        z=c.z+(z-c.z)*k
      }
    }
    const bounded=bounds(area,{x,z},r)
    x=bounded.x;z=bounded.z
    if(valid(area,{x,z},r)) return {x,z}
  }
  // Some paired solids nearly touch the shore. Select a nearby valid cell.
  for(let k=1;k<=16;k++)for(let a=0;a<16;a++){
    const p={x:x+Math.cos(a*Math.PI/8)*k*.25,z:z+Math.sin(a*Math.PI/8)*k*.25}
    if(valid(area,p,r))return p
  }
  return {x:0,z:0}
}
const data=new Map<string,Uint8Array>()
function mesh(area:number,r:number) {
  const id=area+'/'+r
  let mask=data.get(id)
  if(mask)return mask
  mask=new Uint8Array(SIZE)
  for(let i=0;i<SIZE;i++){
    const a=gridPoint(i)
    if(!valid(area,a,r)) continue
    for(let j=0;j<dirs.length;j++){
      const p=gridPoint(i+dirs[j])
      if(valid(area,p,r)&&segmentFree(area,a,p,walls[area],r))mask[i]|=1<<j
    }
  }
  data.set(id,mask)
  return mask
}
function nearest(a:Point,area:number,mask:Uint8Array,r:number){
  const center=cell(a)
  let best=-1,dist=Infinity
  for(let row=-3;row<=3;row++)for(let col=-3;col<=3;col++){
    const i=center+row*NX+col
    if(!mask[i])continue
    const p=gridPoint(i),s=distance(a,p)
    if(s<dist&&segmentFree(area,a,p,walls[area],r)){ best=i; dist=s }
  }
  return best
}
const costs=new Float64Array(SIZE),scores=new Float64Array(SIZE)
const prev=new Int32Array(SIZE),closed=new Uint8Array(SIZE)
function route(area:number,a:Point,b:Point,r:number){
  const mask=mesh(area,r)
  const start=nearest(a,area,mask,r),goal=nearest(b,area,mask,r)
  if(start<0||goal<0)return []
  costs.fill(Infinity);closed.fill(0)
  const open=[start]
  const dest=gridPoint(goal)
  prev[start]=-1; costs[start]=0; scores[start]=distance(a,dest)
  while(open.length){
    let i=0
    for(let j=1;j<open.length;j++)if(scores[open[j]]<scores[open[i]])i=j
    const cur=open[i]
    open[i]=open[open.length-1]; open.pop()
    if(cur===goal){
      const path:Point[]=[b]
      for(let n=cur;n!==-1;n=prev[n])path.push(gridPoint(n))
      return path.reverse()
    }
    closed[cur]=1
    for(let j=0;j<8;j++){
      if(!(mask[cur]&(1<<j)))continue
      const n=cur+dirs[j]
      if(closed[n])continue
      const score=costs[cur]+(j<4?1:Math.SQRT2)*STEP
      if(costs[n]<=score)continue
      if(costs[n]===Infinity)open.push(n)
      costs[n]=score; scores[n]=score+distance(gridPoint(n),dest); prev[n]=cur
    }
  }
  return []
}
const paths=new WeakMap<Unit,{area:number;dest:Point;points:Point[]}>()
export function steer(area:number,u:Unit,goal:Point,speed:number,dt:number){
  const dest=resolve(area,goal,u.r)
  let point=dest
  if(!directWalk(area,u,dest)){
    let path=paths.get(u)
    if(!path||path.area!==area||distance(path.dest,dest)>.45||!path.points.length||
      !segmentFree(area,u,path.points[0],walls[area],u.r)){
      path={area,dest,points:route(area,u,dest,u.r)}
      paths.set(u,path)
    }
    const list=path.points
    for(let i=list.length-1;i>0;i--)if(segmentFree(area,u,list[i],walls[area],u.r)){
      list.splice(0,i)
      break
    }
    if(!list.length)return false
    point=list[0]
  }
  const d=distance(u,point)
  if(d<1e-8){ paths.delete(u);return false }
  let k=Math.min(1,speed*dt/d)
  if(area===0&&(u.z>16||point.z>16)){
    const dy=floorAt(0,u.x+(point.x-u.x)*k,u.z+(point.z-u.z)*k)-floorAt(0,u.x,u.z)
    if(dy)k*=Math.min(1,speed*dt/Math.hypot(d*k,dy))
  }
  u.yaw=Math.atan2(point.x-u.x,point.z-u.z)
  u.x+=(point.x-u.x)*k
  u.z+=(point.z-u.z)*k
  return true
}
// Push moving units apart without displacing dead characters or NPCs.
export function separate(area:number,units:Unit[],previous?:Point[]){
  for(let i=0;i<units.length;i++){
    const a=units[i]; if(a.hp<=0)continue
    for(let j=i+1;j<units.length;j++){
      const b=units[j]; if(b.hp<=0)continue
      const d=distance(a,b), overlap=a.r+b.r+.09-d
      if(overlap<=0)continue
      const dx=d?(a.x-b.x)/d:1,dz=d?(a.z-b.z)/d:0
      const fixedA=isSeal(a)||a.faction==='friend'||(a.faction==='foe'&&!a.active)
      const fixedB=isSeal(b)||b.faction==='friend'||(b.faction==='foe'&&!b.active)
      const push=(u:Unit,n:number,k:number)=>{
        const q=resolve(area,{x:u.x+dx*n,z:u.z+dz*n},u.r)
        if(distance(u,q)>overlap+.15)return
        if(previous&&(!ferrySweep(u,q,u.r)||!ferrySweep(previous[k],q,u.r)))return
        u.x=q.x;u.z=q.z
      }
      if(!fixedA)push(a,overlap*(fixedB?1:.52),i)
      if(!fixedB)push(b,-overlap*(fixedA?1:.52),j)
    }
  }
}
