import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sortedAreas, source} from '../pipeline/data.mjs'
import {extendMexicali} from '../pipeline/mexicali-extension.mjs'
import {playas, extend} from '../pipeline/tijuana-extension.mjs'
import {routes, json, read, root, sha} from '../social/catalog.mjs'
import worker, {htmlFor, pickCard} from '../deploy/public-social/worker.mjs'

// Rebuild the full route set from the sources, even in a checkout without dist.
const areas=sortedAreas().map(a=>{
  if (a.id==='mexicali') return extendMexicali(a,source(a).features)
  if (a.id!=='tijuana') return a
  return {...extend(a,source(a).features),districts:[playas()]}
})
const all=routes(areas)
const manifest=json('social/review/cards.json')
const index=new Map(manifest.cards.map(c=>[c.key,c]))
const html=read('app/index.html').toString()
const body=h=>h.slice(h.indexOf('</head>'))
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const lookup=q=>pickCard(root+q)
const key=k=>lookup(index.get(k).query)

test('the release catalog and the versioned originals cover every place, zone, stop and era exactly once',()=>{
  assert.deepEqual(Object.fromEntries(['region','place','district','stop','history'].map(
    kind=>[kind,all.filter(e=>e.kind===kind).length])),{region:1,place:7,district:1,stop:47,history:1})
  assert.deepEqual(manifest.cards.map(c=>c.key),all.map(e=>e.key))
  assert.equal(manifest.workerSha256,sha(read('deploy/public-social/worker.mjs')))
  assert.equal(manifest.configSha256,sha(read('deploy/public-social/cloudflare.config.ts')))
  assert.equal(manifest.headersSha256,sha(read('review/public-portfolio-20261230/public-headers.txt')))
  const digestFile=read('social/review/web.sha256')
  assert.equal(manifest.webSha256,sha(digestFile))
  const locked=read('social/review/previous-42.sha256')
  assert.equal(sha(locked),'1029cfd0e6b4a69ffc6605c7abb668ce912c7988814f079dd5f0fd7c878c1e7d')
  assert.equal(manifest.inputManifestSha256,sha(locked))
  const web=new Set(digestFile.toString().trimEnd().split('\n'))
  assert.equal(web.size,197)
  const changes=locked.toString().trimEnd().split('\n').filter(line=>!web.has(line))
  assert.deepEqual(changes.map(line=>line.split('  ')[1]).sort(),['NOTICES.md','atlas.css','atlas.js','catalog.json','data/mexicali/receipt.json','index.html','manifest.webmanifest','sitemap.xml'])
  assert.deepEqual([manifest.unchanged,manifest.added,manifest.cards.length],[141,48,57])
  const originals=locked.toString().trimEnd().split('\n').filter(line=>/  social\/(?:miniaturas\/|[^/]*-v3\.png$)/.test(line))
  assert.equal(originals.length,42)
  for(const line of originals)assert.ok(web.has(line),line)
  const newCard=index.get('tijuana--avenida-revolucion')
  assert.deepEqual(newCard.scene[0].sources.map(x=>x.file),[
    'data/tijuana/avenida-revolucion/lod1.glb.bin','data/tijuana/map.bin'])
  const newEntry=key('tijuana--avenida-revolucion')
  for(const suffix of ['&tramo=caesars&vista=calle','&vista=eje&m=326&rumbo=norte',
    '&vista=eje&m=84&plano=1','&tramo=unknown&motor=2d'])
    assert.deepEqual(lookup(newCard.query+suffix),newEntry)
  for (const k of ['sha256','query','image']) assert.equal(new Set(manifest.cards.map(c=>c[k])).size,all.length)
  for (const e of all) {
    const proof=index.get(e.key)
    const bytes=read(e.image?'app/'+e.image:'social/art/'+e.key+'.jpg')
    assert.equal(sha(bytes),proof.sha256)
    assert.equal(bytes.length,proof.bytes)
    assert.ok(web.has(proof.sha256+'  '+proof.image))
    assert.equal(proof.image,e.image??('social/miniaturas/'+e.key+'.'+proof.sha256.slice(0,16)+'.jpg'))
    assert.equal(proof.query,e.query)
    if (e.image) assert.equal(e.digest,proof.sha256)
    else assert.ok(proof.scene.length && proof.scene.every(member=>member.sources.length))
  }
})

