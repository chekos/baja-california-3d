// The Atlas marker is independent from the original five-stop contribution.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { json, project, record, root, versions } from './data.mjs'
import symbol from '../models/chinesca-symbol.mjs'

const control='sources/mexicali/cocinero.geojson'
const chapter='extensions/mexicali/cocinero-chino.json'
export const markerModel=[symbol,'models/chinesca-symbol.mjs']
export function markerInputs() {
  const inputs=[control,chapter,markerModel[1],'pipeline/mexicali-extension.mjs',
    'pipeline/cocinero.py','sources/mexicali/cocinero.md']
  return {inputs:inputs.map(source=>({...record(join(root,source)),source})),
    controlsDate:versions.osm.asOf, representation:'map-symbol'}
}
export function extendMexicali(area,features) {
  assert.equal(area.id,'mexicali')
  assert.equal(area.stops.length,5)
  const point=json(join(root,control)), stop=json(join(root,chapter))
  assert.equal(point.properties.sha256,versions.osm.sha256)
  assert.equal(point.properties.asOf,versions.osm.asOf)
  assert.equal(point.properties.tags.historic,'monument')
  assert.equal(point.id,stop.osm)
  assert.equal(point.geometry.type,'Point')
  assert.deepEqual(point.geometry.coordinates,stop.at)
  assert.equal(stop.id,'cocinero-chino')
  assert.equal(stop.sourceLabels.length,stop.sources.length)
  assert.equal(stop.detailAlongside,area.stops[0].id)
  assert.equal(stop.representation,'map-symbol')
  assert.ok(stop.reportedHeightM>0 && stop.sources.includes(stop.heightSource))
  assert.ok(!stop.measuredHeight && !point.properties.hasHeight && !point.properties.hasDirection)
  const xy=project(area.center).to(stop.at).map(n=>Math.round(n*2))
  const pts=features.points??[]
  assert.ok(!pts.some(([id])=>id===point.id))
  features.points=[...pts,[point.id,point.properties.tags,xy]]
  return {...area,stops:[...area.stops,stop],baseChecked:area.checked,checked:stop.checked,
    branch:'atlas/mexicali-cocinero-public-20270102',extension:true,assetReceipt:'review/mexicali/cocinero.json',
    neighbors:{arco:stop.id,[stop.id]:'arco'}}
}
