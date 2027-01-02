import { originalAreas } from './history.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, json } from '../pipeline/data.mjs'

const read=id=>json(join(root,'review/collection',id+'.json'))
const result=read('startup'), browser=read('browser'), stress=read('resilience')
const places=originalAreas()
const keys=['original','candidate']
const summary=readFileSync(join(root,'review/collection/startup.md'),'utf8')
const format=ms=>ms.toLocaleString('en-US').replaceAll(',',' ').replace('.',',')

test('The paired trials use both immutable files under the slow phone profile',()=>{
  assert.equal(result.base,read('render-check').base)
  assert.equal(result.control.originalBuildSha256,'8ad454c5d42014ed55b8edfdb3898f42ec9b0fc8069e6c712db99b821c38ccf5')
  assert.equal(result.control.identicalOutsideBundle,true)
  assert.equal(result.control.originalBundleSha256,'b9eaffb2ff87c433f40537549e3123dc1db94d8f6cca55310ed4c3e0fecf4112')
  assert.equal(result.control.candidateBundleSha256,'77c2ade3ecc05b4e779605b1549ee9668b9b5b5222d7e3a13537ca20e44695ac')
  assert.match(result.control.surroundingSha256,/^[0-9a-f]{64}$/)
  assert.equal(result.sha256.original,'92b17335a908e5c3c8d489b16f43c16b5df0847231b9d40854fb709c6f578707')
  assert.equal(result.catalogSha256,read('render-check').catalogSha256)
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

test('Timing summaries include the slower pair and reflect the actual phone and desktop pauses',()=>{
  const trials=Object.values(result.areas).flatMap(a=>a.trials)
  const wins=field=>trials.filter(t=>t.candidate[field]<t.original[field]).length
  assert.ok(summary.includes('antes en '+wins('settledMs')+' de los '+trials.length+' pares'))
  assert.ok(summary.includes('primer dibujo mejoró en '+wins('firstMs')+' pares'))
  assert.ok(summary.includes('geometría base en '+wins('baseMs')+' y la tarea más larga en '+wins('longestMs')))
  const slower=trials.filter(t=>t.candidate.settledMs>=t.original.settledMs)
  assert.equal(slower.length,1)
  const {original,candidate}=slower[0]
  assert.ok(summary.includes('de '+format(original.settledMs)+' a '+format(candidate.settledMs)+' ms'))
  const document=readFileSync(join(root,'review/collection/README.md'),'utf8')
  const overBudget=view=>places.filter(a=>browser.reports[a.id][view].startup.longestStartupTaskMs>200)
  assert.deepEqual(overBudget('phone').map(a=>a.id),['mexicali'])
  assert.equal(overBudget('desktop').length,places.length)
  assert.ok(document.includes('200 ms en Mexicali. En computadora lo hizo en las cinco zonas.'))
})
