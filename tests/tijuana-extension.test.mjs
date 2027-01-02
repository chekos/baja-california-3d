import assert from 'node:assert/strict'
import test from 'node:test'
import { join } from 'node:path'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Vector3 } from 'three'
import { validateBytes } from 'gltf-validator'
import { assemble } from '../pipeline/geometry.mjs'
import { digest, json, root, record, source, validate, sortedAreas, versions } from '../pipeline/data.mjs'
import { makeMap } from '../pipeline/compile.mjs'
import { extend, extensionMetadata, playas, extraModels } from '../pipeline/tijuana-extension.mjs'
import { contains, terrain } from '../app/map.mjs'
import { flightCamera } from '../app/revu.mjs'
import { paseo, promenade } from '../app/paseo.mjs'

const place = sortedAreas().find(a=>a.id==='tijuana')
const coast = playas()
const receipt = slug=>json(join(root,'review/tijuana-extension/'+slug+'.json'))
function compile(input) {
  const {features,hills}=source(input)
  const area=extend(input,features)
  validate(area,features)
  const {map,stats}=makeMap(area,features,hills)
  return {area,map,stats,land:terrain(map,area)}
}
const centre=compile(place), district=compile(coast)
const path=paseo(district.map.walk,district.land.height)

test('the atlas adds a dated alternative, keeping the native five unchanged',()=>{
  assert.equal(place.stops.length,5)
  assert.deepEqual(centre.area.stops.slice(0,5),place.stops)
  assert.deepEqual(centre.area.stops.slice(5).map(s=>s.id),['plaza-rio','mercado-hidalgo','toreo','avenida-revolucion'])
  assert.equal(centre.area.stops.filter(s=>s.past).length,1)
  const toreo=centre.area.stops.find(s=>s.id==='toreo')
  assert.match(toreo.text,/demolido en 2007/)
  assert.equal(toreo.past.id,'toreo-historico')
  assert.match(toreo.past.name,/1957–2007/)
  assert.match(toreo.past.text,/aproximada/)
  assert.equal(toreo.past.measuredHeight,undefined)
  assert.equal(coast.parent,place.id)
  assert.equal(coast.kind,'district')
  assert.deepEqual(sortedAreas().map(a=>a.id),[
    'tijuana','mexicali','ensenada','playas-de-rosarito','valle-de-guadalupe','teocaltiche','nochistlan'])
  const [x,z]=centre.land.to(coast.stops[0].at)
  assert.ok(Math.abs(x)>place.reach+coast.reach)
  const ring=centre.land.anchors.find(a=>a.stop===toreo)
  assert.ok(Math.hypot(x-ring.x,z-ring.z)>9500)
})

test('removed OSM buildings are represented exactly once and the fountain stays open',()=>{
  const shapes=centre.map.shapes
  const ids=new Set(shapes.map(([id])=>id))
  assert.equal(ids.size,32)
  assert.equal(ids.size,shapes.length)
  assert.ok(!centre.map.buildings.some(([id])=>ids.has(id)))
  const [mall,market]=centre.area.stops.slice(5)
  const buildings=stop=>shapes.filter(([id,t])=>stop.replace.includes(id)&&t.building)
  assert.equal(buildings(mall).length,12)
  assert.equal(buildings(market).length,6)
  assert.equal(buildings(market).filter(([,t])=>+t['building:levels']===2).length,4)
  const f=shapes.find(([,t])=>t.amenity==='fountain')
  const anchor=centre.land.anchors.find(s=>s.stop===mall)
  const x=anchor.x-73.2, z=anchor.z-92
  assert.ok(contains(f[2],x,z))
  assert.ok(!buildings(mall).some(([,t,p])=>contains(p,x,z)))
  // The viewpoint stays between the mapped sides of the passage in portrait too.
  assert.equal(mall.fixedEye,true)
  const [azimuth,d]=mall.ground
  const angle=azimuth*Math.PI/180
  const eye=[anchor.x+d*Math.sin(angle),anchor.z-d*Math.cos(angle)]
  for(let step=0;step<=50;step++) {
    const u=step/50, px=eye[0]+u*(x-eye[0]), pz=eye[1]+u*(z-eye[1])
    assert.ok(!buildings(mall).some(([,t,p])=>contains(p,px,pz)),step)
  }
})

