import { originalAreas } from './history.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { root, json, digest } from '../pipeline/data.mjs'

const folder=join(root,'review','collection')
const result=json(join(folder,'render-check.json'))

test('The map comparison is bound to both implementations and the catalog',()=>{
  assert.equal(result.base,'0cd8301983380bdc3af1bb14b3cc451f9b761e17')
  assert.equal(result.baseSha256,'04ccb82cb28ecf77dba9fea75b8394e3b9d7adf4ac15266c8c7e0089d20eab6b')
  // Terrain foundations changed for the new towns. Bind the historical
  // comparison to its original file and the shared, unchanged artwork code.
  assert.equal(result.newSha256,'53af82212b62c5f8acfc3c34d54322112e27e6ec0e315e436354f2a7de9a8ea0')
  const src=readFileSync(join(root,'app/map.mjs'),'utf8')
  const body=src.slice(src.indexOf('export function contains'))
  assert.equal(digest(body),'596bb8f870db8674c4695f335b5bbfb99c6180f9624599b2af9023b1ac16ea60')
  assert.equal(result.avenueSha256,digest(readFileSync(join(root,'app/revu.mjs'))))
  assert.equal(result.catalogSha256,json(join(folder,'guide.json')).catalogSha256)
  assert.deepEqual(Object.keys(result.areas),originalAreas().map(a=>a.id))
})

for(const area of originalAreas())test(area.id+' keeps exact flat maps, close-ups and coverage masks',()=>{
  const report=result.areas[area.id], source=json(join(root,'review',area.id,'assets.json'))
  assert.equal(report.mapSha256,source.map.sha256)
  const sizes={phone:1536,desktop:2048,phoneHeight:1536,desktopHeight:2048,flat:2048,classified:2048}
  for(const {id} of area.stops){
    sizes[id+'-phone']=1024
    sizes[id+'-desktop']=1536
  }
  assert.deepEqual(Object.keys(report.layers),Object.keys(sizes))
  for(const [layer,side] of Object.entries(sizes)) {
    const d=report.layers[layer]
    assert.equal(d.pixels,side*side)
    assert.equal(d.exposed,0)
    assert.equal(d.alpha,0)
    if(['phone','desktop','phoneHeight','desktopHeight'].includes(layer)) {
      assert.ok(d.max<=12 && d.meanMaxChannelChange<.05)
    } else assert.equal(d.changed,0)
  }
})
