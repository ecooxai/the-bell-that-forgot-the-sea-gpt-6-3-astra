import * as T from 'three/webgpu'
import type {GameState} from './types'
import {inkMaterial} from './world/ink'
import {skies} from './world/horizon'
import {Island} from './world/island'
import {shadowMaterial} from './world/ground'
import {Actor} from './world/actors'

export class World {
  private material=inkMaterial()
  private shadows=shadowMaterial()
  private stage:T.Group=new T.Group()
  private island?:Island
  private cast=new Map<string,Actor>()
  constructor(private scene:T.Scene) {
    scene.add(this.stage)
    scene.background=new T.Color('#add8e6')
    scene.fog=new T.Fog('#c4e5f2',34,86)
  }
  update(state:GameState,dt:number,camera:T.Camera) {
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
    this.island.update(state,dt,camera)
    for(const actor of this.cast.values())actor.root.visible=false
    for(const unit of state.units) {
      let actor=this.cast.get(unit.id)
      if(!actor) {
        actor=new Actor(unit.kind,this.material,this.shadows)
        this.cast.set(unit.id,actor)
        this.stage.add(actor.root)
      }
      actor.root.visible=true
      actor.update(unit,state,dt)
    }
  }
  dispose() {
    this.island?.dispose()
    for(const actor of this.cast.values())actor.dispose()
    this.material.dispose()
    this.shadows.map?.dispose()
    this.shadows.dispose()
    this.stage.removeFromParent()
  }
}
