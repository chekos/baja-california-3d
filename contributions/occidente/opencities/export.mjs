// Offline conversion study. Never makes a claim, runs a network builder, or
// modifies the OpenCities checkout. Use only on the clean pin below.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {validateBytes} from 'gltf-validator'
import {assemble} from '../../../pipeline/geometry.mjs'
import {digest, json, root, save, sortedAreas, source, validate} from '../../../pipeline/data.mjs'
import {exportPlace} from '../../../pipeline/opencities.mjs'
import {study} from './shapes.mjs'

const atlas = 'f56ba076ec3048fcef114be0bc7c26afe74f7652'
const plain = '48a08fdb2163c1d599925a0aa475cb62030cbe6e'
const pin = 'fa94462cc238abb7ad1868af67e8ec33afb7f6b9'
const repo = 'https://github.com/chekos/baja-california-3d/blob/'
const shapePath = 'contributions/occidente/opencities/shapes.mjs'
const out = join(root, 'work/exports/opencities')
const git = (cwd,...args) => execFileSync('git',args,{cwd,maxBuffer:50000000})
const unchanged = (revision,file) => assert.equal(digest(readFileSync(join(root,file))),
  digest(git(root,'show',revision+':'+file)), 'Check credit revision for '+file)

function credits(area, manifest) {
  const [ms, {dataset: google}, temporal] = manifest.extraLayers
  assert.equal(ms.license,'CDLA-Permissive-2.0')
  for (const item of [google, temporal, manifest.osm]) assert.equal(item.license,'ODbL-1.0')
  const temporalProject = 'https://sites.research.google/gr/open-buildings/temporal/'
  const layers = [
    {name:google.name, url:google.source, license:google.license, used:'Additional building footprints via HDX'},
    {name:temporal.source, url:temporalProject, license:temporal.license,
      used:'Evidence for footprint filtering. Contains modified Copernicus Sentinel data (2023).'}
  ]
  return {layers, notices:[
    '', '## Source dates and licenses', '',
    'Locality '+area.locality+', '+area.state+'. Census of 2020, checked '+area.checked+'.',
    area.populationSource, 'OSM extract SHA-256 '+manifest.osm.sha256, manifest.osm.url,
    'Terrain was clipped, resampled and rounded for illustration. INEGI does not endorse this map.',
    'The combined database is available under ODbL 1.0. https://opendatacommons.org/licenses/odbl/1-0/',
    'The map uses OpenStreetMap outlines first, followed by Microsoft detections, then qualifying Google Research Open Buildings v3 gaps.',
    'Google Research Open Buildings v3, ODbL 1.0, repacked by HDX on Source Cooperative. The repack date is '+google.asOf+'.',
    google.source, google.repack,
    'A score of at least 0.70 was required. Below 0.843, we also required support from the June 2023 raster estimate.',
    'Google Research Open Buildings 2.5D Temporal V1, ODbL 1.0. Contains modified Copernicus Sentinel data (2023).',
    temporalProject,
    'OpenCities estimates ordinary building heights. Machine detections remain anonymous and are never assigned OSM IDs.',
    'The filtered inputs and their source digests are recorded here.',
    repo+atlas+'/sources/'+area.id+'/manifest.json',
    repo+atlas+'/NOTICES.md',
    '', '## Geometry', '',
    'The model authors grant MIT terms for their original geometry. Data licenses remain separate.',
    'References informed the studies. No photographic pixels, textures, interiors or source meshes are embedded.',
    repo+atlas+'/models/'+area.id+'.mjs',repo+plain+'/'+shapePath,'',
    readFileSync(join(root,'LICENSE'),'utf8').trimEnd()
  ]}
}

