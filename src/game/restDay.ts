import {restDayMs,type Journey,type Workout} from './engine.ts'

// Only the completed part of this trip counts. A bypass can finish the trip
// on its own, so the last interval need not end with a workout.
export function earnedRestDay(trip:Journey,workouts:readonly Pick<Workout,'at'>[]){
  if(trip.inactive)return true
  for(let i=0;i<trip.workoutCount;i++){
    const end=i+1<trip.workoutCount?workouts[i+1].at:trip.arrivedAt
    if(end!==null&&end-workouts[i].at>=restDayMs)return true
  }
  return false
}
