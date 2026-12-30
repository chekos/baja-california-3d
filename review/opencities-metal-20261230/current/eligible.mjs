// From the runner checkout: node --input-type=module < "$P/current/eligible.mjs"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {execFileSync} from "node:child_process"
import {onlyPlaces,mayClear,clearedBy} from "./site/scripts/clearing.mjs"
import {placesAt,mergers} from "./site/scripts/auto-merge.mjs"
import {pathReasons,dataReasons} from "./site/scripts/place-lane.mjs"
import {kindOf} from "./site/src/lib/queue.ts"
const git=(...args)=>execFileSync('git',['--no-lazy-fetch',...args],{encoding:'utf8',maxBuffer:16000000}).trim()
const base=git('rev-parse','HEAD^1')
const ledger=JSON.parse(readFileSync(process.env.P+'/current/trees.json'))
const known=await placesAt(base,process.cwd()), live=id=>known.includes(id)
const people=await mergers(base,process.cwd())
assert(known.length>300&&people.size>0)
const placeReviewers=[...people].filter(([,scope])=>scope==='places').map(([k])=>k)
assert(placeReviewers.length)
const results={}
for(const [city,r] of Object.entries(ledger)){
  assert.equal(base,r.base)
  const id='mx/'+city, author='chekos'
  const files=git('diff','--no-renames','--raw','--no-abbrev',base,r.integratedTree).split('\n').map(line=>{
    const [meta,path]=line.split('\t'),[,mode,,,change]=meta.split(' ')
    assert.equal(change,'A')
    const generated=/^places\/[^/]+\/[^/]+\/(?:scene|road-facts|border|sites|rails|trees)\.(?:json|bin)$/.test(path)
    const text=!generated&&/\.(json|md|mjs)$/.test(path)?git('show',r.integratedTree+':'+path):undefined
    return {mode,path,change:'ADDED',changeType:'ADDED',text}
  })
  const paths=files.map(f=>f.path)
  assert.deepEqual(paths,r.paths)
  const shape=pathReasons(files,live), data=dataReasons(files,{...shape,author})
  assert.equal(shape.id,id)
  assert(shape.fresh)
  const kind=kindOf(files,files.length,live),scope=onlyPlaces(paths,known)
  const permitted=placeReviewers.filter(login=>mayClear(people,login,author,paths,known))
  const self=mayClear(people,author,author,paths,known)
  assert.equal(kind,'place')
  assert(scope && !self && permitted.length===placeReviewers.length)
  assert.equal(clearedBy(null,{number:Number(r.pr.split('/').at(-1)),author,files:paths},people,known),null)
  assert(!onlyPlaces([...paths,'site/src/lib/queue.ts'],known))
  assert(!onlyPlaces([...paths,'site/scripts/art/london.mjs'],known))
  results[city]={total:paths.length,knownPlaces:known.length,kind,onlyPlaces:scope,eligibleCityReviewers:permitted.length,
    authorCanClear:self,pathReasons:shape.reasons,dataReasons:data,code:shape.code,
    scopeControls:'Site file and existing London drawing script both disqualified',
    clearance:'Eligibility only. The prospective commit has no GitHub checks or reviewer clearance yet.'}
}
console.log(JSON.stringify(results,null,2))
