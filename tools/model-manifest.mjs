/** Write a compact source-of-record for the binary files in the gallery. */
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'

const {files}=JSON.parse(readFileSync('tmp/atelier/roundtrip/models.json','utf8'))
assert.equal(files.length,9)
function verify(file){
  const binary=readFileSync('public/media/models/'+file)
  assert(binary.equals(readFileSync('tmp/models/'+file)),'Mismatched file '+file)
  return {file,bytes:binary.length,sha256:createHash('sha256').update(binary).digest('hex')}
}
const characters={}
const models=files.map(({file,bytes,meshes,animations})=>{
  const info=verify(file)
  assert.equal(bytes,info.bytes)
  const subject=file.split('-')[1]
  if(!file.endsWith('-Showcase.glb')||subject==='Cast'){
    characters[subject]={meshes,seconds:Object.fromEntries(animations.map(a=>[a.name,a.duration]))}
  }else{
    assert.deepEqual(meshes,characters[subject].meshes)
    assert.deepEqual(animations.map(a=>a.duration),Object.values(characters[subject].seconds))
  }
  return info
})
const turntables=['','-Showcase'].map(suffix=>{
  const file='Aoi-Turntable-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS'+suffix+'.mp4'
  const details=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
    'stream=width,height,nb_frames,r_frame_rate,duration,codec_name','-of','json','public/media/models/'+file]))
  const stream=details.streams[0]
  assert.equal(stream.width,1600);assert.equal(stream.height,suffix?1000:844)
  assert.equal(Number(stream.nb_frames),480);assert.equal(Number(stream.duration),20)
  return {...verify(file),...stream}
})
const catalog={title:'The Bell That Forgot the Sea',creator:'GPT-6.3 Astra · ChatGPT Subagents',
  tools:['WTRuby','Three.js','WebGPU','FFmpeg'],publicPath:'media/models/',characters,models,turntables}
writeFileSync('agent/model-manifest.json',JSON.stringify(catalog,null,2)+'\n')
console.log(models.length,'verified GLBs and',turntables.length,'verified turntables')
