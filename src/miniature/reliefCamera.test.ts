import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reliefCamera, zoomAround } from './reliefCamera.ts'

function near(actual:number,expected:number){
  assert.ok(Math.abs(actual-expected)<1e-10,`${actual} should equal ${expected}`)
}

// Make the viewport asymmetric and offset to catch client/canvas mixups.
class Surface extends EventTarget {
  clientWidth=400
  clientHeight=200
  captured=new Set<number>()
  capture=true
  getBoundingClientRect(){return {left:20,top:40,width:this.clientWidth,height:this.clientHeight}}
  setPointerCapture(id:number){
    if(!this.capture)throw Error('Unavailable')
    this.captured.add(id)
  }
  hasPointerCapture(id:number){return this.captured.has(id)}
  releasePointerCapture(id:number){this.captured.delete(id)}
  send(type:string,id:number,x:number,y:number,options:{button?:number,shiftKey?:boolean,isPrimary?:boolean}={}){
    this.dispatchEvent(Object.assign(new Event(type),{
      clientX:x,clientY:y,pointerId:id,button:0,isPrimary:id===1,shiftKey:false,...options,
    }))
  }
}

function fixture(){
  const surface=new Surface()
  const taps:number[][]=[]
  let draws=0
  const camera=reliefCamera(surface as unknown as HTMLCanvasElement,.48,.6,()=>draws++,(x,y)=>taps.push([x,y]))
  return {surface,camera,taps,draws:()=>draws,send:surface.send.bind(surface)}
}

test('the same model point moves from the old pinch midpoint to the new one at either zoom limit',()=>{
  const old={x:-.2,y:.1},next={x:.1,y:.2},start={zoom:1.4,x:.14,y:-.3}
  for(const [factor,expected] of [[.1,.68],[1.25,1.75],[6,3]]){
    const result=zoomAround(start,factor,old,next)
    near(result.zoom,expected)
    near((old.x-start.x)/start.zoom,(next.x-result.x)/result.zoom)
    near((old.y-start.y)/start.zoom,(next.y-result.y)/result.zoom)
  }
})

test('drag angles, tilt bounds, buttons and reset keep the original camera controls',()=>{
  const {camera,send,taps}=fixture()
  send('pointerdown',1,120,80)
  send('pointermove',1,160,120)
  near(camera.yaw,.2)
  near(camera.pitch,.84)
  send('pointermove',1,160,420)
  near(camera.pitch,1.47)
  send('pointermove',1,160,-100)
  near(camera.pitch,.3)
  send('pointerup',1,160,-100)
  camera.move('turn')
  near(camera.yaw,.2+Math.PI/6)
  camera.move('tilt')
  near(camera.pitch,1.26)
  camera.move('tilt')
  near(camera.pitch,.53)
  camera.move('in')
  near(camera.zoom,1.3)
  camera.move('out')
  near(camera.zoom,1)
  camera.move('pan-right')
  camera.move('reset')
  assert.deepEqual([camera.yaw,camera.pitch,camera.x,camera.y,camera.zoom],[.48,.6,0,0,1])
  assert.deepEqual(taps,[])
})

test('pinch follows both fingers from the current focus, then a single drag continues without a jump',()=>{
  const {camera,send,taps}=fixture()
  send('pointerdown',1,120,90)
  send('pointermove',1,124,90)
  send('pointerdown',2,204,90)
  send('pointermove',1,104,100)
  send('pointermove',2,224,100)
  near(camera.zoom,1.5)
  // The midpoint at (164,90) was 56 px left and 50 px above centre.
  near(camera.x,28/400)
  near(camera.y,35/200)
  send('pointerup',2,224,100)
  send('pointermove',1,108,104)
  near(camera.yaw,.48-.007*4)
  near(camera.pitch,.6+.006*4)
  send('pointerup',1,108,104)
  assert.deepEqual(taps,[])
})

test('parallel two-finger pan keeps magnification at 3× and rebases after a third contact and cancellation',()=>{
  const {camera,send,taps,surface}=fixture()
  camera.zoomBy(3)
  send('pointerdown',1,170,140)
  send('pointerdown',2,270,140)
  send('pointermove',1,150,150)
  send('pointermove',2,250,150)
  near(camera.zoom,3)
  near(camera.x,-.05)
  near(camera.y,.05)
  send('pointerdown',3,300,140)
  send('pointermove',3,350,150)
  send('pointercancel',1,150,150)
  send('pointermove',3,350,150)
  near(camera.zoom,3)
  near(camera.x,-.05)
  near(camera.y,.05)
  send('pointermove',3,300,150)
  near(camera.zoom,1.5)
  send('lostpointercapture',3,300,150)
  send('pointermove',3,-10,250)
  near(camera.zoom,1.5)
  send('pointerup',2,250,150)
  assert.equal(surface.captured.size,0)
  assert.deepEqual(taps,[])
})

