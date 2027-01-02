// This is the offline conversion only. The full public atlas models stay unchanged.
// All heights below are visual estimates. The market roof is informed by a 2023
// Temporal V1 median, not a survey. Distances in metres, local +Z points south.
import assert from 'node:assert/strict'
import { project } from '../../../pipeline/data.mjs'
import { ash, brick, cream, pale, red, rose } from '../../../models/cantera.mjs'

const scaled = (points, factor) => points.map(([x, z]) => [x * factor, z * factor])

function outline(area, features, stop) {
  const [east, north] = project(area.center).to(stop.at)
  const row = [...features.buildings, ...features.ground].find(([key]) => key === stop.osm)
  assert.ok(row && /^w\d+$/.test(row[0]), stop.id + ' needs an OSM way')
  const points = row[2]
  assert.deepEqual(points.slice(-2), points.slice(0, 2), stop.id + ' needs a closed outline')
  return Array.from({length: points.length / 2 - 1}, (_, i) =>
    [points[2*i] / 2 - east, north - points[2*i + 1] / 2])
}

function pavilion(k, corners, floor, eaves) {
  k.prism(ash, corners, 0, floor)
  for (const [x, z] of scaled(corners, .89)) k.box(cream, x, floor, z, .27, eaves - floor, .27)
  k.prism(brick, corners, eaves, .58)
}

// Avoid reconstructing decorative features of uncertain date. The pitch is a
// mapped sporting area, the park is a mapped boundary. Neither is a building.
const studies = {
  kiosco: {
    notes: 'OSM octagon with a raised platform, eight plain supports and a flat roof symbol. Colors and heights are estimates. No ornamental details.',
    draw(k, ring) {
      assert.equal(ring.length, 8)
      pavilion(k, ring, 1.42, 5.45)
    }
  },
  renacimiento: {
    open: true,
    notes: 'Open ring inside the mapped pitch. The pitch does not establish the exterior diameter. Wall height and width are illustrative. No seats, canopy or entry detail.',
    draw(k, ring) {
      const inner = scaled(ring, .75)
      ring.forEach((p, i) => {
        const j = (i + 1) % ring.length
        k.prism(cream, [p, ring[j], inner[j], inner[i]], 0, 5.8)
      })
    }
  },
  mercado: {
    notes: 'The mapped hall is a plain quadrilateral. An approximate eight-metre roof is informed by Open Buildings 2.5D Temporal V1. No tenant, entrance or facade detail.',
    draw(k, ring) {
      k.prism(pale, ring, 0, 7.65)
      k.prism(red, ring, 7.65, .35)
    }
  },
  jardin: {
    open: true,
    notes: 'Public garden. A generic eight-sided pavilion symbol marks the center. This is an estimate within the mapped park. Kiosk position, diameter and heights are not surveyed.',
    draw(k, ring) {
      assert.ok(ring.every(([x,z]) => Math.hypot(x,z) > 12))
      const corners = Array.from({length: 8}, (_, i) =>
        [4.2*Math.sin(i*Math.PI/4), 4.2*Math.cos(i*Math.PI/4)])
      pavilion(k, corners, .87, 4.24)
    }
  },
  parian: {
    notes: 'Plain mass of the mapped commercial block. Two color bands suggest floors. Its height is estimated. No shops, balconies or arcade design are reproduced.',
    draw(k, ring) {
      k.prism(rose, ring, 0, 4.4)
      k.prism(cream, ring, 4.4, 4.6)
    }
  }
}

export function study(area, features, stop) {
  const ring = outline(area, features, stop)
  const item = studies[stop.id]
  if (item) return {notes: item.notes, open: !!item.open, build: k => item.draw(k, ring)}
  assert.ok(['hospitalito','dolores','san-francisco','san-jose','los-arcos'].includes(stop.id),
    'Check the date, source and rights of each new landmark before conversion')
  return null
}
