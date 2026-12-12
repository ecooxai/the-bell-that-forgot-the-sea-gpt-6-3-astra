import {isTrack,Orchestra} from './music'
import type {Track} from './music'

/** A short rolling lookahead keeps the music independent from rendering frame rate. */
export class Sound {
  private audio?:AudioContext
  private band?:Orchestra
  private track:Track='quay'
  private lastCoda=0
  private next=0
  private step=0
  private music=48
  private effects=60
  private lastCue:Record<string,number>={}
  private timer=0
  private unavailable=false
  start(){
    if(this.unavailable)return
    try{
      if(!this.audio){
        this.audio=new AudioContext({latencyHint:'interactive'})
        this.band=new Orchestra(this.audio)
        this.band.volume(this.music,this.effects)
        this.timer=window.setInterval(this.tick,64)
      }
      if(this.audio.state==='suspended')void this.audio.resume().catch(()=>{})
      this.tick()
    }catch{this.unavailable=true}
  }
  private tick=()=>{
    if(!this.audio || !this.band || this.audio.state!=='running' || !this.music)return
    const now=this.audio.currentTime
    this.next=Math.max(now+.008,this.next)
    while(this.next<now+.235){
      this.next+=this.band.step(this.track,this.step++,this.next)
    }
  }
  play=(name:string)=>{
    if(!this.audio || !this.band || !this.effects)return
    const now=this.audio.currentTime
    if(now-(this.lastCue[name]??-1)<(name==='move'?.35:.06))return
    this.lastCue[name]=now
    this.band.cue(name,now+.005)
  }
  changeTrack=(name:string)=>{
    if(!isTrack(name) || this.track===name)return
    this.track=name
    this.step=0
    this.next=(this.audio?.currentTime??0)+.19
  }
  finale(name:string,seconds:number,afterword:string){
    if(!name||!isTrack(name)){this.lastCoda=0;return}
    const replay=!afterword&&seconds<this.lastCoda-.2
    if(this.track==='ending'||replay){
      this.track=name
      this.step=0
      this.next=(this.audio?.currentTime??0)+.12
    }
    this.lastCoda=seconds
  }
  volume(music:number,effects:number){
    this.music=music
    this.effects=effects
    this.band?.volume(music,effects)
  }
  suspend(hidden:boolean){
    if(!this.audio)return
    if(hidden)void this.audio.suspend().catch(()=>{})
    else void this.audio.resume().catch(()=>{})
  }
  dispose(){
    clearInterval(this.timer)
    void this.audio?.close().catch(()=>{})
  }
}
