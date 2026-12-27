import * as T from 'three'
import {instances} from './world.ts'

// The track is at y=0. The snowy platform sits just behind its far rail.
export function terminus(pierHeight=6){
  const station=new T.Group()
  const block=instances(station,new T.BoxGeometry(),110)
  const snow='#eafaff',timber='#762d2b',cream='#ffefc7',trim='#194045'
  block(0,-.42,0,13,.92,7.5,'#42576a')
  block(0,.09,0,13,.12,7.5,snow)
  for(const x of [-5,0,5])block(x,-.45-pierHeight/2,0,1.2,pierHeight,5,'#415462')
  block(0,2.56,-.4,10,4.94,4.8,timber)
  for(let i=-12;i<=12;i++)block(i*.4,2.58,2,.34,4.84,.08,'#be3c2b')
  for(const x of [-5,5]){
    block(x,2.56,2,.21,4.98,.25,cream)
    block(x,2.56,-2.8,.21,4.98,.25,cream)
  }
  const pane=instances(station,new T.BoxGeometry(),10,false,'#ffaf47')
  for(const x of [-4,-2.5,0,2.5,4]){
    const door=x===0
    block(x,door?1.23:1.49,2.08,door?1.55:1.09,door?2.18:1.55,.09,cream)
    block(x,door?1.23:1.49,2.14,door?1.39:.96,door?2.06:1.38,.08,trim)
    pane(x,1.51,2.2,door?1.22:.84,1.2,.06,'#ffa02c')
    block(x,2.83,2.08,door?1.55:1.09,.68,.09,cream)
    pane(x,2.83,2.15,door?1.35:.88,.5,.06,'#ffa02c')
    block(x,1.51,2.25,.07,1.2,.07,trim)
    block(x,1.62,2.25,door?1.24:.91,.06,.07,trim)
  }
  const roof=new T.Group()
  roof.position.y=1.44
  station.add(roof)
  const beam=instances(roof,new T.BoxGeometry(),18)
  for(const side of [-1,1]){
    const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),side*.44)
    beam(0,4.05,-.4+side*1.53,11.3,.25,3.52,trim,tilt)
    beam(0,4.24,-.4+side*1.53,11.4,.22,3.6,snow,tilt)
  }
  for(let i=0;i<10;i++)beam(0,3.57+i*.13,-.4,9.99,.14,4.75-i*.46,timber)
  beam(3.45,4.5,-.9,.8,2,.76,timber)
  beam(3.45,5.51,-.9,.95,.15,.92,snow)
  beam(0,2.93,2.68,4.85,1.08,.2,cream)
  const face=document.createElement('canvas')
  face.width=640
  face.height=128
  const ctx=face.getContext('2d')!
  ctx.fillStyle='#153b37'
  ctx.fillRect(0,0,640,128)
  ctx.fillStyle='#fff5ce'
  ctx.font='bold 110px sans-serif'
  ctx.textAlign='center'
  ctx.fillText('NARVIK',320,104)
  const paint=new T.CanvasTexture(face)
  paint.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(4.68,.95),new T.MeshBasicMaterial({map:paint}))
  sign.position.set(0,2.93,2.8)
  roof.add(sign)
  station.position.set(5.7,0,-5.35)
  return station
}
