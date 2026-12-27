import type { TrainingDay } from './stats.ts'

export type BreakMetric = 'volume' | 'sets'

export function average(rows: TrainingDay[], metric: BreakMetric) {
  return rows.length ? rows.reduce((sum,row)=>sum+row[metric],0) / rows.length : null
}

export function breakStats(daily: TrainingDay[], end: number, threshold: number, metric: BreakMetric) {
  const gaps = []
  const rising = { total:0, breaks:0 }
  const steady = { total:0, breaks:0 }
  let start = 0
  for (let i=0; i<daily.length; i++) {
    const next = daily[i+1]
    // Today is still in progress. Only count whole dates with no logged session.
    const length = (next?.date ?? end) - daily[i].date - 1
    const gap = length >= threshold
    const available = i-start+1
    const before = daily.slice(Math.max(start,i-2),i+1)
    const earlier = daily.slice(Math.max(start,i-5),Math.max(start,i-2))
    if (available >= 6 && (next || gap)) {
      const bucket = average(before,metric)! > average(earlier,metric)! ? rising : steady
      bucket.total++
      if (gap) bucket.breaks++
    }
    if (!gap) continue
    const after: TrainingDay[] = []
    for (let j=i+1; j<daily.length && after.length<3; j++) {
      if (j>i+1 && daily[j].date - daily[j-1].date > threshold) break
      after.push(daily[j])
    }
    gaps.push({length, earlier, before, after, last:daily[i].date, resumed:next?.date})
    start = i+1
  }
  return {gaps:gaps.reverse(), rising, steady}
}
