// Confirm that the final review queue is a subset of the manually read one.
// No business, household or address strings leave this process.
import assert from "node:assert/strict"
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { createHash } from "node:crypto"
import { resolve, join } from "node:path"
import { pathToFileURL } from "node:url"
import { execFileSync } from "node:child_process"
const originalReviews={
  "tijuana":"b5fbb6173f5340b388d8fe6ffe605fd18520f5a67c3a61d9c7a978939998c4a0",
  "mexicali":"95359df9632063ddc9fedccfd752a13dce1a6cc37b2687fcb303850d0005340e",
  "playas-de-rosarito":"3c5d6e87dec9eeb1507c1bb0a0402676ebf3e8464842d3dbf82edd85777e426f"
}
const src="packages/opencities/src/private.mjs"
const {namesToRead,phoneIn,nameOnly}=await import(pathToFileURL(resolve("official",src)))
const h=b=>createHash("sha256").update(b).digest("hex")
const data=p=>JSON.parse(readFileSync(p))
const git=(...args)=>execFileSync("git",["-C","official",...args],{encoding:"utf8"}).trim()
const builder=data(join(import.meta.dirname,"street-audit.json")).builder
assert.equal(git("rev-parse",builder+":"+src),git("rev-parse","HEAD:"+src))
const result={builder,module:git("rev-parse",builder+":"+src),places:{}}
const lines=l=>l.map(n=>n.id+"\t"+n.kind+"\t"+n.name)
const queue=(facts,shops)=>{
  const {homes,shops:stores}=namesToRead({facts,shops})
  const a=lines(homes),b=lines(stores)
  const payload="Buildings that can be a home:\n"+a.join("\n")+"\n\nShops:\n"+b.join("\n")+"\n"
  return {digest:h(payload),names:new Set([...a,...b]),buildings:a.length,shops:b.length}
}
for(const [id,sha256] of Object.entries(originalReviews)){
  const place=join(id,"places/mx",id)
  const facts=data(join(place,"facts.json"))
  const {shops}=data(join(place,"street.json"))
  const {buildings}=data(join(place,"about.json"))
  const fresh=data(join("recheck",place,"street.json")).shops
  const read=queue(facts,fresh),current=queue(facts,shops)
  assert.equal(read.digest,sha256)
  assert.ok([...current.names].every(n=>read.names.has(n)))
  assert.ok(shops.every(s=>!phoneIn(s.address??"") && nameOnly(s.name)===s.name))
  assert.ok(Object.values(buildings).every(s=>!phoneIn(s.address??"")))
  const ready=join("official/.cache/ready","mx-"+id,"names.txt")
  if(existsSync(ready))assert.equal(h(readFileSync(ready)),current.digest)
  result.places[id]={
    reviewed:{sha256,buildingCount:read.buildings,shopCount:read.shops},
    candidate:{sha256:current.digest,buildingCount:current.buildings,shopCount:current.shops,
       newSinceReview:0,officialNamesFileCompared:existsSync(ready)},
    nameScreen:"Read individually in the original queue. No labels identified as naming residents. Recheck if any name or the generator changes."
  }
  console.log(id,result.places[id].candidate)
}
writeFileSync(join(import.meta.dirname,"name-review.json"),JSON.stringify(result,null,2)+"\n")
