export const lengths={title:3,coast:2,ferry:5,harbor:3,quay:3,heroes:5,walk:3,choice:3,bond:5,battle:7,gold:7,post:3,keeper:5,ending:4.5,finale:2.5,garden:4}
export const filmStyle='#iteration{display:none!important}#hud{bottom:108px!important}#shell .front{padding-bottom:calc(4cqh + 108px)}#shell :focus-visible{outline:none!important}'

/** This function is serialized by Playwright and runs on the local developer page. */
export function prepare({scene,frames}){
    const a=window.aoi,c=a.camera,g=a.game
    a.manual=true
    const isTitle=['title','heroes','finale'].includes(scene)
    if(!isTitle&&scene!=='ending')a.play()
    const hud=['choice','battle'].includes(scene)
    const shell=['title','finale'].includes(scene)
    if(!hud&&!shell)document.getElementById('hud').style.display='none'
    if(!shell)document.getElementById('shell').style.display='none'
    if(!shell)c.clearViewOffset()
    if(['garden','walk'].includes(scene))g.travel(1)
    if(scene==='keeper')g.travel(2)
    if(scene==='post')g.travel(3)
    if(scene==='walk'&&!g.move({x:0,z:1.5}))throw Error('Could not start the crossing')
    if(!hud&&!shell)g.state.selected=[]
    if(scene==='coast'){
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyV',key:'v'}))
      if(a.mode!=='panorama')throw Error('Island view unavailable')
    }
    if(scene==='choice'){
      g.use('itsuki')
      for(let n=0;n<300&&!g.state.dialogue;n++)g.advance(1/60)
      if(!g.state.dialogue)throw new Error('Could not reach Itsuki')
    }
    if(scene==='battle'){
      g.move({x:0,z:-6})
      for(let n=0;n<500&&!g.state.paused;n++)g.advance(1/60)
      if(!g.state.combat)throw new Error('Could not reach first fight')
      g.selectAll()
      g.attack('q2')
    }
    if(hud)a.rig.update(g.state,.1,false,true)
    const lerp=(x,y,u)=>x+(y-x)*u
    const eye=(x,y,z,tx,ty,tz,f=32)=>{
      c.fov=f
      c.position.set(x,y,z)
      c.lookAt(tx,ty,tz)
      c.updateProjectionMatrix()
      c.updateMatrixWorld(true)
    }
    window.take=frame=>{
      const t=frame/(frames-1),u=t*t*(3-2*t),dt=1/24
      if(scene==='battle'&&frame===32)g.pause(false)
      if(scene==='battle'&&frame===40){g.select('ren');g.cast('oath','ren')}
      if(scene==='battle'&&frame===55){g.select('nagi');g.cast('thread','q2')}
      if(scene==='battle'&&frame===76){
        const cluster=g.unit('q2')
        g.select('mio');g.cast('rain',{x:cluster.x,z:cluster.z})
      }
      if(scene==='battle'&&frame===102){
        const cluster=g.unit('q2')
        g.select('nagi');g.cast('gale',{x:cluster.x,z:cluster.z},true)
      }
      if(shell||hud||scene==='ending'||scene==='coast'){a.frame(dt);return}
      if(isTitle){
        a.demo.state.time+=dt
        for(const unit of a.demo.state.units)unit.animTime+=dt
      } else g.advance(dt)
      const portrait=innerWidth<innerHeight
      switch(scene){
        case 'heroes': {
          const angle=lerp(-.31,.19,u),distance=lerp(portrait?10.7:8.6,portrait?9.2:6.6,t)
          eye(Math.sin(angle)*distance,lerp(2.64,1.76,t),10.72+Math.cos(angle)*distance,0,1.03,10.72)
          break
        }
        case 'quay':eye(lerp(6.3,-.1,t),lerp(9.3,3.68,u),lerp(26,18.5,t),-.3,lerp(1.38,1,t),lerp(5.9,9.25,u),41);break
        case 'walk':{
          const lead=g.unit('nagi')
          eye(lerp(-2.8,1.6,t),lerp(4.1,2.85,u),lead.z+12.1,0,.8,lead.z-.9,40)
          break
        }
        case 'keeper':eye(lerp(-3.2,2.8,t),lerp(4.4,1.8,t),lerp(8.6,5.5,t),0,1.65,-4.7,36);break
        case 'post':eye(lerp(-4.4,-2.3,u),lerp(3.28,2.15,u),lerp(13.2,10.3,t),-2,1.28,-3,39);break
        case 'garden':eye(lerp(-7,1,u),lerp(8.4,3.5,t),lerp(20,14,t),0,.68,.2,42);break
      }
      a.render(dt)
    }
    window.take(0)
}
