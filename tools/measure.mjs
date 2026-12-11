/** Run any build/test command, saving Linux one-second samples plus a compact summary. */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, appendFileSync, readFileSync, readdirSync } from 'node:fs'
import { cpus, freemem, totalmem } from 'node:os'
import { performance } from 'node:perf_hooks'

const [label, command, ...args] = process.argv.slice(2)
if (!label || !command || !/^[\w.-]+$/.test(label)) {
  console.error("usage: node tools/measure.mjs testName command [args...]"); process.exit(2)
}
const dir = 'tmp/measure'
mkdirSync(dir, {recursive:true})
const start = new Date()
const clock = performance.now()
const file = dir + '/' + label + '-' + start.toISOString().replace(/[:.]/g,'-') + '.csv'
writeFileSync(file, 'elapsed_s,cpu_total_pct,ram_used_mib,child_rss_mib,processes\n')
const getCPU = () => cpus().reduce(([t,i],c)=>[t+Object.values(c.times).reduce((a,b)=>a+b,0),i+c.times.idle],[0,0])
let [total,idle] = getCPU()
const child = spawn(command,args,{stdio:'inherit'})
let peak=0, peakRSS=0, num=0, sum=0, peakRAM=0
function sample() {
  const [t,i]=getCPU()
  const cpu = t>total ? Math.max(0,100*(1-(i-idle)/(t-total))) : 0
  total=t; idle=i
  const ram = Math.round((totalmem()-freemem())/1048576)
  let rss=0, count=0
  if (process.platform==='linux') {
    const entries=new Map()
    for(const name of readdirSync('/proc')) if(/^\d+$/.test(name)) {
      try {
        const f=readFileSync('/proc/'+name+'/stat','utf8')
        const v=f.slice(f.lastIndexOf(')')+2).split(' ')
        const parent=Number(v[1])
        if(!entries.has(parent))entries.set(parent,[])
        entries.get(parent).push([Number(name),Number(v[21])])
      } catch {}
    }
    const todo=[process.pid]
    while(todo.length) for(const [id,pages] of entries.get(todo.pop())||[]) {
      if(id===process.pid)continue
      count++; rss+=pages/256; todo.push(id)
    }
  }
  const sec = (performance.now()-clock)/1000
  appendFileSync(file,[sec.toFixed(3),cpu.toFixed(1),ram,rss.toFixed(1),count].join(',')+'\n')
  if(sec>.1) { peak=Math.max(cpu,peak);sum+=cpu;num++ }
  peakRAM=Math.max(ram,peakRAM);peakRSS=Math.max(rss,peakRSS)
}
sample()
const timer=setInterval(sample,1000)
child.on('error',console.error)
child.on('close',(status, signal)=>{
  clearInterval(timer);sample()
  const sec = (performance.now()-clock)/1000
  const record = {label,utc:start.toISOString(),s:+sec.toFixed(3),status:status??signal,
    systemAverageCPU:+(sum/Math.max(1,num)).toFixed(1),systemPeakCPU:+peak.toFixed(1),
    systemPeakUsedMiB:peakRAM,processTreePeakRSSMiB:Math.round(peakRSS),file}
  appendFileSync(dir+'/runs.jsonl',JSON.stringify(record)+'\n')
  console.log('[measure]',JSON.stringify(record))
  if(sec>300) console.warn('Long run. Review '+file+' and investigate before re-running.')
  process.exitCode=status??1
})
