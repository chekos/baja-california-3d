// Reuse only the approved public payload plus the catalog's versioned JPEGs.
// No network, credentials, account operations or uploads.
import assert from 'node:assert/strict'
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, lstatSync} from 'node:fs'
import {dirname, join, resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {path, read, json, routes, sha} from './catalog.mjs'

const [action='--check', source, ...rest] = process.argv.slice(2)
assert.ok(['--write','--check','--stage'].includes(action) && !rest.length,
  'node social/release.mjs [--check | --write | --stage] [existing public site directory]')
const base = source ? resolve(source) : path('dist')
const manifest = read('social/review/previous-42.sha256')
const headers = read('review/public-portfolio-20261230/public-headers.txt')
const config = read('deploy/public-social/cloudflare.config.ts')
assert.equal(sha(manifest),'1029cfd0e6b4a69ffc6605c7abb668ce912c7988814f079dd5f0fd7c878c1e7d')
assert.equal(sha(headers),'e63d4384a325860b89271d5700f69cdacf43d520e5c64c22879292d1d2fa745c')
assert.equal(sha(config),'6a61a95f917ae157ae5fd58f82d5c92175f91ba0f739924fa81ada21df0626ff')
const changed = ['NOTICES.md','atlas.css','atlas.js','catalog.json','data/mexicali/receipt.json','index.html','manifest.webmanifest','sitemap.xml']
const assets = new Map(), previous = new Map()
for (const line of manifest.toString().trimEnd().split('\n')) {
  const [,digest,name] = /^([0-9a-f]{64})  ([a-zA-Z0-9._/-]+)$/.exec(line)
  assert.ok(!name.startsWith('/') && !name.includes('..') && !previous.has(name))
  previous.set(name,digest)
  // Read the artwork from social/art below. Its complete original path and
  // bytes are still locked to the previous release, including both v3 PNGs.
  if(name.startsWith('social/miniaturas/'))continue
  const bytes = readFileSync(join(base,name))
  if (!changed.includes(name)) assert.equal(sha(bytes),digest,name)
  assets.set(name,bytes)
}
assert.equal(previous.size,149)
const destinations=['teocaltiche','nochistlan']
function add(name,digest) {
  assert.ok(/^[a-z0-9./-]+$/.test(name)&&!name.startsWith('/')&&!name.includes('..'),name)
  assert.ok(!previous.has(name)&&!assets.has(name),name)
  const bytes=readFileSync(join(base,name))
  assert.equal(sha(bytes),digest,name)
  assets.set(name,bytes)
  return bytes
}
const relief=JSON.parse(add('occidente/manifest.json',sha(read('sources/occidente/manifest.json'))))
for(const name of ['occidente.svg','occidente.bin'])add('occidente/'+name,relief.assets[name].sha256)
for(const id of destinations) {
  const folder='data/'+id+'/'
  const city=JSON.parse(add(folder+'receipt.json',sha(read('review/'+id+'/assets.json'))))
  assert.equal(city.id,id)
  add(folder+'map.bin',city.map.sha256)
  assert.equal(city.assets.length,6)
  for(const {id,levels} of city.assets) {
    assert.equal(levels.length,2,id)
    for(const [n,level] of levels.entries()) {
      const name=folder+id+'/lod'+n+'.glb.bin'
      const bytes=add(name,level.web.sha256)
      assert.equal(sha(gunzipSync(bytes)),level.sha256,name)
    }
  }
}
// Two public, original map-symbol LODs. Keep the five prior models and map exact.
const receiptPath='data/mexicali/receipt.json'
const mx=JSON.parse(assets.get(receiptPath))
const oldMx=json('review/mexicali/assets.json')
assert.equal(sha(assets.get(receiptPath)),sha(read('review/mexicali/cocinero.json')))
assert.deepEqual(mx.map,oldMx.map)
assert.deepEqual(mx.assets.slice(0,5),oldMx.assets)
assert.equal(mx.assets.length,6)
const symbol=mx.assets[5]
assert.equal(symbol.id,'cocinero-chino')
assert.equal(symbol.source,'models/chinesca-symbol.mjs')
assert.equal(symbol.representation,'map-symbol')
assert.equal(symbol.heightStatus,'not to scale')
assert.equal(symbol.license,'MIT')
assert.equal(symbol.levels.length,2)
for(const [n,level] of symbol.levels.entries()) {
  const file='data/mexicali/'+symbol.id+'/lod'+n+'.glb.bin'
  assert.equal(sha(gunzipSync(add(file,level.web.sha256))),level.sha256)
}
const catalog=JSON.parse(assets.get('catalog.json'))
assert.deepEqual(catalog.filter(c=>c.collection==='occidente').map(c=>c.id),destinations)
const entries=routes(catalog)
const sitemap=assets.get('sitemap.xml').toString()
assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]),
  entries.map(c=>'https://atlas.bns.studio/'+c.query.replaceAll('&','&amp;')))
