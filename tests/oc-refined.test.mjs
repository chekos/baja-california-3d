import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import { digest,json,root,sortedAreas,versions } from '../pipeline/data.mjs'
import { modelSource } from '../pipeline/opencities.mjs'

const study=sortedAreas().find(a=>a.id==='tijuana')
const archive=join(root,'contributions/opencities/tijuana-refinements.patch.gz')
const original=json(join(root,'review/tijuana/opencities.json'))
const folder=join(root,'review/tijuana/revised-opencities')
const manifest=json(archive+'.json')
const report=json(join(folder,'opencities.json'))
const pathSha=file=>digest(readFileSync(join(folder,file)))

test('The revised Tijuana export is a deterministic city-only patch with the original 22 paths',()=>{
  const bytes=readFileSync(archive), patch=gunzipSync(bytes)
  assert.equal(manifest.builds,2)
  assert.equal(manifest.source,'1b7cf19a7caaabf9c0b4712fd3b295e173f21d89')
  assert.equal(manifest.previous.sha256,original.sha256)
  assert.equal(manifest.previous.commit,'64c155c4f198502ebd6c705698f4a569061d93d1')
  assert.equal(manifest.base,versions.upstream.oc.revision)
  assert.equal(report.pin,manifest.base)
  assert.equal(digest(bytes),manifest.gzipSha256)
  assert.equal(digest(patch),manifest.patchSha256)
  assert.equal(patch.length,report.patchBytes)
  assert.equal(bytes.length,manifest.bytes)
  assert.equal(report.sha256,manifest.patchSha256)
  assert.equal(manifest.patchReceiptSha256,pathSha('opencities.json'))
  assert.deepEqual([report.check,report.apply],['passed','passed'])
  assert.deepEqual(report.files,original.files)
  const paths=[...patch.toString().matchAll(/^diff --git a\/(\S+) b\/\1$/gm)].map(m=>m[1])
  assert.equal(paths.length,22)
  assert.deepEqual(paths,report.files)
  assert.ok(paths.every(path=>path.startsWith('places/mx/tijuana/')&&!path.includes('..')))
  assert.deepEqual(manifest.previous.changed.filter(s=>s.endsWith('.bin')),
    ['estadio-caliente-small','estadio-caliente','torre-agua-caliente-small','torre-agua-caliente']
      .map(s=>'places/mx/tijuana/near/'+s+'.bin'))
  const link=modelSource(study)
  for(const s of study.stops)assert.equal(manifest.modelLinks[s.id],link)
  assert.ok(patch.toString().split(link).length>=6)
})

test('Native captures and the local sizing diagnostic refer to the revised patch',()=>{
  const engine=json(join(folder,'engine.json')),speed=json(join(folder,'speed.json'))
  const repeat=json(join(folder,'repeat.json'))
  assert.equal(pathSha('repeat.json'),manifest.repeatSha256)
  assert.equal(repeat.patchReceiptSha256,manifest.patchReceiptSha256)
  assert.equal(repeat.method,speed.method)
  assert.deepEqual(repeat.limits,speed.limits)
  assert.equal(repeat.trials.length,3)
  assert.deepEqual(repeat.trials[0].diagnostic,speed.diagnostic)
  for (const {diagnostic,exceeded} of repeat.trials){
    assert.equal(diagnostic.place,speed.diagnostic.place)
    assert.deepEqual(exceeded,Object.entries(speed.limits).filter(([k,v])=>diagnostic[k]>v).map(([k])=>k))
    for(const k of Object.keys(speed.limits)) assert.ok(Number.isFinite(diagnostic[k]))
  }
  assert.equal(pathSha('engine.json'),manifest.engineSha256)
  assert.equal(pathSha('speed.json'),manifest.speedSha256)
  assert.equal(engine.patchReceiptSha256,manifest.patchReceiptSha256)
  assert.equal(speed.patchReceiptSha256,manifest.patchReceiptSha256)
  assert.equal(speed.diagnostic.place,'mx/tijuana')
  assert.deepEqual(speed.exceeded,Object.entries(speed.limits).filter(([k,v])=>speed.diagnostic[k]>v).map(([k])=>k))
  assert.deepEqual(engine.sights.map(s=>s.id),study.stops.map(s=>s.osm))
  for(const s of study.stops){
    const file='opencities-'+s.id+'.jpg'
    assert.equal(pathSha(file),engine.captures[file])
    assert.ok(engine.nearResponses.some(v=>[s.id+'.bin',s.id+'-small.bin'].includes(v)))
  }
})

test('The four native candidates coexist on the second checkout with the revised Tijuana archive',()=>{
  const current=json(join(folder,'patches.json'))
  const previous=json(join(root,'review/collection/patches.json'))
  assert.equal(current.checkpointsSha256,previous.checkpointsSha256)
  assert.equal(current.base,manifest.base)
  assert.equal(current.secondTree,previous.secondTree)
  assert.notEqual(current.base,current.secondTree)
  assert.deepEqual(Object.keys(current.cities),['tijuana','mexicali','ensenada','playas-de-rosarito'])
  const names=[]
  for(const [id,city] of Object.entries(current.cities)){
    assert.equal(city.baseApply,true)
    assert.equal(city.regenerated,true)
    assert.equal(city.place,'passed')
    assert.equal(city.neighbors,'passed')
    const receipt=id==='tijuana'?report:json(join(root,'review',id,'opencities.json'))
    assert.equal(city.files,receipt.files.length)
    assert.equal(city.sha256,receipt.sha256)
    assert.equal(city.bytes,receipt.patchBytes)
    assert.ok(receipt.files.every(file=>file.startsWith('places/mx/'+id+'/')))
    names.push(...receipt.files)
    if(id==='tijuana'){
      assert.equal(city.source,manifest.source)
      assert.equal(city.gzipSha256,manifest.gzipSha256)
    }else assert.deepEqual(city,previous.cities[id])
  }
  assert.equal(new Set(names).size,names.length)
  assert.equal(names.length,current.stagedPaths)
  assert.equal(current.stagedPaths,88)
})
