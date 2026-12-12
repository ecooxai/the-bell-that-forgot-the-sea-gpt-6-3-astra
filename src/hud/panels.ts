import {FERRY} from '../ferry'
import {unitLabel} from './foeNames'
import {bondFor,skillText} from '../game/bonds'
import type {Game} from '../game'
import type {Hero,Unit,Formation,Difficulty,Order} from '../types'
import {MAPS} from '../maps'
import {afterword} from '../game/chapters'
import {DIFFICULTIES,PROFILES,hasSeals,hasHarmony,priority,linkWard} from '../game/encounters'
import {COLORS,PARTY,NAMES,ROLES,MASTERIES,nextXP,armor,effectList,relic,heroSkills,skillById,PROP_NAMES} from '../game/codex'
import {icon,esc,button,chip} from './glyph'

export type Panel='map'|'journal'|'party'|'menu'|'guide'|'orders'|'log'|'inspect'|'targets'|'inventory'|'load'|'save'|'title'|''
export interface PanelModel{
  game:Game; showEndingText:boolean; activeSkill:string; panel:Panel; hero:Hero; inspectId:string; queue:boolean; guide:string; feedback:string
}
const subtitle=(s:string)=>'<p class="ao-kicker">'+esc(s)+'</p>'
const head=(title:string,subtitleText?:string)=>'<div class="ao-head"><div>'+(subtitleText?subtitle(subtitleText):'')+'<h2>'+esc(title)+'</h2></div>'+button('back','Back',icon('close'),'ao-round')+'</div>'
const row=(action:string,title:string,note='',extra='',cls='')=>button(action,title,
  '<span><b>'+esc(title)+'</b>'+(note?'<small>'+esc(note)+'</small>':'')+'</span>'+extra,'ao-row '+cls)