const render = json('social/review/render.json')
const style = json('social/styling.json')
assert.equal(sha(assets.get('manrope.woff2')),render.fontSha256)
const expected = entries.filter(e=>!e.image).map(e=>e.key).sort()
assert.deepEqual(Object.keys(render.cards).sort(),expected)
assert.deepEqual(readdirSync(path('social/art')).sort(),expected.map(k=>k+'.jpg').sort())

function jpeg(bytes) {
  assert.equal(bytes.readUInt16BE(0),0xffd8)
  assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9)
  let offset=2, frame=false
  while (offset<bytes.length-10) {
    const marker=bytes.readUInt16BE(offset)
    const size=bytes.readUInt16BE(offset+2)
    assert.ok(size>=2 && offset+size+2<=bytes.length)
    // The pinned browser supplies a baseline JFIF without EXIF or comments.
    if (marker===0xffc0) {
      assert.equal(bytes.readUInt16BE(offset+5),630)
      assert.equal(bytes.readUInt16BE(offset+7),1200)
      frame=true
    }
    if (marker===0xffda && frame) return
    if (marker===0xffe2) assert.equal(sha(bytes.subarray(offset+4,offset+2+size)),
      'c3bb12de30d7357252ec3a5ec781bd2f8a6dd8c69dd7d3de97bbac262d9e1fd4','Unexpected ICC profile')
    assert.ok([0xffc0,0xffe0,0xffe2,0xffdb,0xffc4].includes(marker),'Unexpected JPEG segment '+marker.toString(16))
    offset+=size+2
  }
  assert.fail('Missing JPEG frame')
}

function inputs(key) {
  const item = entries.find(e=>e.key===key)
  assert.ok(item?.id,key)
  const dir = 'data/'+item.area+'/'
  const receipt = JSON.parse(assets.get(dir+'receipt.json'))
  const lod = receipt.assets.find(a=>a.id===item.id)?.levels[1]
  const {coast,window,crossing} = style[item.area]?.[item.id]??{}
  assert.ok(lod || coast)
  const sources = []
  if (lod) {
    const file = dir+item.id+'/lod1.glb.bin'
    const digest = sha(gunzipSync(assets.get(file)))
    assert.equal(digest,lod.sha256,file)
    sources.push({file,glbSha256:digest})
  }
  if (crossing) {
    const file=dir+crossing+'/lod1.glb.bin'
    const digest=sha(gunzipSync(assets.get(file)))
    assert.equal(digest,receipt.assets.find(v=>v.id===crossing).levels[1].sha256)
    sources.push({file,glbSha256:digest})
  }
  if (coast || window || crossing) {
    const file = dir+'map.bin'
    assert.equal(sha(assets.get(file)),receipt.map.sha256,file)
    sources.push({file,sha256:receipt.map.sha256,window:coast??window,
      detail:style[item.area][item.id].detail?.coast})
  }
  return {key,sources}
}

