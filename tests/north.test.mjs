import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import { root, digest, json, project, sortedAreas, versions } from '../pipeline/data.mjs'

const folder = join(root, 'sources/norte')
const info = json(join(folder, 'manifest.json'))
const [w, h] = info.size
const bytes = name => readFileSync(join(folder, name))
const flat = gunzipSync(bytes('norte.bin'))
const grid = Array.from({ length: w * h }, (_, i) => flat.readInt16LE(i * 2))
const pixel = ll => {
  const [x, y] = project(info.center).to(ll)
  return [w/2 + x/info.stepMeters, h/2 - y/info.stepMeters]
}
const read = ll => {
  const [i, j] = pixel(ll).map(Math.floor)
  return grid[j*w+i]
}

test('Northern relief source and archive integrity', () => {
  assert.deepEqual(info.osm, versions.osm)
  assert.equal(info.terrain.length, 6)
  for(const tile of info.terrain) assert.equal(tile.sha256, versions.terrain.sha256[tile.tile])
  assert.equal(flat.length, w*h*2)
  for(const [name, asset] of Object.entries(info.assets)) {
    assert.equal(bytes(name).byteLength, asset.bytes)
    assert.equal(digest(bytes(name)), asset.sha256)
  }
  const art = bytes('norte.svg').toString()
  assert.match(art, /© OpenStreetMap/)
  assert.doesNotMatch(art, /<script|href="(?!data:image\/png;base64,)/i)
})

test('Northern elevation masks retain negative ground and exclude Pacific and US samples', () => {
  const valid = grid.filter(x => x !== info.noData)
  assert.equal(valid.length, info.samples)
  assert.equal(valid.reduce((m, x) => Math.min(m, x)), info.min)
  assert.equal(valid.reduce((m, x) => Math.max(m, x)), info.max)
  assert.ok(info.min < 0 && info.min > -100 && info.max > 1700)
  for(const ll of [[-117.23,32.13],[-116.3,32.72],[-116.6,32.67]]) assert.equal(read(ll), info.noData)
  for(const ll of [[-116.30,32.19],...info.context.map(p=>p.at)]) assert.notEqual(read(ll), info.noData)
})

test('Northern study windows correspond to their source areas', () => {
  const areas = sortedAreas()
  for(const item of info.labels) {
    const a = areas.find(place => place.id === item.id)
    assert.deepEqual(a.center,item.center)
    assert.equal(a.reach,item.reach)
    assert.notEqual(read(a.center), info.noData)
    pixel(a.center).forEach((x,i) => assert.ok(Math.abs(x-item.point[i]) < .01))
  }
})
