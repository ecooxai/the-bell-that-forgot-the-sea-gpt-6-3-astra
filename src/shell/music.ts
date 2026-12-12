/**
 * Composed for Aoi. Each line is eight bars of six eighth notes.
 * Pitch cells count upward through a minor pentatonic scale. A dot sustains
 * the previous pitch, a dash lifts the breath. No files, samples or network.
 */
const quaysong=[
  '2.3.54','3..12.','1.0.12','0...--',
  '2.354.','75.4.2','3..1.2','0...--',
  '5.7.89','7..542','4.2.34','5...--',
  '7.654.','53.2.1','2..1.2','0.....'
]
const glasssong=[
  '--532.','1...2.','4.54.3','2.10..',
  '--213.','4...5.','7..654','2...--',
  '5..765','3.4.5.','8.7.54','3...--',
  '2.1.0.','1..234','53.2.1','0.....'
]
const post=[
  '-0.2.3','1..0..','2.3.4.','5..32.',
  '-3.4.5','7..5..','4.32.1','0...--',
  '5..734','5.4.32','3.2.10','1..2..',
  '4.532.','3..1.2','10.1.2','0.....'
]
const belfry=[
  '0..-3.','2...--','1..-2.','4.....',
  '3..-1.','2...--','0..-1.','0.....'
]
const battle=[
  '2.2353','4-4-54','5.7.54','3.2121',
  '2.2353','4-4-54','5.7.89','7.54.3',
  '2.4.53','2-2-31','0.1.24','5.4343',
  '7.5.43','4-4-21','2.1231','0...--'
]
const finalBattle=[
  '0-20.1','2-32.4','5.4.32','1.2321',
  '0-20.1','2-32.4','75.432','3.1210',
  '5-75.6','7-87.9','8.7.54','5.5454',
  '3-43.2','1-21.3','21.010','0...--'
]
const ending=[
  '2.3.54','3..12.','1.0.12','0...2.',
  '3.4.5.','7..8.7','5.43.2','5.....',
  '--532.','1...2.','4.54.3','2.10..',
  '2.354.','75.4.2','3..1.2','0.....'
]
// Four codas recall the same three-note call. The tide descends, the courier
// leaves space in the phrase, the choir answers, and the sails climb an octave.
const shore=['5.32.1','0.....','3.21.0','2..---','50.21.','3..210','1...2.','0.....']
const courier=['-2.354','3...--','2.3.4.','1.....','3.245.','3..1.2','1...--','0.....']
const choir=['0.235.','3.5.7.','8.7.54','5...--','3.5.72','5.7.8.','9.8.75','7.....']
const sails=['0.2.35','7..532','4.3.57','8.75.3','2.3.57','8.97.5','7.53.4','5.....']
const progressions={
  quay:  {bpm:102, lead:quaysong,    bass:[0,-2,-3,-1,0,-4,-2,0], transpose:0},
  walk:  {bpm:86,  lead:glasssong,   bass:[-2,-4,-3,0,-2,-1,-3,0], transpose:5},
  post:  {bpm:81,  lead:post,        bass:[-3,-2,-4,0,-3,-1,-4,0], transpose:-2},
  belfry:{bpm:76,  lead:belfry,      bass:[0,-3,-1,-4,-2,-3,-1,0], transpose:-5},
  battle:{bpm:143, lead:battle,      bass:[0,0,-2,-1,0,-4,-2,-1], transpose:0},
  boss:  {bpm:158, lead:finalBattle, bass:[0,-4,-3,0,-2,-3,-1,0], transpose:-2},
  shore: {bpm:79,  lead:shore,       bass:[0,-2,-4,0,-3,-4,-1,0], transpose:0},
  courier:{bpm:84, lead:courier,     bass:[-3,-2,-1,-4,-2,-3,-1,0], transpose:-5},
  choir: {bpm:96,  lead:choir,       bass:[0,-3,-2,0,-2,-1,-4,0], transpose:0},
  sails: {bpm:113, lead:sails,       bass:[0,-2,-3,-1,-4,-3,-2,0], transpose:5},
  ending:{bpm:94,  lead:ending,      bass:[0,-2,-3,-1,0,-4,-2,0], transpose:5},
}
export type Track=keyof typeof progressions
export const isTrack=(s:string):s is Track=>Object.prototype.hasOwnProperty.call(progressions,s)
export const beatSeconds=(track:Track)=>30/progressions[track].bpm
const scale=[0,3,5,7,10]
const pitch=(degree:number,offset=0)=>293.664768*2**((scale[(degree%5+5)%5]+offset)/12+Math.floor(degree/5))
const rand=(n:number)=>{const x=Math.sin(n*338.151+9.97)*137812.53;return x-Math.floor(x)}
type Context=BaseAudioContext

