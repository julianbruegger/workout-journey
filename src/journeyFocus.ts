import {useLayoutEffect,useRef} from 'react'

type Target='heading'|'playback'|'step'|'restart'|'cancel'|'exit'|'pass'

// Transfer a keyboard action to its successor when controls disappear.
// A pending save must never pull focus back from a different control.
export function useJourneyFocus(prompt:boolean,finalFrame:boolean){
  const heading=useRef<HTMLHeadingElement>(null)
  const playback=useRef<HTMLButtonElement>(null)
  const restart=useRef<HTMLButtonElement>(null)
  const cancel=useRef<HTMLButtonElement>(null)
  const pass=useRef<HTMLButtonElement>(null)
  const pending=useRef<Target|null>(null)
  function move(target:Target,origin=document.activeElement){
    if(origin && document.activeElement===origin && origin.matches('button:focus-visible'))pending.current=target
  }
  useLayoutEffect(()=>{
    const target=pending.current
    pending.current=null
    if(!target||document.querySelector('dialog[open]'))return
    if(target==='step'&&!prompt&&!finalFrame)return
    if(target==='pass'){
      pass.current?.focus({preventScroll:true})
      pass.current?.closest('.scene')?.scrollIntoView({block:'nearest'})
      return
    }
    const next=target==='cancel'?cancel.current:target==='restart'?restart.current:
      target==='playback'&&!prompt&&!finalFrame?playback.current:
      target==='exit'&&!heading.current?document.querySelector<HTMLButtonElement>('nav button[aria-current]'):
      heading.current
    if(!next)return
    next.focus({preventScroll:true})
    next.scrollIntoView({block:'nearest',inline:'nearest'})
  })
  // Skipping demo time is explicit. A background refresh or a replay that
  // reaches the same break should never scroll the page.
  function revealPass(){pending.current='pass'}
  return {heading,playback,restart,cancel,move,pass,revealPass}
}
