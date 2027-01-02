import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = path => readFileSync(new URL('../'+path,import.meta.url))
const html=read('app/index.html').toString()
const host='https://atlas.bns.studio/'
const pngs={'atlas-cecut-v1.png':[1200,630],'atlas-cecut-v2.png':[1200,630],'atlas-regional-diorama-v3.png':[1200,630],'atlas-cecut-diorama-v3.png':[1200,630],'favicon-32.png':[32,32],'apple-touch-icon.png':[180,180],'icon-192.png':[192,192],'icon-512.png':[512,512]}
test('direct HTML exposes valid Open Graph and large Twitter preview',()=>{
  for(const tag of ['description','og:title','og:description','og:locale','og:url','og:image','og:image:width','og:image:height','og:image:alt','twitter:card','twitter:title','twitter:description','twitter:image','twitter:image:alt']) assert.match(html,new RegExp('(?:name|property)="'+tag+'" content="[^"]+"'))
  assert.ok(html.includes('content="summary_large_image"'))
  assert.ok(html.includes('href="'+host+'"'))
  assert.ok(html.includes('content="'+host+'social/atlas-regional-diorama-v3.png"'))
  assert.ok(html.includes('property="og:image:width" content="1200"'))
  assert.ok(html.includes('property="og:image:height" content="630"'))
  assert.equal(JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]).url,host)
})
test('actual PNGs match declared dimensions and manifest references',()=>{
  for(const [name,[width,height]] of Object.entries(pngs)){
    const data=read('app/social/'+name); assert.equal(data.subarray(1,4).toString(),'PNG'); assert.equal(data.readUInt32BE(16),width); assert.equal(data.readUInt32BE(20),height)
  }
  const manifest=JSON.parse(read('app/manifest.webmanifest'))
  for(const icon of manifest.icons) assert.deepEqual(pngs[icon.src.split('/').pop()].join('x'),icon.sizes)
  for(const path of ['social/icon.svg','social/favicon-32.png','social/apple-touch-icon.png','manifest.webmanifest']) assert.ok(html.includes('href="/'+path+'"'))
  assert.ok(read('app/robots.txt').toString().includes(host+'sitemap.xml'))
  assert.ok(read('app/sitemap.xml').toString().includes('<loc>'+host+'</loc>'))
})
