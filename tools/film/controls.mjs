/** The harbor, counterseal and bond sequences use real map and companion controls.
 * The host supplies a fixed clock, never positions, stats or rewards. */
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'

export function profile(url,scene='bond'){
  const state=JSON.parse(readFileSync(scene==='gold'?process.env.GOLD_PROFILE||'tmp/review4/lean/before.json':process.env.BOND_PROFILE||'tmp/review2/release06/post.json'))
  for(const origin of state.origins)origin.origin=new URL(url).origin
  return state
}
export async function controls(p,scene){
  p.setDefaultTimeout(5600)
  const key=k=>p.keyboard.press(k)
  const tap=id=>p.locator('button[data-act="'+id+'"]:visible').first().tap()
  const route=async id=>{await key('m');await tap('route:'+id)}
  await p.evaluate(()=>window.aoi.manual=true)
  await p.click('#play')
  await p.evaluate(()=>{for(let i=0;i<5;i++)aoi.frame(.05)})
  if(scene==='harbor'){
    await key('4');await route('lastBoat')
    await p.evaluate(()=>{
      const a=window.aoi,g=a.game
      for(let n=0;n<600&&!g.state.dialogue;n++)g.advance(1/30)
      for(let n=0;n<15;n++)a.frame(.05)
      if(g.state.dialogue?.key!=='lastBoat')throw Error('Did not approach the letter')
    })
    await tap('choose:0')
    await p.evaluate(()=>{for(let n=0;n<9;n++)aoi.frame(.05)})
    await tap('choose:0')
    await p.evaluate(()=>{for(let n=0;n<6;n++)aoi.frame(.05)})
    await route('lastBoat')
    await p.evaluate(()=>{
      const a=window.aoi,g=a.game
      for(let n=0;n<90&&!g.state.dialogue;n++)g.advance(1/30)
      for(let n=0;n<10;n++)a.frame(.05)
    })
    const aim=p.locator('button[data-act="choose:1"]:visible')
    assert.match(await aim.innerText(),/light/i)
    await tap('choose:1')
    await p.evaluate(()=>{for(let n=0;n<10;n++)aoi.frame(.05)})
    console.log('First bearing',await p.locator('.ao-dialogue').innerText())
    assert.equal(await p.evaluate(()=>aoi.game.state.story.flags.boatNote),true)
  }else if(scene==='ferry'){
    await key('4');await route('lastBoat')
    await p.evaluate(()=>{
      const a=window.aoi,g=a.game,u=g.unit('nagi')
      for(let n=0;n<480&&(u.z<19.75||u.x< -4.25);n++)g.advance(1/30)
      if(u.z<19.75||u.x< -4.25||u.x> -2.4)throw Error('Did not walk to the upper bend '+[u.x,u.z])
      for(let n=0;n<7;n++)a.frame(.025)
    })
  }else if(scene==='gold'){
    await tap('all');await tap('panel:map');await tap('route:lanternMoon')
    await p.evaluate(()=>{
      const a=window.aoi,g=a.game
      for(let n=0;n<580&&!g.state.combat;n++)g.advance(1/30)
      for(let n=0;n<12;n++)a.frame(.05)
      if(!g.state.paused||!g.state.hazards.some(h=>h.counterseal))throw Error('Missing the opening Wax stamp')
    })
    assert.match(await p.locator('button[data-act="counterseal"]:visible').innerText(),/Nagi/)
    if(p.viewportSize().width===1000&&!existsSync('tmp/reel/counterseal.png'))await p.screenshot({path:'tmp/reel/counterseal.png'})
  }else{
    await key('p');await tap('hero:ren');await tap('talk:ren')
    assert.match(await p.locator('.ao-dialogue').innerText(),/permanent/i)
  }
  await p.evaluate(()=>{window.take=()=>window.aoi.frame(1/24)})
  const mark=()=>p.evaluate(()=>{
    const a=window.aoi,u=a.game.unit('nagi')
    return {x:+u.x.toFixed(2),z:+u.z.toFixed(2),dialogue:a.game.state.dialogue?.key||'',shield:u.shield,order:u.orders[0]?.kind}
  })
  let held=false
  const actions=[]
  const record=async(frame,label)=>{actions.push({frame,label,...await mark()})}
  await record(0,scene==='harbor'?'Walk to the lower ferry, leave a note and inspect the lamp':scene==='gold'?'Tap the map route to the Moon lantern':scene==='ferry'?'Tap map route to Lower ferry':'Open Ren’s permanent oath')
  return {
    actions,
    async tick(i){
      if(scene==='harbor'){
        if(i===15||i===31){
          await tap('choose:1')
          await record(i,'Turn one bearing to the right')
          const bearing=await p.evaluate(()=>aoi.game.state.dialogue?.bearing)
          actions.at(-1).bearing=bearing
          if(i===15)assert.equal(bearing,1)

        }
        if(i===44){
          const solved=await p.evaluate(()=>Boolean(window.aoi.game.state.story.flags.harbourLight))
          assert.ok(solved,'The lamp did not align')
          await record(i,'Align both marks')
          if(!process.env.SHOT_ROOT&&p.viewportSize().width===1000&&!existsSync('tmp/reel/harbor.png'))await p.screenshot({path:'tmp/reel/harbor.png'})
        }
      }else if(scene==='ferry'){
        if(i===58){
          await record(i,'Tap map route to Itsuki')
          await route('itsuki')
        }
      }else if(scene==='gold'){
        if(i===24){await tap('counterseal');await record(i,'Order Nagi to hold gold')}
        if(i===40){await tap('pause');await record(i,'Resume')}
        if(!held&&i>40&&i<88){
          const wards=await p.evaluate(()=>aoi.game.party().map(u=>u.shield))
          if(wards.length===3&&wards.every(x=>x===18)){
            await record(i,'Counterseal held, party gains 18 barrier')
            actions.at(-1).barriers=wards
            held=true
          }
        }
        if(i===82||i===107){
          await key(i===82?'3':'1');await key('e');await key('k')
          await tap('targetOrder:p1')
          await record(i,i===82?'Cast Glass Rain on the guard':'Cast Crosswind on the guard')
        }
      }else if(i===96){
        await record(i,'Confirm Nagi receives the 18-point ward')
        assert.equal(actions.at(-1).shield,18)
      }else if(i===60){
        await tap('choose:0')
        assert.match(await p.locator('.ao-dialogue').innerText(),/The first door/)
        await record(i,'Choose The first door')
      }else if(i===87){
        await tap('choose:0');await tap('select:ren');await tap('skill:oath')
        await record(i,'Use Hold Fast')
      }
    },
    async finish(count){
      await record(count,'Cut')
      const end=actions.at(-1)
      console.log(actions)
      if(scene==='harbor'&&count===72)assert.equal(actions[3]?.label,'Align both marks')
      if(count<120)return
      if(scene==='ferry'){
        assert.ok(actions[1].x>=6,'Did not reach the lower deck')
        assert.ok(end.x< -2.5,'Did not return up the gangway')
      }else if(scene==='gold')assert.ok(held,'Counterseal did not ward all three heroes')
      else assert.ok(end.shield>=18,'A nearby ally did not receive the ward')
    }
  }
}
