/** Build a city-only patch in an isolated scratch tree using OpenCities' original builder. */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { terrain, rad, pierStrokeM } from '../app/map.mjs'
import { digest, project, relief, root, save, sortedAreas, source, validate, versions } from './data.mjs'

const git = (cwd, args) => execFileSync('git', args, { cwd, maxBuffer: 50000000 })
const flip = ([lon, lat]) => [lat, lon]
const compact = x => JSON.stringify(x) + '\n'

// The place branch is the first accepted checkpoint of this atlas. A revised
// model must link to a commit that contains its actual geometry and inputs.
export function modelSource(area) {
  const release = versions.modelSources?.[area.id]
  if (release) {
    assert.match(release.revision,/^[0-9a-f]{40}$/)
    assert.ok(release.sha256['models/'+area.id+'.mjs'])
    for (const [path,sha] of Object.entries(release.sha256)) {
      assert.equal(digest(readFileSync(join(root,path))),sha,'Review source revision for '+path)
    }
  }
  return 'https://github.com/chekos/baja-california-3d/blob/' + (release?.revision??area.branch) + '/models/' + area.id + '.mjs'
}

// The model schema permits 600 characters. Keep every longer account in SOURCES.md.
export function modelNotes(notes) {
  if (notes.length <= 600) return notes
  const tail = ' Geometry and height are approximate. See SOURCES.md for the source dates, limitations and full method.'
  const stop = notes.lastIndexOf('. ', 599 - tail.length)
  assert.ok(stop > 0, 'Write a short first sentence for the model notes')
  return notes.slice(0, stop + 1) + tail
}

// buildScene returns only coastal land rings. As in the upstream CLI, hilly
// inland maps need a finite ground mask for flat roads, parks and water.
export function terrainMask(scene,half,coastal) {
  if(!scene.hills||scene.land.length)return
  assert.ok(!coastal,'A coastal area must retain its shoreline')
  const edge=2*half
  scene.inland=true
  scene.land=[[-edge,-edge, edge,-edge, edge,edge, -edge,edge]]
}

// The open map engine expects decimetre deltas relative to visual zero.
// Water and model foundations use the independent viewer's display grid.
export function modelGround(hills,area,sea) {
  const { field }=terrain({hills,sea},area)
  const low=sea?.length?0:hills.low
  let level=Math.round(low*10)
  const steps=Array.from(field,y=>{
    const next=Math.round(y*10),d=next-level
    level=next
    return d
  })
  return {...hills,low,steps}
}

// Generated tree symbols must stay off the modeled foundations. Keep every
// mapped OSM position, including the trees of the CECUT and Altamira plazas.
export function keepTrees(raw,points,area) {
  const { to }=project(area.center)
  const known=new Set(points.map(([,x,y])=>x+'/'+y))
  const checks=area.stops.filter(s=>s.pad).map(stop=>{
    const [east,north]=to(stop.at)
    const [dx,dz,w,d,angle]=stop.pad,c=Math.cos(rad(angle)),s=Math.sin(rad(angle))
    return (x,y)=>{
      const a=x/2-east-dx,b=north-y/2-dz
      return Math.abs(c*a-s*b)<w&&Math.abs(s*a+c*b)<d
    }
  })
  const out=Buffer.alloc(raw.length)
  let i=0
  assert.equal(raw.length%6,0)
  for(let j=0;j<raw.length;j+=6) {
    const x=raw.readInt16LE(j),y=raw.readInt16LE(j+2)
    if(!known.has(x+'/'+y)&&checks.some(on=>on(x,y))) continue
    raw.copy(out,i,j,j+6)
    i+=6
  }
  return out.subarray(0,i)
}

// Only the OSM ways go through the normal way importer. Non-OSM footprints
// enter through buildScene's anonymous house list. The engine supplies its
// own display estimates for missing heights. None of them become OSM IDs.
export function extraOutlines(features,from,google=false) {
  const result=[]
  for (const [key,t,pts] of features.buildings) {
    if (!t.ml || !(key.startsWith('m') || (google && key.startsWith('g')))) continue
    const ring=[]
    for(let i=0;i<pts.length-2;i+=2)ring.push(from([pts[i]/2,pts[i+1]/2]))
    if(ring.length>=3)result.push({ring})
  }
  return result
}