test('GET and HEAD for every canonical link are independent of crawler and request order',async()=>{
  const requests=[]
  const env={ASSETS:{fetch:async req=>{
    requests.push([req.url,req.method,...req.headers.keys()])
    return new Response(html,{headers:{'content-type':'text/html; charset=utf-8',
      'x-frame-options':'DENY','content-security-policy':"default-src 'self'",
      'cache-control':'public,max-age=300','etag':'stale','last-modified':'stale',
      'content-length':'8','content-encoding':'br'}})
  }}}
  for (const [n,e] of all.entries()) {
    const image=root+index.get(e.key).image
    const url=root+e.query
    const target={title:e.title,desc:e.desc,alt:e.alt,image,url}
    assert.deepEqual(pickCard(url),target)
    const reverse=new URLSearchParams([...new URL(url).searchParams].reverse())
    reverse.append('v',String(n+4))
    reverse.append('utm_source','ignored_field')
    reverse.append('rumbo','norte')
    reverse.append('m','245')
    reverse.append('alturas','1')
    const tagged=root+'index.html?'+reverse
    assert.deepEqual(pickCard(tagged),target)
    const original=htmlFor(html,url)
    assert.equal(htmlFor(html,tagged),original)
    assert.equal(body(original),body(html))
    const headers={'user-agent':'Twitterbot/1.0','if-none-match':'stale','x-forwarded-host':'ignored.invalid'}
    for (const [method,u] of [['GET',url],['GET',tagged],['HEAD',tagged]]) {
      const result=await worker.fetch(new Request(u,{method,headers}),env)
      assert.equal(result.status,200)
      assert.equal(result.headers.get('cache-control'),'no-store')
      assert.equal(result.headers.get('x-frame-options'),'DENY')
      assert.equal(result.headers.get('content-security-policy'),"default-src 'self'")
      assert.equal(result.headers.get('content-type'),'text/html; charset=utf-8')
      for (const k of ['content-length','content-encoding','etag','last-modified']) assert.ok(!result.headers.has(k))
      assert.equal(await result.text(),method==='HEAD'?'':original)
    }
    assert.ok(original.includes('<title>'+escape(e.title)+'</title>'))
    assert.ok(original.includes('<link rel="canonical" href="'+escape(url)+'">'))
    const head=original.slice(0,original.indexOf('</head>'))
    const tags=new Map()
    for (const [,name,value] of head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)">/g)) {
      assert.ok(!tags.has(name),'Duplicate '+name)
      tags.set(name,value)
    }
    assert.equal(tags.get('description'),escape(e.desc))
    assert.equal(tags.get('og:url'),escape(url))
    for (const prefix of ['twitter:','og:']) {
      for (const [field,value] of Object.entries({title:e.title,description:e.desc,image,'image:alt':e.alt})) {
        assert.equal(tags.get(prefix+field),escape(value))
      }
    }
    assert.equal(tags.get('twitter:card'),'summary_large_image')
    assert.equal(tags.get('og:image:type'),e.image?'image/png':'image/jpeg')
    assert.equal(tags.get('og:image:width'),'1200')
    assert.equal(tags.get('og:image:height'),'630')
    const schema=JSON.parse(head.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])
    assert.equal(schema.url,url)
    assert.equal(schema.image,image)
    assert.equal(schema.description,e.desc)
    if (e.query) {
      assert.equal(schema.name,e.title)
      assert.equal(schema.isPartOf.url,root)
      assert.equal(schema['@type'],'WebPage')
    } else assert.equal(original,html)
  }
  assert.equal(requests.length,all.length*3)
  for (const row of requests) assert.deepEqual(row,[root,'GET'])
  const alternated=[...all].reverse().map(e=>htmlFor(html,root+e.query))
  assert.equal(new Set(alternated).size,all.length)
})

