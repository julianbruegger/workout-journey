import { Color, MathUtils, Vector3 } from 'three'

type Region = 'alpine' | 'arctic' | 'temperate'

const west = new Vector3(-110, 132, 65).normalize()
const east = new Vector3(110, 132, 65).normalize()
const meadow = new Color('#bfd974'), forest = new Color('#4c915b')
const upland = new Color('#859d6e'), granite = new Color('#95968e'), snow = new Color('#fffdf2')
const shallows = new Color('#62d7c5'), lake = new Color('#1599ae'), sea = new Color('#277e9a')
const {smoothstep} = MathUtils

// Follow the sun one column at a time. Each column inherits the silhouette
// of all ridges towards the light, lowered by the sun's rise over that distance.
function sunlight(rows:number[][], dx:number, dz:number, sun:Vector3) {
  const width = rows[0].length, height = rows.length
  const light = new Float32Array(width * height)
  const horizon = new Float32Array(height)
  const south = dx * sun.z / (dz * Math.abs(sun.x))
  const rise = dx * sun.y / Math.abs(sun.x)
  for (let i=0; i<width; i++) {
    const x=sun.x<0 ? i : width-i-1
    // The sun lies to the south, so we only read horizon entries ahead of us.
    for (let z=0; z<height; z++) {
      const y = Math.abs(rows[z][x])
      const at = z + south
      const n = Math.floor(at)
      const ceiling = at > height-1 ? 0 : MathUtils.lerp(horizon[n], horizon[Math.min(n+1,height-1)], at-n) - rise
      horizon[z] = Math.max(y, ceiling)
      light[z*width+x] = 1 - smoothstep(ceiling-y, 0, rise)
    }
  }
  return light
}

// The grid gives the lake's surface level. Distance from shore is a visual
// proxy for depth. The edge of the cutaway itself is never a shoreline.
function shoreDistance(rows:number[][]) {
  const width = rows[0].length
  const distance = new Uint8Array(rows.length * width)
  for (let z=0; z<rows.length; z++) {
    for (let x=0; x<width; x++) {
      const i = z*width+x
      if (rows[z][x] <= 0) distance[i] = Math.min(6, x ? distance[i-1]+1 : 6, z ? distance[i-width]+1 : 6)
    }
  }
  for (let i=distance.length-1; i>=0; i--) {
    if (i%width !== width-1) distance[i] = Math.min(distance[i], distance[i+1]+1)
    if (i+width < distance.length) distance[i] = Math.min(distance[i], distance[i+width]+1)
  }
  return distance
}

// Signed model heights, with the same NW–SE diagonal as the track surface.
// Return linear colours ready for an unlit material with vertex colours.
export function reliefLight(rows:number[][], vertical:number, spacingX:number, spacingZ:number, region:Region, morning=false) {
  const width = rows[0].length
  const sun=morning?east:west
  const light = sunlight(rows, spacingX, spacingZ, sun)
  const depth = shoreDistance(rows)
  const altitudeScale = (region === 'arctic' ? 2.3 : region === 'alpine' ? 1 : 1.45) / vertical
  const shelter = new Float32Array(light.length)
  // Concave valleys receive less sky light. Compare opposing slopes to
  // avoid darkening an entire hillside simply because it is steep.
  for (let z=1; z<rows.length-1; z++) {
    for (let x=1; x<width-1; x++) {
      const twice = 2*Math.abs(rows[z][x])
      const ew = (Math.abs(rows[z][x-1]) + Math.abs(rows[z][x+1]) - twice) / spacingX
      const ns = (Math.abs(rows[z-1][x]) + Math.abs(rows[z+1][x]) - twice) / spacingZ
      shelter[z*width+x] = smoothstep(ew+ns, 0, 2.8)
    }
  }

  return (column:number, row:number, triangle:0|1):Color => {
    const se = row*width+column, nw = se-width-1, third = triangle ? se-1 : se-width
    const a = rows[row-1][column-1], b = rows[row][column], c = triangle ? rows[row][column-1] : rows[row-1][column]
    const visible = (light[nw]+light[se]+light[third])/3
    const tint = new Color()
    if (Number(a<=0)+Number(b<=0)+Number(c<=0) >= 2) {
      const reach = (depth[nw]+depth[se]+depth[third])/3
      const deep = Math.min(a,b,c) < 0 ? lake : sea
      return tint.copy(shallows).lerp(deep, smoothstep(reach, .5, 5)).multiplyScalar(.54+.46*visible)
    }

    const slopeX = (triangle ? Math.abs(b)-Math.abs(c) : Math.abs(c)-Math.abs(a))/spacingX
    const slopeZ = (triangle ? Math.abs(c)-Math.abs(a) : Math.abs(b)-Math.abs(c))/spacingZ
    const up = 1/Math.sqrt(1+slopeX*slopeX+slopeZ*slopeZ)
    const direct = Math.max(0, (sun.y - slopeX*sun.x - slopeZ*sun.z)*up)*visible
    const sky = 1 - .32*(shelter[nw]+shelter[se]+shelter[third])/3
    const level = (Math.abs(a)+Math.abs(b)+Math.abs(c))*altitudeScale/3
    // Expose rock on cliffs. Snow settles lower on broad, gentler shoulders.
    tint.copy(meadow).lerp(forest, smoothstep(level, 350, 930))
      .lerp(upland, smoothstep(level, 1050, 1430))
      .lerp(granite, smoothstep(level+480*(1-up), 1320, 1750))
      .lerp(snow, smoothstep(level-260*(1-up), 1790, 2110))
    tint.r *= .30*sky + .70*direct
    tint.g *= .46*sky + .54*direct
    tint.b *= .74*sky + .20*direct
    return tint
  }
}