test('walking coordinates cover the two OSM paths with a single junction',()=>{
  const {map,land,stats}=district
  const line=map.walk
  assert.equal(stats.footprints,8979)
  assert.equal(stats.roads,788)
  assert.deepEqual(line.ways,['w461310898','w1072083567'])
  assert.equal(line.path.length,54)
  assert.equal(line.steps.length,9)
  assert.equal(line.steps.find(s=>s.id==='w541794481').line.length,3)
  assert.equal(path.max,1186)
  assert.ok(Math.abs(path.length-path.max)<.5)
  assert.equal(path.junction,866)
  assert.ok(path.position(0).eye[2]<path.position(path.max).eye[2])
  assert.deepEqual(path.position(-20),path.position(0))
  assert.deepEqual(path.position(2000),path.position(path.max))
  let last
  for(let m=0;m<=path.max;m++) {
    const {eye,look}=path.position(m),back=path.position(m,true)
    const [x,y,z]=eye
    assert.ok([...eye,...look,...back.look].every(Number.isFinite))
    assert.deepEqual(back.eye,eye)
    assert.ok(contains(map.coverage,x,z))
    assert.ok(!map.sea.some(r=>contains(r,x,z)))
    assert.ok(y>land.height(x,z)+1.6)
    assert.ok(Math.abs(Math.hypot(look[0]-x,look[2]-z)-15)<1e-4)
    if(last)assert.ok(Math.hypot(last[0]-x,last[2]-z)<=1.001)
    last=eye
  }
})

test('coastal furniture batches have a bounded draw cost',()=>{
  const g=promenade(path)
  assert.ok(g.children.length<=10)
  let triangles=0
  for(const m of g.children) {
    const geometry=m.geometry
    geometry.computeBoundingBox()
    assert.ok(geometry.boundingBox.min.toArray().every(Number.isFinite))
    assert.ok(geometry.boundingBox.max.toArray().every(Number.isFinite))
    triangles+=(geometry.index?.count??geometry.getAttribute('position').count)/3*(m.count??1)
  }
  assert.ok(triangles<100000,triangles)
})

for(const {area} of [centre,district])test(area.id+' evidence covers all inputs and excludes history from startup',()=>{
  const r=receipt(area.id)
  assert.deepEqual(r.extension,extensionMetadata(area))
  assert.equal(r.attribution.layers[0].license,'ODbL-1.0')
  assert.equal(r.attribution.layers[0].extract.sha256,versions.osm.sha256)
  for(const {source,file,bytes,sha256} of r.extension.inputs)assert.deepEqual(record(join(root,source)),{file,bytes,sha256})
  assert.equal(r.stats.models,area.stops.filter(s=>s.model).length)
  const first=r.assets.filter(a=>!a.historical)
  assert.equal(r.baseAndLOD0Bytes,r.map.bytes+first.reduce((n,a)=>n+a.levels[0].bytes,0))
  assert.ok(r.baseAndLOD0Bytes<(area.parent?500000:3000000))
  for(const a of r.assets) {
    assert.ok(a.levels[0].bytes<300000,a.name)
    assert.ok(a.references.length>=1)
    assert.ok(a.levels.every(l=>!l.errors&&!l.warnings))
  }
})

for(const [id,[build]] of Object.entries(extraModels)) {
  test(id+' produces two loadable glTFs with versioned panels inside both budgets',async()=>{
    const asset=receipt(id==='monumental'?'tijuana-playas':'tijuana').assets.find(a=>a.id===id)
    assert.ok(asset)
    assert.equal(asset.height_m,undefined)
    assert.equal(asset.units,'m')
    for(const lod of [0,1]) {
      const {bytes,box}=assemble(build,lod===1)
      assert.equal(digest(bytes),asset.levels[lod].sha256)
      assert.equal(bytes.length,asset.levels[lod].bytes)
      assert.ok(bytes.length<(lod?1500000:300000),id+' '+bytes.length)
      assert.ok(box.flat().every(Number.isFinite))
      assert.ok(Math.abs(box[0][1])<.001)
      const {issues}=await validateBytes(bytes,{maxIssues:10})
      assert.equal(issues.numErrors,0)
      assert.equal(issues.numWarnings,0)
      const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
      const v = new Vector3()
      scene.traverse(mesh => {
        if (!mesh.isMesh) return
        const { normal, _panel:panel, position } = mesh.geometry.attributes
        assert.equal(panel.normalized, false)
        assert.ok(panel.array instanceof Uint16Array)
        assert.equal(panel.count, position.count)
        assert.equal(normal.count, position.count)
        for (let i=0;i<normal.count;i++) {
          assert.ok(Math.abs(v.fromBufferAttribute(normal, i).length() - 1) < .0001)
          assert.equal(asset.panels[panel.getX(i)], mesh.material.name)
        }
      })
    }
  })
}

