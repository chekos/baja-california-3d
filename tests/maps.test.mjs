import { existsSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import { source, sortedAreas, root, validate, relief } from '../pipeline/data.mjs'
import { makeMap } from '../pipeline/compile.mjs'

const areas = existsSync(join(root, 'places')) ? sortedAreas() : []
for (const area of areas) {
  test(area.id + ' registry, vectors, height classes and terrain', () => {
    const { features, hills, manifest } = source(area)
    validate(area, features)
    const { stats } = makeMap(area, features, hills)
    assert.equal(Object.values(stats.heights).reduce((a,b) => a+b, 0), stats.footprints)
    assert.equal(new Set(features.buildings.map(b => b[0])).size, features.buildings.length)
    assert.ok(stats.footprints > 0 && stats.roads > 0)
    assert.equal(manifest.features.roads, stats.roads)
    const { min, max } = relief(hills)
    assert.ok(min > -100 && max < 4000 && min < max)
    for (const [id, tags, pts] of [...features.buildings, ...features.roads, ...features.ground]) {
      assert.ok(/^[wm]\d+$/.test(id), id)
      assert.ok(pts.length >= 4 && !(pts.length % 2) && pts.every(Number.isInteger), id)
      assert.ok(!Object.keys(tags).some(k => /phone|email|user|addr:|contact|website/i.test(k)))
    }
  })
}