const note=(s:string)=>'<p class="ao-note">'+esc(s)+'</p>'
const box=(body:string,cls='')=>'<section role="dialog" aria-modal="true" class="ao-sheet '+cls+'">'+body+'</section>'
const line=(title:string,body:string)=>'<div class="ao-line"><b>'+esc(title)+'</b><span>'+esc(body)+'</span></div>'
const stat=(title:string,num:string|number)=>'<div class="ao-stat"><span>'+esc(title)+'</span><b>'+num+'</b></div>'
const percent=(n:number)=>Math.round(n*100)+'%'
const condition=(g:Game,u:Unit)=>{
  const effects=effectList(u)
  if(u.kind==='warden'&&hasSeals(g.state))effects.push('Brass seals · 65% damage reduction')
  if(hasHarmony(g.state,u))effects.push('Duet')
  const ward=linkWard(g.state,u)
  if(ward)effects.push('Linked · '+percent(ward)+' damage reduction')
  const cast=g.state.hazards.find(h=>h.owner===u.id)
  if(cast)effects.push(u.intent+' · '+cast.left.toFixed(1)+'s')
  if(u.orders[0]?.kind==='hold')effects.push('Holding · 15% damage reduction')
  return effects.join(' · ')||'Clear'
}
function dialogue(g:Game){
  const d=g.state.dialogue!
  const f=g.state.story.flags
  const prompt=d.options.some(o=>o.next==='renFuture')?
    'Choose one permanent oath'+(f.renBond?'':' · +14 max health'):
    d.options.some(o=>o.next==='mioQuiet')?'Choose one permanent song'+(f.mioBond?'':' · +12 max focus'):''
  const choices=d.options.map((o,i)=>row('choose:'+i,o.label,o.note??'','<kbd>'+(i+1)+'</kbd>')).join('')
  return box('<div class="ao-speaker">'+icon('star')+'<b>'+esc(d.speaker)+'</b></div><p class="ao-lineText">'+esc(d.line)+'</p>'+
    (prompt?subtitle(prompt):'')+'<div class="ao-choices">'+choices+'</div>',prompt?'ao-dialogue ao-bondChoice':'ao-dialogue')
}
function tableau(g:Game){
  const e=g.epilogue()
  return '<section class="ao-tableau" role="dialog" aria-label="Ending"><div><small>The last toll</small><h2>'+esc(e.title)+'</h2></div>'+
    chip('epilogue','Read epilogue','journal')+'</section>'
}
function harbour(g:Game){
  const scene=afterword(g.state)
  const names=['ume','itsuki','party']
  const next=names[scene.index+1]
  return box(subtitle('Six months later · '+scene.place)+
    '<div class="ao-speaker">'+icon('star')+'<b>'+scene.speaker+'</b></div><p class="ao-lineText">'+esc(scene.text)+'</p>'+
    '<div class="ao-actions">'+chip('epilogue','Epilogue','journal')+
    (scene.index>0?chip('visit:'+names[scene.index-1],'Back','compass'):'')+
    (next?chip('visit:'+next,scene.index===0?'Post office':'Travellers','arrow','ao-primary'):chip('replay','Replay','bell','ao-primary'))+
    '</div>','ao-dialogue ao-postcard')
}
function ending(g:Game){
  const e=g.epilogue()
  return box(subtitle('The bell that forgot the sea')+'<h2>'+e.title+'</h2><p class="ao-lineText">'+e.line+'</p>'+
    '<p>'+e.after+'</p>'+e.notes.map(s=>note(s)).join('')+
    '<div class="ao-actions">'+chip('visit:ume','Visit the harbour','compass','ao-primary')+chip('replay','Replay','bell')+
    chip('loadslot:ending','Before the choice','journal')+chip('exit','Title screen','arrow')+'</div>','ao-end')
}
function defeat(g:Game){
  return box(subtitle('The tide returns')+'<h2>The party fell</h2>'+
    '<p>Retry with time paused. Change your orders or choose Story in Orders. Last checkpoint takes you back before the fight.</p>'+
    note(priority(g.state)?.detail??(hasSeals(g.state)?'Break both Brass seals first. They block 65% of damage to the Keeper. Tap the enemy panel to target either seal.':g.state.area===2?'Spread out at the second toll. A barrier can soften the blast, or interrupt it with Bellbreaker.':'Glass Rain marks groups. Follow with Crosswind to rupture their marks. Use tide tea to bring a fallen ally back.'))+
    '<div class="ao-actions">'+chip('retry','Retry encounter','target','ao-primary')+chip('loadslot:auto','Last checkpoint','save')+chip('exit','Title','menu')+'</div>')
}
function buildMap(g:Game){
  const s=g.state,m=MAPS[s.area],q=g.objective()
  const walls=m.obstacles.map(p=>'<circle cx="'+p.x+'" cy="'+p.z+'" r="'+p.r+'" fill="'+(p.id==='pool'?'#96d2d5':'#c8c9ac')+'" stroke="#7a968b" stroke-width=".075"/>').join('')
  const objects=[
    ...s.props.filter(p=>p.active&&(p.kind!=='crane'||s.story.flags['seen_'+p.id]||
      (p.id==='watchPost'?s.story.flags.dispatch:s.story.flags.watchFound))).map(p=>({id:p.id,x:p.x,z:p.z,title:PROP_NAMES[p.id],color:p.kind==='gate'?'#40888c':'#af873f',type:'object'})),
    ...s.units.filter(p=>p.hp>0).map(p=>({id:p.id,x:p.x,z:p.z,title:unitLabel(p),color:p.faction==='foe'?'#ce584d':p.faction==='friend'?'#ae7933':COLORS[p.kind],type:p.faction}))]
  const dots=objects.map(o=>{
    const player=o.type==='party',active=o.id===q.id
    const a=player?'select:'+o.id:'route:'+o.id
    return '<g transform="translate('+o.x+' '+o.z+')" data-act="'+a+'" role="button" aria-label="'+esc(o.title)+'"><title>'+esc(o.title)+'</title>'+
      (active?'<circle r="1.52" fill="none" stroke="#efb549" stroke-width=".32"/>':'')+
      '<circle r="'+(player?'.55':'.74')+'" fill="'+o.color+'" stroke="#fffaf0" stroke-width=".2"/>'+
      '<circle r="1.1" fill="transparent"/></g>'
  }).join('')
  const list=objects.filter(o=>o.type!=='party'&&o.type!=='foe'&&o.id!==q.id).sort((a,b)=>Number(b.id===q.id)-Number(a.id===q.id)).map(o=>
    row('route:'+o.id,o.title,o.id===q.id?'Current objective':'',icon('arrow'))).join('')
  const {top,ramp,landing}=FERRY
  const dock=s.area===0?'H'+top.x1+'V'+ramp.z0+'H'+landing.x0+'V'+landing.z0+'H'+landing.x1+'V'+landing.z1+'H'+landing.x0+'V'+ramp.z1+'H'+top.x0+'V16':''
  const chart='<svg class="ao-chart" data-chart="1" viewBox="-15 -17 30 '+(dock?44:34)+'" aria-label="Map of '+m.name+'">'+
    '<path d="M-12-16H12L14-14V14L12 16'+dock+'H-12L-14 14V-14Z" fill="#f5edcf" stroke="#fffaf0" stroke-width=".33"/>'+
    '<path d="M0-16V16M-14 0H14" stroke="#28435c" opacity=".24" stroke-width=".08" stroke-dasharray=".3 .4"/>'+walls+dots+'</svg>'
  return head(m.name,s.area===3?'Optional crossing':'Area '+(s.area+1)+' of '+MAPS.length)+
    '<div class="ao-mapbody"><div>'+chart+note('North is up. Tap a destination or a clear spot to move.')+'</div>'+
    '<div>'+row('route:'+q.id,q.text,q.detail,icon('compass'),'ao-highlight')+list+note('Red is hostile. Gold marks people and discoveries. Teal marks gates.')+'</div></div>'
}
function journal(g:Game){
  const s=g.state
  let html=head('Journey log','Rank '+s.story.rank+' · '+s.story.xp+' XP')
  html+='<div class="ao-actions">'+chip('panel:map','Area map','map')+chip('panel:log','Events','log')+'</div>'
  for(const q of g.quests()){
    html+=subtitle(q.chapter)
    html+=q.done?'<div class="ao-row ao-static">'+icon('check')+'<span><b>'+esc(q.text)+'</b><small>'+esc(q.detail)+'</small></span></div>':
      row(q.id?'route:'+q.id:'panel:party',q.text,q.detail,icon(q.id?'compass':'bag'))
  }
  html+=subtitle('Nagi’s notes')+s.story.journal.map(j=>note(j)).join('')
  return html
}
function statistics(g:Game,u:Unit){
  const resistance=g.has(u,'seal')?.78:1
  return '<div class="ao-gridstats">'+
    stat('Health',u.hp+' / '+u.maxHp)+(u.maxMp?stat('Focus',Math.floor(u.mp)+' / '+u.maxMp):'')+
    stat('Weapon',u.power)+stat('Reach',u.range)+stat('Steel resist',percent(1-(1-armor(u,'steel'))*resistance))+
    stat('Echo resist',percent(1-(1-armor(u,'echo'))*resistance))+'</div>'+
    line('Conditions',condition(g,u))
}
function party(model:PanelModel,inventory:boolean){
  const {game:g,hero}=model,s=g.state,story=s.story,u=g.unit(hero)!
  const rem=nextXP[story.rank+1]
  let html=head(inventory?'Keepsakes':'Companions','Rank '+story.rank+' · '+story.xp+(rem?' / '+rem:'')+' XP · '+story.coins+' shells')
  html+='<div class="ao-switch">'+PARTY.map(k=>button('hero:'+k,NAMES[k],NAMES[k],k===hero?'is-active':'')).join('')+'</div>'+
    '<div class="ao-actions">'+chip('panel:party','Record','journal',inventory?'':'ao-primary')+
    chip('panel:inventory','Pack','bag',inventory?'ao-primary':'')+
    (!s.combat?chip('talk:'+hero,'Talk','talk'):'')+'</div>'
  html+=subtitle(u.name+' · '+ROLES[hero])+statistics(g,u)
  if(inventory){
    html+=subtitle('Shared supplies')+row('tea:'+hero,'Tide tea × '+story.tonics,'Restore 66 health and 28 focus to '+u.name+', or revive at 40% health.',icon('tea'))
    html+=subtitle('Keepsakes · one per companion')
    if(!story.gifts.length)html+=note('Search mooring chests, help the ferryman or trade with Itsuki on Kite Quay.')
    else html+=note(s.combat?'Finish the encounter before changing keepsakes.':'Choose a keepsake to wear it. Choose it again to remove it.')
    for(const id of story.gifts){
      const r=relic(id);if(!r)continue
      const owner=PARTY.find(h=>story.equipped[h]===id)
      html+=row('equip:'+id,r.title,r.description+(owner?' · Worn by '+NAMES[owner]:''),
        icon(owner===hero?'check':'plus'),owner===hero?'ao-highlight':'')
    }
  }else{
    if(hero!=='nagi'){
      const f=story.flags,bond=bondFor(story,hero)
      const earned=hero==='ren'?f.renBond:f.mioBond
      const available=earned||(hero==='ren'?f.east:f.west)
      const stat=hero==='ren'?'+14 max health':'+12 max focus'
      const title=hero==='ren'?'Oath':'Song'
      if(bond)html+=subtitle(title+' · '+bond.title+' · '+stat)+note(bond.note)
      else if(available)html+=line(title+(earned?' · '+stat:''),s.combat?'Talk after the fight to choose.':'Talk to '+u.name+' to choose a permanent bond.')
      else html+=line(title,hero==='ren'?'Hear the east reed to unlock this conversation.':'Hear the west reed to unlock this conversation.')
    }
    html+=subtitle('Arts · choose one to prepare')
    for(const spell of heroSkills(hero)){
      const locked=spell.rank>story.rank
      html+=row('prepare:'+spell.id,spell.title+' · '+(locked?'Rank '+spell.rank:g.cost(u,spell)+' focus · '+g.cooldown(u,spell)+'s'),
        skillText(story,spell),icon(locked?'lock':spell.id))
    }
    html+=subtitle('Mastery · Rank 3')
    html+=note(story.rank<3?'Unlock a specialization for each companion at rank 3.':'Choose one. You can switch between encounters.')
    for(const x of MASTERIES[hero]){
      const active=story.mastery[hero]===x.id
      html+=row('train:'+x.id,x.title,x.description,icon(active?'check':story.rank<3?'lock':'plus'),active?'ao-highlight':'')
    }
  }
  return html
}
function targets(m:PanelModel){
  const g=m.game,s=g.state,skill=skillById(m.activeSkill)
  let html=head('Choose a target',skill?skill.title:g.selected().map(u=>u.name).join(' · '))
  html+=note(skill?'Choose an enemy to aim '+skill.title+'.':'Choose a foe to focus attacks. The information button shows strengths and conditions.')
  const urgent=priority(s)
  if(urgent)html+=note(urgent.detail)
  if(!skill&&g.leader().hp>0&&s.hazards.some(h=>h.counterseal))
    html+=row('counterseal',g.leader().name+' · Hold gold (Y)','Move this ally to the counterseal until the stamp ends.',icon('hand'),'ao-highlight')
  if(hasSeals(s))html+=note('Break both Brass seals first. Until then, the Keeper takes 65% less damage.')
  for(const u of g.enemies(true).sort((a,b)=>Number(a.kind==='warden')-Number(b.kind==='warden'))){
    const cond=condition(g,u)
    const hp=u.hp+' / '+u.maxHp+' health'
    html+='<div class="ao-foeRow">'+row('targetOrder:'+u.id,unitLabel(u),hp+(cond==='Clear'?'':' · '+cond),icon('target'),u.id===s.target||u.id==='b1'||u.id==='b2'||u.id===urgent?.id?'ao-highlight':'')+
      button('inspect:'+u.id,'Inspect '+unitLabel(u),icon('info'),'ao-round')+'</div>'
  }
  return html
}
function inspect(g:Game,id:string){
  const u=g.unit(id)
  if(!u)return head('No target')
  const notes={
    wisp:'Fires echo bolts at wounded allies. Hush drains focus in a circle. Close in with steel attacks.',
    wraith:'Chases a nearby target and winds up a close-range strike. Weak to echo arts.',
    warden:'The second toll targets each ally. Spread apart. At the last toll the Keeper summons reinforcements.',
    ferry:'Ferryman of Kite Quay',scribe:'Keeper of the post office',...ROLES
  }
  return head(unitLabel(u),u.faction==='foe'?'Hostile':'Ally')+statistics(g,u)+note(PROFILES[id]?.note??notes[u.kind])+
    line('Current action',u.intent||'Waiting')+
    (u.faction==='foe'?'<div class="ao-actions">'+chip('route:'+id,'Focus attacks','target','ao-primary')+'</div>':'')
}
function orderLabel(g:Game,o:Order){
  const unit=o.target?g.unit(o.target):undefined
  const target=unit?unitLabel(unit):o.target?PROP_NAMES[o.target]:''
  const place=Math.abs(Math.round(o.x))+(o.x<0?'W':'E')+' '+Math.abs(Math.round(o.z))+(o.z<0?'N':'S')
  if(o.kind==='spell'){
    const skill=skillById(o.spell!)
    const destination=skill?.aim==='self'?'':target||place
    return (skill?.title??'Art')+(destination?' · '+destination:'')
  }
  if(o.counterseal!==undefined)return 'Hold gold'
  if(o.kind==='move')return 'Move · '+place
  if(o.kind==='hold')return 'Hold ground'
  return (o.kind==='attack'?'Attack':'Approach')+(target?' · '+target:'')
}
function orders(model:PanelModel){
  const {game:g}=model,s=g.state
  let html=head('Tactical orders','Paused while open')
  if(s.combat)html+='<div class="ao-actions">'+chip('panel:targets','Choose a target','target')+'</div>'
  html+=subtitle('Difficulty')+'<div class="ao-switch">'+(Object.keys(DIFFICULTIES) as Difficulty[]).map(k=>
    button('difficulty:'+k,DIFFICULTIES[k].label,DIFFICULTIES[k].label,s.difficulty===k?'is-active':'')).join('')+'</div>'+
    note(DIFFICULTIES[s.difficulty].note)
  html+=subtitle('Formation')+'<div class="ao-switch">'+(['wedge','line','spread'] as Formation[]).map(k=>
    button('formation:'+k,k,icon(k)+k,s.formation===k?'is-active':'')).join('')+'</div>'
  html+=row('queue','Queue orders',model.queue?'On · Up to five commands. A new order releases Hold.':'Off · A new order replaces the previous one.',icon(model.queue?'check':'plus'))
  html+=row('toggleAI','Basic attacks',s.partyAI?'Automatic against engaged targets.':'Manual only. Orders still work.',icon(s.partyAI?'check':'plus'))
  html+=row('togglePause','Pause on contact',s.autoPause?'On · Plan when a battle starts.':'Off · Combat proceeds in real time.',icon(s.autoPause?'check':'plus'))
  html+=row('wound','Pause on injury',s.pauseOnWound?'On · Pause at 30% health.':'Off · Continue after heavy damage.',icon(s.pauseOnWound?'check':'plus'))
  html+=row('pace','Slow combat',s.pace===1?'Off · Normal battle speed.':'On · Battles run at 65% speed.',icon(s.pace===1?'plus':'check'))
  html+='<div class="ao-actions">'+chip('hold',g.selected().some(u=>u.orders[0]?.kind==='hold')?'Release hold':'Hold ground','hand')+chip('clear','Clear orders','close')+chip('undo','Undo last','minus')+'</div>'
  for(const u of g.party(false)){
    html+=line(u.name,u.orders.map(o=>orderLabel(g,o)).join(' → ')||u.intent||'Ready')
  }
  return html
}
const pages:Record<string,[string,string][]> = {
  Travel:[
    ['Move','Tap the ground or use WASD. Tap a person, chest or gate to approach. F finds the nearest interaction.'],
    ['Party','Select a companion with 1, 2 or 3. Use 4 to move everyone. Shift-select to group allies.'],
    ['View island','Press V or choose View island in the Journey menu. Drag to orbit. Tap or press Escape to return.'],
    ['Touch','Hold a toolbar button to read its description. Tap the enemy health panel to target an enemy even when it is off screen.'],
    ['Camera','Drag to orbit. Scroll or pinch to zoom. Drag with two fingers or the right mouse button to pan. Press C to follow again.'],
    ['Journey','M opens the map, J the journal, I the pack. The current goal at top left opens the journal. Tap a destination on the map to approach.'],
    ['Rest','Use Camp outside battle. The first meal in each area is free. Itsuki on the quay also offers rest and trade.']
  ],
  Combat:[
    ['Start here','Select Mio and use Glass Rain on a group. Then use Nagi’s Crosswind on the same foes to consume the marks.'],
    ['Keyboard','K opens the target list. Choose a hero and an art first to aim a spell. Use Tab and Enter in menus. Escape returns to the field.'],
    ['Pause','Press Space or tap the pause control. Choose an ally, then tap a foe to attack or the ground to move. Press Space again to resume.'],
    ['Arts','Use Q, E or R, then tap a foe, ally or spot. Homecoming can target a fallen party card. Focus refills over time.'],
    ['Tactics','Queue up to five actions with Shift or Queue. A queued attack strikes once before the next order. The last attack repeats.'],
    ['Hold','Hold ground attacks within reach and reduces damage taken by 15%. A new order releases Hold. Open Orders to change formation and automatic attacks.'],
    ['Interrupt','Leave red and violet circles before impact. Ren’s Bellbreaker stops a cast. Mio’s Aftertone interrupts a marked target.'],
    ['Links','Stun the Mending light to strip the guard’s barrier. Stunning either linked lantern stops both blasts. Use the target panel to reach enemies outside the view.'],
    ['Blue circles','Menders heal enemies inside. The Dead letter can also revive guards with its first pulse. Interrupt it or pull the guards out of the circle.'],
    ['Refrain','Charge Refrain by rupturing marks and interrupting attacks. At three charges tap Refrain or press B to restore health and focus to standing allies.'],
    ['Difficulty','Open Orders to choose Story, Voyage or Tactician. You can slow combat and turn on automatic pauses for heavy damage.'],
    ['Combos','Mio’s Glass Rain and Nagi’s Red Thread mark foes. Nagi’s Crosswind consumes marks for extra damage. Use tea to restore health and focus or revive.']
  ],
  Records:[
    ['Save','Open the menu to save. Autosaves occur after encounters, choices and travel. Browser storage is local to this device.'],
    ['Retry','After defeat, retry returns to first contact with time paused. Change your orders before you resume.'],
    ['Shortcuts','Enter opens the menu from the field. Tab cycles allies on the field or moves through buttons in a menu. G opens combat help. H toggles hold ground. X cancels orders. L opens recent events.'],
    ['Bonds','Hear each reed, then talk to its companion. Choose one permanent oath for Ren and one song for Mio. Wards do not stack. A bond ward only replaces a weaker barrier.'],
    ['Keepsakes','Open a record to choose a mastery at rank 3. Use Pack to wear one keepsake per hero. Swap between encounters.']
  ]
}
function guide(model:PanelModel){
  return head('How to play')+'<div class="ao-switch">'+Object.keys(pages).map(k=>button('guide:'+k,k,k,model.guide===k?'is-active':'')).join('')+'</div>'+
    pages[model.guide].map(([title,text])=>line(title,text)).join('')
}
function menu(m:PanelModel){
  const s=m.game.state
  let html=head('Journey menu',MAPS[s.area].name+' · Rank '+s.story.rank)
  html+='<div class="ao-menu-grid">'+[
    chip('panel:map','Map','map'),chip('panel:journal','Journal','journal'),chip('panel:party','Party','all'),
    chip('panel:inventory','Pack','bag'),chip('panel:orders','Orders','queue'),chip('panel:log','Events','log'),
    !s.combat?chip('camp','Camp','camp'):chip('panel:targets','Targets','target'),
    chip('panel:guide','How to play','info'),chip('settings','Settings','menu'),
    chip('panel:save','Save','save'),chip('panel:load','Load','journal'),chip('panel:title','Title screen','arrow'),
    chip('vista','View island','map','ao-vista')
  ].join('')+'</div>'
  html+=note(m.game.sessionOnly?'Device storage unavailable. Your saves will last for this tab only.':'Time stands still while a page is open.')
  return html
}
function loadPanel(g:Game,save:boolean){
  let html=head(save?'Save journey':'Load journey')
  for(const slot of ['manual','auto','battle','ending','afterword'] as const){
    if(save&&slot!=='manual')continue
    const info=g.saveInfo(slot)
    if(!info&&!save)continue
    const label={manual:'Manual save',auto:'Last checkpoint',battle:'First contact',ending:'Before the final choice',afterword:'Chosen ending'}[slot]
    const text=info?info.area+' · Rank '+info.rank+' · '+new Date(info.at).toLocaleString():'Empty slot'
    html+=row(save?'saveNow':'loadslot:'+slot,save?(info?'Replace manual save':'Save here'):label,text,icon(save?'save':'arrow'))
  }
  return html+note(save?'This journey stays in the current browser.':'Loading replaces the current unsaved moment.')
}
export function renderPanel(m:PanelModel){
  const g=m.game,s=g.state
  if(s.dialogue)return dialogue(g)
  if(s.ending)return m.showEndingText?ending(g):s.afterword?harbour(g):tableau(g)
  if(s.defeat)return defeat(g)
  let body=''
  switch(m.panel){
    case 'map':body=buildMap(g);break
    case 'journal':body=journal(g);break
    case 'party':case 'inventory':body=party(m,m.panel==='inventory');break
    case 'menu':body=menu(m);break
    case 'orders':body=orders(m);break
    case 'inspect':body=inspect(g,m.inspectId);break
    case 'targets':body=targets(m);break
    case 'guide':body=guide(m);break
    case 'save':case 'load':body=loadPanel(g,m.panel==='save');break
    case 'title':body=head('Return to title?')+note('Progress since the last save will be lost.')+'<div class="ao-actions">'+chip('exit','Return to title','arrow')+chip('back','Keep playing','play','ao-primary')+'</div>';break
    case 'log':body=head('Recent events')+s.log.slice().reverse().map(e=>'<p class="ao-event" data-kind="'+e.kind+'">'+esc(e.text)+'</p>').join('');break
    default:return ''
  }
  return box(body+(m.feedback?'<p role="status" class="ao-feedback">'+esc(m.feedback)+'</p>':''),m.panel==='map'?'ao-map':'')
}
