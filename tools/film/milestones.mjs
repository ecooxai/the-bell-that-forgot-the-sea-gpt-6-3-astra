/** Retain the exact rehearsal frames used by both edits. The project records
 * screen capture timestamps directly. Other owners' visual proofs use the
 * source PNG's original modification time, preserved on the first copy. */
import {existsSync,mkdirSync,readFileSync,statSync,copyFileSync,utimesSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {elapsed,prefix,creditLines} from './credits.mjs'
const folder='tmp/reel/history'
mkdirSync(folder,{recursive:true})
const list=readFileSync('tmp/iterations/index.jsonl','utf8').trim().split('\n').map(row=>JSON.parse(row))
const frames=[],hours=elapsed()/60
function add(tag,title,label,hint,source){
  const match=list.find(row=>row.tag===tag&&row.title===title)
  const path=match?.shot||source
  const file=String(frames.length+1).padStart(2,'0')+'-'+tag+'.png'
  const copy=folder+'/'+file
  const credit=file.replace('.png','-Showcase.png')
  if(!existsSync(copy)){
    copyFileSync(path,copy)
    const {mtime}=statSync(path)
    utimesSync(copy,mtime,mtime)
  }
  const ms=match?Date.parse(match.utc):statSync(copy).mtimeMs
  const utc=new Date(ms).toISOString(),minutes=+elapsed(ms).toFixed(3)
  if(minutes<=0||frames.length&&minutes<=frames.at(-1).minutes)throw new Error('Review timeline at '+file)
  const sha256=createHash('sha256').update(readFileSync(copy)).digest('hex')
  const filters=['pad=max(iw\\,700):ih+108:(ow-iw)/2:0:color=black',...creditLines(minutes,hours)]
  execFileSync('ffmpeg',['-v','error','-y','-threads','2','-i',copy,'-filter_threads','2','-vf',filters.join(','),'-frames:v','1',folder+'/'+credit])
  frames.push({tag,title,label,hint,utc,minutes,file,credit,sha256,source:path,clock:match?'capture index':'original file time'})
}
add('i01','title','First silhouettes','Blocking the opening shot')
add('casting','title','The three travelers','Original character rigs')
add('i02','title','Kite Quay','The harbor takes shape')
add('hudA','play','Party controls','Selecting all three travelers')
add('impact','battle','Tactical combat','Marks and area effects','tmp/review/v2/local-impact.png')
add('lower','post','The Sunken Post','A hidden postal route','tmp/review/v2/post-lower.png')
add('choir','ending','A fork in the story','Four possible endings','tmp/epilogues/choir5.png')
add('story-camera','quay','A closer look','Conversations at eye level')
add('crane','puzzle','The paper crane','A clue in the plum tree','tmp/review2/release05/quay-plum.png')
add('gallery','cast','The cast gallery','Six motions per character','tmp/atelier/gallery/webgpu-1366-nagi.png')
add('architecture','quay','A harbor in the sky','The ferry below the quay','tmp/reel/portraits/KiteQuay-wide.png')
add('bonds','ren','A promise to keep','Ren chooses a lasting oath','tmp/bond-ui/ren-phone.png')
add('ferry','letter','The lower landing','A letter under the rope','tmp/landing/letter-390.png')
add('counterseal','post','The counterseal','Hold gold to protect the party','tmp/reel/counterseal.png')
add('harbor','lamp','The harbor light','Turn the beam to meet the marks','tmp/reel/harbor.png')
const data=JSON.stringify(frames,null,2)+'\n'
writeFileSync(folder+'/index.json',data)
writeFileSync('agent/evidence/milestones.json',data)
const zip='../'+'../../public/media/'+prefix+'-Milestones.zip'
execFileSync('python3',['-c',`import sys,zipfile
with zipfile.ZipFile(sys.argv[1], 'w', compression=zipfile.ZIP_STORED) as z:
 for entry in sys.argv[2:]:
  z.write(entry)
 print('Archived',len(z.infolist()),'files')`,zip,'index.json',...frames.flatMap(row=>[row.file,row.credit])],{cwd:folder,stdio:'inherit'})
console.log(frames.map(frame=>frame.tag+' +'+frame.minutes+'min').join(' | '))
