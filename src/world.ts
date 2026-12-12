import * as T from 'three/webgpu'
import type {GameState} from './types'
import {inkMaterial} from './world/ink'
import {skies} from './world/horizon'
import {Island} from './world/island'
import {shadowMaterial} from './world/ground'
import {Finale, finaleTint, stageUnit} from './world/finale'
import {Effects} from './world/effects'
import {floorAt} from './ferry'
import {Actor} from './world/actors'
import {Reunion} from './world/reunion'

export class World {
  private material=inkMaterial()
  private shadows=shadowMaterial()
  private stage:T.Group=new T.Group()
  private island?:Island
  private effects=new Effects()
  private ending?:Finale
  private reunion?:Reunion
  private endColor=new T.Color()
  private cast=new Map<string,Actor>()
  constructor(private scene:T.Scene) {
    scene.add(this.stage)
    this.stage.add(this.effects.root)
    scene.background=new T.Color('#add8e6')
    scene.fog=new T.Fog('#c4e5f2',34,86)
  }
  update(state:GameState,dt:number,camera:T.Camera) {
    const ending=state.area===2?state.ending:''
    const endTime=state.reducedMotion?7.4:state.endingTime
    if(this.ending?.kind!==ending){
      this.ending?.dispose()
      this.ending=undefined
    }
    if (this.island?.index!==state.area) {
      this.island?.dispose()
      this.island=new Island(state.area,this.material)
      this.stage.add(this.island.root)
      for(const actor of this.cast.values())actor.dispose()
      this.cast.clear()
    }
    const distance=Math.min(55,Math.max(15,camera.position.y*1.29))
    const fog=this.scene.fog as T.Fog
    fog.near=distance+8;fog.far=distance+71
    fog.color.set(skies[state.area].haze)
    const view=state.ending?{...state,selected:[],paused:false,time:endTime}:state
    this.island.update(view,dt,camera)
    const bell=this.island.bell
    if(ending&&bell){
      if(!this.ending){
        this.ending=new Finale(ending,this.material,bell)
        this.stage.add(this.ending.root)
      }
      const strength=T.MathUtils.smoothstep(endTime,.94,4.11)
      this.island.horizon.transition(finaleTint[ending],strength)
      fog.color.lerp(this.endColor.set(finaleTint[ending]),strength)
      this.ending.update(endTime)
    }else this.island.horizon.transition('#ffffff',0)
    if(state.ending)this.effects.root.visible=false
    else this.effects.update(state)
    for(const actor of this.cast.values())actor.root.visible=false
    const family=state.area===0&&state.story.flags.reunited&&state.units.find(u=>u.id==='ume')
    if(family){
      if(!this.reunion){
        this.reunion=new Reunion(this.material,this.shadows,family)
        this.stage.add(this.reunion.root)
      }
      if(this.reunion.update(view,dt,camera)){
        this.effects.root.visible=false
        return
      }
    }else if(this.reunion){
      this.reunion.dispose()
      this.reunion=undefined
    }
    for(const source of state.units) {
      const unit=ending?stageUnit(source,ending,endTime):source
      if(!unit)continue
      const distance=Math.hypot(camera.position.x-unit.x,camera.position.y-1-floorAt(state.area,unit.x,unit.z),camera.position.z-unit.z)
      let actor=this.cast.get(unit.id)
      if(!actor) {
        actor=new Actor(unit.kind,this.material,this.shadows,distance>22&&unit.faction!=='foe',unit.id==='b1'||unit.id==='b2')
        this.cast.set(unit.id,actor)
        this.stage.add(actor.root)
      }
      actor.root.visible=true
      actor.setDistance(distance)
      actor.update(unit,view,dt)
    }
  }
  dispose() {
    this.reunion?.dispose()
    this.ending?.dispose()
    this.island?.dispose()
    for(const actor of this.cast.values())actor.dispose()
    this.effects.dispose()
    this.material.dispose()
    this.shadows.map?.dispose()
    this.shadows.dispose()
    this.stage.removeFromParent()
  }
}