function audit(folder, result, area, checked) {
  const read = file => json(join(folder,file))
  const notices = readFileSync(join(folder,'SOURCES.md'),'utf8')
  for (const file of ['LICENSE','licenses/CDLA-Permissive-2.0.txt']) {
    const terms = readFileSync(join(root,file),'utf8').replace(/[ \t]+$/gm,'').trimEnd()
    assert.ok(notices.includes(terms),file+' terms missing')
  }
  assert.ok(notices.includes('Contains modified Copernicus Sentinel data (2023)'))
  assert.ok(!/https?:\/\/(?:localhost|127\.0\.0\.1)|\/workspace\/|\/Users\//i.test(notices))
  const advisory = checked.match(/Lacks ([a-z ,]+)\. To add them:/)
  result.layersPending = advisory?.[1].split(', ') ?? []
  const p = read('place.json'), scene = read('scene.json'), facts = read('facts.json')
  assert.equal(p.region,area.state)
  assert.equal(p.populationSource,area.populationSource)
  assert.equal(p.landmarks.length,5)
  assert.equal(scene.models.length,5)
  assert.ok(scene.inland && scene.land.length && scene.roads.length)
  assert.ok(result.graphicsBytes < result.graphicsLimit && result.openingBytes < 10000000)
  assert.ok(result.files.every(file=>file.startsWith('places/mx/'+area.id+'/')))
  const landmarks = {}
  for (const stop of area.stops) {
    const shape = read('models/'+stop.id+'.json')
    assert.ok(scene.models.some(m=>m.id === stop.osm && m.name === stop.id),stop.id)
    assert.equal(facts[stop.osm].name,stop.name)
    assert.equal(shape.source,stop.geometrySource)
    assert.equal(shape.license,'MIT')
    assert.ok(!facts[stop.osm].height,'Do not publish an estimate as a fact')
    for (const key of [stop.osm,...(stop.replace??[])])
      assert.ok(!scene.buildings.some(b=>b[0]===key),'Duplicate volume for '+key)
    const files = ['', '-small'].map(suffix=>readFileSync(join(folder,'near',stop.id+suffix+'.bin')).length)
    assert.ok(files[0]>0 && files[1]>0 && files[0]<=1200000 && files[1]<=600000)
    landmarks[stop.id] = {osm:stop.osm,nearBytes:files[0],phoneBytes:files[1]}
  }
  const names = Object.entries(facts).filter(([,t])=>t.name)
  assert.ok(names.every(([id,t])=>area.stops.some(s=>s.osm===id && s.name===t.name)),
    'Review additional named features and exclude private household data')
  Object.assign(result,{landmarks, locality:area.locality, sceneBuildings:scene.buildings.length,
    anonymous:scene.buildings.filter(row=>!row[0]).length, namedFacts:names.length, files:result.files.length})
}

async function convert(checkout, id) {
  const original = sortedAreas().find(a=>a.id===id)
  unchanged(atlas,'places/'+id+'.json')
  unchanged(atlas,'models/'+id+'.mjs')
  unchanged(atlas,'sources/'+id+'/manifest.json')
  const input = source(original)
  validate(original,input.features)
  const maker = (await import('../../../models/'+id+'.mjs')).default
  const area = structuredClone(original)
  // The source identifiers have not been independently verified as *locality*
  // rather than municipality identifiers. Keep the OSM settlement node.
  delete area.wikidata
  area.stops = area.stops.filter(stop=>stop.osm.startsWith('w'))
  assert.equal(area.stops.length,5)
  area.lesson = id === 'teocaltiche'
    ? 'The octagon is an open pavilion. One mapped level is not a surveyed roof height. The Hospitalito outline encloses the compound. Keep its courtyard distinct from the chapel. The mapped pitch gives a limit for the ring, not a surveyed arena diameter.'
    : 'San Francisco occupies the nave and two annex outlines. Replace all three together. The garden marks a public space, not the precise position of the kiosk. Los Arcos interprets a central span only. Keep the passages below its arches open.'
  const models = join(out,'models',id)
  const geometrySource = repo+atlas+'/models/'+id+'.mjs'
  for (const stop of area.stops) {
    assert.ok(!stop.replaceML?.length)
    const variant = study(area,input.features,stop)
    if (variant) Object.assign(stop,{notes:variant.notes,open:variant.open})
    if (stop.id==='kiosco')
      stop.notes += ' OSM gives one level. The base builder estimates 4 m. The open pavilion symbol reaches about 6 m. Neither value is a measured height.'
    if (stop.id==='los-arcos') stop.open = true
    stop.geometrySource = variant ? repo+plain+'/'+shapePath : geometrySource
    const build = variant?.build ?? maker[stop.id]
    for (const lod of [0,1]) {
      const {bytes} = assemble(build,lod===1)
      assert.equal((await validateBytes(bytes)).issues.numErrors,0,stop.id)
      save(join(models,stop.id,'lod'+lod+'.glb'),bytes)
    }
  }
  return exportPlace(area,input,models,{
    checkout, pin, geometrySource, credit:'Atlas en relieve 3D',
    qualifies:area.name+' had '+area.population+' residents in the 2020 census. The map covers part of the locality.',
    attribution:credits(area,input.manifest), inspect:(folder,result,checked)=>audit(folder,result,area,checked)
  })
}

assert.ok(process.argv[2], 'Supply the pinned OpenCities checkout path')
const checkout = resolve(process.argv[2])
const clean = () => {
  assert.equal(git(checkout,'rev-parse','HEAD').toString().trim(),pin)
  assert.equal(git(checkout,'status','--porcelain').length,0,'Use a clean OpenCities checkout')
}
clean()
unchanged(plain,shapePath)
for (const file of ['cantera','facade','tools','roof']) unchanged(atlas,'models/'+file+'.mjs')
unchanged(atlas,'pipeline/geometry.mjs')
const results = {}
for (const id of ['teocaltiche','nochistlan']) results[id] = await convert(checkout,id)
clean()
const receipt = {atlas, plain, node:process.version,
  status:'Offline conversion only. No upstream claim, ready run, site tour or PR.', results}
save(join(out,'validation.json'),receipt)
if (process.argv.includes('--verify')) assert.deepEqual(receipt,json(join(import.meta.dirname,'validation.json')))
