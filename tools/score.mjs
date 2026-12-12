/** Render a bespoke 60-second cue sheet from the same instruments as the game. */
import {mkdirSync, writeFileSync} from 'node:fs'
import {browser} from './chromium.mjs'
mkdirSync('tmp/reel',{recursive:true})
const b=await browser()
try{
  const p=await b.newPage({acceptDownloads:true})
  p.on('console',m=>console.log('browser:',m.text().slice(0,160)))
  await p.route('**/score.wav',async route=>{
    const body=route.request().postDataBuffer()
    if(!body||body.length!==11520044)throw new Error('Invalid audio data')
    writeFileSync('tmp/reel/score.wav',body)
    await route.fulfill({status:200,body:'ok'})
  })
  await p.goto((process.env.FILM_URL||'http://127.0.0.1:5173/')+'tools/record.html')
  await p.evaluate(async()=>{
    const {Orchestra,beatSeconds}=await import('/src/shell/music.ts')
    const rate=48000,duration=60,offline=new OfflineAudioContext(2,duration*rate,rate)
    const band=new Orchestra(offline)
    band.volume(75,61)
    // Queue a few bars at a time. Scheduling the entire piece up front
    // makes the browser process thousands of dormant Web Audio nodes.
    const events=[]
    function passage(track,t,until,step=0){
      while(t<until){
        const index=step++,time=t
        events.push({time,play:()=>band.step(track,index,time)})
        t+=beatSeconds(track)
      }
    }
    passage('quay',.06,9.75)
    passage('belfry',10,12.1)
    passage('walk',12.1,24.85)
    passage('ending',25,29.77,18)
    passage('quay',30,37.85,48)
    passage('battle',38,44.86)
    passage('post',45,47.93)
    passage('boss',48,52.86)
    passage('sails',53,58.86)
    for(const [name,time] of [['gate',0],['page',10],['page',12],['rank',24.95],['gate',30],
      ['page',35.5],['shield',36.8],['pause',38],['magic',40.05],['shield',41.55],['gate',45],['danger',48],['gate',53],['victory',57.5]]){
      events.push({time,play:()=>band.cue(name,time)})
    }
    events.sort((a,b)=>a.time-b.time)
    const schedule=end=>{while(events.length&&events[0].time<end)events.shift().play()}
    schedule(4)
    const pending=[]
    for(let start=4;start<60;start+=4){
      pending.push(offline.suspend(start).then(()=>{
        schedule(start+4)
        return offline.resume()
      }))
    }
    const result=offline.startRendering()
    await Promise.all(pending)
    const buf=await result
    console.log('Mixed, beginning encoding',performance.now())
    const len=buf.length,bytes=4*len
    const ab=new ArrayBuffer(44+bytes)
    const v=new DataView(ab)
    const tag=(i,s)=>{for(let n=0;n<s.length;n++)v.setUint8(i+n,s.charCodeAt(n))}
    tag(0,'RIFF');v.setUint32(4,36+bytes,true);tag(8,'WAVEfmt ')
    v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true)
    v.setUint32(24,rate,true);v.setUint32(28,rate*4,true);v.setUint16(32,4,true)
    v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,bytes,true)
    for(let c=0;c<2;c++){
      const samples=buf.getChannelData(c)
      for(let i=0;i<len;i++){
        const value=Math.max(-1,Math.min(1,samples[i]))*Math.min(1,(len-i)/(rate*1.3))
        v.setInt16(44+i*4+c*2,Math.round(32767*value),true)
      }
    }
    const response=await fetch('./score.wav',{method:'POST',body:ab})
    if(!response.ok)throw new Error('Failed to write audio')
  })
}finally{await b.close()}
