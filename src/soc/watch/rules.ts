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

// Equipment IDs are stable ledger references. Never sort these in place.
export const gear=[
  {name:'Desk fern',sprite:'fern',effect:'clean',gain:1},
  {name:'Mail sorter',sprite:'sorter',effect:'Mail Gateway',gain:1},
  {name:'Key safe',sprite:'safe',effect:'Identity Vault',gain:1},
  {name:'Spare laptop',sprite:'laptop',effect:'Endpoint Floor',gain:1},
  {name:'Cable tester',sprite:'tester',effect:'Network Core',gain:1},
  {name:'Tape archive',sprite:'tape',effect:'Server Room',gain:1},
  {name:'Cloud terminal',sprite:'terminal',effect:'Cloud Deck',gain:1},
  {name:'Crew radio',sprite:'radio',effect:'support',gain:1},
  {name:'Case printer',sprite:'printer',effect:'points',gain:1},
  {name:'Rescue kit',sprite:'kit',effect:'return',gain:2},
  {name:'Warning light',sprite:'beacon',effect:'urgent',gain:1},
  {name:'Midnight globe',sprite:'globe',effect:'best',gain:1},
] as const

export const career={
  fix:2,best:1,
  ranks:[
    [0,'Night Shift Trainee'],[6,'Watch Assistant'],[18,'Junior Analyst'],
    [45,'Incident Analyst'],[85,'Senior Responder'],[140,'Watch Commander'],
    [220,'Operations Lead'],[320,'Head of Security'],
  ],
} as const
