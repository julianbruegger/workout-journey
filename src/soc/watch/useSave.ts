import {useEffect,useRef,useState} from 'react'
import {changes,type Update} from './handover.ts'
import {civilDay} from './engine.ts'
import {fresh,parseSave,saveKey,sync,type Import,type Save} from './save.ts'

const unavailable='Storage unavailable. Changes will be lost on reload.'
const damaged='This save could not be read. It is untouched. You can play temporarily.'
function load(key:string,demoStart:number) {
  let raw=null
  let warning=''
  let prior=null
  try {
    raw=localStorage.getItem(key)
    prior=localStorage.getItem('narvik.soc.v1')
  } catch {warning=unavailable}
  const saved=raw===null?undefined:parseSave(raw)
  if(raw!==null&&!saved) warning=damaged
  return {raw,warning,session:saved??fresh(Date.now(),prior,demoStart)}
}

export function useSave(feed:Import,demoStart:number) {
  const key=saveKey(feed.scope)
  const [state,update]=useState(()=>load(key,demoStart))
  const current=useRef(state)
  const [delivery,received]=useState<Update>()
  function publish(next:typeof state) {
    current.current=next
    update(next)
  }
  function set(session:Save) {
    const old=current.current
    let {raw,warning}=old
    if(!warning) {
      try {
        if(localStorage.getItem(key)!==raw) {
          publish(load(key,demoStart))
          received({external:true,text:'Another tab changed this shift. Review the new state and try again.'})
          return false
        }
        const text=JSON.stringify(session)
        if(text!==raw) localStorage.setItem(key,text)
        raw=text
      } catch {warning=unavailable}
    }
    publish({raw,warning,session})
    return true
  }
  useEffect(()=>{
    function refresh() {
      const before=current.current.session
      const copy=structuredClone(before)
      sync(copy,civilDay(new Date()),feed)
      const message=changes(before.watch,copy.watch,copy)
      if(set(copy)&&message) received(message)
    }
    function storage(e:StorageEvent) {
      if(e.key!==key&&e.key!==null) return
      publish(load(key,demoStart))
      received({external:true,text:'Shift updated in another tab.'})
    }
    refresh()
    window.addEventListener('storage',storage)
    window.addEventListener('focus',refresh)
    const timer=window.setInterval(refresh,60000)
    return ()=>{
      window.removeEventListener('storage',storage)
      window.removeEventListener('focus',refresh)
      clearInterval(timer)
    }
  },[feed,key,demoStart])
  return {...state,set,delivery,received}
}
