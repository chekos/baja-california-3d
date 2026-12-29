import { BufferGeometry, BufferAttribute, Mesh, MeshLambertMaterial, Color, ShapeUtils, Vector2 } from 'three'
import { heightKey } from './map.mjs'

const palette=['#e6daca','#ccc4b9','#e5d4bd','#d5c5b0','#dcc3ab','#e4d1c5','#c6c5bb'].map(x=>new Color(x))
const tint=Object.fromEntries(Object.entries(heightKey).map(([key,[,c]])=>[key,new Color(c)]))
const idle=()=>new Promise(resolve=>setTimeout(resolve,0))

// Roof vertices are shared, wall normals break at corners. A spatial bucket
// fits in a 16-bit index and can be culled without visiting individual houses.
export function block(rows, base, mat) {
  const p=[],normal=[],ordinary=[],data=[],ix=[],spans=[]
  function vertex(x,y,z,nx,ny,nz,shade,paint,key) {
    p.push(x,y,z);normal.push(Math.round(127*nx),Math.round(127*ny),Math.round(127*nz))
    ordinary.push(Math.round(paint.r*shade),Math.round(paint.g*shade),Math.round(paint.b*shade))
    data.push(Math.round(key.r*shade),Math.round(key.g*shade),Math.round(key.b*shade))
  }
  for(const row of rows) {
    const [id,dm,method,,path]=row
    const shape=[]
    let low=Infinity,high=-Infinity,total=0
    for(let j=0;j<path.length;j+=2) {
      const x=path[j]/2,z=-path[j+1]/2
      if(j>0&&((x===path[0]/2&&z===-path[1]/2)||(x===path[j-2]/2&&z===-path[j-1]/2))) continue
      shape.push(new Vector2(x,-z))
      const h=base(x,z)
      total+=h;low=Math.min(low,h); high=Math.max(high,h)
    }
    if(shape.length<3||Math.abs(ShapeUtils.area(shape))<.1) continue
    if(ShapeUtils.isClockWise(shape)) shape.reverse()
    const triangles=ShapeUtils.triangulateShape(shape,[])
    if(!triangles.length) continue
    const paint=palette[Number(id.slice(-3))%palette.length]??palette[0],key=tint[method]
    const roof=Math.max(high+.22,total/shape.length+dm/10)
    const first=p.length/3
    for(const point of shape) vertex(point.x,roof,-point.y,0,1,0,247,paint,key)
    for(const tri of triangles) ix.push(first+tri[0],first+tri[1],first+tri[2])
    for(let j=0;j<shape.length;j++) {
      const a=shape[j],b=shape[(j+1)%shape.length]
      const length=a.distanceTo(b)
      if(!length) continue
      const nx=(b.y-a.y)/length,nz=(b.x-a.x)/length,m=p.length/3
      for(const {x,y} of [a,b]) {
        vertex(x,low-.65,-y,nx,0,nz,157,paint,key)
        vertex(x,roof,-y,nx,0,nz,225,paint,key)
      }
      ix.push(m,m+2,m+3,m,m+3,m+1)
    }
    spans.push([ix.length/3,row])
  }
  if(!ix.length) return null
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(p),3))
  geometry.setAttribute('normal',new BufferAttribute(new Int8Array(normal),3,true))
  geometry.setIndex(ix)
  geometry.computeBoundingSphere()
  const natural=new BufferAttribute(new Uint8Array(ordinary),3,true)
  const classified=new BufferAttribute(new Uint8Array(data),3,true)
  // Vertex assembly needs ordinary JS arrays only during triangulation.
  // Free their backing stores before the per-tile event handlers can retain them.
  p.length=normal.length=ordinary.length=data.length=ix.length=0
  geometry.setAttribute('color',natural)
  const mesh=new Mesh(geometry,mat)
  mesh.userData.alternateColors=[natural,classified]
  mesh.userData.setColor=visible=>geometry.setAttribute('color',visible?classified:natural)
  mesh.userData.lookup=face=>spans.find(s=>s[0]>face)?.[1]
  mesh.receiveShadow=true
  return mesh
}

export async function populate(map,field,city,draw) {
  const mat=new MeshLambertMaterial({ vertexColors:true })
  const tiles=new Map(), width=Math.max(390,map.reach*.125)
  for(const row of map.buildings) {
    if(!row[1]) continue
    const coords=row[4]
    const name=Math.floor(coords[0]/2/width)+'/'+Math.floor(-coords[1]/2/width)
    if(!tiles.has(name)) tiles.set(name,[])
    tiles.get(name).push(row)
  }
  const anchor=field.anchors[0]
  const queue=Array.from(tiles).map(([key,rows])=>{
    const [i,j]=key.split('/').map(Number)
    return [Math.hypot((i+.5)*width-anchor.x,(j+.5)*width-anchor.z),rows]
  }).sort((a,b)=>a[0]-b[0])
  let last=performance.now()
  for(const [,rows] of queue) {
    for(let i=0;i<rows.length;i+=320) {
      const blockMesh=block(rows.slice(i,i+320),field.height,mat)
      if(blockMesh) city.add(blockMesh)
      if(performance.now()-last>46) {
        draw()
        await idle()
        last=performance.now()
      }
    }
  }
  return mat
}
