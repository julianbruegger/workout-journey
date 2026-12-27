import type {Marker} from './relief.ts'

export type Space = {x:number,y:number,w:number,h:number}

// In the continental view some pairs are less than three pixels apart. Keep
// each touch target on the nearest free patch of the map, with a leader back
// to the point projected on the rails. Use the same boxes to place captions.
const step=4
const offsets=Array.from({length:51*51},(_,i)=>{
  const dx=(i%51-25)*step,dy=(Math.floor(i/51)-25)*step
  return {dx,dy,distance:dx*dx+dy*dy}
}).sort((a,b)=>a.distance-b.distance || Math.abs(a.dy)-Math.abs(b.dy))

export function mapTargets(markers:Marker[],width:number,height:number,reserved:Space[]){
  const used=[...reserved]
  const train=markers.find(m=>m.kind==='here')?.train
  if(train)used.push(train)
  // Place the gold position first so a nearby station cannot push it
  // away from the train. Both markers must leave the vehicle visible.
  return [...markers].sort((a,b)=>Number(b.kind==='here')-Number(a.kind==='here')).flatMap(m=>{
    if(m.x<0||m.x>width||m.y<0||m.y>height)return []
    const r=m.kind==='here'?11:13
    // A long locomotive at high zoom can fill the normal search area.
    // If so, resume just outside its nearest visible edge.
    const starts=[{x:m.x,y:m.y}]
    if(train && train.w+r>100 && train.h+r>100){
      const edges=[{x:train.x-train.w-r-1,y:m.y},{x:train.x+train.w+r+1,y:m.y},
        {x:m.x,y:train.y-train.h-r-1},{x:m.x,y:train.y+train.h+r+1}]
      const distance=(p:{x:number,y:number})=>Math.hypot(p.x-m.x,p.y-m.y)
      starts.push(...edges.filter(p=>p.x>=r && p.x<=width-r && p.y>=r && p.y<=height-r)
        .sort((a,b)=>distance(a)-distance(b)))
    }
    for(const start of starts)for(const offset of offsets){
      const x=start.x+offset.dx,y=start.y+offset.dy
      if(x<r||x>width-r||y<r||y>height-r)continue
      if(used.some(a=>Math.abs(a.x-x)<a.w+r&&Math.abs(a.y-y)<a.h+r))continue
      used.push({x,y,w:r,h:r})
      return [{...m,x,y,dx:x-m.x,dy:y-m.y}]
    }
    return []
  })
}
