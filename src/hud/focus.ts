/** Keep a keyboard user's place across regenerated menu and dialogue markup. */
export class SheetFocus{
  private last=''
  private opener=''
  private pages=new Map<string,string>()
  constructor(private field:HTMLElement,private sheet:HTMLElement){
    field.tabIndex=-1
    field.setAttribute('role','region')
    field.setAttribute('aria-label','Party field. Enter opens the Journey menu. Tab cycles allies.')
  }
  fieldFocus(){
    this.field.focus({preventScroll:true})
  }
  remember(){
    const node=document.activeElement
    const act=node instanceof HTMLElement?node.dataset.act:''
    if(!this.last){
      this.opener=act||''
      this.pages.clear()
    }else if(act&&this.sheet.contains(node)){
      this.pages.set(this.last,act)
    }
  }
  restore(key:string,opened:boolean){
    if(!opened){
      if(!this.last)return
      this.last=''
      const target=this.opener?this.field.querySelector<HTMLElement>('[data-act="'+CSS.escape(this.opener)+'"]'):null
      if(target?.getClientRects().length)target.focus({preventScroll:true})
      else this.fieldFocus()
      this.opener=''
      return
    }
    this.last=key
    const group=this.sheet.querySelector<HTMLElement>('[role=dialog]')
    if(!group)return
    const label=group.querySelector<HTMLElement>('h2,.ao-speaker')
    const speech=group.querySelector<HTMLElement>('.ao-lineText')
    if(label){label.id='ao-dialog-heading';group.setAttribute('aria-labelledby',label.id)}
    if(speech){speech.id='ao-dialog-speech';group.setAttribute('aria-describedby',speech.id)}
    const saved=this.pages.get(key)
    const remembered=saved?group.querySelector<HTMLElement>('[data-act="'+CSS.escape(saved)+'"]'):null
    const target=remembered||group.querySelector<HTMLElement>('.ao-choices button, .ao-highlight, button:not([data-act="back"])')||group.querySelector('button')
    if(target){
      target.focus({preventScroll:true})
      if(remembered||this.field.closest('.keyboard'))target.scrollIntoView({block:'nearest'})
    }
  }
  cycle(e:KeyboardEvent){
    if(this.sheet.hidden||e.key!=='Tab')return false
    const controls=Array.from(this.sheet.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')).filter(b=>b.getClientRects().length)
    if(!controls.length)return false
    const index=controls.indexOf(document.activeElement as HTMLButtonElement)
    e.preventDefault()
    const next=index<0?(e.shiftKey?controls.length-1:0):(index+controls.length+(e.shiftKey?-1:1))%controls.length
    controls[next].focus({preventScroll:true})
    controls[next].scrollIntoView({block:'nearest'})
    return true
  }
}
