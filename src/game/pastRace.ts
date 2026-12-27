import { addKg, obstacles, rollingKgPerKm, simulate, type Journey, type Vehicle, type Workout } from './engine.ts'
import { raceDistance } from './race.ts'
import { dayNumber } from './stats.ts'
import { day } from './timeline.ts'

type Period = {start: number, end: number}
export type PastPeriod = '28' | 'year' | {current: string, earlier: string}

export type PastLane = Period & {
  partial: boolean
  range: string
  workouts: Workout[]
  totalKg: number
  trip: Journey
  arrivalMs: number | null
}

export type PastPosition = {
  km: number
  detourKm: number // Paid on all bypasses so far.
  remainingKm: number // Still owed on the active bypass.
  savedKm: number
}

export type PastFrame = {
  elapsedMs: number
  day: number
  current: PastPosition
  earlier: PastPosition
  caption: string
}

export type PastRace = {
  sample: boolean
  vehicle: Vehicle
  available: boolean
  days: number
  current: PastLane
  earlier: PastLane
  frames: PastFrame[]
  winner: 'current' | 'earlier' | 'tie'
  gapKm: number
  gapMs: number | null
  whyIndex: number | null
  explanation: string
}

// Keep the usual compact race labels unless rounding might hide a close finish.
export function pastKm(km: number, gapKm = 0) {
  if (!gapKm || km < gapKm * 1000) return raceDistance(km)
  const digits = Math.min(17, Math.ceil(Math.log10(km / gapKm)) + 2)
  return km.toLocaleString('en-US', {maximumSignificantDigits: digits}) + ' km'
}

export function pastDuration(ms: number) {
  const parts = [
    [Math.floor(ms / day), 'd'], [Math.floor(ms / 3600000) % 24, 'h'],
    [Math.floor(ms / 60000) % 60, 'm'], [Math.floor(ms / 1000) % 60, 's'], [ms % 1000, 'ms'],
  ] as const
  return parts.filter(([value]) => value).map(([value, unit]) => value + ' ' + unit).join(' ') || '0 ms'
}

// Apply corrections before splitting into periods. An edit can move a
// session across the cutoff or out of both periods altogether.
function unique(history: readonly Workout[]) {
  return [...new Map(history.map((w, i) => [w.id ?? i, w])).values()]
}

function month(value: string, now: number): Period {
  const [year, number] = value.split('-').map(Number)
  const start = new Date(year, number - 1, 1).getTime()
  const end = Math.min(now, new Date(year, number, 1).getTime() - 1)
  return {start, end}
}

// Rank by lifted volume in the same elapsed prefix of every candidate.
// The race itself uses the common span of the two selected months only.
export function pastMonths(history: readonly Workout[], now: number) {
  const months = new Map<string, Workout[]>()
  for (const w of unique(history)) {
    if (w.at > now) continue
    const date = new Date(w.at)
    const value = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0')
    if (!months.has(value)) months.set(value, [])
    months.get(value)!.push(w)
  }
  const entries = [...months.keys()].sort().reverse().map(value => ({value, ...month(value, now)}))
  const spanMs = Math.min(...entries.map(m => m.end - m.start + 1))
  const volumes = entries.map(({value, start}) => months.get(value)!.reduce(
    (sum, w) => w.at < start + spanMs ? addKg(sum, addKg(w.legs, w.other)) : sum, 0))
  const best = Math.max(0, ...volumes)
  const format = new Intl.DateTimeFormat('en-GB', {month: 'short', year: 'numeric'})
  return entries.map(({value, start}, i) => ({
    value, label: format.format(start), strongest: best > 0 && volumes[i] === best, spanMs,
  }))
}

function equalSpans(a: Period, b: Period) {
  const elapsed = Math.min(a.end - a.start, b.end - b.start)
  return [a, b].map(({start}) => ({start, end: start + elapsed}))
}

function periods(now: number, live: boolean, period: PastPeriod) {
  if (!live) return [now, now - 28 * day].map(end => ({start: (dayNumber(end, false) - 27) * day, end}))
  const today = new Date(now)
  if (period === 'year') {
    const year = today.getFullYear()
    const start = new Date(year, 0, 1).getTime()
    return equalSpans({start, end: now}, {start: new Date(year - 1, 0, 1).getTime(), end: start - 1})
  }
  if (period !== '28') {
    const a = month(period.current, now)
    const b = month(period.earlier, now)
    return a.start > b.start ? equalSpans(a, b) : equalSpans(b, a)
  }
  // The default compares calendar days at the same local time, even when
  // a daylight saving change makes one period an hour longer.
  const earlierEnd = today.setDate(today.getDate() - 28)
  return [now, earlierEnd].map(end => {
    const d = new Date(end)
    return {start: new Date(d.getFullYear(), d.getMonth(), d.getDate() - 27).getTime(), end}
  })
}

