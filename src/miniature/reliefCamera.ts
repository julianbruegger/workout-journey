type Point={x:number,y:number}
type Frame=Point & {zoom:number}
type Contact=Point & {id:number}

const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
const middle=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
const centre={x:0,y:0}

// Coordinates are fractions of the viewport measured from its centre.
// Scale the displacement to the old anchor and follow the new midpoint.
export function zoomAround(start:Frame,factor:number,from:Point,to:Point):Frame {
  const zoom=clamp(start.zoom*factor,.68,3)
  const scale=zoom/start.zoom
  return {zoom,x:to.x+(start.x-from.x)*scale,y:to.y+(start.y-from.y)*scale}
}

export function reliefCamera(canvas:HTMLCanvasElement,originalYaw:number,initialTilt:number,redraw:()=>void,
  onTap?:(clientX:number,clientY:number)=>void){
  let yaw=originalYaw,pitch=initialTilt
  let frame:Frame={x:0,y:0,zoom:1}
  const contacts=new Map<number,Contact>()
  let tap:Point|undefined
  let pinch:{start:Frame,mid:Point,spread:number}|undefined

  function bound(){
    // Keep the model centre in view at normal scale. At greater magnification
    // allow extra travel along the projected map, including at a low tilt.
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
    const base=.36*Math.min(frame.zoom,1)
    const extra=.3*Math.max(0,frame.zoom-1)
    const dx=base+extra*Math.min(1,h/w)
    const dy=base+extra*Math.min(1,w/h)*Math.sin(pitch)
    frame.x=clamp(frame.x,-dx,dx)
    frame.y=clamp(frame.y,-dy,dy)
    return frame
  }

  function rebase(){
    tap=undefined
    const [a,b]=contacts.values()
    // Use a fixed reference for both contacts. Computing a new scale for
    // every finger in turn can shrink a steady two-finger pan at max zoom.
    pinch=b?{start:{...bound()},mid:middle(a,b),spread:Math.max(16,distance(a,b))}:undefined
  }

  function zoomBy(factor:number){
    if(!Number.isFinite(factor)||factor<=0)return 1
    const before=frame.zoom
    frame=zoomAround(bound(),factor,centre,centre)
    bound()
    rebase()
    redraw()
    return frame.zoom/before
  }

  function move(action:string){
    bound()
    switch(action){
      case 'in': zoomBy(1.3);return
      case 'out': zoomBy(1/1.3);return
      case 'turn': yaw+=Math.PI/6;break
      case 'tilt': pitch=pitch>.95?.53:1.26;break
      case 'reset': yaw=originalYaw;pitch=initialTilt;frame={...centre,zoom:1};break
      // Actions describe the direction of travel through the scene.
      case 'pan-left': frame.x+=.12;break
      case 'pan-right': frame.x-=.12;break
      case 'pan-up': frame.y+=.12;break
      case 'pan-down': frame.y-=.12;break
      default:return
    }
    bound()
    rebase()
    redraw()
  }

  function down(e:PointerEvent){
    if(e.button!==0||contacts.has(e.pointerId))return
    const p={id:e.pointerId,x:e.clientX,y:e.clientY}
    contacts.set(p.id,p)
    rebase()
    if(onTap&&e.isPrimary&&!e.shiftKey&&contacts.size===1)tap={x:p.x,y:p.y}
    try {canvas.setPointerCapture(p.id)}
    catch { /* If capture is unavailable, pointerleave ends the gesture. */ }
  }

  function drag(e:PointerEvent){
    const p=contacts.get(e.pointerId)
    if(!p)return
    const start=tap??p
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    p.x=e.clientX
    p.y=e.clientY
    if(tap&&!e.shiftKey&&Math.hypot(dx,dy)<=6)return
    tap=undefined
    if(pinch){
      const [a,b]=contacts.values()
      if(p!==a&&p!==b)return
      const box=canvas.getBoundingClientRect()
      if(!box.width||!box.height)return
      const relative=(point:Point)=>({
        x:(point.x-box.left)/box.width-.5,
        y:(point.y-box.top)/box.height-.5,
      })
      const factor=Math.max(16,distance(a,b))/pinch.spread
      frame=zoomAround(pinch.start,factor,relative(pinch.mid),relative(middle(a,b)))
    }else if(e.shiftKey){
      frame.x+=dx/Math.max(1,canvas.clientWidth)
      frame.y+=dy/Math.max(1,canvas.clientHeight)
    }else{
      yaw-=dx*.007
      pitch=clamp(pitch+dy*.006,.3,1.47)
    }
    bound()
    redraw()
  }

  function end(e:PointerEvent){
    if(!contacts.delete(e.pointerId))return
    const select=tap&&e.type==='pointerup'&&!e.shiftKey&&Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<=6
    rebase()
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)
    if(select)onTap?.(e.clientX,e.clientY)
  }
  function leave(e:PointerEvent){
    if(!canvas.hasPointerCapture(e.pointerId))end(e)
  }

  const events={
    pointerdown:down,pointermove:drag,pointerup:end,pointercancel:end,lostpointercapture:end,pointerleave:leave,
  } as const
  const names=Object.keys(events) as (keyof typeof events)[]
  for(const name of names)canvas.addEventListener(name,events[name])
  return {
    get yaw(){return yaw},
    get pitch(){return pitch},
    get zoom(){return frame.zoom},
    get x(){return bound().x},
    get y(){return bound().y},
    move,zoomBy,
    destroy(){
      for(const name of names)canvas.removeEventListener(name,events[name])
      for(const id of contacts.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
      contacts.clear()
      rebase()
    },
  }
}
