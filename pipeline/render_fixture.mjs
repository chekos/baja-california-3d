// Recreate the exact five-area pixel comparison before adding extension stops.
// The production atlas and its newer catalog in dist/ stay untouched.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {digest,json,root,save,sortedAreas,source,validate,zip,record} from './data.mjs'
import {makeMap} from './compile.mjs'

const dir=join(root,'work/collection/fixture')
const catalog=sortedAreas().map(area=>{
  const {features,hills,manifest}=source(area)
  validate(area,features)
  const {stats,map}=makeMap(area,features,hills)
  const bytes=zip(map)
  const ref=json(join(root,'review',area.id,'assets.json'))
  assert.equal(digest(bytes),ref.map.sha256,area.id)
  assert.deepEqual(stats,ref.stats)
  save(join(dir,'data',area.id,'map.bin'),bytes)
  return {...area,stats,bbox:manifest.bbox,revision:ref.map.sha256.slice(0,12),
    dataBytes:ref.webBaseBytes,date:manifest.osm.asOf.slice(0,10)}
})
const file=join(dir,'catalog.json')
save(file,catalog)
assert.equal(record(file).sha256,json(join(root,'review/collection/guide.json')).catalogSha256)
