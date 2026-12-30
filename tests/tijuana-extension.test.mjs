import test from 'node:test'
import assert from 'node:assert/strict'
import { validateBytes } from 'gltf-validator'
import { assemble } from '../pipeline/geometry.mjs'
import { controls, edges, outline, way } from '../models/tijuana-sites.mjs'
import plaza from '../models/plaza-rio.mjs'
import toreo from '../models/toreo.mjs'
import { historical, monumental } from '../models/tijuana-arenas.mjs'
import market from '../models/mercado-hidalgo.mjs'

test('the mapped walk has an exact join and stays on the selected two paths', () => {
  const line = controls.features.find(f => f.id === 'walk')
  const source = line.properties.fromWays.map(id => way(id.slice(1)).geometry.coordinates)
  const [north,south] = source
  const fork = north.findIndex(([x,y]) => x === south.at(-1)[0] && y === south.at(-1)[1])
  assert.ok(fork > 0)
  assert.deepEqual(line.geometry.coordinates, [...north.slice(0,fork), ...south.toReversed()])
  assert.equal(line.properties.approxMetres, 1186)
})

test('Mercado Hidalgo retains four mapped two-storey wings around a court', () => {
  for(const id of [475552614,475552615,475552616,475552617]) {
    assert.equal(way(id).properties['building:levels'], '2')
    const ring = outline(id, [-117.0254978,32.5276237])
    assert.ok(edges(ring).some(e => e.w > 30 && e.facing(0,0) > 0))
  }
})

test('Plaza Río distinguishes the retail lot, its twelve structures and fountain', () => {
  const mapped = controls.features.filter(f => f.properties.zone === 'rio')
  assert.equal(mapped.filter(f => f.properties.building).length, 12)
  assert.equal(way(546456744).properties.amenity, 'fountain')
  assert.equal(way(546459818).properties.building, undefined)
})

test('the 1957 interpretation and the surviving Monumental have separate origins and sizes', () => {
  const coast = way(15584519)
  assert.equal(coast.properties.zone, 'playas')
  assert.equal(way(60323586).properties.zone, 'toreo')
  assert.ok(coast.geometry.coordinates[0][0][0]<-117.12)
  assert.ok(way(60323586).geometry.coordinates[0][0][0]>-117.02)
  const width = fn => { const { box } = assemble(fn); return box[1][0]-box[0][0] }
  assert.ok(Math.abs(width(monumental)-109)<1)
  assert.ok(Math.abs(width(historical)-86)<1)
  assert.ok(Math.abs(assemble(toreo).box[1][1] - Number(way(1173602709).properties.height))<.001)
})

for (const [name,make] of Object.entries({market,plaza,toreo,historical,monumental})) {
  test(name + ' has two valid meter-scale models and a small initial download', async () => {
    const levels = [assemble(make), assemble(make,true)]
    assert.ok(levels[0].bytes.length < 300000)
    assert.ok(levels[1].triangles > levels[0].triangles)
    for(const level of levels) {
      assert.ok(Math.abs(level.box[0][1]) < .001)
      const { issues } = await validateBytes(level.bytes)
      assert.deepEqual([issues.numErrors,issues.numWarnings], [0,0])
    }
  })
}
