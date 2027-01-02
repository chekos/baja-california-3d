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
const restored = JSON.stringify(rows.slice(0,places.length),null,2)+'\n'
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
