import {MAPS} from '../maps'
import {PROFILES} from '../game/encounters'
import type {Unit} from '../types'

// Assign letters from each region's full roster, including summoned foes.
// A corpse, saved absence or pacified encounter must never rename another target.
const summoned:Record<number,string[]>={1:['t0','t1','t2','t3'],2:['b_echo0','b_echo1']}
const suffixes=new Map<string,string>()
MAPS.forEach((area,index)=>{
  const roster=[...area.units.map(unit=>unit.id),...summoned[index]??[]]
  const groups=new Map<string,string[]>()
  for(const id of roster){
    const name=PROFILES[id]?.name
    if(!name)continue
    if(!groups.has(name))groups.set(name,[])
    groups.get(name)!.push(id)
  }
  for(const ids of groups.values())if(ids.length>1)
    ids.forEach((id,i)=>suffixes.set(id,' '+String.fromCharCode(65+i)))
})
export function unitLabel(u:Pick<Unit,'id'|'name'>){
  return u.name+(suffixes.get(u.id)??'')
}
