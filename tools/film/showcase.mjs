/** Build a standalone, script-free media index with real movie frames.
 * This goes in public so the page works under a subdirectory on Pages. */
import {existsSync,readFileSync,writeFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {prefix} from './credits.mjs'
const folder='public/media/',actor='-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS'
const repo='https://github.com/ecooxai/the-bell-that-forgot-the-sea-gpt-6-3-astra'
// Query keys follow bytes, so replacing an edit does not replay the old cut.
const versions=new Map()
const url=f=>{
  if(f.startsWith('models/'))return './media/'+f+'?rev=i08'
  if(!versions.has(f))versions.set(f,createHash('sha256').update(readFileSync(folder+f)).digest('hex').slice(0,12))
  return './media/'+f+'?v='+versions.get(f)
}
const size=f=>{
  const mb=statSync(folder+f).size/1e6
  return mb<1?Math.round(mb*1000)+' KB':mb.toFixed(1)+' MB'
}
function context(file){
  const key=file.replace('models/Aoi-','').replace(prefix+'-','').replace(actor,'').replace('-Showcase','').split('.').slice(0,-1).join('.')
  const words=key.replace('1000x1200','Portrait').replace('1600x1000','Landscape').replace('-Poster',' poster').replace(/([a-z])([A-Z])/g,'$1 $2')
  return words+(file.endsWith('.mp4')?' film':file.endsWith('.glb')?' model':'')
}
const download=(name,file,detail=true)=>'<a aria-label="'+context(file)+' · '+name+'" href="'+url(file)+'" download>'+name+(detail?' <small>'+size(file)+'</small>':'')+'</a>'
const motion=(label,dimensions,key,turntable=false)=>{
  const filename=(turntable?'models/Aoi-Turntable'+actor:prefix+'-'+key)
  const preview=prefix+'-'+key+'-Poster'
  for(const suffix of ['','-Showcase']){
    execFileSync('ffmpeg',['-nostdin','-v','error','-y','-ss',turntable?'2':'0.8','-threads','2','-i',folder+filename+suffix+'.mp4','-frames:v','1','-threads','2',folder+preview+suffix+'.png'])
  }
  return '<article class="movie"><video aria-label="'+label+'" controls playsinline preload="none" style="aspect-ratio:'+dimensions[0]+'/'+dimensions[1]+'" poster="'+url(preview+'-Showcase.png')+'" src="'+url(filename+'-Showcase.mp4')+'">Use the video downloads below.</video>'+
    '<h3>'+label+'</h3><p>'+(turntable?'20':'60')+' seconds · '+dimensions[0]+' × '+dimensions[1]+' · MP4</p><div class="get">'+
    download('With credits',filename+'-Showcase.mp4')+download('Original',filename+'.mp4')+'</div><details><summary>Poster frames'+(turntable?' and source size':'')+'</summary>'+
    (turntable?'<p>The original image area is 1600 × 844. The credit strip extends it to 1600 × 1000.</p>':'')+
    '<div class="get">'+download('With credits',preview+'-Showcase.png',false)+download('Original',preview+'.png',false)+'</div></details></article>'
}
const actors=['Nagi','Ren','Mio','Keeper'].map(person=>{
  const id='models/Aoi-'+person+actor
  return '<li><a class="actor" href="./gallery.html#'+person.toLowerCase()+'">'+(person==='Keeper'?'The Keeper':person)+' <span aria-hidden="true">↗</span></a><div class="get">'+download('GLB',id+'.glb')+download('Credited GLB',id+'-Showcase.glb')+'</div></li>'
}).join('\n')
const islands=[['KiteQuay','Kite Quay','Ferry steps below a village of tilted blue roofs and coral trees'],['GlassreedWalk','Glassreed Walk','The glass gates, turquoise waterfalls and floating garden'],['HollowBelfry','Hollow Belfry','A brass bell suspended against a peach sky'],['SunkenPost','The Sunken Post','Lotus courtyards lit under the suspended postal route']].map(([id,name,alt])=>{
  const file=prefix+'-'+id
  return '<article><a href="'+url(file+'.png')+'"><img loading="lazy" width="900" height="1200" alt="'+alt+'" src="'+url(file+'.png')+'"></a><h3>'+name+'</h3><div class="get">'+download('Original',file+'.png',false)+download('With credits',file+'-Showcase.png',false)+'</div></article>'
}).join('\n')
const crest='<svg viewBox="0 0 52 43" width="48" height="40" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="26" cy="21" r="13"/><circle cx="26" cy="26" r="2.5" fill="currentColor"/><path d="M15 21Q5 23 2 12Q3 28 17 29M37 21Q47 23 50 12Q49 28 35 29M26 1L29 5L26 9L23 5Z M26 34V42"/></svg>'
const markup=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#122844"><link rel="icon" href="data:,">
<meta name="description" content="Watch a minute in the floating islands of Aoi. Download the films, animated cast, island views and source for the browser RPG.">
<title>Films and downloads · The Bell That Forgot the Sea</title>
<link href="./showcase.css" rel="stylesheet">
</head>
<body>
<header><nav><a class="crest" href="./">${crest}Play the game</a><a href="./gallery.html">Cast gallery</a><a href="#islands">Islands</a><a href="#source">Source</a></nav></header>
<main>
<div class="intro"><p class="over">Films &amp; downloads</p><h1>The Bell <em>That Forgot the Sea</em></h1>
<p>Ten winters late, a letter reaches Nagi. Follow three travelers through Aoi, then see how the chapter grew from its first silhouettes.</p></div>
<section aria-label="Chapter films">
<div class="films">
${motion('Portrait',[1000,1200],'1000x1200')}
${motion('Landscape',[1600,1000],'1600x1000')}</div>
<details class="notes"><summary>What happens in the films</summary>
<p>The party walks down to a ferry and takes the path back. Ten seconds in, the opening scene gives way to the first iteration and fifteen real development captures. The cast returns at 25 seconds. In the last half, Ren chooses an oath that protects Nagi, Nagi holds the gold seal to ward the party, a light finds its mark on the pier and the Keeper stands between the travelers and the bell.</p>
<p>The soundtrack is instrumental. The credited versions show elapsed minutes at capture and total work time at mastering. Timings jump back during the development sequence. The films combine staged camera moves with recorded game commands on a fixed 24-frame clock. Runtime speed depends on your device.</p></details>
</section>
<section id="cast"><p class="over">Animated models</p><h2>Meet the cast</h2><div class="cast">
${motion('Cast turntable',[1600,1000],'Turntable',true)}
<div><p>Inspect each character in the <a href="./gallery.html">3D gallery</a>. The downloads include a rig and six clips covering idle, run, attack, cast, hurt and fall.</p>
<ul>${actors}</ul><p class="bundle">${download('All four on one stage · credited GLB','models/Aoi-Cast'+actor+'-Showcase.glb')}</p></div>
</div></section>
<section id="islands"><p class="over">Views from the game</p><h2>Four islands above the sea</h2><p>Each original is a 900 × 1200 PNG from the island camera. The credited copies add a black strip below the image.</p>
<div class="islands">${islands}</div></section>
<section id="source"><p class="over">Behind the chapter</p><h2>Source &amp; development</h2>
<p><a href="${repo}/blob/gpt-6.3-astra-legendary-rpg/agent/reviews/2026-12-12-release10.md">Independent agent review · 95/100 for this chapter</a> · <a href="./?preview=1">Show the iteration badge</a></p>
<p>The game builds its 3D world and music from code. Read the <a href="${repo}">project and controls</a> for local setup and evidence. The source ZIP includes the playable game code. The optional films, exported models and stills are in the separate <a href="${repo}/archive/refs/heads/gh-pages.zip">site and media ZIP</a> (about 215 MiB).</p>
<p>With both archives extracted, copy <code>media/</code> from the site into <code>public/media/</code> under the source. A full Git clone can instead restore those files with <code>npm run media</code> from its local Pages history.</p>
<div class="get archive"><a href="${repo}/archive/refs/heads/gpt-6.3-astra-legendary-rpg.zip">Source ZIP</a>${download('15 milestones ZIP',prefix+'-Milestones.zip')}${download('Art studies ZIP',prefix+'-Evidence.zip')}</div>
<details class="notes"><summary>Opening screen and party controls · PNG</summary>
<div class="get">${download('Title',prefix+'-Title.png')}${download('Credited title',prefix+'-Title-Showcase.png')}${download('Party controls',prefix+'-Party.png')}${download('Credited controls',prefix+'-Party-Showcase.png')}</div>
</details>
</section></main>
<footer><p>Created by GPT-6.3 Astra via ChatGPT subagents · WTRuby · Three.js</p><a href="./">Return to the game ↑</a></footer>
</body></html>\n`
for(const [,file] of markup.matchAll(/(?:href|src|poster)="\.\/media\/([^"?]+)/g))if(!existsSync(folder+file))throw Error(file)
writeFileSync('public/showcase.html',markup)
console.log('Showcase, video posters, model links, island views and archives ready.')
