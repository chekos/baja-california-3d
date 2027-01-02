import assert from 'node:assert/strict'
import test from 'node:test'
import {sortedAreas,source} from '../pipeline/data.mjs'
import {assemble} from '../pipeline/geometry.mjs'
import {exportPlace,extraOutlines} from '../pipeline/opencities.mjs'
import {study} from '../contributions/occidente/opencities/shapes.mjs'

test('anonymous Google Research rings require explicit opt-in and carry no estimated height as a fact', () => {
  const q = [4,6, 6,6, 6,10, 4,10, 4,6]
  const f = {buildings:[['g1',{ml:true,height:8},q],['w2',{ml:true},q],['g3',{},q]]}
  assert.deepEqual(extraOutlines(f,xy=>xy),[])
  assert.deepEqual(extraOutlines(f,xy=>xy,true),[{ring:[[2,3],[3,3],[3,5],[2,5]]}])
})

for (const area of sortedAreas().filter(a=>['teocaltiche','nochistlan'].includes(a.id))) {
  test(area.id+' requires credits and excludes point-only studies from OpenCities drafts', async () => {
    const input = source(area)
    await assert.rejects(exportPlace(area,input,'unused'),/extra layer credits/)
    const mapped = area.stops.filter(s=>s.osm.startsWith('w'))
    const point = area.stops.filter(s=>s.osm.startsWith('n'))
    assert.equal(mapped.length,5)
    assert.equal(point.length,1)
    assert.throws(()=>study(area,input.features,point[0]),/OSM way/)
    assert.throws(()=>study(area,input.features,{...mapped[0],id:'new-design'}),/source and rights/)
    const variants = mapped.map(s=>study(area,input.features,s)).filter(Boolean)
    assert.equal(variants.length,area.id==='teocaltiche'?3:2)
    for (const v of variants) {
      const {box,triangles} = assemble(v.build)
      assert.equal(Math.abs(box[0][1]),0)
      assert.ok(box[1][1] > 0 && box[1][1] <= 9)
      assert.ok(triangles <= 300)
    }
  })
}
