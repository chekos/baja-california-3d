import test from 'node:test'
import assert from 'node:assert/strict'
import { makeMap, registry } from '../pipeline/compile.mjs'
const area = { id: 'fixture', center: [-117, 32], stops: [{ model: 'entry', osm: 'w1', replace: ['w2'] }] }

test('replace only mapped outlines covered by authored geometry', () => {
  const { stats, map } = makeMap(area, { buildings: [
    ['w1', {}, []], ['w2', {}, []], ['w3', { building: 'yes' }, [0, 0, 1, 1]]
  ], roads: [], ground: [] }, { low: 0, steps: [0, 3] })
  assert.equal(stats.heights.unknown, 1)
  assert.equal(stats.footprints, 1)
  assert.equal(map.buildings[0][1], null)
  assert.equal(stats.measuredBaseHeights, 0)
})
test('modeled context never overrides a floor count, known height or landmark',()=>{
  const {map,stats}=makeMap(area,{
    buildings:[['w1',{},[]],['w4',{height:'5'},[]],['w5',{'building:levels':'2'},[]],['m6',{},[]],['m7',{},[]]],
    heightEstimates:{w1:32,w4:12,w5:8,m6:9},roads:[],ground:[]
  },{low:1,steps:[0,3]})
  assert.deepEqual(map.buildings.map(row=>row.slice(0,3)),[
    ['w4',50,'tag'],['w5',64,'levels'],['m6',90,'ml'],['m7',null,'unknown']])
  assert.equal(stats.measuredBaseHeights,0)
})

test('draft does not invent a public viewer address', () => {
  assert.equal(registry(area, {}).live_url, null)
  assert.throws(() => registry(area, {}, 'https://example.org/?lugar=fixture'))
  assert.throws(() => registry(area, {}, 'https://localhost/'))
})
