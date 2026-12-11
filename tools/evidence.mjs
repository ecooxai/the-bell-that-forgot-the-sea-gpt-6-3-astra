import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const destination='agent/evidence'
mkdirSync(destination,{recursive:true})
const runs=readFileSync('tmp/measure/runs.jsonl','utf8').trim().split('\n').map(line=>JSON.parse(line))
runs.sort((a,b)=>a.utc.localeCompare(b.utc))
const keys=['utc','label','s','status','systemAverageCPU','systemPeakCPU','systemPeakUsedMiB','processTreePeakRSSMiB']
const rows=runs.map(run=>keys.map(k=>String(run[k])).join(','))
writeFileSync(destination+'/timings.csv',[keys.join(','),...rows].join('\n')+'\n')
console.log(runs.length+' measured runs, including intermediate failures')
for(const row of runs)if(row.s>300)console.log('Inspect',row.label,row.s+'s')
