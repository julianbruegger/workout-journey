import assert from 'node:assert/strict'
import {test} from 'node:test'
import {reliefLight} from './reliefLight.ts'

const grid = (height:(x:number,z:number)=>number, size=10) =>
  Array.from({length:size}, (_,z)=>Array.from({length:size}, (_,x)=>height(x,z)))

test('equally high snow on opposing slopes turns warm in the sun and cool in shade',()=>{
  const facing = reliefLight(grid(x=>32+x),.01,1,1,'alpine')
  const away = reliefLight(grid(x=>40-x),.01,1,1,'alpine')
  const wider = reliefLight(grid(x=>28+2*x),.01,2,1,'alpine')
  for (const triangle of [0,1] as const) {
    const sun = facing(4,3,triangle), shade = away(4,3,triangle)
    assert.ok(sun.r>sun.b && shade.r<shade.b)
    assert.ok(sun.r>shade.r*2 && sun.g>shade.g)
    assert.ok(sun.equals(wider(4,3,triangle)))
  }
})

test('the descending shadow of a ridge crosses flat ground to the northeast and ends',()=>{
  const shade = reliefLight(grid((x,z)=>x===8 && z>=16 ? 23 : 5,35),.01,1,1,'alpine')
  const flat = shade(5,17,0)
  assert.ok(shade(12,14,0).r < flat.r*.6)
  assert.ok(shade(16,17,0).g < flat.g*.7)
  assert.ok(shade(12,2,0).equals(flat))
  assert.ok(shade(24,17,0).equals(flat))
})

test('an east wall shades the nearby floor even when the sun is visible in the west',()=>{
  const shade = reliefLight(grid(x=>x===7 ? 10 : 5),.01,1,1,'alpine')
  const open = shade(2,3,0), sheltered = shade(6,3,0)
  assert.ok(sheltered.g < open.g)
  assert.ok(sheltered.g/open.g > .7)
})

test('morning sun reverses slope lighting and casts the ridge shadow to the northwest',()=>{
  const shade = reliefLight(grid((x,z)=>x===24 && z>=16?23:5,35),.01,1,1,'alpine',true)
  assert.ok(shade(20,14,0).r < shade(28,14,0).r*.6)
  const east=reliefLight(grid(x=>40-x),.01,1,1,'alpine',true)
  const west=reliefLight(grid(x=>32+x),.01,1,1,'alpine',true)
  assert.ok(east(4,3,0).r>2*west(4,3,0).r)
})

test('the two faces split at the track diagonal and only the majority-water face is turquoise',()=>{
  const shade = reliefLight([[0,0],[2,2]],.01,1,1,'temperate')
  const water = shade(1,1,0), land = shade(1,1,1)
  assert.ok(water.b > water.r*2)
  assert.ok(land.g > land.r && land.r > land.b)
})

test('sea and inland lakes deepen in colour away from either shore, including at map edges',()=>{
  const sea = reliefLight(grid(x=>x===0||x===18 ? 1 : 0,19),.01,1,1,'arctic')
  const lake = reliefLight(grid(()=>-4),.01,1,1,'alpine')
  const open = reliefLight(grid(()=>0),.01,1,1,'arctic')
  const centre = sea(9,2,0)
  assert.ok(sea(1,2,0).g > sea(3,2,0).g && sea(3,2,0).g > centre.g)
  assert.ok(sea(17,2,0).g > centre.g)
  assert.ok(open(1,1,0).equals(centre))
  assert.ok(lake(1,1,0).g > centre.g)
})

test('the northern snow line falls below the Alpine tree line at the same real elevation',()=>{
  const highArctic = reliefLight(grid(()=>1100*.017),.017,1,1,'arctic')(2,2,1)
  const lowAlps = reliefLight(grid(()=>1100*.011),.011,1,1,'alpine')(2,2,1)
  assert.ok(highArctic.r>.65 && highArctic.b>.65)
  assert.ok(lowAlps.g>lowAlps.b*2 && lowAlps.r<.25)
})

test('all facets retain bounded linear colours in any traversal order and leave the source intact',()=>{
  const heights = grid((x,z)=>x<2 ? -4 : (x*3+z*7)%36)
  const copy = structuredClone(heights)
  const shade = reliefLight(heights,.011,1.24,1.26,'alpine')
  const swatches = []
  for (let z=1; z<heights.length; z++) for (let x=1; x<heights[z].length; x++) {
    for (const t of [0,1] as const) {
      const rgb = shade(x,z,t).toArray()
      assert.ok(rgb.every(value=>value>=0 && value<=1))
      swatches.push({x,z,t,rgb})
    }
  }
  for (const {x,z,t,rgb} of swatches.reverse()) assert.deepEqual(shade(x,z,t).toArray(),rgb)
  assert.deepEqual(heights,copy)
})
