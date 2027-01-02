/** Small, deterministic GLB writer. East = +X, up = +Y, north = -Z. All distances in m. */
import * as T from 'three'
import assert from 'node:assert/strict'

const padded = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)])
function u32(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32LE(n)
  return b
}

export function assemble(build, fine = false) {
  const batches = new Map()
  const panels = {}
  let min = [Infinity, Infinity, Infinity], max = min.map(x => -x)
  let triangles = 0
  const steps = (lo, hi) => fine ? hi : lo

  // Merge by material while retaining separate vertices at hard normals.
  function add(g, material, at = [0, 0, 0], turn = 0) {
    const [name, hex, metal = 0, rough = .76, panel = 0] = material
    if (turn) g.rotateY(turn)
    g.translate(...at)
    if (!g.attributes.normal) g.computeVertexNormals()
    if (panels[panel] && panels[panel] !== name) throw Error('Repeated panel number')
    panels[panel] = name
    if (!batches.has(name)) batches.set(name, { name, hex, metal, rough, panel, v: [], n: [], i: [] })
    const batch = batches.get(name)
    const start = batch.v.length / 3
    const pos = g.attributes.position, norm = g.attributes.normal
    for (let i = 0; i < pos.count; i++) {
      const p = [pos.getX(i), pos.getY(i), pos.getZ(i)]
      for (let j = 0; j < 3; j++) {
        assert.ok(Number.isFinite(p[j]))
        min[j] = Math.min(min[j], p[j])
        max[j] = Math.max(max[j], p[j])
      }
      const n = new T.Vector3().fromBufferAttribute(norm, i)
      if (n.lengthSq() < 1e-9) n.set(0, 1, 0)
      batch.v.push(...p)
      batch.n.push(...n.normalize().toArray())
    }
    const indices = g.index?.array ?? Array.from({ length: pos.count }, (_, i) => i)
    for (const i of indices) batch.i.push(i + start)
    triangles += indices.length / 3
    g.dispose()
  }

  const kit = {
    T, add, fine, steps,
    box(m, x, y, z, w, h, d, turn = 0) {
      add(new T.BoxGeometry(w, h, d), m, [x, y + h / 2, z], turn)
    },
    cylinder(m, x, y, z, bottom, top, h, sides = steps(16, 40), turn = 0) {
      add(new T.CylinderGeometry(top, bottom, h, sides), m, [x, y + h / 2, z], turn)
    },
    sphere(m, x, y, z, rx, ry = rx, rz = rx, n = steps(16, 40), start = 0, arc = Math.PI) {
      const g = new T.SphereGeometry(1, n, Math.round(n / 2), 0, 2 * Math.PI, start, arc)
      add(g.scale(rx, ry, rz), m, [x, y, z])
    },
    ring(m, x, y, z, radius, thickness, start = 0, extent = 2 * Math.PI, sides = steps(36, 80)) {
      const g = new T.TorusGeometry(radius, thickness, steps(4, 7), sides, extent)
      add(g.rotateX(-Math.PI / 2), m, [x, y, z], start)
    },
    beam(m, from, to, width, depth = width) {
      const a = new T.Vector3(...from), b = new T.Vector3(...to)
      const route = b.clone().sub(a)
      const g = new T.BoxGeometry(width, route.length(), depth)
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), route.normalize()))
      add(g, m, a.lerp(b, .5).toArray())
    },
    prism(m, points, y, h) {
      const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))
      add(new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI/2), m, [0, y, 0])
    }
  }
  build(kit)
  assert.ok(triangles && Math.abs(min[1]) < .001, 'Model must have a base at y=0, got ' + min[1])
  const materials = [], accessors = [], bufferViews = [], primitives = [], chunks = []
  let offset = 0
  function data(array, type, componentType, target, limits = {}) {
    const index = bufferViews.length
    const b = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
    const chunk = padded(b)
    const scalar = type === 'SCALAR' && target === 34962
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: b.length, target, ...(scalar && { byteStride: 4 }) })
    chunks.push(chunk)
    offset += chunk.length
    accessors.push({ bufferView: index, componentType, type, count: array.length / (scalar ? 2 : type === 'SCALAR' ? 1 : 3), ...limits })
    return accessors.length - 1
  }
  for (const { name, hex, metal, rough, panel, v, n, i } of batches.values()) {
    const material = materials.length
    materials.push({ name, pbrMetallicRoughness: {
      baseColorFactor: [...new T.Color(hex).toArray(), 1], metallicFactor: metal, roughnessFactor: rough
    } })
    const low = [Infinity, Infinity, Infinity], high = low.map(x => -x)
    v.forEach((x, k) => {
      low[k%3] = Math.min(low[k%3], x)
      high[k%3] = Math.max(high[k%3], x)
    })
    const wide = v.length / 3 >= 65535
    const attributes = {
      POSITION: data(new Float32Array(v), 'VEC3', 5126, 34962, { min: low, max: high }),
      NORMAL: data(new Float32Array(n), 'VEC3', 5126, 34962),
      _PANEL: data(new Uint16Array((v.length / 3) * 2).fill(panel), 'SCALAR', 5123, 34962)
    }
    primitives.push({ material, attributes, indices: data(wide ? new Uint32Array(i) : new Uint16Array(i), 'SCALAR', wide ? 5125 : 5123, 34963) })
  }
  const doc = { asset: { version: '2.0', generator: 'Baja California 3D' },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives }],
    materials, accessors, bufferViews, buffers: [{ byteLength: offset }] }
  const raw = Buffer.from(JSON.stringify(doc))
  const head = Buffer.concat([raw, Buffer.alloc((4 - raw.length % 4) % 4, 32)])
  const bin = Buffer.concat(chunks)
  const bytes = Buffer.concat([Buffer.from('glTF'), u32(2), u32(28 + head.length + bin.length),
    u32(head.length), Buffer.from('JSON'), head, u32(bin.length), Buffer.from('BIN\0'), bin])
  if (!fine) assert.ok(bytes.length < 300000, 'LOD0 exceeds 300 KB: ' + bytes.length)
  return { bytes, panels, triangles, box: [min, max].map(row => row.map(x => +x.toFixed(3))) }
}
