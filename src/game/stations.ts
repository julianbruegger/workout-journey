import { routeKm } from './engine.ts'

export const stations = [
  { name: 'Pilatus Kulm', km: 0, lat: 46.979, lon: 8.253, joke: 'The summit was the easy part. We started here.' },
  { name: 'Lucerne', km: 15, lat: 47.05, lon: 8.31, joke: 'The lake is flat. My legs would like the rest of Europe to take notes.' },
  { name: 'Basel', km: 100, lat: 47.55, lon: 7.59, joke: 'Three countries within reach. Still no sign of the other dumbbell.' },
  { name: 'Freiburg', km: 175, lat: 48, lon: 7.85, joke: 'One slice of Black Forest cake, carefully logged as a recovery meal.' },
  { name: 'Karlsruhe', km: 320, lat: 49.01, lon: 8.4, joke: 'The city fans out from a palace. I fan out on the floor after squats.' },
  { name: 'Frankfurt', km: 450, lat: 50.11, lon: 8.68, joke: 'The banks here pay interest. My legs would prefer a grace period.' },
  { name: 'Kassel', km: 620, lat: 51.31, lon: 9.49, joke: 'Hercules has been holding the same pose for centuries. Solid core.' },
  { name: 'Hannover', km: 790, lat: 52.38, lon: 9.73, joke: 'I stopped for a garden walk. The hedges have better definition than I do.' },
  { name: 'Hamburg', km: 960, lat: 53.55, lon: 10, joke: 'The harbour cranes are running a very convincing pull day.' },
  { name: 'Flensburg', km: 1170, lat: 54.78, lon: 9.44, joke: 'Last stop in Germany. Customs waved the protein powder through.' },
  { name: 'Odense', km: 1340, lat: 55.4, lon: 10.39, joke: 'Once upon a time, a lifter remembered to stretch. A local fairy tale.' },
  { name: 'Copenhagen', km: 1510, lat: 55.68, lon: 12.57, joke: 'The cyclists passed us. Then a cyclist carrying a sofa passed us.' },
  { name: 'Malmö', km: 1550, lat: 55.61, lon: 13, joke: 'Even the skyline has a dedicated torso exercise.' },
  { name: 'Linköping', km: 1980, lat: 58.41, lon: 15.62, joke: 'A jet just flew overhead. We have slightly different power-to-weight ratios.' },
  { name: 'Stockholm', km: 2170, lat: 59.33, lon: 18.07, joke: 'A whole city on islands. Finally, a good reason to use the rowing machine.' },
  { name: 'Uppsala', km: 2250, lat: 59.86, lon: 17.64, joke: 'Submitted my training log for peer review. They circled every missed leg day.' },
  { name: 'Sundsvall', km: 2580, lat: 62.39, lon: 17.31, joke: 'The Stone City has some excellent free weights. Apparently they’re buildings.' },
  { name: 'Umeå', km: 2820, lat: 63.83, lon: 20.26, joke: 'Birch trees on every street. The whole city is practising perfect posture.' },
  { name: 'Boden', km: 3060, lat: 65.83, lon: 21.69, joke: 'The fortress looks tough. It has never tried opening a frozen shaker bottle.' },
  { name: 'Kiruna', km: 3390, lat: 67.86, lon: 20.22, joke: 'They mine iron here. I’ve been bringing my own all the way from Switzerland.' },
  { name: 'Narvik', km: routeKm, lat: 68.44, lon: 17.43, joke: 'Made it to the Arctic. Please tell me the return ticket includes a motor.' },
]

// Intermediate bends keep the line on the Danish islands and along the Swedish coast.
export const line = [...stations,
  { km: 1270, lat: 55.49, lon: 9.47 },
  { km: 1410, lat: 55.34, lon: 11.10 },
  { km: 1650, lat: 56.16, lon: 13.76 },
  { km: 1840, lat: 57.65, lon: 14.69 },
  { km: 2390, lat: 60.67, lon: 17.14 },
  { km: 2700, lat: 63.29, lon: 18.71 },
  { km: 2910, lat: 64.75, lon: 20.95 },
  { km: 3240, lat: 67.13, lon: 20.66 },
  { km: 3520, lat: 68.43, lon: 18.12 },
].sort((a,b) => a.km - b.km)

// Equirectangular projection scaled for this latitude. Keep in sync with atlas.svg.
export function project({ lat, lon }: { lat: number, lon: number }) {
  return { x: 195 + (lon - 14) * 9.45, y: (71 - lat) * 17.5 }
}

export function locationAt(km: number): {lat: number, lon: number} {
  const end = line.findIndex(s => s.km >= km)
  if (end < 0) return line.at(-1)!
  if (end === 0) return line[0]
  const a = line[end - 1]
  const b = line[end]
  const ratio = (km - a.km) / (b.km - a.km)
  return {lat: a.lat + ratio * (b.lat - a.lat), lon: a.lon + ratio * (b.lon - a.lon)}
}

export function pointAt(km: number) {
  return project(locationAt(km))
}
