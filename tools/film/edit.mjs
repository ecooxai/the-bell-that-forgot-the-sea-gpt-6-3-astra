/**
 * Assemble fixed-step shots and genuine milestone captures. A proof stays in
 * tmp. Release edits reject incomplete captures and unknown time metadata.
 */
import {mkdirSync,readFileSync,writeFileSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {elapsed,prefix,text,creditLines} from './credits.mjs'
const [format='tall',flag]=process.argv.slice(2)
const proof=flag==='--proof'
const [w,h]=format==='tall'?[1000,1200]:[1600,1000]
if(!['tall','wide'].includes(format))throw new Error('Expected tall or wide')
const work='tmp/reel/'+format
const exportDir=proof?work+'/proof':'public/media'
const hours=process.env.WORK_HOURS?Number(process.env.WORK_HOURS):elapsed()/60
mkdirSync(exportDir,{recursive:true})
const shots=[]
const load=file=>JSON.parse(readFileSync(file,'utf8'))
const addClip=(scene,caption)=>{
  const data=load(work+'/'+scene+'/capture.json')
  if(!proof&&(data.count!==data.frames||data.width!==w||data.height!==h))throw new Error('Incomplete shot '+scene)
  shots.push({scene,direct:data.direct,caption,frames:data.count,minutes:data.minutes})
}
const history=load('agent/evidence/milestones.json').map(row=>({...row,shot:'tmp/reel/history/'+row.file}))
const first=history.find(s=>s.tag==='i01'&&s.title==='title')
if(!first)throw new Error('Missing first capture')
const milestone=(record,label,hint,frames,card=false)=>{
  if(!record.shot||!record.minutes)throw new Error('Missing image time for '+label)
  shots.push({still:record.shot,minutes:record.minutes,caption:[label,hint],frames,card})
}
if(proof){
  addClip('heroes',['The island of Aoi','Three travelers. One forgotten tide.'])
  milestone(first,'First iteration','Kite Quay takes shape',48,true)
  milestone(first,'01   /   First silhouettes','Camera and composition',24)
}else{
  addClip('title')
  addClip('coast',['Kite Quay','A harbor high above the sea'])
  addClip('ferry')
  milestone(first,'First iteration','The opening scene',48,true)
  const edits=history
  if(!edits.length||edits[0].tag!=='i01')throw new Error('Every edit begins with iteration one')
  let n=0
  for(const [i,cut] of edits.entries()){
    const source=history.find(s=>s.tag===cut.tag&&s.title===cut.title)
    if(!source)throw new Error('Unknown capture '+cut.tag+' '+cut.title)
    const frames=3*Math.round((i+1)*104/edits.length)-n
    n+=frames
    milestone(source,String(i+1).padStart(2,'0')+'   /   '+cut.label,cut.hint,frames)
  }
  addClip('heroes',['Final iteration','Nagi, Ren and Mio'])
  addClip('walk',['Glassreed Walk','Explore the garden under salt'])
  addClip('bond')
  addClip('battle')
  addClip('post',['The Sunken Post','Follow a hidden route below the quay'])
  addClip('keeper',['The Hollow Belfry','Face the Keeper of the last bell'])
  addClip('ending',['A choice at the bell','Four ways to answer the sea'])
  addClip('finale')
  if(shots.reduce((total,s)=>total+s.frames,0)!==1440)throw new Error('Expected 60 seconds at 24 fps')
}
const timing=shots.map(({scene,still,frames,minutes})=>({scene,still,frames,minutes}))
writeFileSync(work+'/edit.json',JSON.stringify({hours,timing},null,2))
function ffmpeg(args){
  execFileSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit'})
}
const ids=['clean','credit']
for(const [i,shot] of shots.entries()){
  const input=shot.still?['-loop','1','-framerate','24','-i',shot.still]:shot.direct?['-i',work+'/'+shot.scene+'/video.ivf']:['-framerate','24','-i',work+'/'+shot.scene+'/%04d.jpg']
  const common=[]
  if(shot.still&&!shot.card){
    const horizontal=w>h
    const rect=horizontal?{w:960,h:824,x:598,y:34}:{w:880,h:862,x:60,y:208}
    const top=horizontal?327:44
    const left=horizontal?68:64
    const [number,label]=shot.caption[0].split('   /   ')
    const step=Number(number)
    common.push(
      'scale='+rect.w+':'+rect.h+':force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos',
      'pad='+w+':'+h+':'+rect.x+'+('+rect.w+'-iw)/2:'+rect.y+'+('+rect.h+'-ih)/2:color=0x10263f',
      text('AOI    /    IN DEVELOPMENT    '+number+' of '+String(history.length),left,top,19,'0x87dacc'),
      text(label,left-2,top+40,49,'white','Liberation Serif'),
      text(shot.caption[1],left,top+108,25,'0xffda94'))
    const barY=horizontal?top+172:top+146
    for(let segment=0;segment<history.length;segment++){
      common.push('drawbox=x='+(left+segment*36)+':y='+barY+':w=30:h=3:c='+(segment<step?'0xf4c063':'0x315371')+':t=fill')
    }
  }else if(shot.still){
    common.push('scale='+w+':'+(h-108)+':force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos',
      'pad='+w+':'+h+':(ow-iw)/2:(oh-108-ih)/2:color=0x122844')
  }
  common.push('setsar=1','scale=iw:ih:in_range=auto:out_range=tv:out_color_matrix=bt709','format=yuv420p',
    'setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709')
  if(shot.card){
    common.push('drawbox=x=0:y=0:w=iw:h=ih:c=0x0e243e@0.88:t=fill',
      text(shot.caption[0],'(w-tw)/2','h*.40',69,'white','Liberation Serif'),
      text(shot.caption[1],'(w-tw)/2','h*.40+94',30,'0xf8cf7b'),
      'drawbox=x=iw/2-38:y=ih*.40-33:w=76:h=3:c=0xf2c66f:t=fill')
  }else if(shot.caption&&!shot.still){
    common.push('drawbox=x=36:y=40:w=620:h=116:c=0x10283e@0.90:t=fill',
      'drawbox=x=36:y=40:w=5:h=116:c=0xf1be56:t=fill',
      text(shot.caption[0],64,57,40,'white','Liberation Serif'),
      text(shot.caption[1],65,112,23,'0xf7d893'))
  }
  if(shot.scene==='bond'){
    // This note appears only once the input recording verifies the ward.
    const show=":enable='gte(n,96)'"
    common.push('drawbox=x=iw/2-158:y=ih*.166:w=316:h=66:c=0x10283e@0.92:t=fill'+show,
      text('Nagi   +18 ward','(w-tw)/2','h*.166+17',31,'0xf8cf7b','Liberation Sans',show))
  }
  if(!proof&&i===shots.length-1)common.push('fade=t=out:start_frame='+(shot.frames-14)+':nb_frames=14')
  const graph='[0:v]'+common.join(',')+',split=2[clean][copy];[copy]'+creditLines(shot.minutes,hours).join(',')+'[credit]'
  const outputs=ids.flatMap(id=>['-map','['+id+']','-frames:v',String(shot.frames),'-an','-c:v','libx264',
    '-threads','3','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-video_track_timescale','24000',work+'/'+id+i+'.mp4'])
  ffmpeg([...input,'-filter_complex_threads','2','-filter_complex',graph,...outputs])
  console.log(i+1,'of',shots.length,shot.scene||shot.still,shot.frames)
}
for(const id of ids){
  const filename=exportDir+'/'+prefix+'-'+w+'x'+h+(id==='credit'?'-Showcase':'')+'.mp4'
  writeFileSync(work+'/'+id+'.txt',shots.map((_,i)=>"file '"+id+i+".mp4'").join('\n')+'\n')
  ffmpeg(['-f','concat','-safe','0','-i',work+'/'+id+'.txt','-i','tmp/reel/score.wav','-map','0:v:0','-map','1:a:0',
    '-c:v','copy','-c:a','aac','-af','volume=5.3dB','-b:a','192k','-movflags','+faststart','-t',String(shots.reduce((n,s)=>n+s.frames,0)/24),filename])
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height,codec_name,nb_frames,duration,avg_frame_rate','-of','json',filename],{encoding:'utf8'}))
  const v=info.streams[0],a=info.streams[1]
  if(v.width!==w||v.height!==h||v.codec_name!=='h264'||a.codec_name!=='aac'||!proof&&(+v.nb_frames!==1440||Math.abs(+v.duration-60)>.003||Math.abs(+a.duration-60)>.05))throw new Error(JSON.stringify(info))
  console.log(filename,Math.round(statSync(filename).size/1024)+' KiB',JSON.stringify(info.streams))
}
