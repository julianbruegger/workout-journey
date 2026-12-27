import type { Workout } from './engine.ts'
import { day } from './timeline.ts'

export type Range = 28 | 84 | 0

// Calendar dates keep workouts aligned with the trip log across DST.
export function dayNumber(at: number, live: boolean) {
  if (!live) return Math.floor(at / day)
  const d = new Date(at)
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / day
}

function totals() {
  return { workouts: 0, volume: 0, legs: 0, sets: 0 }
}

function add(sum: ReturnType<typeof totals>, row: ReturnType<typeof totals>) {
  sum.workouts += row.workouts
  sum.volume += row.volume
  sum.legs += row.legs
  sum.sets += row.sets
}

export type TrainingDay = ReturnType<typeof totals> & { date: number, groups: Map<string,number> }
export type StatsData = ReturnType<typeof trainingStats>

export function trainingStats(history: Workout[], now: number, live: boolean, range: Range) {
  const end = dayNumber(now, live)
  const byDay = new Map<number,TrainingDay>()
  let best: Workout | undefined
  for (const w of new Map(history.map((w,i) => [w.id ?? i, w])).values()) {
    if (w.at > now) continue
    const date = dayNumber(w.at, live)
    const row = byDay.get(date) ?? { ...totals(), date, groups: new Map<string,number>() }
    row.workouts++
    row.volume += w.legs + w.other
    row.legs += w.legs
    for (const [name,n] of Object.entries(w.sets ?? {})) {
      if (!n) continue
      row.sets += n
      row.groups.set(name, (row.groups.get(name) ?? 0) + n)
    }
    byDay.set(date, row)
    if ((!range || date > end-range) && w.legs+w.other > (best ? best.legs+best.other : 0)) best = w
  }
  const daily = [...byDay.values()].sort((a,b) => a.date-b.date)
  const first = daily[0]?.date ?? end
  const start = range ? end - range + 1 : first
  const span = end - Math.max(start, first) + 1
  const size = span <= 12 ? 1 : span <= 84 ? 7 : Math.ceil(span / 12)
  const count = Math.ceil(span / size)
  const bins = Array.from({length:count}, (_,i) => {
    const last = end - (count - 1 - i) * size
    return { ...totals(), start: Math.max(first, last - size + 1), end: last }
  })
  const current = totals()
  const previous = range && first <= start - range ? totals() : null
  const muscles = new Map<string, number>()
  const groups = new Map<string, { days:number, last:number, bins:number[], prior:number }>()
  let days = 0
  for (const row of daily) {
    if (row.date < start - range) continue
    const prior = row.date < start
    if (prior && !previous) continue
    const index = count - 1 - Math.floor((end - row.date) / size)
    if (prior) add(previous!, row)
    else {
      days++
      add(current, row)
      add(bins[index], row)
    }
    for (const [name,n] of row.groups) {
      const group = groups.get(name) ?? { days:0, last:0, bins:Array<number>(count).fill(0), prior:0 }
      if (prior) group.prior += n
      else {
        group.days++
        group.last = row.date
        group.bins[index] += n
        muscles.set(name, (muscles.get(name) ?? 0) + n)
      }
      groups.set(name,group)
    }
  }
  return { current, previous, bins, size, days, best, daily, end, groups,
    muscles: [...muscles].sort((a,b) => b[1] - a[1]) }
}
