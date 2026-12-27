import type {SetBreakdown} from './setBreakdown.ts'

export const masses = { 'rail-bike': 150, handcar: 1_000, tram: 30_000, freight: 400_000 }
export type Vehicle = keyof typeof masses
export const rollingKgPerKm = (vehicle:Vehicle) => masses[vehicle] * 4

export type Workout = {
  id?: string
  at: number
  legs: number
  other: number
  sets?: Partial<Record<string, number>>
  setBreakdown?: SetBreakdown
}

export type Obstacle = {
  km: number
  name: string
  detour: number
  climb?: number
  muscle?: string
  sets?: number
}

// Recover decimal workout totals only within floating-point noise. Subtracting
// a payment can leave a tiny balance, so use the scale before cancellation too.
export function addKg(a: number, b: number) {
  const sum = a + b
  if (Number.isInteger(sum)) return sum
  const nearest = Math.round(sum * 100) / 100
  const tolerance = Number.EPSILON * Math.max(Math.abs(a), Math.abs(b), Math.abs(sum))
  return Math.abs(sum - nearest) <= tolerance ? nearest : sum
}

// The simulation, workout preview and both map views use the same thresholds.
export function readiness(obstacle: Obstacle, vehicle: Vehicle, legKg: number, recentSets: Record<string,number>) {
  const requiredKg = 2 * masses[vehicle] * (obstacle.climb ?? 0)
  const missingKg = Math.max(0, addKg(requiredKg, -legKg))
  const haveSets = obstacle.muscle ? recentSets[obstacle.muscle] ?? 0 : 0
  const missingSets = Math.max(0, (obstacle.sets ?? 0) - haveSets)
  return {ready: missingKg === 0 && missingSets === 0, requiredKg, missingKg, haveSets, missingSets}
}

export const obstacles: Obstacle[] = [
  { km: 65, name: 'Hauenstein', climb: 160, detour: 45 },
  { km: 240, name: 'Fallen Black Forest fir', muscle: 'back', sets: 12, detour: 30 },
  { km: 520, name: 'Distelrasen ridge', climb: 180, detour: 60 },
  { km: 680, name: 'Dransfeld ramp', climb: 180, detour: 50 },
  { km: 900, name: 'Jammed gate on Lüneburg Heath', muscle: 'chest', sets: 10, detour: 35 },
  { km: 1090, name: 'Rendsburg High Bridge', climb: 42, detour: 60 },
  { km: 1230, name: 'Jutland headwind', muscle: 'core', sets: 8, detour: 40 },
  { km: 1410, name: 'Great Belt tunnel exit', climb: 75, detour: 90 },
  { km: 1530, name: 'Øresund Bridge', climb: 57, detour: 95 },
  { km: 1840, name: 'Småland highlands', climb: 300, detour: 200 },
  { km: 2130, name: 'Södertälje hand-cranked bridge', muscle: 'arms', sets: 12, detour: 45 },
  { km: 2400, name: 'Logs near Gävle', muscle: 'shoulders', sets: 9, detour: 40 },
  { km: 2680, name: 'High Coast', climb: 200, detour: 90 },
  { km: 2980, name: 'Snowdrift near Boden', muscle: 'back', sets: 14, detour: 60 },
  { km: 3240, name: 'Climb to Gällivare', climb: 350, detour: 150 },
  { km: 3520, name: 'Riksgränsen Pass', climb: 180, detour: 120 },
]

export const routeKm = 3600
export const routeVersion = 1
const day = 86_400_000
export const restDayMs = 8 * day
const windowMs = 14 * day

export type Crossing = { at:number, km:number, liftedKg:number, workoutCount:number }
export type TripEvent = { at:number, km:number, message:string, kind:'cleared'|'detour'|'automatic'|'arrival' }

export type WorkoutEffect = {
  km: number
  travelKm: number
  detourKm: number
  savedKm: number
  legKg: number
  ascent: number
  spentKg: number
  clearedInPlace?: string
}

