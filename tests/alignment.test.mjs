import { evidence, originalAreas } from './history.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, json, digest, versions } from '../pipeline/data.mjs'

const dir=join(root,'review','alignment')
const report=json(join(dir,'report.json'))
const places=originalAreas()
const source=join(root,'sources','landmark-controls.geojson')
const data=json(source)
const refs=new Map(data.features.map(f=>[f.id,f]))

test('Landmark controls refer only to the OSM snapshot used to position the models',()=>{
  assert.equal(report.controlSha256,digest(readFileSync(source)))
  assert.deepEqual(report.epoch,versions.osm)
  assert.deepEqual(data.source,versions.osm)
  assert.equal(report.attribution,data.attribution)
  assert.equal(report.dataLicense,'ODbL-1.0')
  assert.equal(report.controls,72)
  assert.equal(refs.size,report.controls)
  const used=report.areas.flatMap(a=>a.stops.flatMap(s=>Object.keys(s.controls)))
  assert.deepEqual(new Set(used),new Set(refs.keys()))
  assert.deepEqual(report.areas.map(a=>a.id),places.map(a=>a.id))
  assert.equal(report.unit,'metre')
  assert.deepEqual(report.axes,['east','south'])
})

test('Verify all six plate hashes and sizes, plus accessibility and XML when materialized',()=>{
  const files=['cecut.svg',...places.map(a=>a.id+'.svg')]
  assert.deepEqual(Object.keys(report.plates),files)
  for(const file of files){
    const {data,size,sha256}=evidence(join(dir,file))
    assert.equal(sha256,report.plates[file].sha256)
    assert.equal(size,report.plates[file].bytes)
    assert.ok(size<150000)
    if(!data)continue // Full XML checks run with npm run test:archive.
    const svg=data.toString()
    assert.ok(svg.includes('© OpenStreetMap contributors · ODbL 1.0'))
    assert.ok(svg.includes('role="img"')&&svg.includes('<desc id="desc">'))
    assert.doesNotMatch(svg,/<(?:script|image|foreignObject|style)\b|\bhref=|\son\w+=|NaN|Infinity/i)
    const ids=[...svg.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
    assert.equal(new Set(ids).size,ids.length)
    for(const m of svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(m[1]))
    assert.equal(svg.match(/>N<\/text>/g)?.length,file==='cecut.svg'?1:5)
  }
})

for(const [index,a] of places.entries())test(a.id+' plan geometry matches five detailed models and their recorded anchors',()=>{
  const area=report.areas[index]
  const {assets}=json(join(root,'review',a.id,'assets.json'))
  const {objects,stops}=json(join(root,'sources',a.id,'anchors.json'))
  const svg=evidence(join(dir,a.id+'.svg')).data?.toString()
  assert.equal(area.latitude,a.center[1])
  assert.deepEqual(area.stops.map(s=>s.id),a.stops.map(s=>s.id))
  for(const [i,r] of area.stops.entries()){
    const s=a.stops[i],asset=assets.find(v=>v.id===s.id)
    const level=asset.levels.find(v=>v.file==='lod1.glb')
    assert.equal(r.glbSha256,level.sha256)
    assert.equal(r.triangles,level.triangles)
    assert.equal(r.heightStatus,asset.heightStatus)
    assert.deepEqual(r.lonLat,s.at)
    assert.deepEqual(Object.keys(r.controls),stops[s.id])
    assert.equal(r.primary,s.osm)
    if(svg)assert.ok(svg.includes('id="stop-'+s.id+'"')&&svg.includes(s.name)&&svg.includes(s.osm))
    for(const [k,v] of Object.entries(r.controls)){
      const f=refs.get(k)
      for(const [key,value] of Object.entries(objects[k]))assert.equal(f.properties[key],value)
      assert.equal(({point:'Point',building:'Polygon',site:'Polygon',water:'Polygon',line:'LineString'})[v.role],f.geometry.type)
      if(k===s.osm||['building','water'].includes(v.role))assert.ok(r.plate.visible.includes(k))
    }
    const {scaleBarM,unitsPerM,origin}=r.plate
    assert.ok(scaleBarM*unitsPerM>40&&scaleBarM*unitsPerM<=104.001)
    assert.ok(origin[0]>23&&origin[0]<557&&origin[1]>205+i*538&&origin[1]<205+(i+1)*538)
    const [full,raised,upper]=r.planAreaM2
    assert.ok(upper>0&&raised+.1>=upper&&full+.1>=raised)
    assert.ok(Math.abs(r.upperBandModelM-level.boundsM[1][1]*.65)<.002)
    const [lo,hi]=level.boundsM
    for(const [i,p] of [lo[0],lo[2],hi[0],hi[2]].entries())assert.ok(Math.abs(r.modelBoundsM[i]-p)<.02)
  }
})

test('No invented footprints, adjusted anchors or aggregate score for unlike geometry',()=>{
  const all=report.areas.flatMap(a=>a.stops)
  assert.deepEqual(all.filter(s=>s.controls[s.primary].role==='point').map(s=>s.id),['asta','ruso'])
  assert.deepEqual(all.filter(s=>s.controls[s.primary].distanceFromAnchorM>0).map(s=>s.id),['las-torres','caracol'])
  assert.equal(all.find(s=>s.id==='las-torres').controls.w60788236.distanceFromAnchorM,0)
  assert.equal(all.find(s=>s.id==='caracol').controls.w1072389353.distanceFromAnchorM,.432)
  assert.deepEqual(all.filter(s=>Object.keys(s.components).length).map(s=>s.id),['cecut'])
  const components=all[0].components
  assert.deepEqual(Object.keys(components),['Domo','Vasos de la fuente','El Cubo'])
  for(const x of Object.values(components)){
    assert.ok(x.centroidSeparationM<1)
    assert.ok(Math.abs(x.intersectionOverUnion-x.overlapM2/(x.mappedM2+x.projectedM2-x.overlapM2))<.0001)
    assert.ok(x.osm.every(k=>all[0].campusPlate.visible.includes(k)))
  }
  assert.ok(components.Domo.projectedM2<components.Domo.mappedM2)
  assert.equal(components['Vasos de la fuente'].osm.length,2)
})

test('Both detail levels use all four support endpoints and all three side roofs',()=>{
  const {levels,before,svgSha256}=json(join(dir,'ajustes.json'))
  assert.equal(before,'d381232c59105216f6b6f1d0dbf2ab1afb4fcf5d')
  assert.equal(levels.length,2)
  const {data,sha256}=evidence(join(dir,'tijuana-ajustes.svg'))
  assert.equal(sha256,svgSha256)
  if(data)assert.match(data.toString(),/© OpenStreetMap contributors · ODbL 1.0/)
  const {assets}=json(join(root,'review','tijuana','assets.json'))
  for(const [lod,{before:original,after}] of levels.entries()) {
    for(const key of ['torre-agua-caliente','estadio-caliente']) {
      assert.notEqual(original.glbSha256[key],after.glbSha256[key])
      assert.equal(after.glbSha256[key],assets.find(a=>a.id===key).levels[lod].sha256)
    }
    assert.deepEqual(Object.keys(after.endMidpointErrorM),['north','east','south','west'])
    for(const [key,error] of Object.entries(after.endMidpointErrorM)){
      assert.ok(original.endMidpointErrorM[key]>.5&&error<=.001)
    }
    assert.deepEqual(Object.keys(after.sideRoofs),['w1067732004','w1067732003','w685700132'])
    for(const [key,roof] of Object.entries(after.sideRoofs)){
      const old=original.sideRoofs[key]
      assert.ok(old.centroidSeparationM>(key==='w685700132'?2:17.5))
      assert.deepEqual(roof.osm,[key])
      assert.equal(old.mappedM2,roof.mappedM2)
      assert.ok(roof.centroidSeparationM<=.002)
      assert.ok(roof.intersectionOverUnion>.999)
    }
  }
})
