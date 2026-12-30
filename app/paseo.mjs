import * as T from 'three'
import { clamp } from './map.mjs'

// The line follows only mapped OSM vertices. Distances use the local atlas projection.
export function paseo(walk, height) {
  const path=walk.path.map(([x,n])=>[x,-n])
  const dist=[0]
  for(let i=1;i<path.length;i++) {
    const [x,z]=path[i]
    dist.push(dist.at(-1)+Math.hypot(x-path[i-1][0],z-path[i-1][1]))
  }
  const length=dist.at(-1)
  function point(m) {
    const d=clamp(m,0,length)
    let i=1
    while(i<dist.length-1&&dist[i]<d)i++
    const p=path[i-1],q=path[i],t=(d-dist[i-1])/(dist[i]-dist[i-1])
    return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
  }
  function sample(m) {
    const [x,z]=point(m), a=point(m-2.4), b=point(m+2.4)
    const angle=Math.atan2(b[0]-a[0],b[1]-a[1]), ux=Math.cos(angle), uz=-Math.sin(angle)
    // Lift the visual deck just over the coarsely sampled DEM at its outer edge.
    const y=.37+Math.max(height(x,z),height(x+ux,z+uz),height(x-ux,z-uz))
    return { x,y,z,ux,uz,at:(across,h=0)=>[x+across*ux,y+h,z+across*uz] }
  }
  const max=walk.metres
  function position(m,reverse=false) {
    const d=clamp(m,0,max)*length/max
    const here=sample(d),dir=reverse?-1:1
    const [ax,az]=point(d-dir*2),[bx,bz]=point(d+dir*14)
    const k=15/(Math.hypot(bx-ax,bz-az)||1)
    const eye=here.at(0,1.68)
    return { eye, look:[here.x+(bx-ax)*k,here.y+1.4,here.z+(bz-az)*k], progress:d/length }
  }
  return { sample,position,steps:walk.steps??[],height,length,max,junction:Math.round(dist[walk.junction]) }
}

// An illustrative deck and edge rail, informed by the open photo references.
// No assumptions about current works or real access. One batch per type of furniture.
export function promenade(route) {
  const group=new T.Group()
  group.name='Paseo Costero'
  const pos=[], shades=[], idx=[]
  const oak=new T.Color(0xcd9a67), worn=new T.Color(0xc18d5b), side=new T.Color(0x855634)
  function quad(a,b,c,d,color) {
    const first=pos.length/3
    pos.push(...a,...b,...c,...d)
    for(let i=0;i<4;i++) shades.push(color.r,color.g,color.b)
    idx.push(first,first+1,first+2,first,first+2,first+3)
  }
  const planks=Math.ceil(route.length/.36)
  let prev=route.sample(0)
  for(let i=1;i<=planks;i++) {
    const here=route.sample(route.length*i/planks)
    quad(prev.at(-1),here.at(-1),here.at(1),prev.at(1),i%3===1?worn:oak)
    if(i%4===0||i===planks) {
      const edge=route.sample(Math.max(i-4,0)/planks*route.length)
      for(const s of [-1,1])quad(edge.at(s),here.at(s),here.at(s,-1.1),edge.at(s,-1.1),side)
    }
    prev=here
  }
  // Nine pedestrian stair alignments from OSM. The tread dimensions interpolate
  // the coarse terrain and cannot establish grade, accessibility or step count.
  const stone=new T.Color(0xe1c495), rise=new T.Color(0x986747)
  for(const {line} of route.steps) {
    for(let i=1;i<line.length;i++) {
      const [x,n]=line[i-1], [u,v]=line[i], dx=u-x, dz=n-v
      const run=Math.hypot(dx,dz)
      if(run<.05)continue
      const count=Math.ceil(run/.58), wx=dz*.78/run, wz=-dx*.78/run
      const point=(j,side,altitude)=>[x+j*dx/count+side*wx,altitude,-n+j*dz/count+side*wz]
      let previous
      for(let j=0;j<count;j++) {
        const px=x+(j+.5)*dx/count, pz=-n+(j+.5)*dz/count
        const y=.24+Math.max(route.height(px+wx,pz+wz),route.height(px-wx,pz-wz))
        quad(point(j,-1,y),point(j+1,-1,y),point(j+1,1,y),point(j,1,y),stone)
        if(j)quad(point(j,-1,previous),point(j,-1,y),point(j,1,y),point(j,1,previous),rise)
        for(const side of [-1,1])quad(point(j,side,y),point(j+1,side,y),
          point(j+1,side,y-.95),point(j,side,y-.95),rise)
        previous=y
      }
    }
  }
  const deck=new T.BufferGeometry()
  deck.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  deck.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  deck.setIndex(idx)
  deck.computeVertexNormals()
  const surface=new T.Mesh(deck,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  surface.receiveShadow=true
  group.add(surface)
  const rails=[],poles=[],lights=[]
  const railRows=Math.ceil(route.length/2.45)
  prev=route.sample(0)
  for(let i=0;i<=railRows;i++) {
    const here=route.sample(i/railRows*route.length)
    // The sea lies west of this southbound path.
    rails.push([here.at(-.96,-.14),here.at(-.96,1.02),.096])
    if(i) {
      rails.push([prev.at(-.96,1.02),here.at(-.96,1.02),.134])
      rails.push([prev.at(-.96,.51),here.at(-.96,.51),.07])
    }
    if(i%13===0&&i<railRows-1) {
      poles.push([here.at(1.36,-.83),here.at(1.36,5.12),.121])
      for(const dir of [-1,1]) {
        const end=1.36+dir*1.12
        poles.push([here.at(1.36,4.54),here.at(end,4.94),.081])
        lights.push([here.at(end,4.94),here.at(end+dir*.53,4.94),.176])
      }
    }
    prev=here
  }
  const unit=new T.BoxGeometry(1,1,1), up=new T.Vector3(0,1,0)
  function beams(list,color) {
    const mesh=new T.InstancedMesh(unit,new T.MeshLambertMaterial({color}),list.length)
    const obj=new T.Object3D()
    list.forEach(([from,to,width],i)=>{
      const a=new T.Vector3(...from), b=new T.Vector3(...to)
      obj.position.copy(a).lerp(b,.5)
      obj.scale.set(width,a.distanceTo(b)+.03,width)
      obj.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
      obj.updateMatrix()
      mesh.setMatrixAt(i,obj.matrix)
    })
    group.add(mesh)
  }
  beams(rails,0x714c31)
  beams(poles,0x5d686a)
  beams(lights,0xffebbd)
  return group
}
