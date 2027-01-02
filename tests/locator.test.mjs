import test from 'node:test'
import assert from 'node:assert/strict'
import { sortedAreas } from '../pipeline/data.mjs'
import { frame } from '../app/map.mjs'
import { locatorFrame } from '../app/locator.mjs'

function check(point,reach) {
  const {side,left,top,x,y}=locatorFrame(point,reach)
  assert.equal(side,286)
  assert.ok(Math.min(x,300-x,y,200-y)>=18-1e-9)
  // Invert the exact square drawn inside the 3:2 canvas, including a pan.
  const recover=(pixel,start)=>((pixel-start)/side*2-1)*reach
  assert.ok(Math.abs(recover(x,left)-point.x)<1e-7)
  assert.ok(Math.abs(recover(y,top)-point.z)<1e-7)
  return {x,y,left,top}
}

for(const area of sortedAreas()) test(area.id+' locator preserves all stop coordinates',()=>{
  const {to}=frame(area)
  assert.equal(area.stops.length,area.streetTour?6:5)
  for(const {at} of area.stops) {
    const [x,z]=to(at)
    const {left,top}=check({x,z},area.reach)
    if(Math.abs(z*143/area.reach)<=82)assert.equal(top,-43)
    if(Math.abs(x*143/area.reach)<=132)assert.equal(left,7)
  }
})

test('The locator keeps the center and pans at every edge without reflecting north',()=>{
  assert.deepEqual(check({x:0,z:0},100),{x:150,y:100,left:7,top:-43})
  for(const x of [-100,0,100])for(const z of [-100,0,100]) {
    const p=check({x,z},100)
    assert.equal(Math.sign(p.x-150),Math.sign(x))
    assert.equal(Math.sign(p.y-100),Math.sign(z))
  }
})
