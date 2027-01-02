// Route controls in the same east/north projection as the base OSM lines.
import assert from 'node:assert/strict'
import { project, versions } from './data.mjs'
import { control, survey } from '../models/revolucion.mjs'

export function corridor(area, features, stop) {
  assert.equal(survey.sourceSha256, versions.osm.sha256)
  const {to}=project(area.center)
  const xy=p=>to(p).map(v=>+v.toFixed(3))
  const half=p=>to(p).map(v=>Math.round(v*2))
  const axis=survey.features.filter(f=>'sequence' in f.properties).sort((a,b)=>a.properties.sequence-b.properties.sequence)
  const roads=new Map(features.roads.map(([id,t,path])=>[id,{t,path}]))
  const path=[], legs=[], cumulative=[]
  let distance=0
  for(const f of axis) {
    const segment=f.geometry.coordinates.map(xy), road=roads.get(f.id)
    assert.equal(road.t.name,'Avenida Revolución')
    assert.equal(road.t.highway,f.properties.highway)
    const from=Math.max(0,path.length-1)
    if(path.length)assert.deepEqual(segment.shift(),path.at(-1))
    for(const p of segment) {
      if(path.length) {
        const [x,y]=path.at(-1)
        assert.ok(p[1]<y)
        distance+=Math.hypot(x-p[0],y-p[1])
      }
      path.push(p)
      cumulative.push(distance)
    }
    legs.push({id:f.id,from,to:path.length-1,kind:road.t.highway})
  }
  const crossings=survey.features.filter(f=>'axisVertex'in f.properties).map(f=>{
    const {axisVertex:i,name}=f.properties
    assert.deepEqual(xy(f.geometry.coordinates),path[i])
    return {i,name,id:f.id}
  })
  assert.equal(crossings.length,8)
  assert.equal(legs.length,8)
  const foot=legs.filter(l=>l.kind==='pedestrian')
  assert.equal(foot.length,1)
  const pedestrian=Math.round(cumulative[foot[0].to]-cumulative[foot[0].from])
  const metres=Math.round(distance)
  // Orthogonal projection gives progress along the avenue, independent of
  // setback (e.g. the monument stands in the garden east of the carriageway).
  function closest([x,y]) {
    let best=Infinity, along=0
    for(let i=1;i<path.length;i++) {
      const [a,b]=path[i-1],dx=path[i][0]-a,dy=path[i][1]-b
      const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
      const d=Math.hypot(a+dx*t-x,b+dy*t-y)
      if(d<best){best=d;along=cumulative[i-1]+t*(cumulative[i]-cumulative[i-1])}
    }
    assert.ok(best<30)
    return Math.round(along)
  }
  assert.deepEqual(stop.at,control(stop.osm).geometry.coordinates)
  features.points??=[]
  features.points.push([stop.osm,control(stop.osm).properties,half(stop.at)])
  let previous=-1
  for(const view of stop.stations) {
    const feature=control(view.osm)
    view.at=feature.geometry.type==='Point'?feature.geometry.coordinates:feature.geometry.coordinates[view.vertex]
    view.metres=closest(xy(view.at))
    assert.ok(view.metres>previous&&view.metres<=metres)
    previous=view.metres
    for(const footprint of view.sides??(view.footprint?[view.footprint]:[])) {
      const row=features.buildings.find(([id])=>id===footprint)
      assert.ok(row&&stop.replace.includes(footprint))
      const ring=control(footprint).geometry.coordinates[0].flatMap(half)
      assert.deepEqual(ring,row[2])
      features.shapes.push([footprint,control(footprint).properties,ring])
    }
  }
  assert.equal(metres,925)
  assert.equal(pedestrian,358)
  features.revu={path,legs,crossings,metres,pedestrian}
}
