import type {Workout} from './engine.ts'
import {workoutCredits} from './soc.ts'
import type {Finding, Site} from './socFindings.ts'

const dayMs = 86_400_000
export const dayOf = (ms: number) => Math.floor(ms / dayMs)
export const maxCalls = 3
export const restDays = 2
type Report = [Site, string, string, string, string, string]
const reports: Report[] = [
  ['Copenhagen','Silent platform alarm','A warning appears on the test board but the night crew hears nothing. The speaker is still muted from a drill.',
    'Restore the alarm sound and run a test.','Change the board’s clock.','Archive the last shift report.'],
  ['Hamburg','Two radios, one call sign','Two crews answer to the same call sign. A replacement radio copied the first crew’s settings.',
    'Assign distinct call signs and check both radios.','Charge both batteries.','Move the radios to the same channel.'],
  ['Frankfurt','Phantom departure','The old rehearsal feed is posting test trains on the public departure board alongside real trains.',
    'Disconnect the rehearsal feed and verify the live list.','Adjust the clock by an hour.','Restart the ticket printers.'],
  ['Pilatus','Forgotten staff pass','A station agent has reported a lost pass. Its door access is still active.',
    'Deactivate the lost pass and issue a replacement.','Print a spare with the same ID.','Change the kiosk timeout.'],
  ['Narvik','Freight scale offline','The yard reports identical weights for every wagon. The display is replaying a cached reading after the sensor link went down.',
    'Pause weighing and verify a fresh sensor reading.','Clear the wagon labels.','Keep the last weight for the entire train.'],
  ['Stockholm','Unclaimed sign-in','A dispatcher reports a sign-in from another terminal during their break. The session is still active.',
    'End the unknown session and verify the dispatcher’s identity.','Turn off sign-in alerts.','Update the shift calendar.'],
]

// Calls have their own serials, no credit price and no place in the permanent
// case catalog. Only the outstanding serials need to survive a reload.
export function callFinding(serial: number): Finding {
  const [site,title,evidence,fix] = reports[(serial-1)%reports.length]
  return {id:-serial,site,title,evidence,fix,asset:'CALL-'+String(serial).padStart(3,'0'),severity:'High',cost:0}
}

export function callChoices(f: Finding) {
  const [,,,fix,a,b]=reports[(-f.id-1)%reports.length]
  const options=[a,b]
  options.splice((-f.id*7)%3,0,fix)
  return options
}

export type Shift = {
  day: number
  demo: number
  live: boolean
  quiet: number
  serial: number
  answered: number
  pending: number[]
}
export type Clock = {day:number, demo:number, live:boolean}
export const newShift = (clock:Clock):Shift => ({...clock,quiet:0,serial:0,answered:0,pending:[]})

export function parseShift(raw:string|null):Shift|undefined {
  try {
    const s=JSON.parse(raw??'null')
    if(!s || ![s.day,s.quiet,s.serial,s.answered].every(n=>Number.isSafeInteger(n) && n>=0 && n<1e9)
      || !Number.isSafeInteger(s.demo) || s.demo < -1
      || typeof s.live!=='boolean' || !Array.isArray(s.pending) || s.pending.length>maxCalls
      || s.answered+s.pending.length>s.serial || new Set(s.pending).size!==s.pending.length
      || s.pending.some((id:number)=>!Number.isSafeInteger(id)||id<1||id>s.serial)) return
    return s
  } catch { return }
}

export function advanceShift(previous:Shift|undefined, clock:Clock, workouts:Workout[]):Shift {
  const now=clock.live ? clock.day : clock.demo
  const switched=previous && previous.live!==clock.live
  const trained=new Set(workouts.filter(w=>workoutCredits(w)>0 && dayOf(w.at)<=now).map(w=>dayOf(w.at)))
  const s=previous ? {...previous,pending:[...previous.pending]} : newShift(clock)
  if (!previous || switched || (!clock.live && clock.demo<s.demo)) {
    // First visit can pick up existing inactivity. No history starts on duty
    // today. A source change keeps open calls without replaying another gap.
    const last=Array.from(trained).reduce((a,b)=>Math.max(a,b),-1)
    s.quiet=last===-1 || switched ? 0 : now-last
    if (!previous) {
      const count=Math.min(maxCalls,Math.max(0,s.quiet-restDays))
      while(s.pending.length<count) s.pending.push(++s.serial)
    }
    return {...s,...clock}
  }
  const start=clock.live?s.day:s.demo
  if (clock.live) {
    // Late imports can shorten a break. Existing calls never disappear.
    for (const date of trained) if (date<=start) s.quiet=Math.min(s.quiet,start-date)
  }
  const elapsed=Math.max(clock.day-s.day,clock.live?0:clock.demo-s.demo,0)
  if (!elapsed) {
    return s.quiet===previous.quiet ? previous : s
  }
  // The demo's synthetic timeline can jump many days, even while the game
  // is closed. Advance entire intervals between workouts in constant time.
  function gap(days:number) {
    const due=Math.max(0,days-Math.max(0,restDays-s.quiet))
    const count=Math.min(maxCalls-s.pending.length,due)
    for(let i=0;i<count;i++) {
      // A lingering call must not recur while the other slots rotate.
      do { s.serial++ } while(s.pending.some(id=>(s.serial-id)%reports.length===0))
      s.pending.push(s.serial)
    }
    s.quiet+=days
  }
  // Wall time and the demo clock can advance together. Count the longer
  // interval once, placing any extra idle days before the next demo lift.
  const extra=elapsed-(now-start)
  gap(extra)
  let cursor=start
  for (const day of [...trained].sort((a,b)=>a-b)) {
    if(day<=start) continue
    gap(day-cursor-1)
    s.quiet=0
    cursor=day
  }
  gap(now-cursor)
  return {...s,...clock,day:Math.max(s.day,clock.day)}
}

export function answerCall(shift:Shift,f:Finding,response:string) {
  if(!shift.pending.includes(-f.id)||response!==callFinding(-f.id).fix) return shift
  return {...shift,answered:shift.answered+1,pending:shift.pending.filter(n=>n!==-f.id)}
}