function lane(history: Workout[], vehicle: Vehicle, {start, end}: Period, live: boolean): PastLane {
  const range = live ? new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', year: 'numeric'})
    .formatRange(start, end) : 'Days ' + (dayNumber(start, false) + 1) + '–' + (dayNumber(end, false) + 1)
  const partial = dayNumber(end, live) === dayNumber(end + 1, live)

  // Omit identifiers and set details. Copy the set counts so a later import
  // cannot change this snapshot. The race has no access to route choices.
  const workouts = history.filter(w => w.at >= start && w.at <= end)
    .map(({at, legs, other, sets}) => ({at, legs, other, ...(sets && {sets: {...sets}})}))
    .sort((a, b) => a.at - b.at)
  const totalKg = workouts.reduce((sum, w) => addKg(sum, addKg(w.legs, w.other)), 0)
  const trip = simulate(workouts, {}, vehicle, end)
  const arrivalMs = trip.arrivedAt === null ? null : trip.arrivedAt - start
  return {start, end, range, partial, workouts, totalKg, trip, arrivalMs}
}

function position(trip: Journey): PastPosition {
  return {km: trip.km, detourKm: trip.detourTravelKm, remainingKm: trip.detourKm, savedKm: trip.arrived ? 0 : trip.bankedKm}
}

// One effect per workout. Only the rare clock-driven departures need a
// separate simulation, including those immediately before a tied workout.
function positions({trip, workouts, start}: PastLane, vehicle: Vehicle) {
  const result = new Map<number, PastPosition>()
  const departures = trip.events.filter(e => e.kind === 'automatic')
  const rate = rollingKgPerKm(vehicle)
  let costKg = 0
  let paidKg = 0
  let i = 0
  let j = 0
  while (i < trip.workoutCount || j < departures.length) {
    const departure = departures[j]
    if (departure && (i === trip.workoutCount || departure.at <= workouts[i].at)) {
      const timed = simulate(workouts.slice(0, i), {}, vehicle, departure.at)
      result.set(departure.at - start, position(timed))
      costKg += obstacles.find(stop => stop.km === departure.km)!.detour * rate
      paidKg = addKg(0, timed.detourTravelKm * rate)
      j++
    } else {
      const effect = trip.workoutEffects[i]
      paidKg = addKg(paidKg, effect.detourKm * rate)
      result.set(workouts[i].at - start, {
        km: effect.km, detourKm: paidKg / rate, remainingKm: addKg(costKg, -paidKg) / rate, savedKm: effect.savedKm,
      })
      i++
    }
  }
  return result
}

const sampleCaptions: Record<number, string> = {
  1: 'Earlier leads but stops at Hauenstein with 5 km saved.',
  2: 'Level at the signal. Both riders have 5 km saved.',
  3: 'Current clears Hauenstein with 48 t of leg power and rides the saved 5 km.',
  15: 'Earlier takes the automatic bypass. 5 km spent, 40 km left.',
  16: 'Earlier earns 48 t of leg power, one day too late for the climb.',
  20: 'Earlier pays the last 40 km of the 45 km detour.',
}

function movement(name: string, lane: PastLane, elapsed: number, before: PastPosition, after: PastPosition) {
  if (before === after) return ''
  const at = lane.start + elapsed
  if (lane.arrivalMs === elapsed) return name + ' reaches Narvik.'
  const event = lane.trip.events.find(e => e.at === at)
  if (event?.kind === 'automatic') return name + ' takes the automatic bypass at ' + obstacles.find(o => o.km === event.km)!.name + '.'
  if (event?.kind === 'cleared') return name + ' clears ' + obstacles.find(o => o.km === event.km)!.name + '.'
  if (after.detourKm > before.detourKm) return name + ' spends ' + pastKm(after.detourKm - before.detourKm) + ' on the bypass.'
  if (after.savedKm > before.savedKm) return name + ' saves ' + pastKm(after.savedKm - before.savedKm) + ' at the signal.'
  if (after.km > before.km) return name + ' advances ' + pastKm(after.km - before.km) + '.'
  return name + ' trains in place.'
}

function timeline(current: PastLane, earlier: PastLane, vehicle: Vehicle, live: boolean, sample: boolean, days: number) {
  const a = positions(current, vehicle)
  const b = positions(earlier, vehicle)
  const times = [...new Set([...a.keys(), ...b.keys()])].sort((x, y) => x - y)
  const start = {km: 0, detourKm: 0, remainingKm: 0, savedKm: 0}
  const frames: PastFrame[] = [{elapsedMs: 0, day: 1, current: start, earlier: start, caption: 'Both riders start at Pilatus with empty tanks.'}]
  for (const elapsedMs of times) {
    const prev = frames.at(-1)!
    const next = a.get(elapsedMs) ?? prev.current
    const past = b.get(elapsedMs) ?? prev.earlier
    const origin = a.has(elapsedMs) ? current.start : earlier.start
    const day = dayNumber(origin + elapsedMs, live) - dayNumber(origin, live) + 1
    const caption = sample ? sampleCaptions[day] : [
      movement('Current', current, elapsedMs, prev.current, next),
      movement('Earlier', earlier, elapsedMs, prev.earlier, past),
    ].filter(Boolean).join(' ')
    frames.push({elapsedMs, day, current: next, earlier: past, caption})
  }
  const elapsedMs = Math.max(current.end - current.start, earlier.end - earlier.start)
  // Keep the result separate so Why? can still revisit an event that falls
  // exactly on a cutoff, including a demo's most recent workout.
  frames.push({elapsedMs, day: days, current: position(current.trip), earlier: position(earlier.trip),
    caption: sample ? 'Both rode 115 km. Earlier spent 45 km on the detour.' : 'End of both periods.'})
  return frames
}

