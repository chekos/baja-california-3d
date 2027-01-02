import {addTour} from './street-map.mjs'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'

export const root = resolve(import.meta.dirname, '..')
export const json = file => JSON.parse(readFileSync(file, 'utf8'))
export const digest = bytes => createHash('sha256').update(bytes).digest('hex')
export const versions = json(join(root, 'pipeline/versions.json'))
export const sortedAreas = () => readdirSync(join(root, 'places')).filter(x => x.endsWith('.json'))
  .map(x => json(join(root, 'places', x))).sort((a, b) => a.order - b.order)
export function save(file, data) {
  mkdirSync(resolve(file, '..'), { recursive: true })
  writeFileSync(file, Buffer.isBuffer(data) || typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n')
}
export function record(file) {
  const bytes = readFileSync(file)
  return { file: basename(file), bytes: bytes.length, sha256: digest(bytes) }
}
export const zip = data => gzipSync(JSON.stringify(data), { level: 9 })

export function project([lon, lat]) {
  const xScale = 111320 * Math.cos(lat * Math.PI / 180)
  return {
    to: ([x, y]) => [(x - lon) * xScale, (y - lat) * 111320],
    from: ([x, y]) => [lon + x / xScale, lat + y / 111320]
  }
}

// The terrain producer in capture.py uses Python round(), which breaks ties to even.
export function terrainHalf(reach) {
  const raw = reach * 1.05, lower = Math.floor(raw)
  return raw - lower === .5 && lower % 2 === 0 ? lower : Math.round(raw)
}

export function source(area, folder = join(root, 'sources', area.id)) {
  const manifest = json(join(folder, 'manifest.json'))
  assert.equal(manifest.version, 1)
  for (const key of ['center', 'reach', 'id']) assert.deepEqual(manifest[key], area[key], key)
  assert.deepEqual(manifest.osm, area.extract ? versions.stateExtracts[area.extract] : versions.osm)
  for (const t of manifest.terrain) assert.equal(versions.terrain.sha256[t.tile], t.sha256)
  const read = name => {
    const file = join(folder, name + '.json.gz')
    assert.deepEqual(record(file), manifest.artifacts.find(x => x.file === basename(file)))
    return JSON.parse(gunzipSync(readFileSync(file)))
  }
  const features = read('osm'), hills = read('terrain')
  assert.equal(hills.across ** 2, hills.steps.length)
  assert.equal(hills.half, terrainHalf(area.reach))
  assert.ok(hills.steps.every(Number.isInteger) && Number.isFinite(hills.low))
  assert.ok(features.buildings?.length && features.roads?.length, 'Empty capture')
  assert.equal(features.buildings.length,manifest.features.buildings)
  if (area.footprintTiles) {
    const layer = manifest.extraLayers[0]
    assert.equal(layer.license,versions.microsoft.license)
    assert.equal(layer.url,versions.microsoft.source)
    assert.deepEqual(layer.releaseFiles,area.footprintTiles.map(quadkey=>({quadkey,...versions.microsoft.mexico[quadkey]})))
    const ml = read('ml')
    const research = ml.filter(([key])=>key.startsWith('g'))
    const primary = ml.filter(([key])=>!key.startsWith('g'))
    if(area.researchTiles) {
      const extra = manifest.extraLayers[1]
      assert.ok(area.temporal && research.length)
      assert.deepEqual(extra.dataset,versions.openPolygons)
      assert.deepEqual(area.researchTiles,[extra.dataset.cell])
      assert.equal(research.length,extra.count)
      assert.equal(research.filter(([,t])=>t.needsRaster).length,extra.needsRaster)
      assert.ok(research.every(([id,t])=>id.startsWith('g'+extra.dataset.cell) && t.ml && !t.height))
    } else assert.equal(research.length,0)
    assert.equal(primary.length,layer.count)
    assert.ok(primary.every(([id,t])=>id.startsWith("m") && t.ml && area.footprintTiles.includes(id.slice(1,10))))
    assert.equal(ml.filter(([,t])=>t.height).length,layer.positiveHeights)
    features.buildings = features.buildings.concat(ml)
  }
  if (area.temporal) {
    const layer=json(join(folder,'heights.json'))
    const inputs=json(join(folder,'height-ranges.json'))
    assert.deepEqual(inputs.dataset,versions.temporalSources[area.collection] ?? versions.openBuildings)
    assert.deepEqual(record(join(folder,'height-ranges.json')),layer.samples)
    assert.deepEqual(record(join(folder,'heights.json.gz')),layer.data)
    assert.deepEqual(layer.sources,manifest.artifacts.filter(a=>a.file==='osm.json.gz'||a.file==='ml.json.gz'))
    assert.equal(layer.license,versions.openBuildings.license)
    const heights=JSON.parse(gunzipSync(readFileSync(join(folder,'heights.json.gz'))))
    const ids=new Set(features.buildings.map(b=>b[0]))
    assert.equal(Object.keys(heights).length,layer.counts.estimated)
    for(const [id,h] of Object.entries(heights)) {
      assert.ok(ids.has(id) && Number.isInteger(h) && h>=2 && h<=100)
    }
    // A lower-confidence outline needs a separate 2023 raster observation.
    // This is a consistency filter, not a claim of human verification.
    if (area.researchTiles) features.buildings=features.buildings.filter(
      ([id,t])=>!t.needsRaster || Object.hasOwn(heights,id))
    features.heightEstimates=heights
    manifest.extraLayers=[...(manifest.extraLayers??[]),layer]
  }
  if (area.massCheck) {
    const file=join(folder,'mass-check.json'), receipt=record(file), check=json(file)
    assert.equal(area.massCheck,receipt.sha256)
    assert.equal(check.ranges,record(join(folder,'height-ranges.json')).sha256)
    assert.equal(check.license,versions.openBuildings.license)
    assert.equal(check.source,versions.openBuildings.name)
    assert.equal(check.date,versions.openBuildings.date)
    assert.deepEqual(check.sites.map(s=>s.id),area.stops.map(s=>s.id))
    for(const [i,s] of check.sites.entries()) {
      const stop=area.stops[i]
      assert.deepEqual(s.anchor,stop.at)
      assert.equal(s.turn,stop.pad[4])
      assert.deepEqual(Object.fromEntries(s.windows.map(w=>[w.window,w.bounds])),stop.profileWindows)
      assert.ok(s.windows.every(w=>w.cells>=2&&w.p10MedianP90.length===3))
    }
    manifest.extraLayers.push({name:'Landmark context estimates',source:check.source,
      attribution:check.attribution,license:check.license,note:check.note,date:check.date,receipt})
  }
  if (area.context) {
    const context=json(join(folder,'context.json'))
    assert.equal(context.osm.sha256,manifest.osm.sha256)
    assert.equal(context.locator.path,area.context.path)
    assert.equal(record(join(root,area.context.path)).sha256,context.locator.sha256)
    assert.deepEqual(record(join(folder,'trees.json.gz')),context.trees)
    features.trees=JSON.parse(gunzipSync(readFileSync(join(folder,'trees.json.gz'))))
    assert.equal(context.count,features.trees.length)
    manifest.context=context
  }
  if (area.planning) {
    assert.equal(area.kind, 'region')
    const file=join(folder,'sector.geojson'), receipt=record(file)
    assert.equal(receipt.sha256,area.planning.sha256)
    const [core,...localities]=json(file).features
    const p=core.properties
    assert.equal(core.geometry.type,'Polygon')
    assert.equal(core.geometry.coordinates.length,1)
    assert.equal(p.source,area.planning.source)
    const {to}=project(area.center)
    const half=lonlat=>to(lonlat).map(m=>Math.round(2*m))
    const outline=core.geometry.coordinates[0].flatMap(half)
    assert.equal(outline.length,2*p.tableRows)
    assert.deepEqual(outline.slice(0,2),outline.slice(-2))
    assert.ok(outline.every(d=>Math.abs(d)<2*area.reach),'Study window cuts the sector')
    const settlements=localities.map(({properties:{name,node,within2018},geometry})=>{
      assert.equal(geometry.type,'Point')
      const [x,y]=half(geometry.coordinates)
      const inView=Math.max(Math.abs(x),Math.abs(y))<2*area.reach
      assert.ok(inView||!within2018)
      return {name,node,x:x/2,z:-y/2,inView,within2018}
    })
    features.sector={year:p.year,outline,settlements:settlements.filter(s=>s.inView)}
    manifest.extraLayers=[...(manifest.extraLayers??[]),{
      name:p.name,year:p.year,source:area.planning.source,conditions:area.planning.notes,
      notes:p.scope,localities:'© OpenStreetMap contributors, ODbL 1.0',receipt,
      provenance:record(join(folder,'scope.json')),publishedHa:p.publishedHa,simplifiedHa:p.simplifiedHa
    }]
  }
  if(area.streetTour) addTour(area,features,manifest,folder,{json,record,project})
  return { features, hills, manifest }
}

export function validate(area, features) {
  assert.match(area.id, /^[a-z][a-z0-9-]*$/)
  assert.ok(Number.isInteger(area.order) && area.order > 0)
  assert.ok(['city', 'region'].includes(area.kind) || (area.kind==='district' && area.parent==='tijuana' && area.id==='tijuana-playas'))
  const box = { jalisco: [-105.72,18.9,-101.46,22.76], zacatecas: [-104.4,21.04,-100.71,25.15] }[area.extract]
  if (area.extract) {
    assert.ok(box && area.center[0]>box[0] && area.center[0]<box[2] && area.center[1]>box[1] && area.center[1]<box[3], 'Outside state study range')
    assert.equal(area.state, {jalisco:'Jalisco',zacatecas:'Zacatecas'}[area.extract])
  } else assert.ok(area.center[0] < -110 && area.center[0] > -119 && area.center[1] >= 28 && area.center[1] < 33)
  assert.ok(area.reach >= 1000 && area.reach <= 15000)
  const { to } = project(area.center)
  const known = new Set([...features.buildings, ...features.ground, ...(features.points??[])].map(row => row[0]))
  if(area.kind==='district') for(const [id] of features.roads) known.add(id)
  const expected = area.extract || (area.extension && area.id==='mexicali') ? 6 : area.extension && area.id==='tijuana' ? 9 : 5
  assert.equal(area.stops.length, expected)
  assert.equal(new Set(area.stops.map(s => s.id)).size, expected)
  for (const stop of area.stops) {
    assert.match(stop.id, /^[a-z0-9-]+$/)
    assert.ok(known.has(stop.osm), 'Missing geometry for ' + stop.osm)
    if (stop.osm.startsWith('n')) {
      const [,,xy] = features.points.find(([key])=>key===stop.osm)
      assert.deepEqual(to(stop.at).map(v=>Math.round(v*2)),xy,'Point landmark anchor mismatch')
    }
    assert.ok(to(stop.at).every(x => Math.abs(x) < area.reach))
    assert.ok(stop.name && stop.text && stop.sources?.length)
    stop.sources.forEach(url => assert.match(url, /^https:\/\//))
    assert.ok(stop.camera?.length === 3 && stop.camera.every(Number.isFinite))
    if (stop.measuredHeight) {
      assert.ok(stop.measuredHeight > 0 && stop.heightSource && stop.sources.includes(stop.heightSource))
    }
    if (stop.model) {
      assert.ok(stop.notes && stop.credit && stop.model === stop.id)
      for (const id of stop.replaceML ?? []) {
        assert.ok(/^[mg]/.test(id)&&features.buildings.some(([key,t])=>id===key&&t.ml),'Unknown detection '+id)
      }
      for (const id of stop.replace ?? []) assert.ok(known.has(id), 'Unknown replaced feature ' + id)
    }
  }
  if (area.border) assert.ok(features.coverage?.length > 8)
  if (area.coast) assert.ok(features.sea?.length)
}

export function meters(tags) {
  const m = /^([0-9]+(?:\.[0-9]+)?)(?:\s*m)?$/.exec(String(tags.height ?? '').trim())
  return m && +m[1] > 0 && +m[1] < 500 ? +m[1] : null
}

// Classify a recorded tag independently of whether a survey ever took place.
export function height(tags) {
  const h = meters(tags), levels = Number(tags['building:levels'])
  const floors = Number.isInteger(levels) && levels > 0 && levels <= 120
  if (tags.ml && h) return [h, 'ml']
  if (h && tags.municipal && floors && Math.abs(3.5 * levels - h) < .01) return [h, 'municipal']
  if (h) return [h, 'tag']
  if (floors) return [levels * 3.2, 'levels']
  return [null, 'unknown']
}

export function relief(hills) {
  let z = Math.round(10 * hills.low)
  const values = hills.steps.map(step => (z += step) / 10).sort((a, b) => a - b)
  const pick = p => values[Math.floor(p * (values.length - 1))]
  return { min: pick(0), p02: pick(.02), median: pick(.5), p98: pick(.98), max: pick(1) }
}
