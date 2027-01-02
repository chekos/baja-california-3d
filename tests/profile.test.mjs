import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import { section } from '../app/region.mjs'
import { json, root } from '../pipeline/data.mjs'

const fixture = {size:[6,2], bbox:[-1,20,1,22], noData:-32768}

test('Profile interpolates the latitude at the row center and breaks at water',()=>{
  const data=[-4,0,-32768,300,401,-32768,...Array(6).fill(-32768)]
  const sample=section(fixture,data,0)
  assert.deepEqual([sample.count,sample.min,sample.max,sample.lat],[4,-4,401,'21.500'])
  assert.equal(sample.line.match(/M/g).length,2)
  assert.equal(sample.fill.match(/Z/g).length,2)
  assert.doesNotMatch(sample.line,/NaN|Infinity|32768/)
  assert.deepEqual(section(fixture,data,1),{count:0,min:null,max:null,lat:'20.500',line:'',fill:''})
  assert.throws(()=>section(fixture,data,-1))
  assert.throws(()=>section(fixture,data,1.5))
  assert.throws(()=>section(fixture,data,2))
  assert.throws(()=>section(fixture,[],0))
})

test('All north-to-south rows agree with the source receipt',()=>{
  const folder=join(root,'sources/norte')
  const meta=json(join(folder,'manifest.json'))
  const data=gunzipSync(readFileSync(join(folder,'norte.bin')))
  const z=Array.from({length:data.length/2},(_,i)=>data.readInt16LE(2*i))
  const rows=Array.from({length:meta.size[1]},(_,i)=>section(meta,z,i))
  assert.equal(rows.reduce((n,r)=>n+r.count,0),meta.samples)
  assert.equal(Math.min(...rows.filter(r=>r.count).map(r=>r.min)),meta.min)
  assert.equal(Math.max(...rows.filter(r=>r.count).map(r=>r.max)),meta.max)
  assert.ok(rows.slice(1).every((r,i)=>Number(r.lat)<Number(rows[i].lat)))
  for (const site of meta.labels) {
    const s=rows[Math.floor(site.point[1])]
    assert.ok(s.count>0)
    assert.ok(Math.abs(Number(s.lat)-site.center[1]) < .002)
  }
})
