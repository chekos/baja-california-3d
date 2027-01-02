// Package the already-verified public Worker with the official Build Output
// writer. No authentication, bundler, configuration discovery or deployment.
import assert from 'node:assert/strict'
import {readFileSync,existsSync,mkdirSync,copyFileSync,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {path,read,json,sha} from './catalog.mjs'

const base=path('work/public-social')
const root=path('work/atlas-prebuilt')
const modules=path('work/revu/tools/node_modules')
assert.equal(json('work/revu/tools/node_modules/@cloudflare/build-output-utils/package.json').version,'1.0.5')
const sdk=await import(pathToFileURL(join(modules,'@cloudflare/build-output-utils/dist/index.mjs')))
assert.ok(!existsSync(root),'Use a fresh prebuilt directory')
const receipt=json('social/review/cards.json')
const filelist=read('social/review/web.sha256')
assert.equal(sha(filelist),receipt.webSha256)
const lock=new Map(filelist.toString().trimEnd().split('\n').map(line=>line.split('  ').reverse()))
lock.set('_headers',receipt.headersSha256)
function verify(dir) {
  const found=new Set()
  function files(prefix='') {
    for(const name of readdirSync(join(dir,prefix))) {
      const key=prefix+name
      const full=join(dir,key),st=lstatSync(full)
      if(st.isDirectory())files(key+'/')
      else {
        assert.ok(st.isFile()&&lock.has(key),key)
        assert.equal(sha(readFileSync(full)),lock.get(key),key)
        found.add(key)
      }
    }
  }
  files()
  assert.deepEqual([...found].sort(),[...lock.keys()].sort())
}
const file=join(base,'cloudflare.config.ts')
assert.equal(sha(readFileSync(file)),receipt.configSha256)
assert.equal(sha(readFileSync(join(base,'worker.mjs'))),receipt.workerSha256)
const {worker:config}=(await import(pathToFileURL(file))).default
assert.equal(config.name,'baja-california-atlas-public')
assert.deepEqual(config.domains,['atlas.bns.studio'])
assert.deepEqual(config.env,{ASSETS:{type:'assets'}})
assert.ok(!config.workersDev&&!config.previewUrls&&!config.observability.enabled)
assert.deepEqual(config.assets,{runWorkerFirst:['/','/index.html'],notFoundHandling:'none'})
verify(join(base,'site'))
mkdirSync(root)
copyFileSync(file,join(root,'cloudflare.config.ts'))
await sdk.writeRootConfig({root,buildContext:{isPreview:false}})
await sdk.writeWorkerConfig({root,config,manifest:{type:'complete',mainModule:'worker.mjs',
  modules:{'worker.mjs':{type:'esm'}}}})
const bundle=sdk.getWorkerBundleDir(root)
mkdirSync(bundle,{recursive:true})
copyFileSync(join(base,'worker.mjs'),resolve(bundle,'worker.mjs'))
await sdk.writeAssets({root,sourceDirectory:join(base,'site')})
const built=await sdk.readBuildOutput(root)
assert.deepEqual(Object.keys(built.workers),['default'])
assert.equal(built.containers.length,0)
const out=built.workers.default
const {manifest,...parsed}=out.config
assert.deepEqual(parsed,config)
assert.deepEqual(manifest,{type:'complete',mainModule:'worker.mjs',modules:{'worker.mjs':{type:'esm'}}})
assert.equal(sha(readFileSync(join(out.bundleDir,manifest.mainModule))),receipt.workerSha256)
verify(out.assetsDir)
console.log('Verified public Build Output:',config.name,lock.size-1,'assets + headers,',receipt.webSha256)
