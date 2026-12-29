import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshLambertMaterial } from 'three'
import { block } from '../app/buildings.mjs'
import { sampler, frame, terrain, contains } from '../app/map.mjs'

test('north-first samples and world axes',()=>{
  const f=frame({center:[-117,32]})
  assert.deepEqual(f.from(...f.to([-116.98,32.01])),[-116.98,32.01])
  assert.ok(f.to([-117,32.01])[1]<0)
  const at=sampler({across:2,half:1},[1,3,5,7])
  assert.equal(at(-1,-1),1)
  assert.equal(at(0,0),4)
  assert.equal(at(.5,0),4.5)
})

test('do not alter source elevations when preparing a landmark foundation',()=>{
  const hills={across:3,half:2,low:20,steps:[0,10,10,10,10,10,10,10,10]}
  const data=terrain({hills},{center:[-117,32],stops:[{at:[-117,32],pad:[0,0,1,1,0]}]})
  assert.equal(data.sample(-2,-2),20)
  assert.equal(data.height(-2,-2),24)
  assert.equal(data.anchors[0].y,24)
})

test('identify a footprint in both winding directions and keep south positive',()=>{
  const polygon=[-4,8,4,8,4,16,-4,16,-4,8]
  assert.ok(contains(polygon,0,-6))
  assert.equal(contains(polygon,0,6),false)
  assert.equal(contains(polygon,-3,-6),false)
  assert.ok(contains([-4,8,-4,16,4,16,4,8],0,-6))
})

test('indexed wall and roof faces retain their original map record',()=>{
  const rows=[['w123',80,'tag','yes',[0,0,0,20,20,20,20,0,0,0]]]
  const mesh=block(rows,()=>1,new MeshLambertMaterial())
  mesh.geometry.computeBoundingBox()
  assert.equal(mesh.geometry.boundingBox.max.y,9)
  assert.deepEqual(mesh.userData.lookup(0),rows[0])
  const color=mesh.geometry.getAttribute('color')
  mesh.userData.setColor(true)
  assert.notEqual(mesh.geometry.getAttribute('color'),color)
  const p=mesh.geometry.getAttribute('position'), ix=mesh.geometry.index
  const [a,b,c]=[0,1,2].map(i=>ix.getX(i))
  const y=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))
  assert.ok(y>0)
})
