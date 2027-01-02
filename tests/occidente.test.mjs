import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {root,source,json,digest,record,sortedAreas,zip,versions} from '../pipeline/data.mjs'
import {makeMap} from '../pipeline/compile.mjs'
import {rad,terrain} from '../app/map.mjs'
import {walkingPath} from '../app/walk.mjs'
import {section} from '../app/region.mjs'

const areas=sortedAreas().filter(a=>a.collection==='occidente')
const coverage={
  teocaltiche:['140910001','Jalisco',2150,24580,1145,6560,781,2616,3943,1,[70,6218,272]],
  nochistlan:['320340001','Zacatecas',2350,16814,1973,6214,918,3690,2524,0,[18,4055,2141]]
}
const close=(a,b,tolerance=.001)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)

test('A separate 60 m grid and coordinate transform cover both study windows',()=>{
  assert.deepEqual(areas.map(a=>a.id),Object.keys(coverage))
  const dir=join(root,'sources/occidente')
  const meta=json(join(dir,'manifest.json'))
  assert.deepEqual(meta.size,[816,512])
  assert.deepEqual(meta.labels.map(a=>a.id),areas.map(a=>a.id))
  const [west,south,east,north]=meta.bbox
  for(const [i,a] of areas.entries()){
    const pin=meta.labels[i]
    const [x,y]=a.center
    assert.deepEqual(pin.center,a.center)
    assert.equal(pin.reach,a.reach)
    assert.deepEqual(meta.osm[a.extract],versions.stateExtracts[a.extract])
    const [x0,y0,x1,y1]=json(join(root,'sources',a.id,'manifest.json')).bbox
    assert.ok(x0>west && x1<east && y0>south && y1<north)
    close((x-west)/(east-west)*816,pin.point[0],.01)
    close((north-y)/(north-south)*512,pin.point[1],.01)
  }
  const map=readFileSync(join(dir,'occidente.svg'))
  assert.equal(digest(map),meta.assets['occidente.svg'].sha256)
  const [raster]=[...map.toString().matchAll(/<image width="816" height="512" href="data:image\/png;base64,([A-Za-z0-9+/=]+)"\/>/g)]
  assert.ok(raster)
  const ink=Buffer.from(raster[1],'base64')
  assert.equal(ink.toString('hex',0,8),'89504e470d0a1a0a')
  assert.deepEqual([ink.readUInt32BE(16),ink.readUInt32BE(20)],meta.size)
  assert.doesNotMatch(map.toString().replace(raster[0],''),/<(?:script|image|foreignObject)\b|\bhref=|\son\w+=|NaN|Infinity/i)
  const file=readFileSync(join(dir,'occidente.bin'))
  assert.equal(digest(file),meta.assets['occidente.bin'].sha256)
  const raw=gunzipSync(file)
  assert.equal(raw.length,2*meta.samples)
  const grid=Int16Array.from({length:meta.samples},(_,i)=>raw.readInt16LE(2*i))
  let min=Infinity,max=-Infinity
  for(let i=0;i<meta.size[1];i++) {
    const r=section(meta,grid,i)
    assert.equal(r.count,meta.size[0])
    min=Math.min(min,r.min)
    max=Math.max(max,r.max)
    assert.ok(!/NaN|Infinity/.test(r.line))
  }
  assert.deepEqual([min,max],[1626,2510])
})

