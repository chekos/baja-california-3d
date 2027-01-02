import test from 'node:test'
import assert from 'node:assert/strict'
import { sortedAreas, source } from '../pipeline/data.mjs'
import { makeMap } from '../pipeline/compile.mjs'
import { contains, frame, parcelAt, reliefPixel } from '../app/map.mjs'

test('northwest-facing slopes receive more hillshade light without changing the terrain',()=>{
  const lit=reliefPixel(450,.35,.35)
  const dark=reliefPixel(450,-.35,-.35)
  assert.ok(lit.slice(0,3).every((v,i)=>v>dark[i]))
  assert.equal(lit[3],255)
  assert.deepEqual(reliefPixel(300,0,0),[231,218,192,255])
})

test('inspect mapped vineyards and orchards without implying other land is a parcel',()=>{
  const square=[0,0,400,0,400,-200,0,-200,0,0]
  const area={sector:{},reach:300,ground:[
    ['w1',{landuse:'vineyard'},square],['w2',{landuse:'grass'},square]
  ]}
  assert.equal(parcelAt(area,60,45)[0],'w1')
  assert.equal(parcelAt(area,-60,45),undefined)
  assert.equal(parcelAt({...area,reach:25},60,45),undefined)
  assert.equal(parcelAt({...area,sector:null},60,45),undefined)
  area.ground[0][1].landuse='orchard'
  assert.equal(parcelAt(area,75,5)[0],'w1')
})
for(const area of sortedAreas().filter(a=>a.planning)) {
  test(area.id+' settlements and geography survive map encoding',()=>{
    const {features,hills}=source(area)
    const {map,stats}=makeMap(area,features,hills)
    const {outline,settlements}=map.sector
    for(const s of settlements)assert.equal(contains(outline,s.x,s.z),s.within2018,s.name)
    assert.equal(settlements.length,6)
    assert.deepEqual(settlements.filter(s=>!s.within2018).map(s=>s.name),['San José de la Zorra'])
    assert.equal(stats.landscape.vineyards,505)
    assert.equal(stats.landscape.orchards,17)
    assert.equal(stats.landscape.localities,5)
    assert.equal(stats.landscape.streams,6)
    for(const s of area.stops) {
      assert.ok(contains(outline,...frame(area).to(s.at)),s.name)
      for(const id of s.replaceML??[]) {
        assert.ok(features.buildings.some(b=>b[0]===id&&b[1].ml))
        assert.ok(!map.buildings.some(b=>b[0]===id))
      }
    }
  })
}
