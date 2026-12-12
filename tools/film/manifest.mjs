/** Keep a small, reproducible cut list and evidence manifest in source.
 * The rendered media themselves belong to the static distribution. */
import {createHash} from 'node:crypto'
import {statSync,readFileSync,writeFileSync} from 'node:fs'
import {strict as check} from 'node:assert'
import {start,prefix,elapsed} from './credits.mjs'
const get=name=>JSON.parse(readFileSync(name,'utf8'))
const digest=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const base='https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/media/'
const details=file=>({file,url:base+file,bytes:statSync('public/media/'+file).size,sha256:digest('public/media/'+file)})
const master={project:'The Bell That Forgot the Sea',capturedBy:'GPT-6.3 Astra via ChatGPT collaboration subagents, WTRuby, Three.js and Chromium',
  verifiedUTC:new Date().toISOString(),startUTC:new Date(start).toISOString(),
  export:'H.264 limited range BT.709, 24 fps, 48 kHz stereo AAC. Offline game steps do not measure runtime frame rate.',
  soundtrack:{source:'Procedural Web Audio instruments from the chapter, arranged offline',wavSha256:digest('tmp/reel/score.wav')},
  timing:'10 s current game, 2 s first-iteration card, 13 s production chronology, 5 s final iteration, 30 s game',
  editions:[]}
const historic=get('agent/evidence/milestones.json')
for(const [shape,size] of [['tall','1000x1200'],['wide','1600x1000']]){
  const dir='tmp/reel/'+shape+'/'
  const edit=get(dir+'edit.json')
  const edition={size,hoursAtMastering:+edit.hours.toFixed(4),shots:[],files:[]}
  let frame=0
  for(const shot of edit.timing){
    const timing={startFrame:frame,startSeconds:+(frame/24).toFixed(4),frames:shot.frames,elapsedMinutes:shot.minutes}
    if(shot.scene){
      const raw=get(dir+shot.scene+'/capture.json')
      check.match(raw.revision,/^[a-f0-9]{40}$/)
      check.equal(raw.count,raw.frames);check.equal(raw.frames,shot.frames)
      check.ok(Math.abs(elapsed(Date.parse(raw.utc))-raw.minutes)<.002)
      const source=shot.scene==='harbor'?'Map, letter and two bearing commands, fixed clock':shot.scene==='gold'?'Regular map and combat commands, fixed clock':raw.actions?'Regular map and companion commands, fixed clock':raw.direct?'3D scene, WebCodecs capture':'Browser surface with UI, fixed clock'
      edition.shots.push({...timing,scene:shot.scene,source,revision:raw.revision,utc:raw.utc,actions:raw.actions})
    } else {
      const row=historic.find(x=>shot.still.endsWith('/'+x.file))
      check.ok(row);check.equal(row.sha256,digest(shot.still));check.equal(row.minutes,shot.minutes)
      edition.shots.push({...timing,source:frame===240?'First iteration card':'Original iteration frame',file:row.file,utc:row.utc,sha256:row.sha256})
    }
    frame+=shot.frames
  }
  check.equal(frame,1440)
  const lamp=edition.shots.find(s=>s.scene==='harbor')
  check.equal(lamp.startFrame,1080)
  check.equal(lamp.frames,72)
  check.equal(lamp.actions[1].bearing,1)
  check.equal(lamp.actions[3].label,'Align both marks')
  check.equal(historic.length,15)
  check.equal(edition.shots.find(s=>s.scene==='heroes').startFrame,600)
  check.equal(edition.shots.find(s=>s.scene==='walk').startFrame,720)
  for(const [kind,suffix] of [['original',''],['credited','-Showcase']]){
    const evidence=get('tmp/reel/checks/'+size+'-'+kind+'.jpg.json')
    const file=details(prefix+'-'+size+suffix+'.mp4')
    check.equal(evidence.bytes,file.bytes);check.equal(evidence.seconds,60)
    edition.files.push({...file,...evidence})
  }
  master.editions.push(edition)
}
check.equal(master.editions[0].hoursAtMastering,master.editions[1].hoursAtMastering)
master.evidence=['Milestones','Evidence'].map(name=>details(prefix+'-'+name+'.zip'))
writeFileSync('agent/evidence/films.json',JSON.stringify(master,null,2)+'\n')
console.log('Verified source revisions, timestamps, checksums and timeline in both edits.')
