import { evidence } from './history.mjs'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, digest, json, sortedAreas } from '../pipeline/data.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { modelSource, modelNotes, linePier, pierStrokes, terrainMask, keepTrees, modelGround, extraOutlines } from '../pipeline/opencities.mjs'

test('Each revised OpenCities model has an immutable source with checked inputs',()=>{
  const url='https://github.com/chekos/baja-california-3d/blob/'
  for(const area of sortedAreas().filter(a=>a.kind==='city')){
    const ref=area.id==='tijuana'?'5e82310c990ddfd53638c0f4e93708fc92f4a16e':area.branch
    assert.equal(modelSource(area),url+ref+'/models/'+area.id+'.mjs')
  }
})

test('native metadata preserves short notes and points to long source accounts', () => {
  const sentence='The mapped site is a study. '
  assert.equal(modelNotes(sentence), sentence)
  const summary=modelNotes(sentence.repeat(25))
  assert.ok(summary.length <= 600 && summary.startsWith(sentence))
  assert.ok(summary.includes('SOURCES.md'))
  assert.throws(()=>modelNotes('a'.repeat(601)),/short first sentence/)
})

test('unidentified detections go into the anonymous house list without implied heights or fake OSM ids',()=>{
  const square=[0,0, 2,0, 2,2, 0,2, 0,0]
  const rows=[['w1',{height:8},square],['m2',{ml:true,height:7},square]]
  assert.deepEqual(extraOutlines({buildings:rows},xy=>xy),[{ring:[[0,0],[1,0],[1,1],[0,1]]}])
})

test('closed piers retain mapped widths and open pier segments share the cartographic stroke',()=>{
  const pier=pts=>['w1',{man_made:'pier'},pts]
  const square=pier([0,0,20,0,20,20,0,20,0,0])
  assert.equal(linePier(square),false)
  assert.deepEqual(pierStrokes([square,pier([0,0,40,0,40,0,40,18])],100),
    [[0,-6,40,-6,40,6,0,6],[46,0,46,18,34,18,34,0]])
  assert.ok(pierStrokes([pier([0,0,40,45])],23).flat().every(x=>Math.abs(x)<=46))
})

test('drape roads over an inland heightfield even without a coastline',()=>{
  const scene={land:[],hills:{half:3360}}
  terrainMask(scene,3360,false)
  assert.equal(scene.inland,true)
  assert.deepEqual(scene.land,[[-6720,-6720,6720,-6720,6720,6720,-6720,6720]])
})

test('keep the natural shore and never fill an unresolved coastline with land',()=>{
  const shore=[[5,6,9,1,8,-5]]
  const scene={land:shore,hills:{half:120}}
  terrainMask(scene,120,true)
  assert.equal(scene.land,shore)
  assert.equal(scene.inland,undefined)
  assert.throws(()=>terrainMask({land:[],hills:{}},120,true),/shoreline/)
})

test('ground a model in a delta-encoded grid and leave the source unchanged',()=>{
  const hills={across:3,half:4,low:-2,steps:[0,10,10,10,10,10,10,10,10]}
  const area={center:[-117,32],stops:[{at:[-117,32],pad:[0,0,2,2,0]}]}
  const raw=structuredClone(hills)
  assert.deepEqual(modelGround(hills,area).steps,[40,0,0,0,0,0,0,0,0])
  assert.deepEqual(hills,raw)
})

test('encode sea cells as true zero in the native ground field',()=>{
  const h={half:2,across:3,low:-2,steps:[0,40,0,0,0,0,0,0,0]}
  const sea=[[-4,-4,-1,-4,-1,4,-4,4,-4,-4]]
  const grid=modelGround(h,{center:[-116,32],reach:2,stops:[]},sea)
  assert.equal(grid.low,0)
  assert.deepEqual(grid.steps,[0,20,0,-20,20,0,-20,20,0])
})

test('remove synthetic crowns from foundations while preserving mapped points',()=>{
  const area={center:[-117,32],stops:[{at:[-117,32],pad:[0,0,8,9,0]}]}
  const bytes=Buffer.from(Int16Array.from([1,1,64, -2,4,36, 80,-40,66]).buffer)
  const filtered=keepTrees(bytes,[[99,-2,4,false]],area)
  assert.deepEqual(filtered,bytes.subarray(6))
})

for (const a of sortedAreas()) {
  const dir=join(root,'review',a.id)
  if (!existsSync(join(dir,'engine.json'))) continue
  test(a.id+' native terrain, five locations and detailed models share one patch',()=>{
    const patch=join(dir,'opencities.json')
    const engine=json(join(dir,'engine.json'))
    assert.equal(engine.patchReceiptSha256,digest(readFileSync(patch)))
    const speed=join(dir,'speed.json')
    if(existsSync(speed))assert.equal(json(speed).patchReceiptSha256,engine.patchReceiptSha256)
    assert.ok(engine.mapLayers.roads && engine.mapLayers.land)
    assert.deepEqual(engine.sights.map(s=>s.id),a.stops.map(s=>s.osm))
    assert.ok(engine.sights.every(s=>s.centerDifferenceM<150))
    for (const s of a.stops) {
      assert.ok(engine.nearResponses.some(n=>[s.id+'.bin',s.id+'-small.bin'].includes(n)))
      const file='opencities-'+s.id+'.jpg'
      assert.equal(evidence(join(dir,file)).sha256,engine.captures[file])
    }
  })
}
