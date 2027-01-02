import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { root, json, digest, sortedAreas, versions } from '../pipeline/data.mjs'

const places = sortedAreas()
const folder = join(root,'review','collection')
const hash = path=>digest(readFileSync(path))
const read = key=>json(join(folder,key+'.json'))
const checkpoints = read('checkpoints').checkpoints
const applied = read('patches')

test('City branches and candidate diffs were checked separately and together',()=>{
  assert.equal(hash(join(folder,'checkpoints.json')),applied.checkpointsSha256)
  assert.equal(applied.base, versions.upstream.oc.revision)
  assert.notEqual(applied.base, applied.secondTree)
  assert.equal(checkpoints[0].id,'pipeline')
  assert.equal(checkpoints.length,6)
  assert.equal(applied.stagedPaths,Object.values(applied.cities).reduce((sum,c)=>sum+c.files,0))
  for(const entry of checkpoints.slice(1)) {
    const area=places.find(a=>a.id===entry.id)
    assert.equal(entry.branch,area.branch)
    assert.match(entry.commit,/^[0-9a-f]{40}$/)
    if(area.kind!=='city') {
      assert.equal(entry.patchCommit,undefined)
      assert.equal(applied.cities[area.id],undefined)
      continue
    }
    assert.equal(entry.patchBranch,'atlas/oc-'+area.id)
    assert.match(entry.patchCommit,/^[0-9a-f]{40}$/)
    const asset=applied.cities[area.id]
    const oc=json(join(root,'review',area.id,'opencities.json'))
    assert.equal(asset.source,entry.patchCommit)
    assert.equal(asset.sha256,oc.sha256)
    assert.equal(asset.bytes,oc.patchBytes)
    assert.equal(asset.files,oc.files.length)
    assert.deepEqual([asset.regenerated,asset.baseApply,asset.place,asset.neighbors],[true,true,'passed','passed'])
  }
})

test('Native time trials record every sample and threshold crossing',()=>{
  const r=read('native-trials')
  assert.equal(r.pin,applied.base)
  const ids=Object.keys(applied.cities)
  assert.deepEqual(r.order,[...ids,...ids,...ids])
  for(const id of ids) {
    const result=r.cities[id]
    assert.equal(result.patchSha256,applied.cities[id].sha256)
    assert.equal(result.trials.length,3)
    assert.deepEqual(r.limits,json(join(root,'review',id,'speed.json')).limits)
    for(const [key,limit] of Object.entries(r.limits)) {
      const raw=result.trials.map(v=>v[key])
      assert.ok(raw.every(Number.isFinite))
      assert.equal(result.medians[key],raw.toSorted((a,b)=>a-b)[1])
      assert.equal(result.exceedances[key],raw.filter(v=>v>limit).length)
    }
  }
})

test('One portable file covers all tours, transitions, selected accessibility checks and the regional profile',()=>{
  const r=read('browser'), layout=read('layouts'), profile=read('profile')
  assert.equal(hash(join(folder,'layouts.json')),r.layoutsSha256)
  assert.equal(hash(join(folder,'profile.json')),r.regionalSha256)
  assert.equal(r.sha256,layout.sha256)
  assert.equal(r.sha256,profile.offlineSHA256)
  assert.equal(profile.mapSHA256,hash(join(root,'sources/norte/norte.svg')))
  assert.deepEqual(layout.switches,[...places.slice(1),places[0]].map(a=>a.id))
  assert.deepEqual(Object.keys(r.reports),places.map(a=>a.id))
  for(const key of ['desktop','phone']) {
    assert.equal(profile[key].sha256,hash(join(folder,profile[key].screenshot)))
    assert.equal(profile[key].axe21AA,'passed')
    assert.equal(profile[key].route,places.at(-1).id)
    assert.equal(profile[key].samples.length,5)
    assert.equal(profile[key].samples[1].row,profile[key].samples[0].row-1)
  }
  let markers=0
  for(const a of places) {
    const data=r.reports[a.id]
    assert.equal(data.offline.sha256,r.sha256)
    assert.equal(data.offline.phoneAnimatedStops,a.stops.length)
    assert.equal(data.offline.networking,'disabled')
    assert.equal(data.noWebGL,'passed forced 2D')
    assert.equal(hash(join(root,'review',a.id,'assets.json')),data.resourceSha256['data/'+a.id+'/receipt.json'])
    for(const profile of [data.phone,data.desktop]) {
      assert.deepEqual(profile.stops.map(s=>s.stop),a.stops.map(s=>s.id))
      assert.equal(profile.axe21AA.length,3)
      assert.deepEqual(profile.runtimeErrors,[])
      assert.ok(profile.stops.every(s=>s.geometryBytes<250e6&&s.heapBytes<150e6))
    }
    assert.equal(layout.screens[a.id].length,4)
    for(const screen of layout.screens[a.id]) {
      assert.deepEqual([...screen.tour.fail,...screen.map.fail],[])
      assert.equal(screen.markers,a.stops.length)
      markers+=screen.markers
    }
  }
  assert.equal(markers,r.markerTaps)
})

