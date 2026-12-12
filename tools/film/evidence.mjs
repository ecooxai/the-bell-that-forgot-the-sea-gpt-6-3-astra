/** Preserve the additional development proofs with unmodified originals,
 * capture times, hashes and append-only creator slates. */
import {mkdirSync,statSync,copyFileSync,writeFileSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {prefix,elapsed,creditLines} from './credits.mjs'
const out='tmp/reel/evidence/'
mkdirSync(out,{recursive:true})
const hours=elapsed()/60, entries=[]
const shots={
  'Cast-front':'tmp/atelier/body01-nagi+ren+mio-0.png',
  'Cast-profile':'tmp/atelier/body01-nagi+ren+mio-1.57.png',
  'Cast-back':'tmp/atelier/body01-nagi+ren+mio-3.14.png',
  'Conversations':'tmp/dialogues-check2.jpg',
  'Landing':'tmp/atelier/settle02-nagi+ren+mio-1.197-dead-1.31.png',
  'Four-islands':'tmp/atelier/vistas06.jpg',
  'Reunion':'tmp/atelier/dock05-area0-reunion-0-idle-3.741.png'
}
const inspect=name=>({name,bytes:statSync(out+name).size,sha256:createHash('sha256').update(readFileSync(out+name)).digest('hex')})
for(const [label,path] of Object.entries(shots)){
  const {mtimeMs}=statSync(path)
  const minutes=elapsed(mtimeMs)
  const original=label+path.slice(path.lastIndexOf('.')),credit=label+'-Showcase.png'
  copyFileSync(path,out+original)
  const filters=['format=rgb24','pad=max(iw\\,700):ih+108:(ow-iw)/2:0:color=black',...creditLines(minutes,hours)]
  execFileSync('ffmpeg',['-v','error','-y','-threads','2','-i',path,'-filter_threads','2','-vf',filters.join(','),'-frames:v','1',out+credit])
  entries.push({label,source:path,utc:new Date(mtimeMs).toISOString(),clock:'original file time',minutes:+minutes.toFixed(3),original:inspect(original),showcase:inspect(credit)})
}
const json=JSON.stringify(entries,null,2)+'\n'
writeFileSync(out+'index.json',json)
writeFileSync('agent/evidence/process-frames.json',json)
execFileSync('python3',['-c',`import sys,zipfile
with zipfile.ZipFile(sys.argv[1], 'w', compression=zipfile.ZIP_STORED) as z:
 for name in sys.argv[2:]: z.write(name)
 print('Archived',len(z.infolist()),'files')`,'../../../public/media/'+prefix+'-Evidence.zip','index.json',...entries.flatMap(e=>[e.original.name,e.showcase.name])],{cwd:out,stdio:'inherit'})
