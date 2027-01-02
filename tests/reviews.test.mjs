import { evidence, originalAreas } from './history.mjs'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import { digest, json, root } from '../pipeline/data.mjs'

for (const a of originalAreas()) {
  const dir = join(root,'review',a.id)
  const file = join(dir,'browser.json')
  test(a.id+' browser evidence and capture checksums', { skip: !existsSync(file) && 'Review pending' }, () => {
    const q = json(file)
    const data = json(join(dir,'assets.json'))
    assert.equal(q.area,a.id)
    assert.equal(digest(readFileSync(join(dir,'assets.json'))),q.resourceSha256['data/'+a.id+'/receipt.json'])
    assert.equal(q.offline.phoneAnimatedStops,5)
    assert.equal(q.offline.networking,'disabled')
    assert.equal(q.noWebGL,'passed forced 2D')
    for (const key of ['desktop','phone']) {
      const run=q[key]
      assert.deepEqual(run.runtimeErrors,[])
      assert.deepEqual(run.stops.map(s=>s.stop),a.stops.map(s=>s.id))
      assert.equal(run.axe21AA.length,3)
      for(const [path,expected] of Object.entries(run.captures)) {
        assert.match(path,/^(desktop|phone)-[a-z0-9-]+\.jpg$/)
        assert.equal(evidence(join(dir,path)).sha256,expected)
      }
      for(const stop of a.stops) {
        const prefix=key+'-'+stop.id
        assert.ok(run.captures[prefix+'.jpg'])
        if(stop.ground)assert.ok(run.captures[prefix+'-ground.jpg'])
      }
      for(const s of run.stops) {
        assert.ok(s.triangles>0 && s.draws>0)
        assert.ok(s.geometryBytes>0 && s.geometryBytes<250e6)
        assert.ok(s.heapBytes>0 && s.heapBytes<150e6)
      }
    }
    assert.ok(data.webFirstStopBytes<10e6)
    assert.ok(data.webBaseBytes<=data.baseAndLOD0Bytes)
  })
}
