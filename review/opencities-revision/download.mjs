// Measure the exact submitted and candidate trees using the official download calculation.
// These places have no sites.json and no generated site models.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=import.meta.dirname
const read=f=>JSON.parse(readFileSync(join(root,f)))
const git=(repo,...args)=>execFileSync("git",args,{cwd:repo,maxBuffer:12_000_000})
const show=(repo,...args)=>git(repo,...args).toString().trim()
const module="packages/opencities/src/check.mjs"
const {downloadOf}=await import(pathToFileURL(resolve("official",module)))
const upstream=show("official","rev-parse","HEAD^1")
const calc=show("official","rev-parse",upstream+":"+module)
assert.equal(calc,show("official","rev-parse","HEAD:"+module))
const mapLimit=10*1024*1024,lateLimit=6*1024*1024
const result={upstream,calc,mapLimit,lateLimit,places:{}}
const cities=read("candidate-checks.json")
for(const [city,candidate] of Object.entries(cities)){
  const folder="places/mx/"+city
  const measure=hash=>{
    const tree=show(city,"rev-parse",hash+":"+folder),files=show(city,"ls-tree","-r","-l",tree).split("\n")
    const open={},later={},additional={}
    let raw=0
    for(const file of files){
      const [meta,name]=file.split("\t")
      const [mode,kind,blob,n]=meta.split(/\s+/)
      assert.equal(mode,"100644")
      assert.equal(kind,"blob")
      const bytes=Number(n)
      raw+=bytes
      if(/^(buildings|models|near)\//.test(name)||/^(SOURCES|LESSONS)\.md$/.test(name)){additional[name]=bytes;continue}
      if(["street.json","about.json","road-facts.json"].includes(name)){
        later[name]=bytes
        assert.ok(bytes<=lateLimit)
        continue
      }
      assert.ok(["facts.json","place.json","scene.json","trees.bin","preview.jpg","preview-small.webp"].includes(name),name)
      const content=git(city,"cat-file","blob",blob)
      assert.equal(content.length,bytes)
      open[name]=downloadOf(name,content)
    }
    const mapBytes=Object.values(open).reduce((a,b)=>a+b,0)
    assert.ok(mapBytes<=mapLimit)
    return {head:hash,placeTree:tree,files:files.length,raw,mapBytes,open,later,otherFiles:Object.keys(additional).length}
  }
  const before=measure(candidate.prior),after=measure(candidate.head)
  assert.equal(before.raw,candidate.rawBefore.fileBytes)
  assert.equal(after.raw,candidate.verifiedAfter.fileBytes)
  assert.equal(after.placeTree,candidate.placeTree)
  assert.equal(after.later["street.json"],candidate.street.bytes)
  assert.equal(after.later["about.json"],candidate.about.bytes)
  result.places[city]={before,after}
  console.log(city,before.mapBytes,after.mapBytes,after.raw,after.files)
}
writeFileSync(join(root,"evidence","download.json"),JSON.stringify(result,null,2)+"\n")
