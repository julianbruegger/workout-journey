import * as T from 'three'

export function rng(seed:number) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

export function release(scene:T.Object3D){
  const materials=new Set<T.Material>()
  const shapes=new Set<T.BufferGeometry>()
  scene.traverse(o=>{
    if(o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points){
      shapes.add(o.geometry)
      for(const m of Array.isArray(o.material)?o.material:[o.material]) materials.add(m)
      if(o instanceof T.InstancedMesh)o.dispose()
    }
    if(o instanceof T.DirectionalLight)o.shadow.dispose()
  })
  for(const m of materials){
    if(m instanceof T.MeshBasicMaterial)m.map?.dispose()
    m.dispose()
  }
  for(const g of shapes)g.dispose()
  scene.removeFromParent()
}

export function renderer(canvas:HTMLCanvasElement){
  const engine=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'})
  engine.setPixelRatio(Math.min(window.devicePixelRatio,1.75))
  return engine
}

// Terrain faces have a single paint colour and a flat normal across each triangle.
export class Faces {
  points:number[]=[]
  colors:number[]=[]
  add(a:T.Vector3,b:T.Vector3,c:T.Vector3,color:T.Color){
    for(const p of [a,b,c]){
      this.points.push(p.x,p.y,p.z)
      this.colors.push(color.r,color.g,color.b)
    }
  }
  geometry(){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    return geometry
  }
  mesh(){
    const geometry=this.geometry()
    geometry.computeVertexNormals()
    const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
    mesh.receiveShadow=true
    return mesh
  }
}

export function instances(group:T.Object3D,shape:T.BufferGeometry,count:number,shadow=true,emissive='#000000'){
  const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial({flatShading:true,emissive}),count)
  mesh.count=0
  mesh.castShadow=mesh.receiveShadow=shadow
  const obj=new T.Object3D()
  group.add(mesh)
  return (x:number,y:number,z:number,sx:number,sy:number,sz:number,color:string,angle:number|T.Quaternion=0)=>{
    if(mesh.count>=count)return
    obj.position.set(x,y,z)
    obj.scale.set(sx,sy,sz)
    if(typeof angle==='number')obj.rotation.set(0,angle,0)
    else obj.quaternion.copy(angle)
    obj.updateMatrix()
    mesh.setMatrixAt(mesh.count,obj.matrix)
    mesh.setColorAt(mesh.count++,new T.Color(color))
  }
}