test('La Revu matches the original street layer, the four replaced footprints and eight crossings',()=>{
  const {area,map,land}=centre
  const stop=area.stops.find(s=>s.id==='avenida-revolucion')
  const {path,legs,crossings,metres,pedestrian}=map.revu
  assert.deepEqual([metres,pedestrian],[925,358])
  assert.deepEqual(legs.filter(l=>l.kind==='pedestrian').map(l=>l.id),['w361686015'])
  assert.equal(legs.length,8)
  assert.equal(crossings[0].name,'Calle Primera')
  assert.equal(crossings.at(-1).name,'Calle Miguel Hidalgo')
  for(const [i,leg] of legs.entries()) {
    const [,,name,xy]=map.roads.find(r=>r[0]===leg.id)
    assert.equal(name,'Avenida Revolución')
    assert.equal(leg.from,i?legs[i-1].to:0)
    for(const [x,n] of path.slice(leg.from,leg.to+1)){
      let nearest=Infinity
      for(let k=0;k<xy.length-2;k+=2) {
        const a=xy[k]/2,b=xy[k+1]/2,u=xy[k+2]/2-a,v=xy[k+3]/2-b
        const t=Math.max(0,Math.min(1,((x-a)*u+(n-b)*v)/(u*u+v*v)||0))
        nearest=Math.min(nearest,Math.hypot(x-a-t*u,n-b-t*v))
      }
      assert.ok(nearest<1.1,leg.id+' deviation from base road: '+nearest)
    }
  }
  assert.deepEqual(stop.stations.map(v=>v.metres),[3,301,484,619,867])
  assert.equal(stop.stations.length,5)
  assert.equal(area.stops.length,9)
  assert.equal(centre.stats.companionModels,3)
  assert.equal(centre.stats.footprints,29958)
  for(const view of stop.stations) {
    assert.ok(land.to(view.at).every(value=>Math.abs(value)<area.reach))
    if(view.footprint) {
      const [id,t,xy]=map.shapes.find(([id])=>id===view.footprint)
      assert.ok(stop.replace.includes(id))
      assert.ok(!map.buildings.some(b=>b[0]===id))
      if(view.id==='caesars') {
        assert.equal(t.height,'9.4')
        assert.ok(contains(xy,...land.to(view.at)))
      } else assert.equal(t.height,undefined)
    }
  }
})

test('La Revu follows the OSM axis in both directions at every metre, bounded by Primera and Miguel Hidalgo',()=>{
  const {map,land}=centre
  const axis=paseo(map.revu,land.height)
  assert.ok(Math.abs(axis.length-axis.max)<.5)
  const [start,end]=[map.revu.path[0],map.revu.path.at(-1)]
  for(const reverse of [false,true]) {
    let previous
    for(let m=0;m<=axis.max;m++) {
      const {eye,look}=flightCamera(axis,m,reverse)
      assert.ok([...eye,...look].every(Number.isFinite))
      const [x,y,z]=eye
      assert.equal(y,land.height(x,z)+17)
      const p=axis.sample(m*axis.length/axis.max)
      assert.equal(x,p.x)
      assert.equal(z,p.z)
      assert.ok((look[2]-z)*(reverse?-1:1)>24)
      if(previous)assert.ok(Math.hypot(previous[0]-x,previous[2]-z)<1.01)
      previous=eye
    }
    for(const [m,[x,n]] of [[-1,start],[axis.max+100,end]]) {
      const {eye}=flightCamera(axis,m,reverse)
      assert.ok(Math.hypot(eye[0]-x,eye[2]+n)<.001)
    }
  }
})