test('Shift drag and keyboard pan have opposite image and view directions, with bounded offsets after resize',()=>{
  const {camera,send,surface}=fixture()
  send('pointerdown',1,120,80,{shiftKey:true})
  send('pointermove',1,168,56,{shiftKey:true})
  send('pointerup',1,168,56,{shiftKey:true})
  near(camera.x,.12)
  near(camera.y,-.12)
  near(camera.yaw,.48)
  camera.move('pan-right')
  camera.move('pan-up')
  near(camera.x,0)
  near(camera.y,0)
  camera.move('pan-left')
  camera.move('pan-down')
  near(camera.x,.12)
  near(camera.y,-.12)
  const multiplier=camera.zoomBy(4)
  near(multiplier,3)
  near(camera.x,.36)
  near(camera.y,-.36)
  camera.zoomBy(1/multiplier)
  near(camera.zoom,1)
  near(camera.x,.12)
  near(camera.y,-.12)
  camera.zoomBy(3)
  for(let i=0;i<6;i++)camera.move('pan-left')
  near(camera.x,.66)
  surface.clientWidth=1000
  near(camera.x,.48)
  camera.move('pan-right')
  near(camera.x,.36)
})

test('at each size and tilt the nearest viewport corner stays over the projected map at maximum pan',()=>{
  const {camera,surface}=fixture()
  for(const [w,h] of [[320,680],[400,400],[1380,320]]){
    surface.clientWidth=w
    surface.clientHeight=h
    for(const factor of [.2,1,1.3,2,3]){
      camera.move('reset')
      camera.zoomBy(factor)
      for(let i=0;i<2;i++){
        for(let j=0;j<12;j++){
          camera.move('pan-left')
          camera.move('pan-down')
        }
        // The narrower board has an inscribed circle of radius 87 model units.
        const span=Math.max(231,265*h/w)/camera.zoom
        const x=Math.max(0,camera.x-.5)*span*w/h
        const y=Math.max(0,-camera.y-.5)*span/Math.sin(camera.pitch)
        assert.ok(Math.hypot(x,y)<87)
        camera.move('tilt')
      }
    }
  }
})

test('only a primary tap within six pixels fires, even if capture fails or a drag returns to its origin',()=>{
  const {camera,send,taps,surface}=fixture()
  send('pointerdown',1,10,10)
  send('pointermove',1,13,14)
  send('pointerup',1,14,14)
  near(camera.yaw,.48)
  for(const end of ['pointercancel','lostpointercapture']){
    send('pointerdown',1,10,10)
    send(end,1,10,10)
    send('pointerup',1,10,10)
  }
  for(const options of [{button:2},{isPrimary:false},{shiftKey:true}]){
    send('pointerdown',1,10,10,options)
    send('pointerup',1,10,10)
  }
  send('pointerdown',1,10,10)
  send('pointermove',1,17,10)
  send('pointermove',1,10,10)
  send('pointerup',1,10,10)
  send('pointerdown',1,10,10)
  send('pointerup',1,20,10)
  send('pointerdown',1,10,10)
  camera.move('reset')
  send('pointerup',1,10,10)
  surface.capture=false
  send('pointerdown',1,10,10)
  send('pointerleave',1,10,10)
  send('pointerup',1,10,10)
  assert.deepEqual(taps,[[14,14]])
})

test('coincident contacts, a keyboard reset during pinch and teardown leave no stuck gesture',()=>{
  const {camera,surface,send,taps,draws}=fixture()
  send('pointerdown',1,150,100)
  send('pointerdown',2,150,100)
  send('pointermove',2,151,101)
  near(camera.zoom,1)
  send('pointermove',2,182,100)
  near(camera.zoom,2)
  camera.move('reset')
  send('pointermove',2,182,100)
  near(camera.zoom,1)
  near(camera.x,0)
  near(camera.y,0)
  const before=draws()
  camera.destroy()
  assert.equal(surface.captured.size,0)
  send('pointerup',2,182,100)
  send('pointerdown',1,10,10)
  send('pointermove',1,110,80)
  send('pointerup',1,110,80)
  assert.equal(draws(),before)
  assert.deepEqual(taps,[])
})
