/** Exercise the upstream site's real tour in a prepared local review worktree. */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { root, save, sortedAreas } from './data.mjs'

const area=sortedAreas().find(a=>a.id===process.argv[2])
assert.equal(area?.kind,'city')
const place='mx/'+area.id
const hash=JSON.parse(readFileSync(join(root,'review',area.id,'opencities.json'))).sha256.slice(0,12)
const site=resolve(process.argv[3]??'work/oc-preview/'+area.id+'-'+hash,'site')
const out=join(root,'work/oc-tour',area.id)
const live=JSON.parse(readFileSync(join(site,'public/places',place,'place.json')))
assert.deepEqual(live.landmarks.map(s=>s.id),area.stops.map(s=>s.osm))
const { chromium }=createRequire(join(site,'package.json'))('playwright-core')
const { tour }=await import(join(site,'scripts/pull-request.mjs'))
const url='http://127.0.0.1:3518'
const app=spawn(join(site,'../node_modules/.bin/next'),['dev','-H','127.0.0.1','-p','3518'],
  {cwd:site,env:{...process.env,NEXT_TELEMETRY_DISABLED:'1'},stdio:'inherit'})
try {
  let online=false
  for(let i=0;!online&&i<45&&app.exitCode===null;i++) {
    await wait(1000)
    online=await fetch(url+'/places/'+place+'/place.json').then(r=>r.ok).catch(()=>false)
  }
  assert.ok(online,'Local server unavailable')
  const response=await fetch(url+'/'+area.id)
  if (!response.ok)console.error('Page status',response.status)
  const launch=async()=>{
    const browser=await chromium.launch({
      ...(process.env.ATLAS_BROWSER?{executablePath:resolve(process.env.ATLAS_BROWSER)}:{}),
      args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
    })
    // Keep the local review independent of optional hosted avatars, audio and contributors.
    const open=browser.newContext.bind(browser)
    browser.newContext=async options=>{
      const context=await open(options)
      await context.route('**/*',route=>{
        const request=new URL(route.request().url())
        if(request.origin!==url||/^\/(music|avatars|api\/contributors|_next\/image)(\/|$)/.test(request.pathname))
          return route.abort('blockedbyclient')
        return route.continue()
      })
      return context
    }
    return browser
  }
  const result=await tour(url,place,5,out,{launch})
  console.log(place,result)
  save(join(out,'result.json'),result)
  if(!result.ok)process.exitCode=1
} finally { app.kill('SIGTERM') }
