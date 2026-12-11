import {mkdirSync,statSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {prefix,elapsed,creditLines} from './credits.mjs'
const dir='public/media'
mkdirSync(dir,{recursive:true})
const list=process.argv.slice(2)
if(!list.length||list.length%2!==0)throw new Error('Expected pairs of label and path')
const hours=elapsed()/60
for(let i=0;i<list.length;i+=2){
  const label=list[i],path=list[i+1]
  if(!/^[\w-]+$/.test(label)||!path.endsWith('.png'))throw new Error('Expected a PNG and a simple label')
  const minutes=elapsed(statSync(path).mtimeMs)
  const names=dir+'/'+prefix+'-'+label
  copyFileSync(path,names+'.png')
  const filters=['pad=max(iw\\,700):ih+108:(ow-iw)/2:0:color=black',...creditLines(minutes,hours)]
  execFileSync('ffmpeg',['-v','error','-y','-i',path,'-vf',filters.join(','),'-frames:v','1',names+'-Showcase.png'])
  console.log(label,'original and showcase',minutes.toFixed(2),'min')
}
