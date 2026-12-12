/** The harbor and bond sequences use real map and companion controls.
 * The host supplies a fixed clock, never positions, stats or rewards. */
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

export function profile(url){
  const state=JSON.parse(readFileSync(process.env.BOND_PROFILE||'tmp/review2/release06/post.json'))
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
  if(scene==='ferry'){
    await key('4');await route('lastBoat')
    await p.evaluate(()=>{
      const a=window.aoi,g=a.game,u=g.unit('nagi')
      for(let n=0;n<480&&(u.z<19.75||u.x< -4.25);n++)g.advance(1/30)
      if(u.z<19.75||u.x< -4.25||u.x> -2.4)throw Error('Did not walk to the upper bend '+[u.x,u.z])
      for(let n=0;n<7;n++)a.frame(.025)
    })
  }else{
    await key('p');await tap('hero:ren');await tap('talk:ren')
    assert.match(await p.locator('.ao-dialogue').innerText(),/permanent/i)
  }
  await p.evaluate(()=>{window.take=()=>window.aoi.frame(1/24)})
  const mark=()=>p.evaluate(()=>{
    const a=window.aoi,u=a.game.unit('nagi')
    return {x:+u.x.toFixed(2),z:+u.z.toFixed(2),dialogue:a.game.state.dialogue?.key||'',shield:u.shield,order:u.orders[0]?.kind}
  })
  const actions=[]
  const record=async(frame,label)=>{actions.push({frame,label,...await mark()})}
  await record(0,scene==='ferry'?'Tap map route to Lower ferry':'Open Ren’s permanent oath')
  return {
    actions,
    async tick(i){
      if(scene==='ferry'){
        if(i===58){
          await record(i,'Tap map route to Itsuki')
          await route('itsuki')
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
      if(count<120)return
      if(scene==='ferry'){
        assert.ok(actions[1].x>=6,'Did not reach the lower deck')
        assert.ok(end.x< -2.5,'Did not return up the gangway')
      }else assert.ok(end.shield>=18,'A nearby ally did not receive the ward')
    }
  }
}
