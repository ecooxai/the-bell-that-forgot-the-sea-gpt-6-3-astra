/** Stable simulation/view boundary. All lengths in world units, time in seconds, yaw in radians. */
export interface Point { x:number; z:number }
export type Hero='nagi'|'ren'|'mio'
export type Kind=Hero|'ferry'|'scribe'|'wisp'|'wraith'|'warden'
export type PropKind='gate'|'memory'|'chest'|'bell'|'crane'|'mooring'
export interface Prop extends Point {id:string;kind:PropKind;r:number}
export interface SceneProp extends Prop {active:boolean}
export interface Spawn extends Point {id:string;kind:Kind;yaw?:number}
export interface Obstacle extends Point {r:number;id?:string}
export interface AreaDef {
  name:string; subtitle:string; spawn:Point; returnSpawn:Point
  obstacles:Obstacle[]; props:Prop[]; units:Spawn[]
}
export type Anim='idle'|'run'|'attack'|'cast'|'hurt'|'dead'
export type FxKind='cut'|'arc'|'bolt'|'heal'|'ward'|'burst'|'danger'|'ping'|'aura'|'float'
export interface FX extends Point {
  id:number; kind:FxKind; tx:number; tz:number; age:number; duration:number
  r:number; color:string; text?:string
}
export type Fx=FX
export type Faction='party'|'foe'|'friend'
export interface Unit extends Point {
  id:string; kind:Kind; name:string; faction:Faction; yaw:number
  hp:number; maxHp:number; mp:number; maxMp:number; r:number
  anim:Anim; animTime:number; speed:number; power:number; range:number; delay:number
  /** All counters decremented only by the simulation. */
  reload:number; recovery:number; shield:number; ward:number; stunned:number
  marked:number; slowed:number; taunt:number; buff:number; threat:string; intent:string
  cooldowns:Record<string,number>; orders:Order[]; active:boolean
}
export interface Order extends Point {
  kind:'attack'|'move'|'use'|'spell'|'hold'
  target?:string; spell?:string; via?:Point[]; counterseal?:number
}
export interface Counterseal extends Point {
  r:number; held:number; holder?:string
}
export interface Hazard extends Point {
  counterseal?:Counterseal
  id:number; owner:string; kind:'nova'|'drain'|'crash'|'mend'|'mark'; r:number; left:number; total:number; power:number
}
export type Formation='wedge'|'line'|'spread'
export type RenOath='door'|'refusal'
export type MioSong='reply'|'quiet'
export interface Story {
  /** Optional to preserve already-earned bonds without inventing a past choice. */
  renOath?:RenOath; mioSong?:MioSong
  flags:Record<string,boolean>; journal:string[]; gifts:string[]
  xp:number; rank:number; coins:number; tonics:number
  equipped:Record<Hero,string>; mastery:Record<Hero,string>
}
export interface Option {label:string;note?:string;next:string}
export interface Dialogue {
  key:string;speaker:string;line:string;options:Option[];bearing?:number
}
export interface LogEntry {id:number;kind:string;text:string}
export type Afterword='ume'|'itsuki'|'party'
export type Difficulty='story'|'voyage'|'tactics'
export interface GameState {
  reducedMotion?:boolean; endingTime:number; afterword:Afterword|''
  difficulty:Difficulty; pace:1|0.65; resonance:number; pauseOnWound:boolean
  area:number; time:number; units:Unit[]; props:SceneProp[]; fx:FX[]; hazards:Hazard[]
  selected:string[]; paused:boolean; combat:boolean; story:Story
  dialogue:Dialogue|null; defeat:boolean; ending:string; log:LogEntry[]
  preview?:Point&{r:number;color:string}; formation:Formation; partyAI:boolean; itemsCD:number; combo:number
  target:string; serial:number; sceneId:number; sound:LogEntry[]; autoPause:boolean
}
export interface HudHooks {
  openSettings:()=>void; openTitle:()=>void; viewIsland?:()=>void
  /** Projection uses CSS pixels relative to the HUD. Projected z is screen y. */
  project:(p:Point,y:number)=>Point|null; unproject:(x:number,y:number)=>Point|null
  rotate:(dx:number)=>void; zoom:(delta:number)=>void; resetCamera:()=>void
  follow?:()=>void; pan:(dx:number,dy:number)=>void; facing:()=>number
  play:(sound:string)=>void; changeTrack:(track:string)=>void
}
