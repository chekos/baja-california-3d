import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Vector3 } from 'three'
import { validateBytes } from 'gltf-validator'
import { assemble } from '../pipeline/geometry.mjs'
import { digest, json, root, sortedAreas } from '../pipeline/data.mjs'

for (const area of sortedAreas()) {
  const folder = join(root, 'review', area.id)
  const record = json(join(folder, 'assets.json'))
  const { default: builders } = await import('../models/' + area.id + '.mjs')
  test(area.id + ' index and asset source receipts agree', () => {
    assert.equal(record.index.sha256, digest(readFileSync(join(root, 'places', area.id + '.json'))))
    assert.equal(record.sources.sha256, digest(readFileSync(join(root, 'sources', area.id, 'manifest.json'))))
    assert.deepEqual(record.assets.map(a => a.id), area.stops.filter(s => s.model).map(s => s.id))
    assert.ok(record.baseAndLOD0Bytes < 10000000)
  })
  for (const spec of record.assets) {
    test(area.id + '/' + spec.id + ' normals, panel ids, scale, LOD and checked digests', async () => {
      for (const lod of [0, 1]) {
        const { bytes, box } = assemble(builders[spec.id], lod === 1)
        assert.equal(digest(bytes), spec.levels[lod].sha256)
        assert.ok(bytes.length < (lod ? 1500000 : 300000))
        const { issues } = await validateBytes(bytes, { maxIssues: 10 })
        assert.equal(issues.numErrors, 0)
        assert.equal(issues.numWarnings, 0)
        const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
        assert.ok(Math.abs(box[0][1]) < .001)
        if (spec.height_m) {
          assert.ok(spec.references.includes(spec.height_source))
          assert.ok(Math.abs(spec.height_m - box[1][1]) < .01)
          assert.ok(Math.abs(box[0][0] + box[1][0]) < .5)
          assert.ok(Math.abs(box[0][2] + box[1][2]) < .5)
        }
        const v = new Vector3()
        scene.traverse(mesh => {
          if (!mesh.isMesh) return
          const { normal, _panel:panel, position } = mesh.geometry.attributes
          assert.equal(panel.normalized, false)
          assert.ok(panel.array instanceof Uint16Array)
          assert.equal(panel.count, position.count)
          assert.equal(normal.count, position.count)
          for (let i=0;i<normal.count;i++) {
            assert.ok(Math.abs(v.fromBufferAttribute(normal, i).length() - 1) < .0001)
            assert.equal(spec.panels[panel.getX(i)], mesh.material.name)
          }
        })
      }
    })
  }
}
