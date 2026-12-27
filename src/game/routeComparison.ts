import { obstacles, simulate, type Journey, type Obstacle, type Vehicle, type Workout } from './engine.ts'

type Choice = 'wait' | 'detour'
export type RouteComparison = {
  stop: Obstacle
  at: number
  actual: Journey
  alternate: Journey
  action: Choice | 'automatic' | 'pending'
  other: Choice
}

// A positive result means a is ahead. A bypass only advances the main-line
// marker once the rider has paid for it and continues along the railway.
export function compareProgress(a: Journey, b: Journey) {
  if (a.arrivedAt !== null && b.arrivedAt !== null)
    return b.workoutCount - a.workoutCount || b.arrivedAt - a.arrivedAt
  if (a.arrived !== b.arrived) return a.arrived ? 1 : -1
  const lead = a.km - b.km
  return Math.abs(lead) < 1e-10 ? 0 : lead
}

// Try each actual stop independently. Keep the original on a tie, then prefer
// the latest stop if two improvements are equal. Hold only one winning trip.
export async function bestSwitch(trip: Journey, compare: (km: number) => RouteComparison, signal: AbortSignal) {
  let best: RouteComparison | null = null
  let start = performance.now()
  for (let i = trip.stops.length - 1; i >= 0; i--) {
    if (signal.aborted) return null
    const candidate = compare(trip.stops[i].km)
    if (compareProgress(candidate.alternate, best?.alternate ?? trip) > 0) best = candidate
    // Give closing the dialog or signing out a chance to stop a long scan.
    if (i && performance.now() - start >= 12) {
      await new Promise(resolve => setTimeout(resolve, 0))
      start = performance.now()
    }
  }
  return best?.stop.km ?? null
}

// Use the same normalized, chronological workout history and clock as the trip.
export function routeComparison(
  workouts: Workout[],
  choices: Record<number, Choice>,
  vehicle: Vehicle,
  now: number,
  detourTimes: Record<number, number>,
  trip: Journey,
  km: number,
): RouteComparison | null {
  const halt = trip.stops.find(s => s.km === km)
  const stop = obstacles.find(o => o.km === km)
  if (!halt || !stop) return null

  // A later workout can clear a stop before a saved detour takes effect.
  const outcome = trip.events.find(e => e.km === km)?.kind
  const action = outcome === 'detour' || outcome === 'automatic' ? outcome
    : outcome === 'cleared' || choices[km] === 'wait' ? 'wait' : 'pending'
  const other = action === 'detour' || action === 'automatic' ? 'wait' : 'detour'
  const times = {...detourTimes}
  delete times[km]

  // A detour can finish the original trip just before another workout at the same instant.
  const history = workouts.length === trip.workoutCount ? workouts : workouts.slice(0, trip.workoutCount)
  const alternate = simulate(history, {...choices, [km]: other}, vehicle, trip.arrivedAt ?? now, times)
  return {stop, at: halt.at, actual: trip, alternate, action, other}
}
