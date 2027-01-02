// Check the original Baja destinations by value, as well as the hashes of all artwork.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { pickCard } from '../deploy/public-social/worker.mjs'

const read = name => readFileSync(new URL('../'+name,import.meta.url))
const hash = value => createHash('sha256').update(value).digest('hex')
const rows = JSON.parse(read('dist/catalog.json'))
const manifest = new Map(read('social/review/previous-42.sha256').toString().trimEnd().split('\n')
   .map(line=>line.split('  ').reverse()))
const places = ['tijuana','mexicali','ensenada','playas-de-rosarito','valle-de-guadalupe']
assert.deepEqual(rows.map(x=>x.id),[...places,'teocaltiche','nochistlan'])
// Verify the historic catalog independently from the newer map symbol.
const historical=rows.slice(0,places.length)
const mx=historical[1]
const original=JSON.parse(read('places/mexicali.json'))
const asset=JSON.parse(read('review/mexicali/assets.json'))
assert.deepEqual(mx.stops.slice(0,5),original.stops)
assert.equal(mx.stops.length,6)
assert.equal(mx.stops[5].id,'cocinero-chino')
assert.equal(mx.stops[5].representation,'map-symbol')
assert.equal(mx.baseChecked,original.checked)
assert.deepEqual(mx.stats,{...asset.stats,models:6})
assert.equal(mx.dataBytes,asset.webBaseBytes+JSON.parse(read('review/mexicali/cocinero.json')).assets[5].levels[0].web.bytes)
const {extension,assetReceipt,baseChecked,neighbors,...before}=mx
historical[1]={...before,stops:original.stops,branch:original.branch,checked:baseChecked,stats:asset.stats,dataBytes:asset.webBaseBytes}
const restored = JSON.stringify(historical,null,2)+'\n'
assert.equal(hash(restored),manifest.get('catalog.json'),'Change in the five historical city records')
const root='https://atlas.bns.studio/'
const cards=JSON.parse(read('social/review/cards.json')).cards
const previous = cards.filter(c=>manifest.has(c.image))
assert.equal(previous.length,42)
const metadata = previous.map(({query,image,sha256})=>{
  const {url,title,desc,image:actual,alt}=pickCard(root+query)
  assert.equal(root+query,url)
  assert.equal(actual,root+image)
  assert.equal(sha256,manifest.get(image))
  return [query,title,desc,image,alt]
})
// SHA-256 of JSON.stringify(rows) from the original embedded public catalog
// at 3a3b5fefaec5d1a84111ee36f262c023cfc80afc, preserving the original order.
assert.equal(hash(JSON.stringify(metadata)),'ed0ac471a2c71f8ad4de4b6ffe28fa015c60e59cd4b2ed5d79e7d06c657cb5e5')
console.log(JSON.stringify({destinations:places.length,bajaCatalog:hash(restored),
  originalCards:metadata.length,routeMetadata:hash(JSON.stringify(metadata))}))
