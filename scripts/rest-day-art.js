import * as T from 'three'
import {makeCow} from '../src/miniature/models.ts'
import {landscape} from '../src/miniature/landscape.ts'
import {release} from '../src/miniature/world.ts'

const ink='#153f34',red='#c23b21',paper='#fbf7ec',gold='#ffc453'

// The narrow crown fits between Berta's horns. Its visor follows the turn
// of her muzzle. The uniform belongs to this portrait only.
function inspector(){
  const cow=makeCow()
  const hat=new T.Group()
  hat.position.set(-.856,1.648,.16)
  hat.rotation.set(-.06,-1.12,-.095,'YXZ')
  cow.add(hat)
  // A small catchlight on the two eye facets keeps the expression legible
  // when the full poster is reduced to a phone screen.
  for(const side of [-1,1]){
    const glint=new T.Mesh(new T.IcosahedronGeometry(.012,1),new T.MeshBasicMaterial({color:paper}))
    glint.position.set(-1.132+.093*side,1.363,.29+.177*side)
    cow.add(glint)
  }
  function trim(shape,colour,x,y,z){
    const item=new T.Mesh(shape,new T.MeshLambertMaterial({color:colour,flatShading:true}))
    item.position.set(x,y,z)
    item.castShadow=true
    hat.add(item)
    return item
  }
  trim(new T.CylinderGeometry(.336,.273,.17,24),0x114d40,0,.105,0)
  trim(new T.CylinderGeometry(.34,.339,.018,24),0x092d31,0,.19,0)
  trim(new T.CylinderGeometry(.3,.28,.056,24),0x112630,0,.046,0)
  trim(new T.CylinderGeometry(.303,.3,.012,24),gold,0,.08,0)
  trim(new T.CylinderGeometry(.272,.278,.023,24),0x182631,0,.013,.163).rotation.x=.074
  const badge=trim(new T.CylinderGeometry(.069,.069,.023,16),gold,0,.119,.321)
  badge.rotation.x=Math.PI/2
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const stripe=trim(new T.BoxGeometry(.12-i*.024,.013,.014),gold,side*(.128-.012*i),.143-.021*i,.29)
      stripe.rotation.y=side*.42
    }
  }
  trim(new T.CylinderGeometry(.052,.052,.02,16),red,0,.119,.337).rotation.x=Math.PI/2
  for(const w of [.018,.07])trim(new T.BoxGeometry(w,.088-w,.012),paper,0,.119,.353)
  const pose=new T.Group()
  pose.add(cow)
  cow.position.set(.811,0,-.142)
  pose.rotation.y=.77
  pose.scale.setScalar(2.3)
  return pose
}

function photograph(ctx){
  const canvas=document.createElement('canvas')
  canvas.width=2160
  canvas.height=1220
  const engine=new T.WebGLRenderer({canvas,antialias:true})
  const scene=new T.Scene()
  try{
    const valley=landscape(0,false)
    const camera=new T.PerspectiveCamera(37,2160/1220,.1,350)
    camera.position.set(0,2.73,5.67)
    camera.lookAt(-.18,2.97,0)
    scene.add(valley.group,valley.bridge,inspector())
    valley.gondola.group.position.set(-11.4,10.15,-22)
    valley.gondola.group.rotation.y=0
    valley.gondola.move(.38)
    const sky=valley.group.children.find(item=>item.material instanceof T.ShaderMaterial)
    sky.rotation.y=-.06
    scene.fog=valley.fog
    const fill=new T.DirectionalLight(0xfff3db,1.35)
    fill.position.set(3,4,16)
    scene.add(fill)
    engine.shadowMap.enabled=true
    engine.render(scene,camera)
    if(engine.getContext().isContextLost())throw Error('Portrait lost its graphics context')
    ctx.drawImage(canvas,0,259,1080,610)
  }finally{
    release(scene)
    engine.dispose()
    engine.forceContextLoss()
  }
}

function seal(c){
  // Keep all ink within the square revealed when the player stamps the pass.
  c.save()
  c.translate(864,1064)
  c.rotate(-.21)
  c.strokeStyle=red
  c.fillStyle=red
  for(const [r,w] of [[135,8],[122,3]]){
    c.beginPath()
    c.arc(0,0,r,0,Math.PI*2)
    c.lineWidth=w
    c.stroke()
  }
  // A cloven hoof, with two smaller dewclaws behind.
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    c.beginPath()
    c.moveTo(6,-72)
    c.quadraticCurveTo(17,-116,48,-57)
    c.bezierCurveTo(77,-4,14,6,9,-22)
    c.closePath()
    c.fill()
    c.beginPath()
    c.ellipse(63,-9,9,15,.49,0,Math.PI*2)
    c.fill()
    c.restore()
  }
  c.font='800 46px Barlow'
  c.textAlign='center'
  c.fillText('APPROVED',0,46)
  for(const x of [-32,0,32])c.fillRect(x-6,66,12,12)
  c.restore()
}

export function printPass(){
  const canvas=document.createElement('canvas')
  canvas.width=1080
  canvas.height=1350
  const c=canvas.getContext('2d')
  function block(colour,x,y,width,height){
    c.fillStyle=colour
    c.fillRect(x,y,width,height)
  }
  function text(line,x,y,size,face='DM',colour=ink,space=0){
    c.fillStyle=colour
    c.font='800 '+size+'px '+face
    c.letterSpacing=space+'px'
    c.fillText(line,x,y)
    const edge=line==='REST DAY PASS'?828:line==='Please excuse this lifter.'?707:1040
    if(c.measureText(line).width+x>edge)throw Error('Text outside pass: '+line)
  }
  block(paper,0,0,1080,1350)
  block(ink,0,0,1080,94)
  block(red,51,21,52,52)
  block(paper,60,42,34,10)
  block(paper,72,30,10,34)
  text('NARVIK OR BUST',123,65,52,'Rail',paper)
  text('Nº 008',877,60,32,'DM',gold,3)
  text('REST DAY PASS',50,231,138,'Barlow')
  for(let n=0;n<24;n++)block(ink,852+7*n,124,n%3===1?6:n%2===0?2:4,107)
  photograph(c)
  block(gold,0,869,1080,12)
  text('Please excuse this lifter.',55,1001,51)
  text('I was on the tracks.',55,1068,51)
  block(ink,57,1129,51,6)
  text('Berta',125,1148,56,'Rail')
  text('HEAD OF DELAYS',264,1143,27,'DM',ink,2)
  seal(c)
  c.setLineDash([16,12])
  c.lineWidth=4
  c.strokeStyle=ink
  c.beginPath()
  c.moveTo(0,1238)
  c.lineTo(1080,1238)
  c.stroke()
  text('PILATUS KULM',54,1314,41,'Barlow')
  text('NARVIK',903,1314,41,'Barlow')
  block(ink,321,1296,536,5)
  for(let i=0;i<9;i++){
    c.beginPath()
    c.arc(321+67*i,1298,i===0||i===8?15:7,0,2*Math.PI)
    c.fillStyle=i===0||i===8?red:ink
    c.fill()
  }
  return canvas.toDataURL('image/png')
}
