import {Engine} from './engine'
export class Campaign extends Engine{
  newGame(){this.fresh();this.checkpoint()}
  protected interact(id:string):void{this.log(id)}
  protected afterVictory():void{}
  protected narrativeBeat():void{}
  choose(index:number){return false}
  objective(){return {text:'Find Itsuki',detail:'Meet the quay scribe.',id:'itsuki'}}
}
