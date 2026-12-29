import { Color, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, MeshLambertMaterial, Object3D } from 'three'

// A conventional tree symbol at each natural=tree node. Only an explicit
// genus/family or leaf-type tag earns the radial palm symbol.
export function treeSymbols(map,land) {
  const group=new Group(),points=map.trees??[]
  if(!points.length)return group
  const clusters=new Map()
  for(const row of points) {
    const key=Math.floor(row[1]/840)+'/'+Math.floor(row[2]/840)
    if(!clusters.has(key))clusters.set(key,[])
    clusters.get(key).push(row)
  }
  for(const [key,cluster] of clusters) {
    const [i,j]=key.split('/').map(Number)
    const piece=new Group()
    piece.userData.x=(i+.5)*420;piece.userData.z=-(j+.5)*420
    fill(piece,cluster,land)
    group.add(piece)
  }
  return group
}
function fill(group,points,land) {
  const trunks=new InstancedMesh(new CylinderGeometry(.145,.21,5.1,5),new MeshLambertMaterial({color:0x796252}),points.length)
  const palms=points.filter(x=>x[3]).length
  const crowns=new InstancedMesh(new IcosahedronGeometry(1,0),new MeshLambertMaterial({color:0xffffff}),points.length-palms+palms*7)
  const tones=[0x667b54,0x687d57,0x567b55,0x77835a,0x536e4a].map(c=>new Color(c))
  const o=new Object3D()
  let j=0
  for(const [i,[id,u,v,palm]] of points.entries()) {
    const x=u*.5,z=-v*.5,y=land.height(x,z)
    o.position.set(x,y+2.33,z)
    o.rotation.set(0,id%23,0)
    o.scale.setScalar(1)
    o.updateMatrix()
    trunks.setMatrixAt(i,o.matrix)
    for(let w=0;w<(palm?7:1);w++) {
      const d=w*Math.PI*2/7
      o.position.set(x,y+4.97,z)
      o.rotation.set(0,palm?d:id%31,0)
      if(palm) {
        o.translateZ(1.13)
        o.scale.set(.64,.43,1.65)
      } else o.scale.set(2,2.6,1.97)
      o.updateMatrix()
      crowns.setMatrixAt(j,o.matrix)
      crowns.setColorAt(j++,tones[id%tones.length])
    }
  }
  for(const mesh of [trunks,crowns]) {
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
  }
  return group
}
