import type {HudHooks} from '../types'
import type {Game} from '../game'
export class Hud {
  constructor(public mount:HTMLElement, public game:Game, public hooks:HudHooks){}
  render(dt:number){}
  setActive(active:boolean){ this.mount.hidden=!active }
  dispose(){ this.mount.replaceChildren() }
}
