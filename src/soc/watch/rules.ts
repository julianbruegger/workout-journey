// Calendar intervals are in local days. Prices can be half credits after a failed attempt.
export const rules = {
  connection: 200, workout: 120, reduced: 40, fullLimit: 4, window: 7,
  history: 56, minSamples: 4, defaultBonus: 20, maxBonus: 40,
  price: {Low:30, Medium:60, High:120, Major:240},
  loss: {Low:1, Medium:2, High:4, Major:5},
  routineCap: 4, maxOpen: 5, majorStages: 3, wrongFraction: 0.25,
  minHealth: 20, startHealth: 80, maxHealth: 100, cleanDay: 3, fix: 5,
  routineInterval: 3, lowChance: 0.5, mediumChance: 0.35,
  majorInterval: 28, activeWindow: 7, recoveryDays: 2, idleInterval: 2,
  escalate: 4, highSpread: 4, delayMin: 3, delayMax: 6,
  supportInterval: 7, supportLeaves: 2, comeback: 14, comebackHealth: 50,
} as const

export const connections = {
  'Mail Gateway': ['Identity Vault'],
  'Identity Vault': ['Cloud Deck','Server Room'],
  'Endpoint Floor': ['Identity Vault','Network Core'],
  'Network Core': ['Server Room'],
  'Server Room': ['Endpoint Floor'],
  'Cloud Deck': ['Mail Gateway'],
} as const
export type Room = keyof typeof connections
export const rooms = Object.keys(connections) as Room[]
export type Severity = keyof typeof rules.price
export const prices = [150,200,250,300,350,450,500,550,650,750,900,950] as const
