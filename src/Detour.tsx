import {Flag, MountainSnow} from 'lucide-react'
import type {Journey} from './game/engine.ts'
import {distance} from './TripRecord.tsx'
import './detour.css'

export function detourProgress(trip:Journey){
  const stop=trip.detour
  if(!stop)return null
  const paid=stop.detour-trip.detourKm
  const total=distance(stop.detour)
  // Keep a nearly complete bypass distinct from a completed one, even when
  // both distances would round to the same number of kilometres.
  const travelled=distance(paid)
  const covered=travelled===total?'Almost '+total:travelled+' of '+total
  const remaining=distance(trip.detourKm)
  const summary=covered+' covered. '+remaining+' left to rejoin the line.'
  return {stop,paid,covered,remaining,summary}
}

export type DetourProgress=NonNullable<ReturnType<typeof detourProgress>>

export default function Detour({progress}:{progress:DetourProgress}){
  const {stop,paid,covered,remaining}=progress
  const Icon=stop.climb?MountainSnow:Flag
  return <div className="detour-track" role="progressbar" aria-label={stop.name+' detour'}
    aria-valuemin={0} aria-valuemax={stop.detour} aria-valuenow={paid}
    aria-valuetext={covered+' covered. '+remaining+' left to rejoin at '+distance(stop.km)+'.'}>
    <div className="detour-stop"><span><Icon aria-hidden="true"/>{stop.name}</span></div>
    <div className="detour-rail">
      <div style={{width:paid/stop.detour*100+'%'}}/>
    </div>
    <div className="detour-numbers"><span>{covered}</span><strong id="detour-remaining">{remaining} left to rejoin</strong></div>
  </div>
}