test('Phone guide matches the reviewed app and every stop has a target and an image',()=>{
  const g=read('guide'), r=read('browser')
  assert.equal(g.offlineSha256,r.sha256)
  assert.equal(g.networking,'disabled')
  assert.equal(g.catalogSha256,r.reports[places[0].id].resourceSha256['catalog.json'])
  assert.equal(hash(join(folder,'guia-visual.pdf')),g.pdf.sha256)
  assert.equal(readFileSync(join(folder,'guia-visual.pdf')).length,g.pdf.bytes)
  assert.deepEqual(Object.keys(g.frames['norte.jpg'].targets),places.map(a=>a.id))
  let stops=0, closeViews=0
  for (const a of places) {
    const map=g.frames[a.id+'-map.jpg']
    assert.equal(map.mode,'mapa')
    assert.deepEqual(Object.keys(map.targets),a.stops.map(s=>s.id))
    for (const s of a.stops) {
      const name=a.id+'-'+s.id
      const shot=g.frames[name+'.jpg']
      assert.equal(shot.stop,s.id)
      assert.equal(shot.mode,'tour')
      stops++
      if(s.ground) {
        const close=g.frames[name+'-ground.jpg']
        assert.equal(close.mode,'calle')
        assert.equal(close.stop,s.id)
        closeViews++
      }
    }
  }
  for (const {size:[w,h],targets,sha256} of Object.values(g.frames)) {
    assert.match(sha256,/^[0-9a-f]{64}$/)
    for (const [x,y] of Object.values(targets||{})) {
      assert.ok(x>0 && x<w && y>0 && y<h)
    }
  }
  assert.equal(Object.keys(g.frames).length,1+places.length+stops+closeViews)
  assert.equal(g.pdf.pages,2+places.length+stops)
  assert.equal(g.pdf.stops,stops)
  assert.equal(g.pdf.closeViews,closeViews)
  assert.equal(g.pdf.mapLinks,places.length+stops)
  assert.ok(g.pdf.internalLinks>=g.pdf.mapLinks*2)
  assert.ok(g.pdf.distinctURLs>=stops*3)
})

test('GIS receipt ties every feature count and raster to the assessed map snapshots',()=>{
  const data=read('exchange'), gis=read('gis')
  assert.equal(hash(join(folder,'exchange.json')),gis.exchangeSha256)
  assert.equal(data.catalogSha256,read('guide').catalogSha256)
  assert.equal(data.crs,'OGC:CRS84')
  assert.deepEqual(data.axes,['longitude','latitude'])
  const heights={tag:0,levels:0,municipal:0,ml:0,unknown:0}
  let n=0, cells=0
  for(const [name,info] of Object.entries(data.layers)) {
    assert.equal(info.count,gis.layers[name])
    assert.equal(info.count,Object.values(info.byArea).reduce((a,b)=>a+b,0))
    assert.equal(info.count,Object.values(info.geometry).reduce((a,b)=>a+b,0))
    n+=info.count
  }
  for(const a of places) {
    const path=join(root,'review',a.id,'assets.json')
    assert.equal(data.receipts[a.id],hash(path))
    const {stats}=json(path)
    for(const [k,v] of Object.entries(stats.heights)) heights[k]+=v
    for(const [name,k] of Object.entries({huellas:'footprints',arboles:'mappedTrees',paradas:'models',vialidades:'roads'})) {
      assert.equal(data.layers[name].byArea[a.id]??0,stats[k])
    }
    const grid=gis.terrain[a.id]
    assert.equal(grid.samples,grid.size[0]*grid.size[1])
    assert.deepEqual([grid.min_m,grid.max_m],[stats.relief.min,stats.relief.max])
    cells+=grid.samples
  }
  assert.equal(n,gis.features)
  assert.equal(cells,gis.rasterCells)
  assert.deepEqual(heights,gis.heightMethods)
  assert.equal(data.repairs.count,Object.values(data.repairs.byArea).reduce((a,b)=>a+b,0))
  assert.ok(data.repairs.withNonArea<=data.repairs.count)
})