export type Journey = {
  km: number
  bankedKm: number
  legKg: number
  detourKm: number
  detourTravelKm: number
  detour: Obstacle | null
  blocked: Obstacle | null
  blockedAt: number | null
  stops: { km: number, at: number }[]
  next: Obstacle | null
  recentSets: Record<string, number>
  inactive: boolean
  arrived: boolean
  arrivedAt: number | null
  workoutCount: number
  workoutEffects: WorkoutEffect[]
  log: string[]
  events: TripEvent[]
  crossings: Crossing[]
  totalKg: number
  autoDetourAt: number | null
}

export function simulate(
  workouts: Workout[],
  choices: Record<number, 'wait' | 'detour'>,
  vehicle: Vehicle = 'rail-bike',
  now?: number,
  detourTimes: Record<number, number> = {},
  mode: 'history' | 'next-decision' = 'history',
): Journey {
  // An edited workout replaces its previous version. Anonymous demo entries are distinct.
  const unique = new Map(workouts.map((workout, index) => [workout.id ?? index, workout]))
  const history = [...unique.values()].sort((a, b) => a.at - b.at)
  const clock = now ?? history.at(-1)?.at ?? 0
  // Store travel in equivalent kg to avoid rounding each workout to whole metres.
  const kgPerKm = rollingKgPerKm(vehicle)
  let progress = 0
  let bank = 0
  let fuel = 0
  let detourCost = 0
  let detourPaid = 0
  let index = 0
  let arrivedAt: number | null = null
  let blockedAt: number | null = null
  const stops: Journey['stops'] = []
  let lastAt: number | undefined
  const events: TripEvent[] = []
  const crossings: Crossing[] = []
  let totalKg=0
  const recentSets: Record<string, number> = Object.create(null)
  let firstRecent = 0
  const workoutEffects: WorkoutEffect[] = []

  function countSets(workout: Workout, sign: number) {
    for (const [muscle, count] of Object.entries(workout.sets ?? {})) {
      recentSets[muscle] = (recentSets[muscle] ?? 0) + sign * (count ?? 0)
    }
  }

  function expireSets(at: number) {
    while (firstRecent < workoutEffects.length && history[firstRecent]!.at <= at - windowMs) {
      countSets(history[firstRecent++]!, -1)
    }
  }

  function detourDeadline(km: number, since: number) {
    if (choices[km] === 'wait') return null
    if (choices[km] !== 'detour') return since + windowMs
    // Old choices have no replay timestamp. An edited trip may reach this stop later.
    const chosenAt = detourTimes[km]
    return Number.isSafeInteger(chosenAt) ? Math.max(since, chosenAt) : since
  }

  function advance(at: number, movement?: { mainKg: number, detourKg: number, ascent: number, spentKg: number }) {
    while (progress < routeKm * kgPerKm) {
      const payment = Math.min(bank, detourCost)
      bank = addKg(bank, -payment)
      detourCost = addKg(detourCost, -payment)
      detourPaid = addKg(detourPaid, payment)
      if (movement) movement.detourKg = addKg(movement.detourKg, payment)
      if (detourCost > 0) return

      const obstacle = obstacles[index]
      const target = (obstacle?.km ?? routeKm) * kgPerKm
      const travel = Math.min(bank, addKg(target, -progress))
      progress = addKg(progress, travel)
      bank = addKg(bank, -travel)
      if (movement) movement.mainKg = addKg(movement.mainKg, travel)
      // The current workout is still in progress. A timed detour can spend
      // the bank immediately before a workout at exactly the same instant.
      if(travel>0) crossings.push({
        at,km:progress/kgPerKm,liftedKg:totalKg,workoutCount:workoutEffects.length+(movement?1:0),
      })
      if (progress < target) return
      if (!obstacle) {
        arrivedAt = at
        events.push({at,km:routeKm,kind:'arrival',message:'Arrived in Narvik!'})
        return
      }

      const {ready,requiredKg} = readiness(obstacle, vehicle, fuel, recentSets)
      if (ready) {
        fuel = addKg(fuel, -requiredKg)
        if (movement) {
          movement.ascent += obstacle.climb ?? 0
          movement.spentKg += requiredKg
        }
        events.push({at,km:obstacle.km,kind:'cleared',message:'Cleared ' + obstacle.name})
      } else {
        // Record the first shortfall even if this advance immediately takes a bypass.
        if (blockedAt === null) {
          blockedAt = at
          stops.push({km: obstacle.km, at})
        }
        const deadline = detourDeadline(obstacle.km, blockedAt)
        if (deadline === null || deadline > at) return
        const choice = choices[obstacle.km]
        detourCost = obstacle.detour * kgPerKm
        events.push({at,km:obstacle.km,kind:choice?'detour':'automatic',
          message:(choice ? 'Detour' : 'Automatic detour') + ' around ' + obstacle.name + ' (+' + obstacle.detour + ' km)'})
      }
      blockedAt = null
      index++
    }
  }

  // Check after each advance, including between workouts. A later workout can
  // clear an unanswered stop or share the exact timestamp of a saved detour.
  function unansweredAt() {
    return blockedAt !== null && !choices[obstacles[index].km] ? blockedAt : null
  }

  function finished() {
    return arrivedAt !== null || (mode === 'next-decision' && unansweredAt() !== null)
  }

  // Process each deadline at its original time, even if several pass between workouts.
  function tick(at: number) {
    while (blockedAt !== null) {
      const deadline = detourDeadline(obstacles[index]!.km, blockedAt)
      if (deadline === null || deadline > at) break
      expireSets(deadline)
      advance(deadline)
      if (finished()) return
    }
    expireSets(at)
  }

  for (const workout of history) {
    if (workout.at > clock) break
    tick(workout.at)
    if (finished()) break
    lastAt = workout.at
    countSets(workout, 1)
    totalKg = addKg(totalKg, addKg(workout.other, workout.legs))
    bank = addKg(bank, workout.other)
    fuel = addKg(fuel, workout.legs)
    // A deadline can spend the bank at this same instant, before the workout.
    const movement = { mainKg: 0, detourKg: 0, ascent: 0, spentKg: 0 }
    const atSignal = obstacles[index]
    const eventCount = events.length
    advance(workout.at, movement)
    // A set-only workout at a signal can clear it without moving the train.
    // Scope the event to this advance, even on a tie with another workout.
    const stationaryClearance = !movement.mainKg && !movement.detourKg &&
      events.length > eventCount && events[eventCount].kind === 'cleared'
    workoutEffects.push({
      ...(stationaryClearance ? { clearedInPlace: atSignal.name } : {}),
      km: progress / kgPerKm,
      travelKm: addKg(movement.mainKg, movement.detourKg) / kgPerKm,
      detourKm: movement.detourKg / kgPerKm,
      savedKm: arrivedAt === null ? bank / kgPerKm : 0,
      legKg: fuel,
      ascent: movement.ascent,
      spentKg: movement.spentKg,
    })
    if (finished()) break
  }
  if (!finished()) tick(clock)

  const next = obstacles[index] ?? null
  const decisionAt = unansweredAt()
  const viewTime = mode === 'next-decision' ? decisionAt ?? clock : clock
  return {
    km: progress / kgPerKm,
    bankedKm: bank / kgPerKm,
    legKg: fuel,
    detourKm: detourCost / kgPerKm,
    detourTravelKm: detourPaid / kgPerKm,
    detour: detourCost > 0 ? obstacles[index - 1]! : null,
    blocked: blockedAt === null ? null : next,
    blockedAt,
    stops,
    next,
    recentSets,
    inactive: arrivedAt === null && lastAt !== undefined && viewTime - lastAt >= restDayMs,
    arrived: arrivedAt !== null,
    arrivedAt,
    workoutCount: workoutEffects.length,
    workoutEffects,
    log:events.map(e=>e.message),events,crossings,totalKg,
    autoDetourAt: decisionAt === null ? null : decisionAt + windowMs,
  }
}
