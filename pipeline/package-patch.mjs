/** Bundle one already validated city-only patch on a separate candidate branch. */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { root, digest, sortedAreas, save, versions } from './data.mjs'

const id=process.argv[2]
const area=sortedAreas().find(a=>a.id===id)
assert.equal(area?.kind,'city')
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf-8'}).trim()
assert.equal(git('branch','--show-current'),'atlas/oc-'+id)
assert.equal(git('rev-parse','HEAD'),git('rev-parse',area.branch),'Start from the verified place commit')
const result=JSON.parse(readFileSync(join(root,'review',id,'opencities.json')))
assert.equal(result.pin,versions.upstream.oc.revision)
assert.deepEqual([result.apply,result.check],['passed','passed'])
const input=join(root,'work/exports/opencities',id+'.patch')
const diff=readFileSync(input)
assert.equal(digest(diff),result.sha256)
const checkout=join(root,'work/oc')
assert.equal(git('-C',checkout,'rev-parse','HEAD'),result.pin)
git('-C',checkout,'apply','--check','--cached',input)
assert.ok(result.files.every(name=>name.startsWith('places/mx/'+id+'/')))
const compressed=gzipSync(diff,{level:9})
assert.deepEqual(gunzipSync(compressed),diff)
const path=join(root,'contributions/opencities',id+'.patch.gz')
save(path,compressed)
const receipt={place:'mx/'+id,source:git('rev-parse','HEAD'),base:result.pin,
  patchSha256:result.sha256,gzipSha256:digest(compressed),bytes:compressed.length,
  status:'For review only. Recheck live duplicates, source references and upstream readiness before submission.'}
save(path+'.json',receipt)
console.log(receipt)
