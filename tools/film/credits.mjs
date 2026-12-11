export const start=Date.parse('2026-12-11T22:54:31Z')
export const elapsed=(ms=Date.now())=>Math.max(0,(ms-start)/60000)
export const who='GPT-6.3 Astra'
export const provenance='ChatGPT subagents  /  WTRuby  /  Three.js'
export const prefix='Aoi-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS'
export function text(message,x,y,size,color='white',font='Liberation Sans',extra=''){
  if(/[:'\\%]/.test(message))throw new Error('Unsafe text for drawtext '+message)
  return "drawtext=font='"+font+"':text='"+message+"':x="+x+":y="+y+":fontsize="+size+":fontcolor="+color+extra
}
export function creditLines(minutes,hours) {
  return [
    'drawbox=x=0:y=ih-108:w=iw:h=108:c=black:t=fill',
    text(who,36,'h-92',40),
    text('+'+minutes.toFixed(1)+' min',363,'h-86',30,'0xffcf76'),
    text(provenance+'   ·   '+hours.toFixed(2)+' h of work',38,'h-39',21,'0xdce8ee')
  ]
}
