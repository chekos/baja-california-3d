import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshLambertMaterial } from 'three'
import { intersects, placePins, streetLines } from '../app/labels.mjs'
import { block } from '../app/buildings.mjs'
import { atSea, groundLayers, sampler, frame, terrain, contains, waterMask } from '../app/map.mjs'

test('map queries and the terrain grid both keep an island inside the water',()=>{
  const rings=[[-8,-8,8,-8,8,8,-8,8,-8,-8],[-2,-2,2,-2,2,2,-2,2,-2,-2]]
  assert.equal(atSea(rings,0,0),false)
  assert.equal(atSea(rings,2,0),true)
  const grid=waterMask({across:3,half:3},rings,4)
  assert.deepEqual([...grid],[1,1,1,1,0,1,1,1,1])
})

test('parks cannot obscure their pools and water cannot paint over piers',()=>{
  const items=[['a',{man_made:'pier'}],['b',{natural:'water'}],['c',{leisure:'park'}]]
  assert.deepEqual(groundLayers(items).map(r=>r[0]),['c','b','a'])
  assert.equal(items[0][0],'a')
})

test('nearby stops spread into separate touch targets without reordering',()=>{
  const real=[[95,220],[95,210],[87,200],[210,212],[188,359]]
  const dots=placePins(real,390,540)
  assert.equal(dots.length,5)
  for(const [i,[x,y]] of dots.entries()) {
    assert.ok(dots.every(([u,v],j)=>j===i||Math.hypot(x-u,y-v)>=38))
    assert.ok(Math.hypot(x-real[i][0],y-real[i][1])<45)
  }
  assert.deepEqual(dots[4],real[4])
  const zoomed=[[90,180],[200,300]]
  assert.deepEqual(placePins(zoomed,375,605),zoomed)
})

test('map pins clear controls even when the phone is on its side',()=>{
  const avoid=[[10,10,218,52],[163,197,291,240],[0,212,126,252],[0,248,303,276]]
  const real=[[21,45],[95,36],[90,19],[240,222],[87,220]]
  const dots=placePins(real,303,276,avoid)
  dots.forEach(([x,y],i)=>{
    assert.equal(intersects([x-18,y-18,36,36],avoid),false)
    assert.ok(dots.every(([u,v],j)=>j===i||Math.hypot(x-u,y-v)>=38))
  })
})

test('street text follows named straight segments in local meters',()=>{
  const lines=streetLines([['w0','trunk','',[0,0,500,0]],
    ['w1','secondary','Avenida Reforma',[0,0,500,0,500,300]]])
  assert.deepEqual(lines.map(l=>[l.name,l.point]),[['Av. Reforma',[125,0]],['Av. Reforma',[250,-75]]])
})

test('coastal cells use a level display datum without rewriting the DEM',()=>{
  // The western half of the study square is water with one small inlet.
  const h={half:5,across:11,low:-2,steps:[0,...Array(120).fill(1)]}
  const area={reach:4,center:[-116,32],stops:[]}
  const sea=[[-8,-8,0,-8,0,1,5,1,5,5,0,5,0,8,-8,8,-8,-8]]
  const wet=waterMask(h,sea,area.reach),land=terrain({hills:h,sea},area)
  for(let k=0;k<121;k++){
    const x=k%11-5,z=Math.floor(k/11)-5
    const inside=contains(sea[0],Math.sign(x)*Math.min(3.99,Math.abs(x)),Math.sign(z)*Math.min(3.99,Math.abs(z)))
    assert.equal(wet[k],Number(inside))
    assert.equal(land.field[k],inside?0:Math.max(0,land.original[k]))
  }
  assert.ok(land.sample(-3,2)>0)
  assert.equal(land.height(-3,2),0)
  assert.equal(land.original[0],-2)
})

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
