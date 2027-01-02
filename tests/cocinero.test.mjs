import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import {validateBytes} from 'gltf-validator'
import {root,json,source,validate,digest,record,versions} from '../pipeline/data.mjs'
import {makeMap} from '../pipeline/compile.mjs'
import {assemble} from '../pipeline/geometry.mjs'
import {extendMexicali,markerInputs} from '../pipeline/mexicali-extension.mjs'
import symbol from '../models/chinesca-symbol.mjs'
import {terrain,contains,rad} from '../app/map.mjs'
import {pickCard} from '../deploy/public-social/worker.mjs'

const read=name=>json(join(root,name))
const base=read('places/mexicali.json')
const prior=read('review/mexicali/assets.json')
const receipt=read('review/mexicali/cocinero.json')
const old=source(base)
const study=extendMexicali(base,old.features)
const stop=study.stops.at(-1)
const {map,stats}=makeMap(study,old.features,old.hills)
const land=terrain(map,study)
const gate=land.anchors[0], pin=land.anchors.at(-1)
const close=(x,y,err=.0001)=>assert.ok(Math.abs(x-y)<err,[x,y].join(' / '))

test('the separate point adds a sixth stop and does not change the five native models or city coverage',()=>{
  validate(base,old.features)
  validate(study,old.features)
  assert.deepEqual(study.stops.slice(0,5),base.stops)
  assert.deepEqual(receipt.assets.slice(0,5),prior.assets)
  assert.deepEqual(receipt.map,prior.map)
  assert.deepEqual(stats,{...prior.stats,models:6})
  assert.deepEqual(makeMap(base,old.features,old.hills).map,map)
  assert.deepEqual(study.neighbors,{arco:'cocinero-chino','cocinero-chino':'arco'})
  assert.equal(stop.detailAlongside,gate.stop.id)
  const source=read('sources/mexicali/cocinero.geojson')
  assert.equal(source.properties.sha256,versions.osm.sha256)
  assert.equal(source.id,'n13648432432')
  assert.equal(source.properties.version,2)
  assert.equal(source.properties.tags.wikidata,'Q138672913')
  assert.deepEqual(source.geometry.coordinates,[-115.4897029,32.661753])
  assert.deepEqual(source.geometry.coordinates,stop.at)
  assert.deepEqual(receipt.extension,markerInputs())
  assert.ok(receipt.extension.inputs.every(({source,sha256})=>record(join(root,source)).sha256===sha256))
})

function clearance(row,x,z) {
  const points=row[3]
  let best=Infinity
  for(let i=2;i<points.length;i+=2) {
    const u=points[i-2]/2, v=-points[i-1]/2
    const dx=points[i]/2-u, dz=-points[i+1]/2-v
    const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(x-u-t*dx,z-v-t*dz))
  }
  return best
}

test('the view from the east keeps the Umbral to the left and both foundations on one plane',()=>{
  close(pin.x-gate.x,1.0123)
  close(gate.z-pin.z,17.5218)
  assert.equal(stop.representation,'map-symbol')
  assert.equal(stop.measuredHeight,undefined)
  assert.equal(stop.reportedHeightM,23)
  assert.match(stop.heightSource,/jornada/)
  assert.equal(stop.ground[2],1.68)
  assert.ok(land.anchors.every(a=>Number.isFinite(a.y)))
  close(pin.y,gate.y)
  for(const [x,z] of [[0,0],[1.33,1.33],[-1.33,-1.33],[-1.33,1.33],[1.33,-1.33]]) {
    close(land.height(pin.x+x,pin.z+z),pin.y)
    assert.ok(!map.buildings.some(b=>contains(b[4],pin.x+x,pin.z+z)))
  }
  for(const [id,width] of [['w757329770',9],['w757329771',9],['w771889420',11],['w17503306',10]]){
    const road=map.roads.find(([key])=>key===id)
    assert.ok(clearance(road,pin.x,pin.z)>width/2+Math.hypot(1.33,1.33),id)
  }
  const [bearing,distance]=stop.ground
  const dx=distance*Math.sin(rad(bearing)), dz=-distance*Math.cos(rad(bearing))
  assert.ok(dx>0)
  const x=pin.x+dx,z=pin.z+dz
  assert.ok((pin.x-x)*(gate.z-z)-(pin.z-z)*(gate.x-x)<0)
  for(const [,,,,outline] of map.buildings) {
    for(let step=0;step<=64;step++)
      assert.ok(!contains(outline,pin.x+dx*step/64,pin.z+dz*step/64))
  }
})

test('both resolution levels of the culinary symbol validate without textures or a verified-height claim',async()=>{
  const entry=receipt.assets.at(-1)
  assert.equal(entry.representation,'map-symbol')
  assert.equal(entry.heightStatus,'not to scale')
  assert.equal(entry.source,'models/chinesca-symbol.mjs')
  assert.equal(entry.height_m,undefined)
  assert.equal(entry.approximate_height_m,undefined)
  assert.match(entry.credit,/Óscar Ortega Corral/)
  assert.equal(entry.license,'MIT')
  for(const [n,level] of entry.levels.entries()){
    const {bytes,box,triangles}=assemble(symbol,Boolean(n))
    const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString())
    const {issues}=await validateBytes(bytes)
    assert.equal(issues.numWarnings+issues.numErrors,0)
    assert.equal(doc.images,undefined)
    assert.equal(doc.textures,undefined)
    assert.ok(bytes.length<(n?600000:250000))
    assert.equal(triangles,level.triangles)
    assert.equal(digest(bytes),level.sha256)
    assert.deepEqual(box,level.boundsM)
    assert.equal(box[0][1],0)
    assert.ok(box[1][1]<stop.reportedHeightM && box[1][1]>0)
    assert.ok(box[1][2]<6 && box[1][0]<2.1)
  }
})

test('freeze every earlier route and identify the new card by both models and the unchanged map',()=>{
  const index=read('social/review/cards.json')
  const initial=index.cards.filter(c=>c.key!=='mexicali--cocinero-chino')
  assert.equal(initial.length,56)
  // Baseline at d52903aa, shared with the separately reviewed seven-destination release.
  assert.equal(digest(JSON.stringify(initial)),'dece1e492520dfe65e2e9b8ab587f6337b992fdc9c6918aea9f892aceafa2a7c')
  const origin='https://atlas.bns.studio/'
  assert.equal(digest(JSON.stringify(initial.map(a=>pickCard(origin+a.query)))),
    'ec1241ce0360af501b72d69512189b9fe2d8114945e1bb0c857946495bc1e6f9')
  const c=index.cards.find(c=>c.key==='mexicali--cocinero-chino')
  assert.equal(c.query,'?lugar=mexicali&parada=cocinero-chino')
  const [marker,arch,street]=c.scene[0].sources
  assert.equal(marker.glbSha256,receipt.assets.at(-1).levels[1].sha256)
  assert.equal(arch.glbSha256,prior.assets[0].levels[1].sha256)
  assert.equal(street.sha256,prior.map.sha256)
  const info=pickCard(origin+'?vista=calle&parada=cocinero-chino&lugar=mexicali')
  assert.equal(info.url,origin+c.query)
  assert.match(info.alt,/Óscar Ortega Corral/)
  assert.match(info.alt,/Umbral/)
  assert.match(info.alt,/símbolo rojo/)
  assert.equal(info.image,origin+c.image)
  assert.equal(digest(readFileSync(join(root,'social/art/'+c.key+'.jpg'))),c.sha256)
})
