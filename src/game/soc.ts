import {addKg, type Workout} from './engine.ts'
import {findings, sites, type Site, type Finding} from './socFindings.ts'

export const startingCredits = 8
export const sampleWorkout = {at: 0, legs: 6000, other: 5000}

export function workoutCredits(workout: Workout) {
  const kg = addKg(workout.legs, workout.other)
  if (kg === 0 && !Object.values(workout.sets ?? {}).some(n => (n ?? 0) > 0)) return 0
  return Math.min(12, 1 + Math.floor(kg / 1000))
}
export const sampleCredits = workoutCredits(sampleWorkout)

// Only synthetic actions go into storage. Derive the balance from the current
// history every time so a reload or poll never rewards the same workout twice.
export type Action = number | 'sample'
const validIds = new Set(findings.map(f => f.id))
const totalCost = findings.reduce((sum, f) => sum + f.cost, 0)
const sampleLimit = Math.ceil((totalCost - startingCredits) / sampleCredits)

export function readActions(raw: string | null): Action[] {
  try {
    const actions: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(actions) || actions.length > sampleLimit + findings.length) return []
    const ids = actions.filter(a => a !== 'sample')
    if (actions.length - ids.length > sampleLimit || !ids.every(id => validIds.has(id)) || new Set(ids).size !== ids.length) return []
    return actions
  } catch { return [] }
}

export function network(actions: Action[], earned: number) {
  const fixed = new Set(actions)
  const open = findings.filter(f => !fixed.has(f.id))
  const spent = findings.reduce((sum, f) => sum + (fixed.has(f.id) ? f.cost : 0), 0)
  const practice = actions.filter(a => a === 'sample').length * sampleCredits
  const balance = startingCredits + earned + practice - spent
  const canPractice = balance < totalCost - spent
  return {open, spent, practice, balance, canPractice}
}

// The city is the home of a system. Each patch belongs to the system's crew.
export const systems = {
  Pilatus: {
    name: 'Ticketing', patch: 'Summit Pass',
    mission: 'Protect the ticket kiosks and booking desk before the first mountain train boards.',
    secured: 'The gates are open. Hikers are scanning their tickets for the first train up.',
  },
  Frankfurt: {
    name: 'Dispatch', patch: 'Night Shift',
    mission: 'Protect the dispatch console and schedules that route the night trains through Frankfurt.',
    secured: 'Dispatch has the all-clear. The night express is rolling north on track four.',
  },
  Hamburg: {
    name: 'Equipment', patch: 'Dock Watch',
    mission: 'Help the dock crew track every radio, scanner and alarm before the freight shift starts.',
    secured: 'Every radio and scanner is accounted for. The dock crew is ready for the first load.',
  },
  Copenhagen: {
    name: 'Signals', patch: 'Signal Boost',
    mission: 'Keep the departure boards, clocks and alerts in sync so riders make the ferry connection.',
    secured: 'The boards match the ferry clock. The last passengers are crossing the gangway.',
  },
  Stockholm: {
    name: 'Identity', patch: 'Key Keeper',
    mission: 'Protect crew logins and make sure only authorised staff can publish platform updates.',
    secured: 'The shift change is complete. Only the new crew can sign in and update the boards.',
  },
  Narvik: {
    name: 'Freight', patch: 'Polar Haul',
    mission: 'Protect the cargo terminal and its remote connections before the ore train reaches port.',
    secured: 'The ore train is at the quay. The terminal crew has started unloading.',
  },
} satisfies Record<Site, {name: string, patch: string, mission: string, secured: string}>

// Derive patches from the existing repair IDs, including repairs made before
// patches were introduced. Filters and available credits never affect them.
export function stationProgress(open: Finding[]) {
  return sites.map(site => {
    const remaining = open.filter(f => f.site === site)
    const total = findings.filter(f => f.site === site).length
    const cost = remaining.reduce((sum, f) => sum + f.cost, 0)
    return {site, ...systems[site], total, remaining, cost, repaired: total - remaining.length}
  })
}
export type Station = ReturnType<typeof stationProgress>[number]

// Mix in two other real remedies from the exercise. Keep the choices stable
// when the player checks their credit balance or reopens a case.
export function responses(finding: Finding) {
  const others = [7, 19].map(offset => findings[(findings.indexOf(finding) + offset) % findings.length].fix)
  others.splice((finding.id * 7 % 11) % 3, 0, finding.fix)
  return others
}

export function resolve(actions: Action[], earned: number, finding: Finding, response: string) {
  const {open, balance} = network(actions, earned)
  if (!open.includes(finding) || response !== finding.fix || balance < finding.cost) return actions
  return [...actions, finding.id]
}
