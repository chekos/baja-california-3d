/** Model-space plans from the reviewed OSM extract. All coordinates are metres east/south. */
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { json, root, versions } from '../pipeline/data.mjs'

const data = json(join(root,'sources/landmark-controls.geojson'))
assert.deepEqual(data.source,versions.osm)
const features = new Map(data.features.map(f=>[f.id,f]))

// Builder input only. The browser loads baked GLBs and never needs the regional PBF.
export function planFor(areaId,stopId) {
  const area=json(join(root,'places',areaId+'.json'))
  const stop=area.stops.find(s=>s.id===stopId)
  const ids=new Set([stop.osm,...(stop.replace??[]),...(stop.named??[])])
  const [x,y]=stop.at, east=111320*Math.cos(area.center[1]*Math.PI/180)
  return id=>{
    assert.ok(ids.has(id),'The reference must be cited at this stop')
    const g=features.get(id).geometry
    assert.equal(g.type,'Polygon')
    assert.equal(g.coordinates.length,1,'Review any inner rings before extruding')
    const ring=g.coordinates[0]
    assert.deepEqual(ring[0],ring.at(-1))
    return ring.slice(0,-1).map(([u,v])=>[(u-x)*east,(y-v)*111320])
  }
}

const midpoint=([x,y],[u,v])=>[(x+u)/2,(y+v)/2]
const span=([x,y],[u,v])=>Math.hypot(u-x,v-y)
const bearing=([x,z])=>Math.atan2(-z,x)
const quarter=Math.PI/2

/** Recover the four outer ends of the 1988 tower from its particular 16-corner ring.
 * Fit a single rotation to the roots of the supports. Let each arm reach its own tip.
 * Never generalize this interpretation to another building or a new OSM edit.
 */
export function towerArms(ring) {
  assert.equal(ring.length,16)
  const arms=[]
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%16]
    const tip=midpoint(a,b)
    if(Math.hypot(...tip)<12)continue
    const inside=midpoint(ring.at(i-1),ring[(i+2)%16])
    const width=span(a,b)
    assert.ok(width>1.8&&width<2.6&&Math.hypot(...inside)<8)
    const axis=Math.round(bearing(inside)/quarter)
    arms.push({tip,width,axis,delta:bearing(inside)-axis*quarter})
  }
  assert.equal(arms.length,4)
  assert.equal(new Set(arms.map(a=>(a.axis+4)%4)).size,4)
  const rotation=arms.reduce((v,a)=>v+a.delta,0)/4
  const supports=arms.map(({tip,width,axis})=>{
    const angle=rotation+axis*quarter
    const start=[5.28*Math.cos(angle),-5.28*Math.sin(angle)]
    const turn=bearing([tip[0]-start[0],tip[1]-start[1]])
    return {start,turn,length:span(start,tip),width,tip}
  })
  return {turn:quarter/2+rotation,supports}
}
