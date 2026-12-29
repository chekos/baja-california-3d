import { existsSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import { root, json, sortedAreas, versions } from '../pipeline/data.mjs'

for (const area of sortedAreas()) {
  const path = join(root, 'sources', area.id, 'anchors.json')
  if (!existsSync(path)) continue
  test(area.id + ' anchors are tied to source versions', () => {
    const check = json(path)
    assert.equal(check.area, area.id)
    assert.equal(check.version, 1)
    assert.deepEqual(check.osm, versions.osm)
    const stops = Object.fromEntries(area.stops.map(s => [
      s.id, [...new Set([s.osm, ...s.replace ?? [], ...s.named ?? []])]
    ]))
    assert.deepEqual(check.stops, stops)
    assert.deepEqual(Object.keys(check.objects), [...new Set(Object.values(stops).flat())].sort())
    for (const [key, entry] of Object.entries(check.objects)) {
      assert.match(key, /^[wn]\d+$/)
      assert.ok(Number.isInteger(entry.version) && entry.version > 0)
      assert.ok(Date.parse(entry.edited) <= Date.parse(versions.osm.asOf))
    }
  })
}