/** A short, deterministic early-reflection field keeps distant bells soft. */
function space(ctx:Context) {
  const ir=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*1.85),ctx.sampleRate)
  for(let channel=0;channel<2;channel++){
    const y=ir.getChannelData(channel)
    let last=0
    for(let i=0;i<y.length;i++){
      const t=i/ctx.sampleRate
      last=(last*.32+(rand(i+channel*y.length)-.5)*.68)
      y[i]=t<.024?0:last*Math.exp(-t*3.3)
    }
  }
  const reverb=ctx.createConvolver()
  reverb.buffer=ir
  return reverb
}
function gain(ctx:Context,level:number){
  const node=ctx.createGain()
  node.gain.value=level
  return node
}

export class Orchestra {
  readonly themes:GainNode
  readonly effects:GainNode
  private readonly noise:AudioBuffer
  constructor(private ctx:Context){
    this.themes=gain(ctx,.45)
    this.effects=gain(ctx,.6)
    const bus=gain(ctx,1.24),wet=gain(ctx,.33)
    const limiter=ctx.createDynamicsCompressor()
    limiter.threshold.value=-12
    limiter.ratio.value=5
    limiter.attack.value=.004
    limiter.release.value=.19
    const room=space(ctx)
    this.themes.connect(room)
    this.effects.connect(room)
    room.connect(wet).connect(bus)
    this.themes.connect(bus)
    this.effects.connect(bus)
    bus.connect(limiter).connect(ctx.destination)
    this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const y=this.noise.getChannelData(0)
    for(let i=0;i<y.length;i++)y[i]=2*rand(i+19)-1
  }
  volume(music:number,sfx:number){
    this.themes.gain.setTargetAtTime(music/100,this.ctx.currentTime,.028)
    this.effects.gain.setTargetAtTime(sfx/100,this.ctx.currentTime,.028)
  }
  /** Single damped harmonic. Frequency and gain envelopes have independent durations. */
  private tone(bus:AudioNode,t:number,f:number,level:number,hold:number,attack=.004,pan=0,endHz=f,type:OscillatorType='sine'){
    const ctx=this.ctx,src=ctx.createOscillator(),amp=gain(ctx,0)
    src.type=type
    src.frequency.setValueAtTime(f,t)
    if(endHz!==f)src.frequency.exponentialRampToValueAtTime(endHz,t+Math.min(hold*.8,.18))
    amp.gain.setValueAtTime(0,t)
    amp.gain.linearRampToValueAtTime(level,t+attack)
    amp.gain.exponentialRampToValueAtTime(.00006,t+hold+attack)
    src.connect(amp)
    if(pan){
      const pos=ctx.createStereoPanner()
      pos.pan.value=pan
      amp.connect(pos).connect(bus)
    }else amp.connect(bus)
    src.start(t)
    src.stop(t+hold+attack+.03)
  }
  private breath(bus:AudioNode,t:number,f:number,level:number,duration:number){
    const ctx=this.ctx,src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=gain(ctx,0)
    src.buffer=this.noise
    filter.type='bandpass';filter.frequency.value=f;filter.Q.value=1.1
    amp.gain.setValueAtTime(0,t)
    amp.gain.linearRampToValueAtTime(level,t+.015)
    amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
    src.connect(filter).connect(amp).connect(bus)
    src.start(t);src.stop(t+duration+.01)
  }
  private bell(bus:AudioNode,t:number,f:number,v:number,pan=0,length=1){
    this.tone(bus,t,f,v,length,.008,pan)
    this.tone(bus,t,f*2.008,v*.23,length*.61,.005,pan)
    this.tone(bus,t,f*3.92,v*.058,length*.26,.004,pan)
  }
  private pluck(t:number,f:number,v:number,pan=0){
    this.tone(this.themes,t,f*1.008,v,.93,.008,pan,f,'triangle')
    this.tone(this.themes,t,f*2.001,v*.26,.39,.004,pan)
  }
  private drum(t:number,v:number){
    this.tone(this.themes,t,140,v,.46,.003,0,56)
    this.tone(this.themes,t,220,v*.37,.19,.002,0,88,'triangle')
    this.breath(this.themes,t,430,v*.4,.14)
  }
  /** Schedule one score event. The returned duration is in seconds. */
  step(track:Track,index:number,t:number){
    const tune=progressions[track]
    const beat=beatSeconds(track),bar=Math.floor(index/6),i=index%6
    const pos=bar%tune.lead.length,cycle=Math.floor(bar/tune.lead.length)
    const chord=tune.bass[bar%tune.bass.length],offset=tune.transpose
    const f=(degree:number)=>pitch(degree,offset)
    const active=track==='boss'||track==='battle'
    const quiet=track==='belfry'||track==='courier'
    const airy=['walk','ending','post','sails','choir'].includes(track)
    const voice=this.themes
    const wobble=(rand(index+88)-.5)*.013
    if(i===0){
      this.tone(voice,t,f(chord-10),active?.22:.15,beat*9,.12,0,undefined,'triangle')
      this.tone(voice,t+.024,f(chord-7),.083,beat*8,.3,.25)
      if(!active)this.tone(voice,t+.031,f(chord-5)*1.001,.065,beat*9,.34,-.17)
      if((pos===0||pos===8)&&!active)this.bell(voice,t,f(quiet?-5:5),quiet?.19:.058,.24,4.5)
    }
    if(active){
      if(i===0||i===3||i===5&&bar%2)this.drum(t,i===0?.23:.16)
      if(i===1||i===4)this.breath(voice,t+.01,3400,.052,.105)
      if(i===3&&bar%2===1)this.breath(voice,t,1150,.17,.25)
      if(i===0||i===2||i===4)this.pluck(t,f(chord-5),.1,-.31)
    }
    const prog=bar%2===0?[-5,-2,0,2,0,-2]:[-5,-2,2,3,0,-2]
    if(!quiet||i===0||i===3){
      const degree=chord+prog[i]
      const vel=(i%3===0?.098:.059)*(.86+.28*rand(index))
      this.pluck(t+.015+wobble,f(degree),vel,-.4+.13*i)
      if(airy&&i===4)this.bell(voice,t+.026,f(degree+5),.036,.45,1.22)
    }
    const phrase=tune.lead[pos],note=phrase[i]
    if(note!=='.'&&note!=='-'){
      let length=1
      while(phrase[i+length]==='.')length++
      const k=Number(note),hz=f(k),v=(i===0?.16:.135)*(.9+.2*rand(index+10))
      const delay=active?.005:.026
      const dt=t+delay+wobble
      if(active || cycle%2===1 && !quiet){
        const attack=.026
        this.tone(voice,dt,hz*.984,v,beat*length*1.75+.33,attack,-.12,hz,'triangle')
        this.tone(voice,dt+.007,hz*2.001,v*.18,beat*length+.21,attack,-.08)
        this.breath(voice,dt,2400,.035,.14)
      }else this.bell(voice,dt,hz,quiet?v*.74:v,.11,beat*length+1.15)
      if(track==='choir'&&i%2===0){
        this.tone(voice,dt+.086,f(k-2),.053,beat*length+.78,.17,-.48)
        this.tone(voice,dt+.155,f(k-5),.065,beat*length+1.05,.19,.43)
      }
      if(track==='shore'&&i===0)this.breath(voice,t,720,.041,.94)
      if((pos>=8&&i%3===0 || track==='boss'&&i===0)&&k>=2)
        this.tone(voice,dt+.014,f(k-3),.047,beat*length+1,.1,-.34)
    }
    return beat
  }
  cue(name:string,t:number){
    const bus=this.effects
    const chime=(a:number[],v=.13,d=.1,l=.8)=>a.forEach((n,i)=>this.bell(bus,t+d*i,pitch(n),v,0,l))
    switch(name){
      case 'tap':this.tone(bus,t,768,.096,.14,.002,0,604);this.tone(bus,t+.028,1152,.04,.09);break
      case 'no':this.tone(bus,t,310,.09,.25,.003,0,172,'triangle');break
      case 'page':this.breath(bus,t,1600,.11,.18);this.breath(bus,t+.054,1050,.095,.14);break
      case 'pause':chime([4,2],.086,.05,.33);break
      case 'move':this.tone(bus,t,466,.077,.14,.003,0,622);break
      case 'loot':chime([3,7,8],.098,.078,.61);break
      case 'rank':chime([2,3,5,7,9],.13,.082,1.05);break
      case 'hit':this.breath(bus,t,390,.29,.19);this.tone(bus,t,171,.19,.18,.002,0,69,'triangle');break
      case 'shield':this.bell(bus,t,521,.13,0,.26);this.breath(bus,t,1820,.13,.18);break
      case 'magic':this.tone(bus,t,294,.13,.47,.024,.18,1174);chime([3,5,8],.09,.069,.58);break
      case 'heal':chime([2,5,7],.098,.13,1.05);break
      case 'danger':this.tone(bus,t,178,.19,.48,.023,0,104,'triangle');this.tone(bus,t+.15,155,.14,.32,.008,0,84);break
      case 'victory':chime([0,2,3,5,7,10],.15,.11,1.65);break
      case 'defeat':chime([2,0,-2,-5],.14,.23,1.34);break
      case 'gate':this.bell(bus,t,pitch(-5),.26,.14,2.55);chime([0,3,5],.11,.18,2.1);break
    }
  }
}
