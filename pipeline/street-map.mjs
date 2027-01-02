import assert from 'node:assert/strict'
import {join} from 'node:path'

// The OSM topology pass in streets.py establishes connectivity from real node IDs.
// Recheck each segment against the portable snapshot without fetching the state PBF.
export function addTour(area, features, manifest, folder, {json,record,project}) {
  const file=join(folder,'streets.json'), tour=json(file)
  assert.equal(tour.kind,'streets')
  assert.equal(tour.area,area.id)
  assert.equal(tour.source,manifest.osm.sha256)
  assert.equal(tour.map,manifest.artifacts.find(f=>f.file==='osm.json.gz').sha256)
  assert.equal(tour.outlines,manifest.artifacts.find(f=>f.file==='ml.json.gz').sha256)
  assert.equal(tour.heights,record(join(folder,'heights.json.gz')).sha256)
  assert.equal(tour.license,'ODbL-1.0')
  assert.deepEqual(tour.stops.map(v=>v.id),area.stops.map(s=>s.id))
  const {to}=project(area.center)
  const onEdge=([x,y],a,b,c,d)=>Math.hypot(x-a,y-b)+Math.hypot(x-c,y-d)-Math.hypot(c-a,d-b)<.002
  let length=0, section=-1
  const starts=[0]
  for(let i=1;i<tour.path.length;i++) {
    if(tour.sections[section+1]?.start===i-1)section++
    const part=tour.sections[section], p=tour.path[i-1], q=tour.path[i]
    if(part.start===i-1)assert.equal(part.metres,Math.round(length))
    const roads=features.roads.filter(([id])=>id===part.way)
    assert.ok(roads.some(([,tags,xy])=>{
      assert.equal(tags.name??'',part.name)
      for(let j=2;j<xy.length;j+=2) {
        const segment=xy.slice(j-2,j+2).map(v=>v/2)
        if(onEdge(p,...segment)&&onEdge(q,...segment))return true
      }
      return false
    }),area.id+' street leg '+i+' is not covered by '+part.way)
    const dist=Math.hypot(q[0]-p[0],q[1]-p[1])
    assert.ok(dist>0 && q.every(x=>Math.abs(x)<area.reach))
    length+=dist
    starts.push(Math.round(length))
  }
  if(tour.loop)assert.deepEqual(tour.path[0],tour.path.at(-1))
  assert.equal(tour.metres,Math.round(length))
  assert.equal(section+1,tour.sections.length)
  for(const [i,marker] of tour.stops.entries()) {
    assert.equal(marker.metres,starts[marker.vertex])
    assert.ok(!i || marker.metres>tour.stops[i-1].metres)
    const stop=area.stops[i], [x,y]=to(stop.at), [b,d,h]=stop.ground
    const [east,north]=tour.path[marker.vertex]
    assert.ok(Math.hypot(east-x-d*Math.sin(b*Math.PI/180),north-y-d*Math.cos(b*Math.PI/180))<.01,stop.id+' eye off route')
    assert.equal(h,1.7)
  }
  features.walk=tour
  const modeled=new Set(area.stops.flatMap(s=>[s.osm,...s.replace??[]]))
  features.shapes=[...features.buildings,...features.ground].filter(([id])=>modeled.has(id))
  manifest.extraLayers.push({name:'Virtual street tour from shared OSM nodes',license:tour.license,
    source:'© OpenStreetMap contributors',record:record(file),metres:tour.metres,stops:tour.stops.length,
    note:'OSM street axes, omitting crossings of the displayed building layer. No inference of walkability, directions, accessibility or present-day access.'})
}