const cards=[],rows=[]
for (const e of entries) {
  let image = e.image, scene
  if (!image) {
    const bytes = read('social/art/'+e.key+'.jpg')
    jpeg(bytes)
    assert.ok(bytes.length<1_000_000)
    image='social/miniaturas/'+e.key+'.'+sha(bytes).slice(0,16)+'.jpg'
    assert.ok(!assets.has(image))
    assets.set(image,bytes)
    const proof=render.cards[e.key]
    assert.equal(proof.frame.key,e.key)
    assert.ok(proof.frame.samples>=24)
    const members=e.stop?[e.key]:style[e.area].collection.map(id=>e.area+'--'+id)
    assert.deepEqual(proof.members,members)
    scene=members.map(inputs)
    if(style[e.area]?.[e.id]?.crossing) {
      const [icon,gate,map]=scene[0].sources
      assert.equal(icon.glbSha256,proof.frame.glbSha256)
      assert.equal(gate.glbSha256,proof.frame.neighborSha256)
      assert.equal(map.sha256,proof.frame.mapSha256)
    }
    if(style[e.area]?.[e.id]?.window) {
      const [model,map]=scene[0].sources
      assert.equal(model.glbSha256,proof.frame.glbSha256)
      assert.equal(map.sha256,proof.frame.mapSha256)
    }
  } else {
    const bytes = assets.get(image)
    assert.equal(sha(bytes),e.digest)
    assert.equal(bytes.readUInt32BE(16),1200)
    assert.equal(bytes.readUInt32BE(20),630)
  }
  const data=assets.get(image)
  cards.push({key:e.key,kind:e.kind,query:e.query,image,sha256:sha(data),bytes:data.length,
    ...(scene?{scene}:{illustration:'approved-v3'})})
  rows.push([e.query,e.title,e.desc,image,e.alt])
}
assert.equal(new Set(cards.map(c=>c.sha256)).size,cards.length)
assert.equal(new Set(cards.map(c=>c.image)).size,cards.length)
const modulePath='deploy/public-social/worker.mjs'
const code=read(modulePath).toString()
const marker=/\/\/ BEGIN SOCIAL CATALOG\n[\s\S]*?\/\/ END SOCIAL CATALOG/g
assert.equal(code.match(marker)?.length,1)
const table='// BEGIN SOCIAL CATALOG\nconst rows = [\n'+rows.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n// END SOCIAL CATALOG'
const worker=code.replace(marker,()=>table)
assert.ok(Buffer.byteLength(worker)<100_000)
const names=[...assets.keys()].sort()
const digests=names.map(file=>sha(assets.get(file))+'  '+file+'\n').join('')
assert.deepEqual([...previous].filter(([file,before])=>sha(assets.get(file))!==before).map(([file])=>file).sort(),changed)
assert.equal(names.length,previous.size+3+destinations.length*(2+12+7)+symbol.levels.length+1)
assert.equal(cards.filter(c=>previous.get(c.image)===c.sha256).length,42)
const summary={
  base:'3a3b5fefaec5d1a84111ee36f262c023cfc80afc',
  inputManifestSha256:sha(manifest),catalogSha256:sha(assets.get('catalog.json')),
  workerSha256:sha(worker),configSha256:sha(config),headersSha256:sha(headers),
  webSha256:sha(digests),changed,
  assets:names.length,unchanged:previous.size-changed.length,added:names.length-previous.size,
  assetBytes:[...assets.values()].reduce((n,b)=>n+b.length,0),
  cards
}

for (const [file,expectedText] of [
  [modulePath,worker],
  ['social/review/cards.json',JSON.stringify(summary,null,2)+'\n'],
  ['social/review/web.sha256',digests]
]) {
  if (action==='--write') writeFileSync(path(file),expectedText)
  assert.ok(read(file).toString()===expectedText,'Out of date: '+file)
}

if (action==='--stage') {
  // Never publish dist directly. Only the locked allowlist goes inside site/.
  const output=path('work/public-social')
  const files=new Map([['worker.mjs',Buffer.from(worker)],['cloudflare.config.ts',config],['site/_headers',headers]])
  for (const [name,bytes] of assets) files.set('site/'+name,bytes)
  function checkDirectory(folder='') {
    for (const entry of readdirSync(join(output,folder),{withFileTypes:true})) {
      const name=folder+entry.name
      if (entry.isDirectory()) checkDirectory(name+'/')
      else assert.ok(entry.isFile() && files.has(name),'Unexpected staging entry: '+name)
    }
  }
  if (existsSync(output)) {
    assert.ok(lstatSync(output).isDirectory())
    checkDirectory()
  }
  for (const [name,data] of files) {
    const dest=join(output,name)
    mkdirSync(dirname(dest),{recursive:true})
    if (!existsSync(dest)) writeFileSync(dest,data,{flag:'wx'})
    assert.ok(readFileSync(dest).equals(data),'Stale staging file: '+name+' (use a fresh work directory)')
  }
  checkDirectory()
  console.log('Local prebuilt package in work/public-social with public _headers and unchanged configuration.')
}
console.log(entries.length+' routes · '+summary.unchanged+' unchanged assets · '+changed.length+' changed · '+summary.added+' added · '+summary.assetBytes+' bytes')
console.log('web.sha256',summary.webSha256,'worker',summary.workerSha256)
