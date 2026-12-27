import { addKg, rollingKgPerKm, simulate, type Vehicle, type Workout, type WorkoutEffect } from './engine.ts'
import { stations } from './stations.ts'

// A detour can spend savings before the next session. Only compare the travel
// attributed to this workout with its own earnings. The excess is the net
// draw on savings, even if there was unused distance at the finish.
export function workoutDistance(workout: Workout, effect: WorkoutEffect, vehicle: Vehicle) {
  const rate = rollingKgPerKm(vehicle)
  const earnedKm = workout.other / rate
  const releasedKg = addKg(effect.travelKm * rate, -workout.other)
  return { earnedKm, releasedKm: Math.max(0, releasedKg) / rate }
}

// Index into the trip log's chronological history, with one entry per workout.
export function workoutRide(
  workouts: Workout[],
  index: number,
  choices: Record<number, 'wait' | 'detour'>,
  vehicle: Vehicle,
  detourTimes: Record<number, number> = {},
) {
  if (!Number.isInteger(index) || index < 0 || index >= workouts.length) return null
  const workout = workouts[index]
  // Hold the clock fixed so deadlines and set expiry precede the selected
  // workout. Prefix lengths distinguish workouts with identical timestamps.
  const before = simulate(workouts.slice(0, index), choices, vehicle, workout.at, detourTimes)
  if (before.arrived) return null
  const after = simulate(workouts.slice(0, index + 1), choices, vehicle, workout.at, detourTimes)
  const effect = after.workoutEffects[index]
  if (!effect) return null

  return {
    before, after, effect,
    events: after.events.slice(before.events.length),
    stations: stations.filter(stop => stop.km > before.km && stop.km <= after.km),
    ...workoutDistance(workout, effect, vehicle),
  }
}

export type WorkoutRide = NonNullable<ReturnType<typeof workoutRide>>
