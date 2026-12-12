/** Exercise npm run media against a clean source archive. No new worktree,
 * no network writes and no access to any asset outside the reviewed repo. */
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,readdirSync,rmSync} from 'node:fs'
import assert from 'node:assert/strict'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024}).trim()
const source=process.argv[2]||'HEAD'
const pages=process.argv[3]||'origin/gh-pages'
const approval=git('rev-parse','--verify',source+'^{commit}')
const publicID=git('rev-parse','--verify',pages+'^{tree}')
const table=git('ls-tree','-r',publicID,'--','media').split('\n')
const expected=JSON.parse(git('show',approval+':agent/media-manifest.json'))
for(const row of expected){
  const match='100644 blob '+row.blob+'\tmedia/'+row.file
  assert(table.includes(match),'Not present in published tree '+row.file)
}
console.log('Found all '+expected.length+' objects in Pages '+publicID)
mkdirSync('tmp',{recursive:true})
const dir=mkdtempSync('tmp/restore-')
try{
  const sourceTar=execFileSync('git',['archive',approval],{maxBuffer:32*1024*1024})
  execFileSync('tar',['-xf','-','-C',dir],{input:sourceTar})
  assert(!readdirSync(dir+'/public').includes('media'))
  const run=(...args)=>spawnSync('node',['tools/media.mjs',...args],{cwd:dir,encoding:'utf8'})
  const archiveOnly=()=>spawnSync('node',['tools/media.mjs'],{
    cwd:dir,encoding:'utf8',env:{...process.env,GIT_CEILING_DIRECTORIES:process.cwd()}
  })
  const missing=archiveOnly()
  assert.notEqual(missing.status,0)
  assert.match(missing.stderr,/For a source ZIP/)
  const restore=execFileSync('npm',['run','media'],{cwd:dir,encoding:'utf8'})
  assert(restore.includes(expected.length+' restored.'))
  assert.equal(run('verify').status,0)
  assert.equal(archiveOnly().status,0,'Archive with all media should verify without Git history')
  const second=run()
  assert(second.stdout.includes('0 restored.'))
  const target=dir+'/public/media/'+expected[0].file
  const marker='Local artist edit retained in disposable fixture'
  writeFileSync(target,marker)
  const conflict=run()
  assert.notEqual(conflict.status,0)
  assert.match(conflict.stderr,/size differs/)
  assert.equal(readFileSync(target,'utf8'),marker)
  console.log('PASS source '+approval+' clean restore, hashes, idempotent repeat and edit protection')
}finally{
  rmSync(dir,{recursive:true,force:true})
}
