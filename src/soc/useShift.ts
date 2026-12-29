import {useEffect, useState} from 'react'
import {advanceShift, dayOf, newShift, parseShift, type Shift} from '../game/shift.ts'
import type {Workout} from '../game/engine.ts'

const key='narvik.soc.shift.v1'
function read() {
  try { return parseShift(localStorage.getItem(key)) } catch { return undefined }
}

export function useShift(workouts: Workout[], live:boolean, demoTime:number) {
  // Demo workout zero is recorded at time zero. Distinguish that from
  // the empty demo so the first lift starts a new rest period.
  const demo=live || workouts.length ? dayOf(demoTime) : -1
  const clock=()=>({day:dayOf(Date.now()),demo,live})
  const [shift,setShift]=useState(()=>advanceShift(read(),clock(),workouts))
  const [offline,setOffline]=useState(false)
  useEffect(()=>{
    function refresh() {
      setShift(old=>advanceShift(old,clock(),workouts))
    }
    function sync(event:StorageEvent) {
      if(event.key===key || event.key===null) {
        const other=read()
        setShift(other ?? newShift(clock()))
      }
    }
    refresh()
    const timer=window.setInterval(refresh,60_000)
    window.addEventListener('storage',sync)
    window.addEventListener('focus',refresh)
    return ()=>{
      clearInterval(timer)
      window.removeEventListener('storage',sync)
      window.removeEventListener('focus',refresh)
    }
  },[live,demoTime,workouts])
  useEffect(()=>{
    try {
      localStorage.setItem(key,JSON.stringify(shift))
      setOffline(false)
    } catch { setOffline(true) }
  },[shift])
  function update(fn:(shift:Shift)=>Shift) {
    setShift(s=>fn(advanceShift(s,clock(),workouts)))
  }
  return {shift,offline,update,restart:()=>setShift(newShift(clock()))}
}