test('GIS stop points are ordered and carry the exact published heights, evidence links and relative GLB paths',()=>{
  const file=join(folder,'paradas.geojson')
  assert.equal(hash(file),read('exchange').layers.paradas.sha256)
  const layer=json(file)
  assert.equal(layer.type,'FeatureCollection')
  assert.equal(layer.license,'https://opendatacommons.org/licenses/odbl/1-0/')
  let index=0
  for(const area of places) {
    for(const [offset,s] of area.stops.entries()) {
      const point=layer.features[index++], p=point.properties
      assert.equal(point.id,area.id+'/'+s.id)
      assert.equal(p.uid,point.id)
      assert.equal(p.name,s.name)
      assert.equal(p.area_kind,area.kind)
      assert.equal(p.stop_order,offset+1)
      assert.equal(p.published_m,s.measuredHeight??null)
      assert.equal(p.height_source,s.heightSource??null)
      assert.equal(p.reference,s.sources[0])
      assert.equal(p.osm_id,s.osm)
      assert.deepEqual(point.geometry,{type:'Point',coordinates:s.at})
      for(const level of ['lod0','lod1'])assert.equal(p[level],'data/'+point.id+'/'+level+'.glb')
    }
  }
  assert.equal(index,layer.features.length)
})

test('Supplementary OpenCities checks preserve sparse failures separately from local grid results',()=>{
  const f=read('fixtures')
  assert.equal(f.revision,applied.secondTree)
  for(const [key,p] of Object.entries(applied.cities)) {
    assert.equal(f.patches[key],p.sha256)
    assert.ok(f.scenes.includes('mx/'+key))
  }
  assert.ok(f.catalogEntries>f.scenes.length)
  assert.equal(f.scenes.length,new Set(f.scenes).size)
  for(const [group,item] of Object.entries(f.checks)) {
    if(group==='typecheck') {
      assert.equal(item.code,0)
      continue
    }
    const c=item.counts
    assert.equal(c.pass+c.fail+c.cancelled+c.skipped+c.todo,c.tests)
    assert.equal(item.failures.length,c.fail)
    assert.equal(item.code,c.fail?1:0)
  }
  assert.equal(f.checks.localGrid.counts.fail,0)
  for (const [path,hash] of Object.entries(f.imagePathsInGitOnly)) {
    assert.match(path,/^site\/public\/(?:share\/[a-zA-Z-]+\.jpg|brand\/(?:logo\.png|mail-banner\.jpg))$/)
    assert.match(hash,/^[a-f0-9]{40}$/)
  }
})

test('The denser, throttled offline simulation verified the 2D fallback after losing WebGL',()=>{
  const session=read('resilience')
  assert.equal(session.sha256,read('browser').sha256)
  assert.equal(session.networking,'disabled')
  assert.equal(session.cpuSlowdown,4)
  assert.equal(session.deviceScale,2)
  for(const a of places) {
    const report=session.areas[a.id]
    assert.deepEqual(report.stops,a.stops.map(s=>s.id))
    assert.deepEqual(report.errors,[])
    assert.equal(report.startup.renderer,'WebGL2')
    assert.ok(report.startup.deviceScale===2 && report.startup.firstSubmissionMs>0)
    assert.ok(report.startup.baseReadyMs>=report.startup.firstSubmissionMs)
    assert.ok(report.startup.backingCanvas[0]>session.viewport.width)
    assert.ok(report.focusReturned && report.reducedMotion)
    assert.match(report.contextLoss,/classified in 2D/)
    assert.ok(report.sourceLinks>=a.stops.reduce((sum,s)=>sum+s.sources.length,0))
  }
})
