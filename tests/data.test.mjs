import test from 'node:test'
import assert from 'node:assert/strict'
import { height, project, relief, zip } from '../pipeline/data.mjs'

test('projection stays in meters and uses [longitude, latitude]', () => {
  const p = project([-117, 32])
  const point = [-116.99, 32.01], xy = p.to(point)
  assert.equal(Math.round(xy[0]), 944)
  assert.equal(Math.round(xy[1]), 1113)
  assert.deepEqual(p.from(xy), point)
})

test('municipal floor multiples never count as surveyed heights', () => {
  assert.deepEqual(height({ height: '7.0', municipal: true, 'building:levels': '2' }), [7, 'municipal'])
  assert.deepEqual(height({ height: '7 m' }), [7, 'tag'])
  assert.deepEqual(height({ height: '41 ft' }), [null, 'unknown'])
  assert.deepEqual(height({ height: '-1' }), [null, 'unknown'])
  assert.deepEqual(height({ height: 11, ml: true }), [11, 'ml'])
  assert.deepEqual(height({ height: 900, 'building:levels': 3 }), [3 * 3.2, 'levels'])
  assert.deepEqual(height({ 'building:levels': '2;3' }), [null, 'unknown'])
})

test('north-first grid can retain valleys below sea level', () => {
  const terrain = { low: -4.5, steps: [0, 10, 55, -1] }
  assert.equal(relief(terrain).max, 2)
  assert.equal(relief(terrain).min, -4.5)
  assert.deepEqual(zip(terrain), zip(terrain))
})
