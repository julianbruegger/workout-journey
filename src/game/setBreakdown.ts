// A count for each set in the source workout. No exercise names or IDs.
export type SetBreakdown = {
  loaded: number
  setsOnly: number
  warmups: number
  unmapped: number
  skipped: number
}

export function summarizeSets(workouts: readonly {setBreakdown?: SetBreakdown}[]) {
  const sets:SetBreakdown={loaded:0,setsOnly:0,warmups:0,unmapped:0,skipped:0}
  let covered=0
  for(const {setBreakdown:counts} of workouts){
    if(!counts) continue
    covered++
    sets.loaded+=counts.loaded
    sets.setsOnly+=counts.setsOnly
    sets.warmups+=counts.warmups
    sets.unmapped+=counts.unmapped
    sets.skipped+=counts.skipped
  }
  return {sets,covered}
}