function explain(current: PastLane, earlier: PastLane, frames: PastFrame[], winner: PastRace['winner'], gapMs: number | null) {
  if (!current.workouts.length || !earlier.workouts.length)
    return {whyIndex: null, explanation: 'One or both periods have no workouts. Try the sample.'}
  if (winner === 'tie') return {whyIndex: null, explanation: gapMs === 0
    ? 'Both reached Narvik in the same time.' : 'Both finished at the same point on the main line.'}
  const ahead = winner === 'current' ? current : earlier
  const behind = winner === 'current' ? earlier : current
  const leader = winner === 'current' ? 'Current' : 'Earlier'
  const trailer = winner === 'current' ? 'Earlier' : 'Current'
  if (ahead.arrivalMs !== null) {
    const whyIndex = frames.findIndex((frame, i) => i > 0 && frame.elapsedMs === ahead.arrivalMs)
    return {whyIndex, explanation: gapMs === null ? leader + ' reached Narvik on day ' + frames[whyIndex].day + '.'
      : leader + ' reached Narvik ' + pastDuration(gapMs) + ' sooner.'}
  }
  // Attribute the whole gap to a fork only when the two riders travelled
  // exactly as far and a single bypass accounts for the entire difference.
  const forks = behind.trip.events.filter(e => e.kind === 'automatic')
  if (forks.length === 1 && !ahead.trip.detourTravelKm && ahead.trip.km === behind.trip.km + behind.trip.detourTravelKm) {
    const fork = forks[0]
    const whyIndex = frames.findIndex(frame => frame.elapsedMs === fork.at - behind.start)
    const name = obstacles.find(o => o.km === fork.km)!.name
    return {whyIndex, explanation: 'Both rode ' + pastKm(ahead.trip.km) + '. ' + trailer + ' spent ' +
      pastKm(behind.trip.detourTravelKm) + ' on the ' + name + ' bypass.'}
  }
  const whyIndex = 1 + frames.findLastIndex(frame => winner === 'current'
    ? frame.current.km <= frame.earlier.km : frame.current.km >= frame.earlier.km)
  return {whyIndex, explanation: leader + ' took the lead for good on day ' + frames[whyIndex].day + '.'}
}

function compare(history: Workout[], vehicle: Vehicle, now: number, live: boolean, sample: boolean, period: PastPeriod): PastRace {
  const [a, b] = periods(now, live, period)
  const current = lane(history, vehicle, a, live)
  const earlier = lane(history, vehicle, b, live)
  const days = Math.max(...[a,b].map(({start, end}) => dayNumber(end, live) - dayNumber(start, live) + 1))
  const available = current.workouts.length > 0 && earlier.workouts.length > 0
  const frames = timeline(current, earlier, vehicle, live, sample, days)
  const lead = current.trip.km - earlier.trip.km
  const time = current.arrivalMs !== null && earlier.arrivalMs !== null ? earlier.arrivalMs - current.arrivalMs : null
  const delta = time ?? lead
  const winner = delta > 0 ? 'current' : delta < 0 ? 'earlier' : 'tie'
  const gapMs = time === null ? null : Math.abs(time)
  return {sample, vehicle, available, days, current, earlier, frames, winner, gapKm: Math.abs(lead), gapMs,
    ...explain(current, earlier, frames, winner, gapMs)}
}

export function pastRace(history: readonly Workout[], vehicle: Vehicle, now: number, live = true, period: PastPeriod = '28'): PastRace {
  return compare(unique(history), vehicle, now, live, false, period)
}

export function samplePastRace(): PastRace {
  const noon = (n: number) => (n - .5) * day
  return compare([
    {at: noon(1), other: 42000, legs: 0},
    {at: noon(16), other: 0, legs: 48000},
    {at: noon(20), other: 27000, legs: 0},
    {at: noon(29), other: 36000, legs: 0},
    {at: noon(30), other: 6000, legs: 0},
    {at: noon(31), other: 0, legs: 48000},
    {at: noon(48), other: 27000, legs: 0},
  ], 'rail-bike', noon(56), false, true, '28')
}
