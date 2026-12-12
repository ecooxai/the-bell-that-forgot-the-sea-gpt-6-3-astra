import type { Backend } from '../renderer'

export const sizes = [
  {title:'480', w:480,h:640},
  {title:'900', w:900,h:1200},
  {title:'1080', w:1080,h:1440},
  {title:'1280', w:1280,h:1706},
  {title:'2K', w:1536,h:2048},
  {title:'4K', w:2880,h:3840},
]
export interface Preferences {
  backend:Backend; size:number; landscape:boolean; music:number; sfx:number; motion:boolean; introductions:boolean; antialias:boolean; closeups:boolean;
}
const key='aoi.settings.v1'
export function readPreferences(){
  const prefs:Preferences={backend:'webgpu',size:1,landscape:false,music:48,sfx:60,antialias:true,closeups:true,introductions:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches}
  try {
    const s=JSON.parse(localStorage.getItem(key)||'{}')
    if(s.backend==='webgl')prefs.backend='webgl'
    if(Number.isInteger(s.size)&&sizes[s.size])prefs.size=s.size
    for(const k of ['music','sfx'] as const)if(Number.isInteger(s[k])&&s[k]>=0&&s[k]<=100)prefs[k]=s[k]
    for(const k of ['landscape','motion','antialias','closeups','introductions'] as const)if(typeof s[k]==='boolean')prefs[k]=s[k]
  }catch { /* Browser storage is optional. */ }
  return prefs
}
export function savePreferences(p:Preferences){
  try {localStorage.setItem(key,JSON.stringify(p))}catch { /* Private sessions may deny storage. */ }
}
export function dimensions(p:Preferences) {
  const {w,h}=sizes[p.size]
  return p.landscape ? [h,w]:[w,h]
}
