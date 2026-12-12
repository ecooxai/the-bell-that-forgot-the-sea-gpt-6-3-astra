/** Verify public media against a measured build. A file hash query
 * requests revalidation without changing any of the stable download names.
 * Models use the same query as the interactive gallery. */
import {createHash} from 'node:crypto'
import {readFileSync,statSync,writeFileSync,readdirSync,mkdirSync,unlinkSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {strict as check} from 'node:assert'
const origin='https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/'
const revision=readFileSync('dist/revision.txt','utf8').trim()
check.match(revision,/^[a-f0-9]{40}$/)
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const dir='tmp/verified-'+revision.slice(0,9)
mkdirSync(dir,{recursive:true})
const files=readdirSync('dist/media',{recursive:true}).filter(path=>statSync('dist/media/'+path).isFile()).sort()
const results=[]
for(const path of files){
  const local=readFileSync('dist/media/'+path)
  const sha256=hash(local)
  const model=path.endsWith('.glb')
  const url=origin+'media/'+path
  const publicURL=url+(path.startsWith('models/')?'?rev=i08':'?v='+sha256.slice(0,12))
  const target=dir+'/'+path.split('/').at(-1)
  const size=execFileSync('curl',['--silent','--show-error','--fail','--location','--retry','2','--max-time','100','--output',target,'--write-out','%{http_code} %{size_download}',publicURL],{encoding:'utf8'})
  check.equal(size,'200 '+local.length,url)
  const downloaded=readFileSync(target)
  check.equal(hash(downloaded),sha256,'public content hash mismatch '+path)
  const row={url:publicURL,bytes:downloaded.length,sha256}
  if(model){
    check.equal(downloaded.toString('ascii',0,4),'glTF')
    const len=downloaded.readUInt32LE(12)
    const data=JSON.parse(downloaded.toString('utf8',20,20+len))
    row.animations=data.animations.map(clip=>clip.name)
    row.rigs=data.skins.length
    check.ok(row.animations.length>=6)
  }
  results.push(row)
  unlinkSync(target)
  console.log(path,sha256.slice(0,12),row.bytes,...(row.animations||[]).slice(0,6))
}
check.equal(results.filter(r=>r.rigs).length,9)
writeFileSync(dir+'/report.json',JSON.stringify({revision,utc:new Date().toISOString(),results},null,2)+'\n')
console.log('Verified all '+results.length+' public files and model animation metadata at '+revision)