// The native painter accepts closed areas only. Keep real outlines intact.
// Each open segment becomes a map stroke at the same width as the atlas.
// Coordinates are half metres, so the half width in grid units is the width in metres.
export const linePier = ([,t,p])=>t.man_made==='pier'&&(p[0]!==p.at(-2)||p[1]!==p.at(-1))
export function pierStrokes(rows,reach) {
  const strokes=[]
  const point=v=>Math.max(-2*reach,Math.min(2*reach,Math.round(v)))
  for(const row of rows) {
    if(!linePier(row))continue
    const p=row[2]
    for(let i=2;i<p.length;i+=2) {
      const x=p[i-2],y=p[i-1],u=p[i],v=p[i+1],len=Math.hypot(u-x,v-y)
      if(!len)continue
      const a=pierStrokeM*(v-y)/len,b=pierStrokeM*(x-u)/len
      const q=[x+a,y+b,u+a,v+b,u-a,v-b,x-a,y-b].map(point)
      const area=(q[2]-q[0])*(q[5]-q[1])-(q[3]-q[1])*(q[4]-q[0])
      if(area>0)strokes.push(q)
    }
  }
  return strokes
}

export async function exportPlace(area, input, models, options = {}) {
  const oc = options.checkout ?? join(root, 'work/oc')
  const engine = join(oc, 'packages/opencities/src')
  const pin = options.pin ?? versions.upstream.oc.revision
  const attribution = options.attribution
  if (area.researchTiles) {
    assert.ok(attribution?.layers?.length && attribution?.notices?.length,
      'Use contributions/occidente/opencities/export.mjs for the extra layer credits and landmark review')
  }
  assert.equal(area.kind, 'city', 'A region needs explicit upstream review before a city or park classification')
  assert.equal(git(oc, ['rev-parse', 'HEAD']).toString().trim(), pin)
  const { features, hills, manifest } = input
  const geometrySource = options.geometrySource ?? modelSource(area)
  const { buildScene } = await import(join(engine, 'builder/scene.mjs'))
  const { roadFactsFrom } = await import(join(engine, 'builder/road-facts.mjs'))
  const { addLandmark } = await import(join(engine, 'builder/landmark.mjs'))
  const { ROADS } = await import(join(engine, 'builder/roads.mjs'))
  const { from } = project(area.center)
  function way([key, tags, points]) {
    const geometry = []
    for (let i = 0; i < points.length; i += 2) {
      const [lon, lat] = from([points[i] / 2, points[i+1] / 2])
      geometry.push({ lat, lon })
    }
    const { municipal, ...t } = tags
    // Municipal floor multiples are estimates. Let the upstream builder classify those from levels.
    if (municipal && Number(tags.height) === Number(tags['building:levels']) * 3.5) delete t.height
    return { type: 'way', id: Number(key.slice(1)), tags: t, geometry }
  }
  const roads = features.roads.filter(([,t]) => Object.hasOwn(ROADS, t.highway)).map(way)
  const mapped = (features.trees ?? []).map(([id, x, y, palm]) => {
    const [lon, lat] = from([x / 2, y / 2])
    return { type: 'node', id, lat, lon, tags: { natural: 'tree', ...(palm && { leaf_type: 'palm' }) } }
  })
  const map = {
    buildings: features.buildings.filter(([id]) => id.startsWith('w')).map(way),
    parts: [], ground: [...mapped, ...roads, ...features.ground.filter(row=>!area.coast||!linePier(row)).map(way), ...(area.coast ? features.coast.map(way) : [])],
    beyond: !area.coast
  }
  const more = extraOutlines(features,from,!!area.researchTiles)
  const id = 'mx/' + area.id
  const center = flip(area.center), reach = area.reach
  const { scene, half, trees:rawTrees, facts, counts } = buildScene({ center, reach, kind: 'city', map, hills:modelGround(hills,area,features.sea),
    more, most: Math.min(44200, Math.max(26000, map.buildings.length+more.length)), looked: area.stops.map(s => flip(s.at)) })
  terrainMask(scene,half,area.coast)
  const pierLines=area.coast?features.ground.filter(linePier):[]
  const strokes=pierStrokes(pierLines,reach)
  scene.piers.push(...strokes)
  const trees=keepTrees(rawTrees,features.trees??[],area)
  counts.trees=trees.length/6
  const out = join(root, 'work/exports/opencities')
  mkdirSync(out, { recursive: true })
  const staging = mkdtempSync(join(out, area.id + '-'))
  const path = 'places/' + id
  const folder = join(staging, path)
  const levels = relief(hills)
  const first = area.stops[0]
  const place = {
    id, name: area.name, region: area.state ?? 'Baja California', country: 'Mexico', kind: 'city', center, reach,
    population: area.population, populationSource: area.populationSource ?? 'https://www.openstreetmap.org/node/' + area.node,
    qualifies: options.qualifies ?? area.name + ' has ' + area.population + ' residents according to the 2020 population tag.',
    osm: 'node/' + area.node, wikidata: area.wikidata, style: 'city', maintainers: ['chekos'],
    photos: null, counts, relief: Math.round(levels.p98 - levels.p02), built: area.checked, added: area.checked,
    view: area.view ?? { at: flip(first.at), facing: (first.camera[0] + 180) % 360, distance: first.camera[1], rise: .37, lookUp: 12 },
    landmarks: area.stops.map(s => ({ id: s.osm, name: s.name, ...(s.also && { also: s.also }) })),
    sources: [
      { name: 'OpenStreetMap contributors', license: 'ODbL-1.0', url: 'https://www.openstreetmap.org/copyright', used: 'Streets, buildings, land and water' },
      { name: 'Mapzen Terrain Tiles via AWS', license: 'Various open licenses', url: versions.terrain.source, used: 'Resampled Skadi terrain' },
      { name: 'INEGI, Relieve continental, 2016', license: 'Libre uso de la información', url: 'https://www.inegi.org.mx/inegi/terminos.html', used: 'Terrain via Mapzen' }
    ]
  }
  if(more.length) place.sources.push({
    name: 'Microsoft Global ML Building Footprints', license: 'CDLA-Permissive-2.0',
    url: versions.microsoft.source, used: 'Supplemental building outlines. License in SOURCES.md.'
  })
  if (attribution) place.sources.push(...attribution.layers)
  for (const stop of area.stops) facts[stop.osm] = { ...facts[stop.osm], name: stop.name }
  save(join(folder, 'place.json'), place)
  save(join(folder, 'scene.json'), JSON.stringify(scene))
  save(join(folder, 'facts.json'), compact(facts))
  save(join(folder, 'trees.bin'), trees)
  const streets = roadFactsFrom(roads, scene, { id, center })
  streets.read = manifest.osm.asOf.slice(0, 10)
  save(join(folder, 'road-facts.json'), compact(streets))
  const sources = ['# ' + area.name, '', 'Map: OpenCities, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.',
    'Extract by OpenStreetMap France, ' + manifest.osm.asOf + '. The study area covers part of the urban locality.',
    'Model dimensions are visual estimates unless the reference documents a height. Recorded OSM heights may also be estimates.',
    'Terrain adapted from Mapzen Terrain Tiles via AWS. Fuente: INEGI, Relieve continental, 2016.',
    'USGS 3DEP, GMTED2010 and SRTM, NOAA ETOPO1. Terrain was resampled independently of INEGI.',
    'The display grid levels the foundations of authored models and blends into the original samples over two cells.',
    ...(area.coast?['The shoreline sets the display water surface to zero. Negative coastal land samples are shown at zero. No depths or tides are modeled.']:[]),
    ...(pierLines.length?['OpenStreetMap supplies '+pierLines.length+' pier centerlines. Drawn as '+pierStrokeM+' m map strokes. Their widths are symbolic. Closed pier outlines retain their mapped widths.']:[]),
    'OSM tree points remain. Generated tree symbols are excluded from the modeled foundations.',
    ...(attribution?.notices ?? []), '', '## Landmark references', '']
  for (const s of area.stops) {
    sources.push('### ' + s.name, '', ...(attribution && s.credit ? [s.credit, ''] : []), ...(s.notes ? [s.notes, ''] : []), ...s.sources.map(u => '- ' + u + ' (checked ' + area.checked + ')'), '')
    if (!s.model) continue
    await addLandmark(folder, join(models, s.id, 'lod1.glb'), {
      id: s.id, building: s.osm, name: s.name, by: 'chekos', at: flip(s.at),
      replaces: s.replace ?? [], ...(s.open && {open:true}), plain: join(models, s.id, 'lod0.glb'),
      source: s.geometrySource ?? geometrySource,
      notes: modelNotes(s.notes), credit: options.credit ?? 'Baja California 3D', license: 'MIT'
    }, console.log)
  }
  if(more.length) sources.push('## Supplemental building outlines', '',
    'Microsoft Global ML Building Footprints. Only open data was used.',
    'These detections exclude overlaps with mapped buildings and street centerlines.',
    'Heights for these footprints are estimated by the engine. The upstream source does not provide verified heights.',
    versions.microsoft.source,'',
    ...manifest.extraLayers[0].releaseFiles.map(x=>'- '+x.url+' (SHA-256 '+x.sha256+')'), '',
    readFileSync(join(root,'licenses/CDLA-Permissive-2.0.txt'),'utf8'))
  save(join(folder, 'SOURCES.md'), attribution
    ? sources.join('\n').replace(/[ \t]+$/gm,'').trimEnd() + '\n'
    : sources.join('\n'))
  save(join(folder, 'LESSONS.md'), '# ' + area.name + '\n\n' + area.lesson + '\n')
  // No tracked file in the upstream checkout is edited. Only the generated city can enter the patch.
  git(staging, ['init', '-q'])
  git(staging, ['add', '--', path])
  git(staging, ['diff', '--cached', '--check'])
  const patch = git(staging, ['diff', '--cached', '--binary', '--full-index', '--no-color', '--', path])
  const patchFile = join(out, area.id + '.patch')
  save(patchFile, patch)
  git(oc, ['apply', '--check', '--cached', '--whitespace=error-all', patchFile])
  const checked = execFileSync('npm', ['run', '-s', 'check', '--', folder], { cwd: oc, encoding: 'utf8' })
  const { weightOfPlace, MOST } = await import(join(engine, 'weight.mjs'))
  const { downloadOf, downloadOfPlace } = await import(join(engine, 'check.mjs'))
  const graphicsBytes = weightOfPlace(folder)
  const openingBytes = downloadOfPlace ? downloadOfPlace(folder) : ['place.json', 'scene.json', 'facts.json', 'trees.bin']
    .reduce((sum, file) => sum + downloadOf(file, readFileSync(join(folder, file))), 0)
  const result = { pin, path, counts, ground: { inland:!!scene.inland, masks:scene.land.length, roads:scene.roads.length, green:scene.green.length, water:scene.water.length, ...(area.coast&&{pierLines:pierLines.length,pierSegments:strokes.length,pierPolygons:scene.piers.length-strokes.length}) }, graphicsBytes, graphicsLimit: MOST, openingBytes, patchBytes: patch.length, sha256: digest(patch),
    files: git(staging, ['ls-files']).toString().trim().split('\n'), check: 'passed', apply: 'passed' }
  console.log(checked.slice(0, 900))
  console.log('Patch ready for local review', patchFile, result.sha256)
  options.inspect?.(folder, result, checked)
  return result
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const area = sortedAreas().find(a => a.id === process.argv[2])
  assert.ok(area, 'Supply an atlas id')
  const input = source(area)
  validate(area, input.features)
  const result = await exportPlace(area, input, join(root, 'dist/data', area.id))
  if (process.argv.includes('--receipt')) save(join(root, 'review', area.id, 'opencities.json'), result)
}
