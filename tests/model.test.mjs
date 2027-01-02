import { validateBytes } from 'gltf-validator'
import test from 'node:test'
import assert from 'node:assert/strict'
import { assemble } from '../pipeline/geometry.mjs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

test('both GLB levels retain scale, orientation, normals and integer panel classes', async () => {
  const mat = ['stone', 0xaa7755, 0, .9, 2]
  const object = s => {
    s.box(mat, 0, 0, 0, 2, 3, 4)
    s.cylinder(mat, 0, 3, 0, 1, .5, 2)
  }
  for (const fine of [false, true]) {
    const { bytes, box, panels } = assemble(object, fine)
    assert.deepEqual(box, [[-1, 0, -2], [1, 5, 2]])
    assert.equal(panels[2], 'stone')
    const result = await validateBytes(bytes)
    assert.equal(result.issues.numErrors, 0, JSON.stringify(result.issues))
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
    scene.traverse(n => {
      if (!n.isMesh) return
      assert.ok(n.geometry.attributes.normal)
      const p = n.geometry.attributes._panel
      assert.equal(p.normalized, false)
      assert.equal(p.getX(0), 2)
    })
  }
})

test('rejects floating models', () => {
  assert.throws(() => assemble(s => s.box(['stone', 0xff0000], 0, 1, 0, 2, 3, 4)), /base/)
})
