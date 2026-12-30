import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import worker,{pickCard,htmlFor} from '../deploy/public-social/worker.mjs'
const html=readFileSync(new URL('../app/index.html',import.meta.url),'utf8')
const root='https://atlas.bns.studio/'
test('regional and CECUT exact URL cards; no query reflection',()=>{
  for(const q of ['?lugar=tijuana&parada=cecut','?parada=cecut&lugar=tijuana&v=3']) {
    const card=pickCard(root+q);assert.match(card.image,/cecut-diorama/);assert.match(card.title,/CECUT/)
    const out=htmlFor(html,root+q);assert.ok(out.includes('twitter:image" content="'+card.image+'"'));assert.ok(out.includes('property="og:url" content="'+root+'?lugar=tijuana&amp;parada=cecut"'));assert.equal(out.split('</head>')[1],html.split('</head>')[1])
  }
  for(const q of ['', '?lugar=mexicali','?lugar=tijuana&parada=cecut&zona=playas','?lugar=tijuana&parada=cecut&parada=x','?lugar=%3Cscript%3E']) {
    const card=pickCard(root+q);assert.match(card.image,/regional-diorama/);assert.equal(card.url,root);assert.equal(htmlFor(html,root+q),html)
  }
})
test('worker returns exact app body and no cache header; only root altered',async()=>{
  const env={ASSETS:{fetch:async request=>new Response(html,{headers:{'content-type':'text/html','etag':'old'}})}}
  const res=await worker.fetch(new Request(root+'?lugar=tijuana&parada=cecut'),env)
  assert.equal(res.headers.get('cache-control'),'no-store');assert.equal(res.headers.get('etag'),null);assert.match(await res.text(),/cecut-diorama-v3/)
  const head=await worker.fetch(new Request(root,{method:'HEAD'}),env);assert.equal(await head.text(),'')
})
