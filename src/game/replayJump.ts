import {simulate, type Vehicle, type Workout} from './engine.ts'

// Replay sources are chronological, with one entry per workout. An instant
// alone cannot distinguish tied sessions or a detour just before a workout.
export function jumpToDecision(
  workouts: Workout[],
  choices: Record<number, 'wait' | 'detour'>,
  vehicle: Vehicle,
  endTime: number,
  detourTimes: Record<number, number> = {},
): {count: number, at: number} {
  const trip = simulate(workouts, choices, vehicle, endTime, detourTimes, 'next-decision')
  const decision = trip.autoDetourAt !== null ? trip.blockedAt : null
  return {count: trip.workoutCount, at: trip.arrivedAt ?? decision ?? endTime}
}
