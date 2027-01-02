import test from 'node:test'
import assert from 'node:assert/strict'
import { planFor,towerArms } from '../models/control-frame.mjs'

test('Estadio galleries use the stadium origin, independent of the pitch offset',()=>{
  const ring=planFor('tijuana','estadio-caliente')
  const extent=(id,i)=>[Math.min(...ring(id).map(p=>p[i])),Math.max(...ring(id).map(p=>p[i]))].map(Math.round)
  assert.deepEqual(extent('w1067732003',0),[-93,-88])
  assert.deepEqual(extent('w1067732004',0),[-93,-87])
  assert.deepEqual(extent('w685700132',0),[64,100])
  assert.deepEqual(extent('w685700132',1),[-70,108])
  assert.throws(()=>ring('w972113425'),/cited/)
  assert.throws(()=>planFor('ensenada','asta')('n122124940'),/Polygon/)
})

test('The four tower arms meet the distinct midpoints of their mapped ends',()=>{
  const ring=planFor('tijuana','torre-agua-caliente')('w972113425')
  const {turn,supports}=towerArms(ring)
  assert.ok(turn*180/Math.PI>48&&turn*180/Math.PI<57)
  assert.equal(supports.length,4)
  for(const {start,length,turn,width,tip} of supports){
    assert.ok(Math.abs(Math.hypot(...start)-5.28)<1e-9)
    assert.ok(length>6&&length<9&&width>1.8&&width<2.6)
    assert.ok(Math.abs(start[0]+length*Math.cos(turn)-tip[0])<1e-9)
    assert.ok(Math.abs(start[1]-length*Math.sin(turn)-tip[1])<1e-9)
    assert.ok(ring.filter(([x,z])=>Math.abs(Math.hypot(tip[0]-x,tip[1]-z)-width/2)<1e-8).length===2)
  }
  assert.throws(()=>towerArms(ring.slice(1)))
})
