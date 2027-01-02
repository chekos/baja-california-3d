import { gzipSync } from 'node:zlib'
import { join, resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { validateBytes } from 'gltf-validator'
import { root, save, record, height, validate, source, relief, sortedAreas, zip } from './data.mjs'
import { extraModels, extend, extensionMetadata, playas } from './tijuana-extension.mjs'
import { markerModel, extendMexicali, markerInputs } from './mexicali-extension.mjs'
import { assemble } from './geometry.mjs'

export const repo = 'https://github.com/chekos/baja-california-3d'
const geoCredit = [
  '© OpenStreetMap contributors (ODbL 1.0), extracto de OpenStreetMap France',
  'Mapzen Terrain Tiles, INEGI Relieve continental 2016, USGS, NOAA'
]

export const registryId=area=>area.extract ? area.id : 'baja-'+area.id

export function registry(area, stats, liveURL = null) {
  if (liveURL) {
    const u = new URL(liveURL)
    assert.ok(u.protocol === 'https:' && !u.username && !u.password && u.hostname.includes('.') &&
      !/\.(test|invalid|example|local)$|^example\.|^localhost$/.test(u.hostname))
    assert.equal(u.searchParams.get('lugar'), area.id, 'A deep link to this area is required')
  }
  return {
    id: registryId(area), name: area.name, state: area.state ?? 'Baja California', kind: 'atlas',
    center: area.center, summary: area.description, stats: {
      'Edificios en la capa base': stats.footprints, 'Tramos viales': stats.roads, 'Paradas': area.stops.length
    },
    engine: 'Three.js · WebGL 2', live_url: liveURL, repo_url: repo,
    author: { name: 'chekos', handle: '@chekos', github: 'https://github.com/chekos' },
    data_sources: [...geoCredit, ...(area.dataSources ?? [])],
    license: area.footprintTiles ? 'MIT (código y modelos propios), ODbL 1.0, CDLA Permissive 2.0. Ver NOTICES.md.' :
      'MIT (código y modelos propios), ODbL 1.0 (datos derivados de OSM). Ver NOTICES.md.', status: 'beta'
  }
}

export function makeMap(area, features, hills) {
  const counts = { tag: 0, levels: 0, municipal: 0, ml: 0, unknown: 0 }
  const replaced = new Set(area.stops.filter(s => s.model).flatMap(s => [s.osm, ...(s.replace ?? []), ...(s.replaceML ?? [])]))
  const buildings = []
  for (const [id, tags, coords] of features.buildings) {
    if (replaced.has(id)) continue
    const [h, kind] = height(tags)
    const guess = features.heightEstimates?.[id]
    const [value, method] = h === null && guess ? [guess, 'ml'] : [h, kind]
    counts[method]++
    buildings.push([id, value === null ? null : Math.round(value * 10), method, tags.building, coords])
  }
  const roads = features.roads.map(([id, t, path]) => [id, t.highway, t.name ?? '', path, +(!!t.bridge && t.bridge !== 'no')])
  const ground = features.ground.filter(([id]) => !replaced.has(id))
  const stats = {
    footprints: buildings.length, roads: roads.length, mappedTrees: features.trees?.length ?? 0, heights: counts, measuredBaseHeights: 0,
    models: area.stops.filter(s => s.model).length, relief: relief(hills),
    ...(features.revu && { companionModels:area.stops.flatMap(s=>s.stations??[]).filter(v=>v.model).length })
  }
  if(features.walk?.kind==='streets') {
    stats.tourMetres=features.walk.metres
    stats.outlines=Object.fromEntries(['w','m','g'].map(k=>[k,buildings.filter(([id])=>id.startsWith(k)).length]))
  }
  if (features.sector) stats.landscape = {
    vineyards: ground.filter(([,t])=>t.landuse==='vineyard').length,
    orchards: ground.filter(([,t])=>t.landuse==='orchard').length,
    streams: ground.filter(([,t])=>t.waterway && t.intermittent==='yes').length,
    localities: features.sector.settlements.filter(s=>s.within2018).length
  }
  return { map: { version: 1, center: area.center, reach: area.reach, buildings, roads, ground, hills,
    ...(features.sector && { sector:features.sector }),
    ...(features.shapes && { shapes: features.shapes }),
    ...(features.walk && { walk: features.walk }),
    ...(features.revu && { revu: features.revu }),
    ...(features.trees && { trees: features.trees }),
    ...(features.sea && { sea: features.sea }), ...(features.coverage && { coverage: features.coverage }) }, stats }
}

async function models(area, out) {
  const selected = area.stops.filter(s => s.model).flatMap(s=>[
    s, ...(s.past?[{...s,...s.past, historical:true}]:[]),
    ...(s.stations??[]).filter(v=>v.model).map(v=>({
      ...v,id:v.model,name:v.label,credit:s.credit,sources:s.sources,companionOf:s.id,
      replace:v.sides??(v.footprint?[v.footprint]:[])
    }))
  ])
  if (!selected.length) return []
  const maker = area.kind==='district' ? null : await import(pathToFileURL(join(root, 'models', area.id + '.mjs')))
  const entries = []
  for (const s of selected) {
    const [build, sourceFile] = s.representation==='map-symbol' ? markerModel : extraModels[s.id] ?? [maker?.default[s.id], 'models/' + area.id + '.mjs']
    const panels = {}, levels = []
    for (const lod of [0, 1]) {
      const path = join(out, s.id, 'lod' + lod + '.glb')
      const result = assemble(build, lod === 1)
      const { issues } = await validateBytes(result.bytes)
      assert.equal(issues.numErrors, 0, s.id + ' ' + JSON.stringify(issues.messages.slice(0, 4)))
      if (s.measuredHeight) assert.ok(Math.abs(result.box[1][1] - s.measuredHeight) < .01)
      for (const [n, cls] of Object.entries(result.panels)) {
        assert.ok(!panels[n] || panels[n] === cls)
        panels[n] = cls
      }
      save(path, result.bytes)
      const compressed = path + '.bin'
      save(compressed, gzipSync(result.bytes, { level: 9 }))
      levels.push({ ...record(path), web: record(compressed), triangles: result.triangles, boundsM: result.box, errors: issues.numErrors, warnings: issues.numWarnings })
    }
    const meta = { version: 1, id: s.id, name: s.name, city_id: registryId(area),
      center: s.at, author: 'chekos', license: 'MIT', units: 'm', up: 'Y', base_y: 0,
      lod0: 'lod0.glb', lod1: 'lod1.glb', attributes: ['NORMAL', '_PANEL'], panels }
    if (s.measuredHeight) save(join(out, s.id, 'manifest.json'), {
      ...meta, height_m: s.measuredHeight, height_source: s.heightSource
    })
    entries.push({ ...meta, source:sourceFile, ...(s.historical && {historical:true}), ...(s.companionOf&&{companionOf:s.companionOf}),
      credit: s.credit, checked: s.checked ?? (s.companionOf||s.stations ? area.checked : (area.baseChecked??area.checked)),
      notes: s.notes, references: s.sources, osm: [s.osm, ...(s.replace ?? [])], levels,
      ...(s.replaceML && { replacedDetections:s.replaceML }),
      ...(s.representation && {representation:s.representation}),
      heightStatus: s.representation==='map-symbol' ? 'not to scale' : s.measuredHeight ? 'published' : 'study only · no verified height',
      ...(s.measuredHeight && { height_m: s.measuredHeight, height_source: s.heightSource }) })
  }
  return entries
}

export async function compile(area) {
  const { features, hills, manifest } = source(area)
  if(area.kind!=='district') validate(area,features)
  area = area.id==='mexicali' ? extendMexicali(area, features) : extend(area, features)
  if(area.extension) validate(area,features)
  const out = join(root, 'dist/data', area.id)
  const { map, stats } = makeMap(area, features, hills)
  const mapFile = join(out, 'map.bin')
  save(mapFile, zip(map))
  const assets = await models(area, out)
  const bytes = record(mapFile)
  const opening = assets.filter(a=>!a.historical)
  const initial = bytes.bytes + opening.reduce((n, asset) => n + asset.levels[0].bytes, 0)
  assert.ok(initial < 10000000)
  const transfer = bytes.bytes + opening.reduce((n, asset) => n + asset.levels[0].web.bytes, 0)
  const firstStop = transfer + (assets[0]?.levels[1].web.bytes ?? 0)
  const receipt = { version: 1, id: area.id, checked: area.checked, bbox: manifest.bbox,
    ...(manifest.context && { context:manifest.context }),
    attribution: {
      sourceCode: 'MIT · see LICENSE',
      modelGeometry: 'Original procedural studies, MIT. See each asset for reference authors and dimensions.',
      referencePolicy: 'Citations only. No photographs, logos, basemap images or textures were embedded.',
      layers: [
        { name: 'Street lines, mapped polygons, masks and anchors', source: 'OpenStreetMap contributors',
          license: 'ODbL-1.0', url: 'https://www.openstreetmap.org/copyright', extract: manifest.osm },
        { name: 'Resampled Skadi elevations', source: geoCredit[1], tiles: manifest.terrain,
          licenses: ['https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
            'https://www.inegi.org.mx/inegi/terminos.html'] },
        ...(manifest.extraLayers ?? [])
      ]
    },
    sources: record(join(root, 'sources', area.id, 'manifest.json')), credits: [...geoCredit, ...(area.dataSources ?? [])],
    ...(area.extension && {extension:area.id==='mexicali'?markerInputs():extensionMetadata(area)}),
    index: record(join(root, area.kind==='district' ? 'extensions/tijuana/playas.json' : 'places/'+area.id+'.json')), stats, map: bytes, baseAndLOD0Bytes: initial, webBaseBytes: transfer, webFirstStopBytes: firstStop, assets }
  save(join(out, 'receipt.json'), receipt)
  if (area.extension) {
    if (process.argv.includes('--extension-receipts')) save(join(root,area.assetReceipt),receipt)
  } else if (process.argv.includes('--receipts')) {
    save(join(root, 'review', area.id, 'assets.json'), receipt)
    if(!area.streetTour || process.argv.includes('--registry-drafts'))save(join(root, 'contributions/mexico-3d', registryId(area) + '.draft.json'), registry(area, stats))
  }
  console.log(area.id, stats.footprints, 'footprints,', stats.roads, 'road segments,', initial, 'bytes including LOD0')
  return { ...area, stats, bbox: manifest.bbox, revision: bytes.sha256.slice(0, 12), dataBytes: transfer,
    date: manifest.osm.asOf.slice(0, 10) }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const catalog = []
  for (const area of sortedAreas()) {
    const result = await compile(area)
    if(area.id==='tijuana') result.districts = [await compile(playas())]
    catalog.push(result)
  }
  assert.ok(catalog.length)
  save(join(root, 'dist/catalog.json'), catalog)
  save(join(root, 'dist/NOTICES.md'), readFileSync(join(root, 'NOTICES.md')))
}