for(const a of areas){
  const dir=join(root,'sources',a.id)
  const review=join(root,'review',a.id)
  const {features,hills,manifest}=source(a)
  const {map,stats}=makeMap(a,features,hills)
  const land=terrain(map,a)
  const walk=walkingPath(map.walk,land.height)
  const receipt=json(join(review,'assets.json'))
  test(a.id+' retains a locality key distinct from the study window and distinguishes missing heights',()=>{
    assert.deepEqual([a.locality,a.state,a.reach,a.population,stats.tourMetres,stats.footprints,
      stats.roads,stats.heights.ml,stats.heights.unknown,stats.heights.levels,
      Object.values(stats.outlines)],coverage[a.id])
    assert.match(a.locality,/^[0-9]{9}$/)
    assert.ok(a.history && new URL(a.historySource).hostname.endsWith('.gob.mx'))
    assert.deepEqual(receipt.stats,stats)
    assert.deepEqual(receipt.index,record(join(root,'places',a.id+'.json')))
    assert.deepEqual(receipt.sources,record(join(dir,'manifest.json')))
    assert.equal(digest(zip(map)),receipt.map.sha256)
    assert.equal(stats.measuredBaseHeights,0)
    assert.equal(stats.heights.tag,0)
    assert.equal(receipt.attribution.layers[2].license,'CDLA-Permissive-2.0')
    assert.equal(receipt.attribution.layers[3].dataset.license,'ODbL-1.0')
    assert.equal(receipt.attribution.layers[4].license,'ODbL-1.0')
    assert.deepEqual(receipt.attribution.layers.at(-1).record,record(join(dir,'streets.json')))
    const estimates=features.heightEstimates
    for(const [key,value,method] of map.buildings) {
      if(method==='unknown')assert.equal(value,null)
      if(method==='ml')assert.equal(value,estimates[key]*10)
    }
    for(const [id,t] of features.buildings)if(t.needsRaster)assert.ok(Object.hasOwn(estimates,id))
    assert.ok(receipt.webFirstStopBytes<700000&&receipt.webBaseBytes<450000)
  })

  test(a.id+' uses mapped street axes at every metre, both directions',()=>{
    const t=map.walk
    assert.equal(Math.round(walk.length),walk.max)
    assert.equal(t.loop,a.id==='teocaltiche')
    assert.equal(t.stops.length,6)
    let last
    for(let m=0;m<=walk.max;m++) {
      const forward=walk.position(m),back=walk.position(m,true)
      assert.deepEqual(forward.eye,back.eye)
      const [x,y,z]=forward.eye
      assert.ok(Math.max(Math.abs(x),Math.abs(z))<a.reach)
      close(y,land.height(x,z)+1.7)
      for(const {look} of [forward,back]){
        assert.ok(look.every(Number.isFinite))
        assert.ok(Math.hypot(look[0]-x,look[2]-z)>.01)
      }
      if(last)assert.ok(Math.hypot(x-last[0],z-last[2])<1.001)
      last=forward.eye
    }
    for(const [i,v] of t.stops.entries()) {
      const {stop,x,z}=land.anchors[i]
      const [bearing,distance,height]=stop.ground
      assert.ok(stop.fixedEye&&stop.streetFov>=30&&stop.streetFov<90)
      assert.equal(height,1.7)
      assert.equal(v.id,stop.id)
      const [east,north]=t.path[v.vertex]
      close(east,x+Math.sin(rad(bearing))*distance,.01)
      close(-north,z-Math.cos(rad(bearing))*distance,.01)
      const [px,,pz]=walk.position(v.metres).eye
      assert.ok(Math.hypot(px-east,pz+north)<1)
    }
  })

  test(a.id+' grounds the authored footprints and binds each detailed GLB to the control report',()=>{
    const controls=json(join(dir,'landmark-controls.geojson'))
    const check=json(join(review,'alignment.json'))
    assert.equal(check.geometrySha256,record(join(dir,'landmark-controls.geojson')).sha256)
    assert.deepEqual(controls.source,manifest.osm)
    assert.equal(check.sourceSha256,manifest.osm.sha256)
    assert.deepEqual(controls.features.map(f=>f.id),Object.keys(json(join(dir,'anchors.json')).objects).sort())
    assert.equal(check.stops.length,6)
    for(const [i,s] of land.anchors.entries()) {
      const a=receipt.assets[i], c=check.stops[i]
      assert.equal(a.id,c.id)
      assert.equal(c.primary,s.stop.osm)
      assert.equal(c.glbSha256,a.levels[1].sha256)
      assert.equal(c.heightStatus,'study only · no verified height')
      if(c.role==='building') {
        assert.ok(c.comparison.centroidSeparationM<1)
        assert.ok(c.comparison.intersectionM2/c.comparison.mappedM2>.91)
      } else assert.ok(!Object.hasOwn(c.comparison,'mappedM2'))
      assert.ok(a.levels[0].bytes<300000)
      for(const level of a.levels)assert.equal(level.errors+level.warnings,0)
      const [dx,dz,w,d,angle]=s.stop.pad,cs=Math.cos(rad(angle)),sn=Math.sin(rad(angle))
      for(let u=-4;u<=4;u++)for(let v=-4;v<=4;v++){
        const x=s.x+dx+(cs*u*w+sn*v*d)/4
        const z=s.z+dz+(cs*v*d-sn*u*w)/4
        close(land.height(x,z),s.y,.001)
      }
    }
  })
}
