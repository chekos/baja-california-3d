import test from 'node:test'
import assert from 'node:assert/strict'
import { terrainMask } from '../pipeline/opencities.mjs'

test('drape roads over an inland heightfield even without a coastline',()=>{
  const scene={land:[],hills:{half:3360}}
  terrainMask(scene,3360,false)
  assert.equal(scene.inland,true)
  assert.deepEqual(scene.land,[[-6720,-6720,6720,-6720,6720,6720,-6720,6720]])
})

test('keep the natural shore and never fill an unresolved coastline with land',()=>{
  const shore=[[5,6,9,1,8,-5]]
  const scene={land:shore,hills:{half:120}}
  terrainMask(scene,120,true)
  assert.equal(scene.land,shore)
  assert.equal(scene.inland,undefined)
  assert.throws(()=>terrainMask({land:[],hills:{}},120,true),/shoreline/)
})