test('Playas shortcuts, place-specific names, El Toreo, versions and view controls preserve the selected destination',()=>{
  for (const e of all.filter(e=>e.area==='tijuana-playas')) {
    const p=new URLSearchParams(e.query)
    if (e.stop) assert.deepEqual(lookup('?lugar=tijuana&parada='+e.stop),key(e.key))
    p.delete('lugar')
    assert.deepEqual(lookup('?'+p),key(e.key))
    p.set('vista','paseo')
    assert.deepEqual(lookup('?'+p),key('tijuana-playas--malecon'))
  }
  assert.deepEqual(lookup('?lugar=tijuana&parada=cecut&v=4'),key('tijuana--cecut'))
  assert.deepEqual(lookup('?parada=cecut'),key('tijuana--cecut'))
  assert.deepEqual(lookup('?lugar=%74ijuana&parada=cecut&vista=calle'),key('tijuana--cecut'))
  assert.deepEqual(lookup('?lugar=tijuana&motor=2d'),key('tijuana'))
  assert.deepEqual(lookup('?lugar=tijuana&parada=toreo&vista=historia&motor=2d'),key('tijuana--toreo'))
  assert.notEqual(key('tijuana--toreo').image,key('tijuana--toreo-historico').image)
  assert.match(key('tijuana--toreo-historico').title,/1957–2007/)
  assert.match(key('tijuana--toreo-historico').desc,/Reconstrucción aproximada/)
  assert.notEqual(key('playas-de-rosarito--mercado').image,key('ensenada--mercado').image)
  for (const mode of ['tour','general','mapa','calle','invalid']) {
    assert.deepEqual(lookup('?vista='+mode+'&parada=mercado&lugar=ensenada'),key('ensenada--mercado'))
  }
})

test('malformed, unknown, ambiguous or conflicting destinations stay regional without reflecting input',()=>{
  for (const q of ['', '?x=foo','?lugar=', '?parada=', '?zona=', '?lugar=unknown',
    '?lugar=tijuana-playas','?lugar=ensenada&zona=playas','?lugar=tijuana&parada=arco',
    '?lugar=ensenada&parada=__proto__','?lugar=tijuana&parada=cecut&vista=region',
    '?lugar=tijuana&parada=cecut&zona=playas','?lugar=tijuana&zona=playas&zona=playas',
    '?lugar=mexicali&parada=arco&vista=mapa&vista=tour','?lugar=tijuana&parada=cecut&parada=cecut',
    '?lugar=tijuana&lugar=ensenada','?lugar=tijuana&parada=cecut%26zona%3Dplayas',
    '?lugar=tijuana&zona=%2f','?lugar=tijuana%00','?lugar=%22%3E%3Cscript%3E','?lugar='+'a'.repeat(300)]) {
    assert.deepEqual(lookup(q),key('regional'),q)
    assert.equal(htmlFor(html,root+q),html)
  }
  const tagged='https://other.invalid/?lugar=mexicali&src=%3Csurprise%3E'
  assert.deepEqual(pickCard(tagged),key('mexicali'))
  assert.ok(!htmlFor(html,tagged).includes('surprise'))
  assert.ok(!htmlFor(html,tagged).includes('other.invalid'))
})

test('static requests, other methods and failed binding responses pass through unchanged',async()=>{
  const staticResponse=new Response('static',{status:206})
  const seen=[]
  const env={ASSETS:{fetch:req=>{seen.push(req);return staticResponse}}}
  for (const [file,method] of [['','POST'],['index.html','OPTIONS'],['atlas.js','GET'],
    ['catalog.json','HEAD'],['missing','GET'],...manifest.cards.map(c=>[c.image,'GET'])]) {
    const request=new Request(root+file+'?lugar=ensenada',{method})
    assert.equal(await worker.fetch(request,env),staticResponse)
    assert.equal(seen.at(-1),request)
  }
  const missing=new Response('missing',{status:404})
  assert.equal(await worker.fetch(new Request(root),{ASSETS:{fetch:()=>missing}}),missing)
})

test('town cards keep regional context, state names and stable walking deep links',()=>{
  for(const area of areas.filter(a=>a.streetTour)) {
    const main=key(area.id)
    assert.ok(main.title.includes(area.state))
    for(const stop of area.stops) {
      const q='?lugar='+area.id+'&parada='+stop.id
      const selected=key(area.id+'--'+stop.id)
      assert.ok(selected.title.startsWith(stop.name+' · '+area.name))
      assert.deepEqual(lookup(q+'&m=105&vista=paseo&rumbo=inverso'),selected)
      assert.deepEqual(lookup(q+'&vista=region'),main)
      assert.deepEqual(lookup(q+'&zona=playas'),key('regional'))
      assert.deepEqual(lookup(q+'&vista=region&parada='+stop.id),key('regional'))
    }
  }
})
