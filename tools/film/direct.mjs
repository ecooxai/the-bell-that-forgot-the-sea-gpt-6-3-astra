import {mkdirSync,writeFileSync} from 'node:fs'
/** Capture a WebGPU/WebGL surface without screenshot readback or base64 logging.
 * Frames are produced at deterministic game timestamps, independently of host speed. */
export async function setupDirect(page,dir){
  mkdirSync(dir,{recursive:true})
  await page.route('**/local-film/**',async route=>{
    const name=new URL(route.request().url()).pathname.split('/').pop()
    if(!/^[A-Za-z0-9_-]+[.](ivf|webm|jpg)$/.test(name))throw Error('Invalid temporary clip name')
    const bytes=route.request().postDataBuffer()
    if(!bytes?.length)throw Error('Capture produced no bytes')
    writeFileSync(dir+'/'+name,bytes)
    await route.fulfill({status:200,body:'stored'})
  })
}
export async function captureDirect({method,count,name,rate=24}){
  const canvas=document.querySelector('#view')
  const {width,height}=canvas
  const put=async(suffix,data)=>{
    const result=await fetch('/local-film/'+name+suffix,{method:'POST',body:data})
    if(!result.ok)throw Error('Capture stream failed')
  }
  let frames=0,encoded=0,started=performance.now()
  if(method==='jpeg'){
    let first,last
    for(let i=0;i<count;i++){
      window.take(i)
      const bytes=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96))
      if(i===0)first=bytes
      last=bytes
      frames++
    }
    encoded=performance.now()-started
    await put('-first.jpg',first)
    await put('-last.jpg',last)
  }else if(method==='record'){
    const stream=canvas.captureStream(rate)
    const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:15500000})
    const chunks=[]
    rec.ondataavailable=e=>chunks.push(e.data)
    const done=new Promise((resolve,reject)=>{rec.onstop=resolve;rec.onerror=reject})
    rec.start()
    let ms=0
    while(ms<count*1000/rate){
      await new Promise(r=>requestAnimationFrame(r))
      ms=performance.now()-started
      window.take(Math.min(count-1,Math.floor(ms*rate/1000)))
      frames++
    }
    rec.stop()
    await done
    for(const track of stream.getTracks())track.stop()
    encoded=performance.now()-started
    await put('.webm',new Blob(chunks))
  }else {
    if(!window.VideoEncoder)throw Error('No VideoEncoder available on this origin')
    const config={codec:'vp8',width,height,framerate:rate,bitrate:23000000,latencyMode:'realtime'}
    if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('VP8 encoder unavailable')
    const stream=[]
    const header=new ArrayBuffer(32),h=new DataView(header)
    for(const [at,text] of [[0,'DKIF'],[8,'VP80']])for(let i=0;i<4;i++)h.setUint8(at+i,text.charCodeAt(i))
    h.setUint16(6,32,true);h.setUint16(12,width,true);h.setUint16(14,height,true)
    h.setUint32(16,rate,true);h.setUint32(20,1,true);h.setUint32(24,count,true)
    stream.push(header)
    let failed=null
    const enc=new VideoEncoder({
      output(chunk){
        const frame=new ArrayBuffer(chunk.byteLength+12)
        const meta=new DataView(frame)
        meta.setUint32(0,chunk.byteLength,true)
        meta.setUint32(4,frames++,true)
        chunk.copyTo(new Uint8Array(frame,12))
        stream.push(frame)
      },
      error(e){failed=e}
    })
    enc.configure(config)
    for(let i=0;i<count;i++){
      while(enc.encodeQueueSize>2&&!failed)await new Promise(r=>setTimeout(r,2))
      if(failed)throw failed
      window.take(i)
      const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/rate),alpha:'discard'})
      enc.encode(frame,{keyFrame:i%48===0})
      frame.close()
    }
    await enc.flush()
    enc.close()
    if(failed)throw failed
    if(frames!==count)throw Error('Encoded '+frames+' of '+count+' frames')
    encoded=performance.now()-started
    await put('.ivf',new Blob(stream))
  }
  return {name,width,height,count,frames,encodedMs:Math.round(encoded),msPerRequestedFrame:+(encoded/count).toFixed(2),wallMs:Math.round(performance.now()-started)}
}
