import {contact} from './contact.ts'
import {mkdirSync,writeFileSync} from 'node:fs'
const report=contact(),dir='tmp/atelier'
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/'+(process.argv[2]||'latest')+'-contact.json',JSON.stringify(report))
for(const {kind,anim,distances} of report)console.log(kind,anim,JSON.stringify(distances))
