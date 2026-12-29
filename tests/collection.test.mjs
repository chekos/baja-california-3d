import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { root, json, digest, sortedAreas, versions } from '../pipeline/data.mjs'

const places = sortedAreas()
const folder = join(root,'review','collection')
const hash = path=>digest(readFileSync(path))
const read = key=>json(join(folder,key+'.json'))
const checkpoints = read('checkpoints').checkpoints
const applied = read('patches')

test('City branches and candidate diffs were checked separately and together',()=>{
  assert.equal(hash(join(folder,'checkpoints.json')),applied.checkpointsSha256)
  assert.equal(applied.base, versions.upstream.oc.revision)
  assert.notEqual(applied.base, applied.secondTree)
  assert.equal(checkpoints[0].id,'pipeline')
  assert.equal(checkpoints.length,6)
  assert.equal(applied.stagedPaths,Object.values(applied.cities).reduce((sum,c)=>sum+c.files,0))
  for(const entry of checkpoints.slice(1)) {
    const area=places.find(a=>a.id===entry.id)
    assert.equal(entry.branch,area.branch)
    assert.match(entry.commit,/^[0-9a-f]{40}$/)
    if(area.kind!=='city') {
      assert.equal(entry.patchCommit,undefined)
      assert.equal(applied.cities[area.id],undefined)
      continue
    }
    assert.equal(entry.patchBranch,'atlas/oc-'+area.id)
    assert.match(entry.patchCommit,/^[0-9a-f]{40}$/)
    const asset=applied.cities[area.id]
    const oc=json(join(root,'review',area.id,'opencities.json'))
    assert.equal(asset.source,entry.patchCommit)
    assert.equal(asset.sha256,oc.sha256)
    assert.equal(asset.bytes,oc.patchBytes)
    assert.equal(asset.files,oc.files.length)
    assert.deepEqual([asset.regenerated,asset.baseApply,asset.place,asset.neighbors],[true,true,'passed','passed'])
  }
})

test('Native time trials record every sample and threshold crossing',()=>{
  const r=read('native-trials')
  assert.equal(r.pin,applied.base)
  const ids=Object.keys(applied.cities)
  assert.deepEqual(r.order,[...ids,...ids,...ids])
  for(const id of ids) {
    const result=r.cities[id]
    assert.equal(result.patchSha256,applied.cities[id].sha256)
    assert.equal(result.trials.length,3)
    assert.deepEqual(r.limits,json(join(root,'review',id,'speed.json')).limits)
    for(const [key,limit] of Object.entries(r.limits)) {
      const raw=result.trials.map(v=>v[key])
      assert.ok(raw.every(Number.isFinite))
      assert.equal(result.medians[key],raw.toSorted((a,b)=>a-b)[1])
      assert.equal(result.exceedances[key],raw.filter(v=>v>limit).length)
    }
  }
})

test('One portable file covers all tours, transitions, selected accessibility checks and the regional profile',()=>{
  const r=read('browser'), layout=read('layouts'), profile=read('profile')
  assert.equal(hash(join(folder,'layouts.json')),r.layoutsSha256)
  assert.equal(hash(join(folder,'profile.json')),r.regionalSha256)
  assert.equal(r.sha256,layout.sha256)
  assert.equal(r.sha256,profile.offlineSHA256)
  assert.equal(profile.mapSHA256,hash(join(root,'sources/norte/norte.svg')))
  assert.deepEqual(layout.switches,[...places.slice(1),places[0]].map(a=>a.id))
  assert.deepEqual(Object.keys(r.reports),places.map(a=>a.id))
  for(const key of ['desktop','phone']) {
    assert.equal(profile[key].sha256,hash(join(folder,profile[key].screenshot)))
    assert.equal(profile[key].axe21AA,'passed')
    assert.equal(profile[key].route,places.at(-1).id)
    assert.equal(profile[key].samples.length,5)
    assert.equal(profile[key].samples[1].row,profile[key].samples[0].row-1)
  }
  let markers=0
  for(const a of places) {
    const data=r.reports[a.id]
    assert.equal(data.offline.sha256,r.sha256)
    assert.equal(data.offline.phoneAnimatedStops,a.stops.length)
    assert.equal(data.offline.networking,'disabled')
    assert.equal(data.noWebGL,'passed forced 2D')
    assert.equal(hash(join(root,'review',a.id,'assets.json')),data.resourceSha256['data/'+a.id+'/receipt.json'])
    for(const profile of [data.phone,data.desktop]) {
      assert.deepEqual(profile.stops.map(s=>s.stop),a.stops.map(s=>s.id))
      assert.equal(profile.axe21AA.length,3)
      assert.deepEqual(profile.runtimeErrors,[])
      assert.ok(profile.stops.every(s=>s.geometryBytes<250e6&&s.heapBytes<150e6))
    }
    assert.equal(layout.screens[a.id].length,4)
    for(const screen of layout.screens[a.id]) {
      assert.deepEqual([...screen.tour.fail,...screen.map.fail],[])
      assert.equal(screen.markers,a.stops.length)
      markers+=screen.markers
    }
  }
  assert.equal(markers,r.markerTaps)
})
