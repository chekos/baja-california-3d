// One loopback-only process for social/check-browser.py. Read the same prebuilt
// public allowlist and Worker that the coordinator will review. No edge requests.
import {createServer} from 'node:http'
import {extname} from 'node:path'
import {read, sha, json} from './catalog.mjs'
import assert from 'node:assert/strict'
import worker from '../work/public-social/worker.mjs'

const receipt=json('social/review/cards.json')
assert.equal(sha(read('work/public-social/worker.mjs')),receipt.workerSha256)
const base='work/public-social/site/'
const policy=read(base+'_headers')
assert.equal(sha(policy),receipt.headersSha256)
const headers=Object.fromEntries(policy.toString().trimEnd().split('\n').slice(1)
  .map(line=>{
    // Header values can themselves contain a colon and a space (data: blob:).
    const i=line.indexOf(':')
    assert.ok(i>0)
    return [line.slice(0,i).trim(),line.slice(i+1).trim()]
  }))
assert.match(headers['Content-Security-Policy'],/img-src 'self' data: blob:/)
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
  '.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png',
  '.jpg':'image/jpeg','.webmanifest':'application/manifest+json','.txt':'text/plain','.md':'text/markdown'}
const files=new Map()
for (const line of read('social/review/web.sha256').toString().trimEnd().split('\n')) {
  const [digest,name]=line.split('  ')
  const bytes=read(base+name)
  assert.equal(sha(bytes),digest)
  files.set('/'+name,{bytes,digest,type:types[extname(name)]??'application/octet-stream'})
}
const env={ASSETS:{async fetch(request) {
  const path=new URL(request.url).pathname
  const asset=files.get(path==='/'?'/index.html':path)
  if (!asset) return new Response('',{status:404})
  return new Response(request.method==='HEAD'?null:asset.bytes,{headers:{
    ...headers,'content-type':asset.type,'content-length':String(asset.bytes.length),
    etag:'"'+asset.digest+'"'
  }})
}}}
const server=createServer(async (req,res)=>{
  try {
    const {port}=server.address()
    const reqURL=new URL(req.url,'http://127.0.0.1:'+port)
    const request=new Request(reqURL,{method:req.method,headers:req.headers})
    const result=await worker.fetch(request,env)
    res.writeHead(result.status,Object.fromEntries(result.headers))
    res.end(Buffer.from(await result.arrayBuffer()))
  } catch(e) {
    console.error(e)
    res.writeHead(500).end()
  }
})
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
process.stdin.on('end',()=>{server.close();server.closeAllConnections()})
process.stdin.resume()
