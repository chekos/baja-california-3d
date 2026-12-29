import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, json, sortedAreas } from '../pipeline/data.mjs'

const read=id=>json(join(root,'review/collection',id+'.json'))
const result=read('startup'), browser=read('browser'), stress=read('resilience')
const places=sortedAreas()
const keys=['original','candidate']
const summary=readFileSync(join(root,'review/collection/startup.md'),'utf8')
const format=ms=>ms.toLocaleString('en-US').replaceAll(',',' ').replace('.',',')

test('The paired trials use both immutable files under the slow phone profile',()=>{
  assert.equal(result.base,read('render-check').base)
  assert.equal(result.sha256.original,'8ad454c5d42014ed55b8edfdb3898f42ec9b0fc8069e6c712db99b821c38ccf5')
  assert.equal(result.sha256.candidate,browser.sha256)
  assert.equal(result.catalogSha256,read('guide').catalogSha256)
  assert.deepEqual(Object.keys(result.areas),places.map(a=>a.id))
  assert.equal(result.rounds,4)
  assert.equal(result.networking,'disabled')
  assert.equal(result.nativeDecoderAvailable,true)
  for(const k of ['deviceScale','cpuSlowdown','renderer','viewport'])
    assert.deepEqual(result[k],stress[k])
})

for(const [i,a] of places.entries())test(a.id+' pairs have matching views, balanced order and reproducible medians',()=>{
  const r=result.areas[a.id]
  assert.equal(r.trials.length,result.rounds)
  assert.equal(r.rendered.renderer,'WebGL2')
  assert.equal(r.rendered.stop,a.stops[0].id)
  assert.ok(r.rendered.triangles>0 && r.rendered.geometryBytes>0 && r.rendered.drawCalls>0)
  assert.deepEqual(r.rendered.canvas,stress.areas[a.id].startup.backingCanvas)
  for(const [j,t] of r.trials.entries()){
    assert.deepEqual(Object.keys(t),(i+j)%2?[...keys].reverse():keys)
    for(const key of keys) {
      const {firstMs,baseMs,longestMs,settledMs}=t[key]
      assert.ok(firstMs>0 && firstMs<=baseMs && baseMs<=settledMs)
      assert.ok(longestMs>0 && longestMs<=settledMs)
    }
  }
  const times=['firstMs','baseMs','longestMs','settledMs']
  const row=[a.name,...times.map(m=>keys.map(k=>format(r.median[k][m])).join(' → '))]
  assert.ok(summary.includes('| '+row.join(' | ')+' |'))
  for(const key of keys)for(const m of times){
    const nums=r.trials.map(t=>t[key][m]).sort((a,b)=>a-b)
    assert.equal(r.median[key][m],(nums[1]+nums[2])/2)
  }
})

test('Each offline tour drew the stop dot in the expected part of the locator',()=>{
  for(const a of places) {
    const marks=stress.areas[a.id].locator
    assert.deepEqual(Object.keys(marks),a.stops.map(s=>s.id))
    for(const {pixels,errorPx} of Object.values(marks)){
      assert.ok(pixels>=135 && pixels<=210)
      assert.ok(errorPx>=0 && errorPx<.5)
    }
  }
})
