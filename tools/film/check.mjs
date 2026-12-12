/** Decode each release export. Check timing, soundtrack, long black frames and
 * take a visual contact sheet at all edit boundaries for human review. */
import {execFileSync,spawnSync} from 'node:child_process'
import {strict as check} from 'node:assert'
import {mkdirSync,statSync,writeFileSync} from 'node:fs'
import {prefix} from './credits.mjs'
const dir='tmp/reel/checks'
mkdirSync(dir,{recursive:true})
const formats=process.argv[2]?[process.argv[2]]:['1000x1200','1600x1000']
for(const format of formats)for(const [suffix,label] of [['','original'],['-Showcase','credited']]){
  const filename='public/media/'+prefix+'-'+format+suffix+'.mp4'
  const [width,height]=format.split('x').map(Number)
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height,codec_name,pix_fmt,nb_frames,duration,avg_frame_rate,sample_rate,channels','-of','json',filename],{encoding:'utf8'}))
  const [v,a]=info.streams
  check.equal(v.width,width);check.equal(v.height,height);check.equal(v.pix_fmt,'yuv420p')
  check.equal(v.codec_name,'h264');check.equal(v.avg_frame_rate,'24/1');check.equal(+v.nb_frames,1440)
  check.equal(+v.duration,60);check.equal(a.codec_name,'aac');check.equal(+a.sample_rate,48000)
  check.equal(a.channels,2);check.ok(Math.abs(+a.duration-60)<.05)
  const shots=[.5,3,5,7.35,10.5,12.5,16,20,24.4,26.7,29.7,31.4,34,37.4,41.5,43.9,45.8,49,51.6,53.2,55,57.2,57.9,59.3]
  const sheet=dir+'/'+format+'-'+label+'.jpg'
  const choose="select='"+shots.map(t=>'eq(n,'+Math.floor(t*24)+')').join('+')+"'"
  const scale=width>height?'scale=416:260':'scale=280:336'
  const result=spawnSync('ffmpeg',['-nostdin','-y','-hide_banner','-nostats','-threads','2','-i',filename,
    '-filter_threads','2','-vf','blackdetect=d=.16:pix_th=.04:pic_th=.985,'+choose+','+scale+',tile=4x6:padding=3:color=black',
    '-frames:v','1','-q:v','2',sheet,'-vn','-af','volumedetect','-f','null','-'],{encoding:'utf8'})
  writeFileSync(sheet+'.log',result.stderr)
  if(result.status)throw Error(result.stderr.slice(-1100))
  const peak=Number(result.stderr.match(/max_volume: ([-.\d]+) dB/)?.[1])
  const mean=Number(result.stderr.match(/mean_volume: ([-.\d]+) dB/)?.[1])
  check.ok(peak<0&&mean>-40,'Check soundtrack peak and mean')
  check.ok(!result.stderr.includes('black_start:'),'Review black frames '+sheet)
  const bytes=statSync(filename).size
  check.ok(bytes<96*1048576,'Check file size before publication')
  const summary={format,label,bytes,frames:+v.nb_frames,seconds:+v.duration,soundtrackSeconds:+a.duration,peak,mean}
  writeFileSync(sheet+'.json',JSON.stringify(summary))
  console.log(JSON.stringify(summary))
}
