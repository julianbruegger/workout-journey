import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,InstancedMesh,Matrix4,Mesh,Vector3} from 'three'
import {makeReliefTrack,surveyRailway,vehicleCorners} from './reliefTrack.ts'
import {makeVehicle} from './models.ts'
import {release} from './world.ts'

const along=(km:number)=>({x:km,z:0})
const levels=(x:number,z:number)=>Math.max(1,15-3*Math.abs(x-25),9-Math.abs(x-50)*2+2*z)
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b)

test('both approaches to a sharp crest rise gradually and leave room across the whole deck',()=>{
  const {sections,at,orientation}=surveyRailway(80,along,levels)
  assert.equal(sections.length,1)
  const [track]=sections
  assert.ok(at(20)!.y>levels(20,0)+10)
  assert.ok(at(30)!.y>levels(30,0)+10)
  assert.ok(at(50)!.y>levels(50,1.4))
  for(let i=1;i<track.length;i++){
    const a=track[i-1],b=track[i]
    const run=b.run-a.run
    assert.ok(run>0 && Math.abs(b.y-a.y)<=.24*run+1e-8)
    const middle=(a.km+b.km)/2
    const p=at(middle)!
    close(p.x,middle)
    close(p.y,(a.y+b.y)/2)
    for(const z of [-1.4,0,1.4])assert.ok(p.y-.23>levels(p.x,z))
    const direction=at(b.km)!.sub(at(a.km)!).normalize()
    close(direction.dot(new Vector3(0,0,1).applyQuaternion(orientation(middle))),1)
  }
})

test('the route rounds a corner without cutting across a missing piece of the model',()=>{
  const project=(n:number)=>n<=12?along(n):{x:12,z:n-12}
  const {sections,at}=surveyRailway(40,project,(_x,z)=>z>10 && z<16?undefined:-4)
  assert.equal(sections.length,2)
  close(at(0)!.x,0)
  close(at(40)!.z,28)
  assert.ok(at(12)!.x<12 && at(12)!.z>0)
  assert.equal(at(25),undefined)
  assert.equal(at(41),undefined)
  for(const part of sections)for(const p of part){
    close(p.y,5.65)
    close(p.side.length(),1)
  }
})

test('viaducts span the gaps with anchored piers and share two disposable draw calls',()=>{
  const {sections}=surveyRailway(100,along,levels)
  const track=makeReliefTrack(sections,22.5)
  assert.equal(track.children.length,2)
  const [boxes,deck]=track.children
  assert.ok(boxes instanceof InstancedMesh && deck instanceof Mesh)
  assert.ok(boxes.count<boxes.instanceMatrix.count)
  const matrix=new Matrix4()
  const piers:number[]=[]
  for(let i=0;i<boxes.count;i++){
    boxes.getMatrixAt(i,matrix)
    const box=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5)).applyMatrix4(matrix)
    if(box.min.y< -1.99 && box.max.y>0)piers.push(box.getCenter(new Vector3()).x)
  }
  close(piers[0],0)
  close(piers.at(-1)!,100)
  for(let i=1;i<piers.length;i++)assert.ok(piers[i]-piers[i-1]<8)
  const geometry=deck.geometry
  for(const name of ['normal','position','color'])assert.ok(geometry.attributes[name].array.every(Number.isFinite))
  assert.ok(geometry.attributes.position.count<15000)
  let disposed=0
  for(const item of [boxes,boxes.geometry,boxes.material,geometry,deck.material]){
    item.addEventListener('dispose',()=>disposed++)
  }
  release(track)
  assert.equal(disposed,5)
})

test('the eight projected corners contain each moving piece of the scaled map vehicle',()=>{
  const {at,orientation}=surveyRailway(50,along,levels)
  for(const name of ['rail-bike','handcar','tram','freight'] as const){
    const train=makeVehicle(name)
    train.position.copy(at(10)!)
    train.quaternion.copy(orientation(10))
    train.rotateY(-Math.PI/2)
    train.scale.setScalar(name==='freight'?1.15:name==='tram'?2.4:4)
    const corners=vehicleCorners(train)
    assert.equal(corners.length,8)
    const box=new Box3().setFromPoints(corners).expandByScalar(1e-6)
    assert.ok(box.containsBox(new Box3().setFromObject(train,true)))
    release(train)
  }
})
