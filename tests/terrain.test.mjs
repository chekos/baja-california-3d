import test from 'node:test'
import assert from 'node:assert/strict'
import { PlaneGeometry } from 'three'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { sortedAreas,root } from '../pipeline/data.mjs'
import { terrainGeometry } from '../app/terrain.mjs'

// Reconstruct the original Three.js mesh independently of the new allocator.
function referenceMesh({hills:h,reach},field) {
  const n=h.across
  const mesh=new PlaneGeometry(2*h.half,2*h.half,n-1,n-1).rotateX(-Math.PI/2)
  for(let i=0;i<n*n;i++) {
    mesh.attributes.position.setY(i,field[i])
    const x=mesh.attributes.position.getX(i),z=mesh.attributes.position.getZ(i)
    mesh.attributes.uv.setXY(i,.5+x/(2*reach),.5-z/(2*reach))
  }
  mesh.computeVertexNormals()
  return mesh
}

function same(expected,result,label) {
  assert.equal(result.constructor,expected.constructor,label)
  assert.equal(result.length,expected.length,label)
  const i=result.findIndex((n,k)=>!Number.isFinite(n)||expected[k]!==n)
  assert.equal(i,-1,label+' first mismatch '+i+' ('+expected[i]+' vs '+result[i]+')')
}

for(const area of sortedAreas()) test(area.id+' terrain matches every original vertex, normal, UV and triangle',()=>{
  const hills=JSON.parse(gunzipSync(readFileSync(join(root,'sources',area.id,'terrain.json.gz'))))
  let dm=Math.round(10*hills.low)
  const field=Float32Array.from(hills.steps,d=>(dm+=d)/10)
  const data={hills,reach:area.reach}
  const old=referenceMesh(data,field),mesh=terrainGeometry(data,{field})
  same(old.index.array,mesh.index.array,'index')
  for(const k of ['position','normal','uv']) same(old.attributes[k].array,mesh.attributes[k].array,k)
  assert.ok(mesh.attributes.uv.getX(0)<0 && mesh.attributes.uv.getY(0)>1)
  assert.ok(mesh.attributes.position.getZ(0)<0)
  assert.ok(mesh.attributes.normal.getY(0)>0)
  mesh.dispose()
  old.dispose()
})

test('Reject a truncated elevation grid and keep the 16-bit restart value out of indices',()=>{
  const map={reach:500,hills:{across:256,half:525}}
  assert.throws(()=>terrainGeometry(map,{field:[1,2,3]}),/inválida/)
  const mesh=terrainGeometry(map,{field:new Float32Array(256*256)})
  assert.equal(mesh.index.array.constructor,Uint32Array)
  assert.ok(mesh.index.array.includes(65535))
})
