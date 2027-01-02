// The five-place trials, screenshots and source reports describe the 2026
// release. New places have their own receipts. Never assign old runs to them.
import {readFileSync,existsSync} from 'node:fs'
import {relative,join} from 'node:path'
import assert from 'node:assert/strict'
import {root,sortedAreas,json,digest} from '../pipeline/data.mjs'

const file=join(root,'review/archived-20261230.json')
assert.equal(digest(readFileSync(file)),'536bc5357c5cd43230a87df728dfbdaadeec337371410a297921e6d412ade1ef')
export const archive=json(file)
assert.equal(archive.revision,'3a3b5fefaec5d1a84111ee36f262c023cfc80afc')
assert.equal(Object.keys(archive.files).length,166)
const cities=['tijuana','mexicali','ensenada','playas-de-rosarito','valle-de-guadalupe']
export function originalAreas(){
  const places=sortedAreas().filter(p=>cities.includes(p.id))
  assert.deepEqual(places.map(p=>p.id),cities)
  return places
}

// Always check the recorded size/hash pairs against the test's original
// receipts. With npm run test:archive, also require the bytes of every item.
export function evidence(path) {
  const name=relative(root,path).replaceAll('\\','/')
  const pinned=archive.files[name]
  const src=pinned?join(root,'work/legacy',name):path
  if(pinned&&!existsSync(src)&&!process.env.ATLAS_ARCHIVE) {
    return {size:pinned[0],sha256:pinned[1],data:null}
  }
  const data=readFileSync(src)
  const size=data.length,sha256=digest(data)
  if(pinned)assert.deepEqual([size,sha256],pinned,name)
  return {size,sha256,data}
}
