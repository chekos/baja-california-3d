// Exercise the public candidate through upstream geometry and collision functions.
// No UI driver, network access, page instrumentation or generated map changes.
import assert from 'node:assert/strict'
import {readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'

const read=p=>JSON.parse(readFileSync(p))
const checks=read(join(import.meta.dirname,'candidate-checks.json'))
const upstream=resolve('official')
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim()
const mod=path=>import(pathToFileURL(join(upstream,'packages/opencities/src/engine',path)))
const {applyEdits,flatten}=await mod('data.ts')
const {groundOf}=await mod('hills.ts')
const {solidsOf,blocksOf}=await mod('pick.ts')
const {worldOf}=await mod('explore/collide.ts')
const report={upstream:git(upstream,'rev-parse','HEAD^1'),places:{}}
function spans(shapes) {
  return shapes.map(s=>[+s.low.toFixed(3),+s.high.toFixed(3)])
}
function testGate(edited,ground) {
  const all=solidsOf(edited,ground,true)
  const world=worldOf(all,ground,[])
  const gate=all.filter(x=>x.id==='w1230836990')
  assert.equal(gate.length,4)
  const [a,b,beam,crown]=gate
  const center=s=>s.box.min.clone().lerp(s.box.max,.5)
  const mid=center(beam), A=center(a), B=center(b)
  const span=B.clone().sub(A).setY(0).normalize()
  const along=span.clone().set(-span.z,0,span.x)
  function path(offset,tall) {
    const origin=mid.clone().addScaledVector(span,offset)
    // Black-box contact samples in world coordinates with regular surrounding buildings present.
    let collisions=0
    for(let i=-30;i<=30;i++){
      const p=origin.clone().addScaledVector(along,i/6)
      p.y=ground(p.x,p.z)
      if(world.push(p,.25,tall))collisions++
    }
    return collisions
  }
  const foot=ground(mid.x,mid.z)
  const passage=[-3,0,3].map(x=>path(x,1.8))
  const controls=[path(A.clone().sub(mid).dot(span),1.8),path(B.clone().sub(mid).dot(span),1.8),path(0,7.5)]
  assert.deepEqual(passage,[0,0,0])
  assert.ok(controls.every(c=>c>0))
  assert.ok(Math.abs(beam.low-foot-6.5)<.05)
  assert.ok(Math.abs(crown.low-beam.high)<.05)
  return {paths:3,samplesPerPath:61,testHeightM:1.8,radiusM:.25,passageContacts:passage,
          controlContactsLeftRightOverheight:controls,clearanceM:+(beam.low-foot).toFixed(2)}
}
for (const [slug,record] of Object.entries(checks)){
  const name='places/mx/'+slug
  assert.equal(git(slug,'rev-parse','HEAD:'+name),record.placeTree)
  const dir=resolve(slug,name)
  const place=read(join(dir,'place.json')), scene=read(join(dir,'scene.json'))
  const buildings=Object.fromEntries(readdirSync(join(dir,'buildings')).filter(f=>f.endsWith('.json')).map(f=>{
    const d=read(join(dir,'buildings',f))
    return [d.id,d]
  }))
  const edited=applyEdits(scene,{buildings,businesses:[]},place.center)
  const ground=groundOf(edited.hills)
  const pickable=[...solidsOf(edited,ground),...blocksOf(place.landmarks,flatten(place.center))]
  const select=id=>pickable.filter(s=>s.id===id)
  const row={head:record.head,pickable:[],baseRows:scene.buildings.length,
             plainAfterOverrides:edited.buildings.length,groupedAfterOverrides:new Set(edited.parts.map(p=>p[9])).size}
  assert.equal(row.plainAfterOverrides+row.groupedAfterOverrides,place.counts.drawn)
  for(const landmark of place.landmarks){
    const solids=select(landmark.id)
    assert.ok(solids.length,slug+' '+landmark.id)
    assert.ok(solids.every(s=>s.high>s.low&&s.ring.length>2))
    for (const other of landmark.also??[]) assert.ok(select(other).length,slug+' missing '+other)
    row.pickable.push({id:landmark.id,name:landmark.name,primarySolids:solids.length,otherIDs:landmark.also??[]})
  }
  if(slug==='mexicali'){
    row.gate=testGate(edited,ground)
    const [hall,nave,tower]=select('w558315991')
    assert.ok(Math.abs(hall.high-nave.low)<.02 && Math.abs(hall.high-tower.low)<.02)
    row.cathedral={envelopeNaveTower:spans([hall,nave,tower])}
  }
  if(slug==='tijuana'){
    const podium=select('w60788236')
    const twins=['w484667407','w413771906'].map(k=>select(k)[0])
    const base=Math.max(...podium.map(s=>s.high))
    assert.ok(twins.every(t=>Math.abs(t.low-base)<.02))
    assert.ok(twins.every(t=>Math.abs(t.high-base+20-89.9)<.02))
    row.lasTorres={podium:spans(podium),twins:spans(twins),aboveGroundM:89.9}
  }
  if(slug==='playas-de-rosarito'){
    const [box]=select('w892985276'),[entrance]=select('w561630241')
    assert.ok(Math.abs(box.low-entrance.low)<.02 && Math.abs(box.high-entrance.high)<.02)
    row.hotel={pickBoundsM:spans([box]),entranceBoundsM:spans([entrance])}
  }
  console.log(slug,row.pickable.length,JSON.stringify(row.gate??row.lasTorres??row.hotel))
  report.places[slug]=row
}
writeFileSync(join(import.meta.dirname,'engine-checks.json'),JSON.stringify(report,null,2)+'\n')
