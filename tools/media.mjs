/**
 * Rehydrate original Aoi media from a full clone's Pages objects. No network
 * or branch change. Existing edits are never replaced. Run at the repo root.
 */
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {lstatSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const path='agent/media-manifest.json'
const mode=process.argv[2]||'restore'
assert(['restore','index','verify'].includes(mode))
const dir='public/media/'
const hash=data=>createHash('sha256').update(data).digest('hex')
const object=data=>createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
const inspect=file=>lstatSync(file,{throwIfNoEntry:false})
function validate(entry,data){
  assert.equal(data.length,entry.bytes,entry.file+' size differs')
  assert.equal(hash(data),entry.sha256,entry.file+' checksum differs')
  assert.equal(object(data),entry.blob,entry.file+' Git object differs')
}
function directory(name){
  const status=inspect(name)
  if(!status&&mode==='restore'){mkdirSync(name);return}
  if(!status?.isDirectory())throw Error('Expected an ordinary directory at '+name)
}
directory('public')
directory('public/media')
directory('public/media/models')
const local=()=>readdirSync(dir,{recursive:true}).filter(file=>!inspect(dir+file).isDirectory()).sort()
const entries=mode==='index'?local().map(file=>{
  assert(inspect(dir+file).isFile())
  const data=readFileSync(dir+file)
  return {file,bytes:data.length,sha256:hash(data),blob:object(data)}
}):JSON.parse(readFileSync(path,'utf8'))
assert(entries.length>0)
const missing=[]
for(const entry of entries){
  const {file,blob}=entry
  assert.match(file,/^(models\/)?Aoi-[a-zA-Z0-9.-]+\.(glb|png|mp4|zip)$/)
  assert.match(blob,/^[a-f0-9]{40}$/)
  const status=inspect(dir+file)
  if(status){
    assert(status.isFile(),'Expected an ordinary file at '+dir+file)
    validate(entry,readFileSync(dir+file))
  }else{
    assert.equal(mode,'restore','Missing '+dir+file)
    try{execFileSync('git',['cat-file','-e',blob],{stdio:'pipe'})}
    catch{throw Error('Media object missing for '+file+'. Use a full clone with origin/gh-pages. For a source ZIP, copy media/ from the separate site ZIP into public/media/. See README.md.')}
    missing.push(entry)
  }
}
if(mode==='index'){
  writeFileSync(path,JSON.stringify(entries,null,2)+'\n')
}else if(mode==='verify'){
  assert.deepEqual(local(),entries.map(entry=>entry.file))
}else for(const entry of missing){
  const data=execFileSync('git',['cat-file','blob',entry.blob],{maxBuffer:entry.bytes+4096})
  validate(entry,data)
  writeFileSync(dir+entry.file,data,{flag:'wx'})
}
console.log((mode==='index'?'Indexed ':'Verified ')+entries.length+' media files, '+missing.length+' restored.')
