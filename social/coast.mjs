// Coastal cutaways on real Atlas geography. All coordinates, surfaces,
// buildings and walk geometry originate in the viewer. Coordinates here are east,
// north, up, in metres. No inferred heights for buildings with unknown values.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix4, Vector3, Color, MeshLambertMaterial } from 'three'
import { atSea, terrain, contains } from '../app/map.mjs'
import { block } from '../app/buildings.mjs'
import { paseo, promenade } from '../app/paseo.mjs'
import { read, json, path, sha } from './catalog.mjs'

const jobs=json('work/cards/plan.json').filter(j=>j.style?.coast)
for(const j of jobs.filter(j=>j.style.detail)) {
  jobs.push({...j,key:j.key+'.detail',inset:true,style:j.style.detail})
}
const catalog=json('dist/catalog.json')
const nice=x=>Math.round(x*10000)/10000
const vector=new Vector3()
const ident=new Matrix4()
const color=new Color()

for(const job of jobs) {
  const area=catalog.flatMap(c=>[c,...(c.districts??[])]).find(c=>c.id===job.area)
  const folder='dist/data/'+job.area+'/'
  const bytes=read(folder+'map.bin')
  const mapDigest=json(folder+'receipt.json').map.sha256
  assert.equal(sha(bytes),mapDigest)
  const map=JSON.parse(gunzipSync(bytes))
  const land=terrain(map,area)
  const [cx,cy,w,d]=job.style.coast
  const [anchor,z]=land.to(job.at)
  assert.ok(Math.abs(anchor-cx)<w*.5 && Math.abs(-z-cy)<d*.5)
  const x0=cx-w/2, y0=cy-d/2, x1=cx+w/2, y1=cy+d/2
  const layers={}
  function emit(mat,poly) {
    for(const [i,lim,sign] of [[0,x0,1],[0,x1,-1],[1,y0,1],[1,y1,-1]]) {
      if(poly.length<3)return
      const clipped=[]
      let prev=poly.at(-1)
      for(const p of poly) {
        const pIn=(p[i]-lim)*sign>=0, prevIn=(prev[i]-lim)*sign>=0
        if(pIn!==prevIn) {
          const t=(lim-prev[i])/(p[i]-prev[i])
          clipped.push(prev.map((v,k)=>v+t*(p[k]-v)))
        }
        if(pIn)clipped.push(p)
        prev=p
      }
      poly=clipped
    }
    if(poly.length<3)return
    const layer=layers[mat]??={v:[],f:[]}
    const start=layer.v.length
    layer.v.push(...poly.map(p=>p.map(nice)))
    layer.f.push(poly.map((p,i)=>i+start))
  }
  function extract(mesh) {
    if(!mesh)return
    const {position, color:paint}=mesh.geometry.attributes
    const ix=mesh.geometry.index.array
    for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++) {
      ident.identity()
      if(mesh.isInstancedMesh) {
        mesh.getMatrixAt(i,ident)
        const [x,,south]=ident.elements.slice(12)
        if(Math.abs(x-cx)>w/2+10||Math.abs(-south-cy)>d/2+10)continue
      }
      for(let j=0;j<ix.length;j+=3) {
        const vertices=[]
        for(let k=0;k<3;k++) {
          vector.fromBufferAttribute(position,ix[j+k]).applyMatrix4(ident)
          vertices.push([vector.x,-vector.z,vector.y])
        }
        const col=paint?color.fromBufferAttribute(paint,ix[j]):mesh.material.color
        emit(col.getHexString(),vertices)
      }
    }
  }
  if(map.walk) for(const part of promenade(paseo(map.walk,land.height)).children) extract(part)
  const deck=Object.values(layers).reduce((n,l)=>n+l.f.length,0)
  if(map.walk)assert.ok(deck>200,'Missing promenade')
  const inFrame=ring=>{
    const xs=ring.filter((_,i)=>!(i%2)),ys=ring.filter((_,i)=>i%2)
    return Math.max(...xs)>=2*x0&&Math.min(...xs)<=2*x1&&Math.max(...ys)>=2*y0&&Math.min(...ys)<=2*y1
  }
  const buildings=map.walk?map.buildings.filter(row=>row[1]&&inFrame(row[4])):[]
  extract(block(buildings,land.height,new MeshLambertMaterial({vertexColors:true})))
  // Road strips use the viewer's half-metre centre lines and the original relief.
  for(const [,kind,,line] of map.roads) {
    if(!inFrame(line)||['steps','path'].includes(kind))continue
    const radius=({primary:5,secondary:4,tertiary:3.5,service:1.7,footway:.74,pedestrian:1.1,cycleway:.8})[kind]??2.6
    for(let i=2;i<line.length;i+=2) {
      const x=line[i-2]/2,y=line[i-1]/2,dx=line[i]/2-x,dy=line[i+1]/2-y
      const l=Math.hypot(dx,dy)
      if(l<.2)continue
      const n=Math.ceil(l/1.2)
      function at(t,s) {
        const u=x+dx*t/n+dy*s*radius/l,v=y+dy*t/n-dx*s*radius/l
        return [u,v,land.height(u,-v)+.055]
      }
      for(let j=0;j<n;j++)emit(radius>1.8?'ac9175':'dfc39a',[at(j,-1),at(j,1),at(j+1,1),at(j+1,-1)])
    }
  }
  const masks=map.ground.filter(row=>inFrame(row[2]))
  function terrainType(x,y) {
    if(atSea(map.sea,x,-y))return 0
    if(job.lod && Math.abs(x-anchor)<job.pad[2] && Math.abs(y+z)<job.pad[3])return 2
    for(const [,tags,ring] of masks) {
      if(!contains(ring,x,-y))continue
      if(tags.natural==='water'||tags.leisure==='swimming_pool')return 9
      if(tags.leisure==='park'||tags.leisure==='pitch')return 3
      if(tags.natural==='grassland'||tags.landuse==='grass'||tags.natural==='scrub')return 4
      if(tags.natural==='beach')return 1
      if(tags.amenity==='parking')return 5
    }
    return 2
  }
  // Guard against a transposed camera or swapped stop windows.
  const step=Math.max(w,d)/208
  const nx=Math.ceil(w/step),ny=Math.ceil(d/step),zvals=[],types=[]
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++) {
    const x=x0+w*i/nx,y=y0+d*j/ny
    zvals.push(nice(land.height(x,-y)))
    if(i<nx&&j<ny) types.push(terrainType(x+.5*w/nx,y+.5*d/ny))
  }
  assert.ok(types.includes(0)!==!!job.inset && types.some(x=>x!==0))
  if(job.id==='parque-mexico')assert.ok(types.includes(3)&&masks.some(m=>m[0]==='w276418826'))
  const stairs=(map.walk?.steps??[]).filter(s=>inFrame(s.line.flat().map(x=>2*x))).map(s=>s.id)
  if(job.id==='mondragon')assert.ok(stairs.includes('w541794481'))
  const info={source:job.digest,mapDigest,anchor:[anchor,-z,land.height(anchor,z)],window:[cx,cy,w,d],id:job.id,deck,stairs,buildings:buildings.length}
  const data={info,nx,ny,zvals,types,layers}
  writeFileSync(path('work/cards/'+job.key+'.json'),JSON.stringify(data))
  console.log(job.key,deck,'promenade faces,',buildings.length,'footprints with height evidence,',stairs.length,'stair alignments')
}
