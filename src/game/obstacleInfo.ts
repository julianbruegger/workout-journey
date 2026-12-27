import { readiness, type Journey, type Obstacle, type Vehicle } from './engine.ts'

export type ObstacleInfo = ReturnType<typeof readiness> & {
  state: 'passed' | 'bypassed' | 'detour' | 'blocked' | 'waiting' | 'next' | 'ahead'
  aheadKm: number
}

function stateAt(trip: Journey, km: number, waiting: boolean): ObstacleInfo['state'] {
  // The bypass event is recorded before its distance has been paid.
  if (trip.detour?.km === km) return 'detour'
  if (trip.blocked?.km === km) return waiting ? 'waiting' : 'blocked'
  if (trip.next?.km === km) return 'next'
  if (km > trip.km) return 'ahead'
  const bypassed = trip.events.some(e => e.km === km && (e.kind === 'detour' || e.kind === 'automatic'))
  return bypassed ? 'bypassed' : 'passed'
}

export function obstacleInfo(trip: Journey, vehicle: Vehicle, obstacle: Obstacle, waiting: boolean): ObstacleInfo {
  return {
    state: stateAt(trip, obstacle.km, waiting),
    aheadKm: obstacle.km > trip.km ? obstacle.km - trip.km + trip.detourKm : 0,
    ...readiness(obstacle, vehicle, trip.legKg, trip.recentSets),
  }
}
