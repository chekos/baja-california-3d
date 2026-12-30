/** Bundle one already validated city-only patch on a separate candidate branch. */
import { execFileSync } from 'node:child_process'
import { readFileSync, realpathSync } from 'node:fs'
import { join, sep } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { root, digest, sortedAreas, save, versions, json } from './data.mjs'
import { modelSource } from './opencities.mjs'

const id=process.argv[2]
const area=sortedAreas().find(a=>a.id===id)
assert.equal(area?.kind,'city')
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf-8'}).trim()
const revised=process.argv[3]==='--revision'
const name=id+(revised?'-refinements':'')
const inputRoot=revised?realpathSync(process.argv[4]):root
assert.equal(git('branch','--show-current'),'atlas/oc-'+name)
const source=git('rev-parse',revised?'atlas/'+name:area.branch)
if(revised) {
  assert.ok(inputRoot.startsWith(realpathSync(join(root,'work'))+sep))
  assert.equal(git('-C',inputRoot,'rev-parse','HEAD'),source)
  git('merge-base','--is-ancestor',source,'HEAD')
  assert.deepEqual(json(join(root,'review',id,'assets.json')),json(join(inputRoot,'review',id,'assets.json')))
  for(const file of ['pipeline/opencities.mjs','pipeline/versions.json','places/'+id+'.json']){
    assert.ok(readFileSync(join(root,file)).equals(readFileSync(join(inputRoot,file))),file)
  }
}else assert.equal(git('rev-parse','HEAD'),source,'Start from the verified place commit')
const reviewed=join(inputRoot,'review',id)
const result=json(join(reviewed,'opencities.json'))
assert.equal(result.pin,versions.upstream.oc.revision)
assert.equal(result.path,'places/mx/'+id)
assert.deepEqual([result.apply,result.check],['passed','passed'])
const input=join(inputRoot,'work/exports/opencities',id+'.patch')
const diff=readFileSync(input)
assert.equal(digest(diff),result.sha256)
const checkout=join(inputRoot,'work/oc')
assert.equal(git('-C',checkout,'rev-parse','HEAD'),result.pin)
git('-C',checkout,'apply','--check','--cached',input)
const names=[...diff.toString().matchAll(/^diff --git a\/(\S+) b\/\1$/gm)].map(m=>m[1])
assert.ok(names.every(file=>file.startsWith(result.path+'/')))
assert.deepEqual(names,result.files)
const compressed=gzipSync(diff,{level:9})
assert.deepEqual(gunzipSync(compressed),diff)
const path=join(root,'contributions/opencities',name+'.patch.gz')
const receipt={place:'mx/'+id,source,base:result.pin,
  patchSha256:result.sha256,gzipSha256:digest(compressed),bytes:compressed.length,
  status:'For review only. Recheck live duplicates, source references and upstream readiness before submission.'}

if(revised) {
  const output=join(root,'review',id,'revised-opencities')
  const expected=readFileSync(join(inputRoot,'work/first-hash'),'utf8').split(' ')[0]
  assert.equal(result.sha256,expected,'Independent builds differ')
  const trial=join(inputRoot,'work/oc-preview',id+'-'+result.sha256.slice(0,12))
  assert.equal(git('-C',trial,'rev-parse','HEAD^'),result.pin)
  git('-C',trial,'apply','--reverse','--check','--cached',input)
  const links={}
  for (const stop of area.stops) {
    const metadata=json(join(trial,result.path,'models',stop.id+'.json'))
    assert.equal(metadata.source,modelSource(area))
    assert.equal(metadata.building,stop.osm)
    links[stop.id]=metadata.source
  }
  const prior=json(join(root,'review/collection/checkpoints.json')).checkpoints.find(a=>a.id===id)
  const previous=gunzipSync(execFileSync('git',['show',prior.patchCommit+':contributions/opencities/'+id+'.patch.gz'],
    {cwd:root,maxBuffer:15000000}))
  assert.equal(digest(previous),json(join(root,'review',id,'opencities.json')).sha256)
  const parts=bytes=>bytes.toString().split(/(?=^diff --git )/m)
  const original=parts(previous), current=parts(diff)
  assert.equal(original.length,names.length)
  assert.equal(current.length,names.length)
  for(const [i,file] of names.entries())assert.ok(original[i].startsWith('diff --git a/'+file+' b/'+file+'\n'))
  receipt.previous={commit:prior.patchCommit,sha256:digest(previous),
    changed:names.filter((file,i)=>original[i]!==current[i])}
  const engine=json(join(reviewed,'engine.json')),speed=json(join(reviewed,'speed.json'))
  const patchHash=digest(readFileSync(join(reviewed,'opencities.json')))
  for(const run of [engine,speed])assert.equal(run.patchReceiptSha256,patchHash)
  assert.equal(speed.diagnostic.place,receipt.place)
  const trials=[speed.diagnostic]
  for (const sample of [2,3]) {
    const readings=json(join(inputRoot,'work','sizes-'+sample+'.json'))
    assert.equal(readings.length,1)
    assert.equal(readings[0].place,receipt.place)
    assert.deepEqual(Object.keys(readings[0]).sort(),Object.keys(speed.diagnostic).sort())
    trials.push(readings[0])
  }
  const repeat={patchReceiptSha256:patchHash,method:speed.method,limits:speed.limits,
    trials:trials.map(diagnostic=>{
      for (const k of Object.keys(speed.limits)) {
        assert.ok(Number.isFinite(diagnostic[k])&&diagnostic[k]>=0,k)
      }
      return {diagnostic,exceeded:Object.entries(speed.limits)
        .filter(([k,v])=>diagnostic[k]>v).map(([k])=>k)}
    })}
  assert.deepEqual(repeat.trials[0].exceeded,speed.exceeded)
  assert.deepEqual(engine.sights.map(s=>s.id),area.stops.map(s=>s.osm))
  const captures=area.stops.map(s=>'opencities-'+s.id+'.jpg')
  assert.deepEqual(Object.keys(engine.captures).sort(),captures.toSorted())
  for(const file of captures)assert.equal(digest(readFileSync(join(reviewed,file))),engine.captures[file])
  for(const file of ['opencities.json','engine.json','speed.json',...captures]) {
    save(join(output,file),readFileSync(join(reviewed,file)))
  }
  save(join(output,'repeat.json'),repeat)
  Object.assign(receipt,{builds:2,modelLinks:links,patchReceiptSha256:patchHash,
    repeatSha256:digest(readFileSync(join(output,'repeat.json'))),
    engineSha256:digest(readFileSync(join(reviewed,'engine.json'))),
    speedSha256:digest(readFileSync(join(reviewed,'speed.json')))})
}
save(path,compressed)
save(path+'.json',receipt)
console.log(receipt)
