// Local, single-browser gate. Only --rehearse uses software rendering.
// The Mac runner must use its own temporary Chrome profile and Metal. No live URLs.
import {createHash} from 'node:crypto'
import {execFileSync, spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {readFileSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {chromium} from '../work/slot/node_modules/playwright-core/index.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
process.chdir(root)
const load=name=>readFileSync(name)
const json=name=>JSON.parse(load(name))
const digest=b=>createHash('sha256').update(b).digest('hex')
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const rehearsal=process.argv[2]==='--rehearse'
assert.equal(process.argv.length,rehearsal?3:2)
assert.ok(process.env.ATLAS_CHROMIUM)
if(!rehearsal)assert.equal(process.platform,'darwin')
const version=json('work/slot/package-lock.json').packages['node_modules/playwright-core']
assert.equal(version.version,'1.61.1')
assert.equal(version.integrity,'sha512-h7Qlt6m4REp25qvIdvbDtVmD4LqVXfpRxhORv9L0jzETM05p4fuPJ3dKyuSXQxDSbXnmS79HAgi9589lGSpLkg==')
const candidate='30a61888d25bf379e129554fe201e4ad587ceaef'
const web=digest(load('social/review/web.sha256'))
const worker=digest(load('work/public-social/worker.mjs'))
assert.equal(web,'bb89c612dc9555668d6a5b3d72109040ef46892c39b6304764016071839db2c2')
assert.equal(worker,'70473d309118dd1eb97d73b19312b8dc250d74e4382c0ae5f5568c9e17c6257c')
git('diff','--exit-code','--quiet',candidate,'--','app','models','sources','places','deploy','social','package-lock.json',
  ':(exclude)social/loopback.mjs',':(exclude)social/check-browser.py')
const catalog=json('work/public-social/site/catalog.json')
const cities=['teocaltiche','nochistlan']
const output={candidate,source:git('rev-parse','HEAD'),scriptSha256:digest(load('pipeline/occidente_gpu.mjs')),
  mode:rehearsal?'software rehearsal':'accelerated Chrome, emulated phone',
  web,worker,node:process.version,playwrightCore:version.version,runs:[]}
output.motion=rehearsal?'reduced':'default'
const started=Date.now()
let browser,base,deadline
const server=spawn(process.execPath,['social/loopback.mjs'],{stdio:['pipe','pipe','inherit']})
const exited=once(server,'exit')
const round=n=>Math.round(n*10)/10
const quantile=(list,q)=>list.slice().sort((a,b)=>a-b)[Math.max(0,Math.ceil(q*list.length)-1)]

// Observe the API without changing the atlas render path or its frame scheduling.
function instrument() {
  const obs=window.observed={draws:0,losses:0,recording:false,tasks:[],gaps:[],last:0}
  document.addEventListener('webglcontextlost',()=>obs.losses++,true)
  for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']){
    const w=WebGL2RenderingContext.prototype,fn=w[k]
    w[k]=function(...args){obs.draws++;return Reflect.apply(fn,this,args)}
  }
  new PerformanceObserver(list=>obs.tasks.push(...list.getEntries().map(e=>e.duration)))
    .observe({type:'longtask',buffered:true})
  function frame(t){
    if(!obs.recording)return
    if(obs.last)obs.gaps.push(t-obs.last)
    obs.last=t
    requestAnimationFrame(frame)
  }
  window.beginTrack=()=>{
    obs.last=0
    obs.recording=true
    requestAnimationFrame(frame)
  }
}

async function run(city,phone){
  const area=catalog.find(a=>a.id===city)
  const viewport=phone?{width:390,height:844}:{width:1280,height:800}
  const profile=phone?'touch':'desktop'
  console.log(city,profile,'opening')
  const context=await browser.newContext({viewport,deviceScaleFactor:phone?3:1,
    isMobile:phone,hasTouch:phone,locale:'es-MX',serviceWorkers:'block',reducedMotion:rehearsal?'reduce':'no-preference'})
  try{
    const page=await context.newPage()
    const failures=[]
    page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,155))})
    page.setDefaultTimeout(18000)
    page.on('pageerror',e=>failures.push(e.message))
    page.on('response',r=>{if(r.status()>=400)failures.push(String(r.status())+' '+new URL(r.url()).pathname)})
    page.on('requestfailed',r=>failures.push(r.failure()?.errorText))
    await context.route('**/*',route=>{
      if([base,'data:','blob:'].some(prefix=>route.request().url().startsWith(prefix)))return route.continue()
      failures.push('off-origin request')
      return route.abort()
    })
    await page.addInitScript(instrument)
    const el=s=>page.locator(s)
    const act=s=>phone?el(s).tap():el(s).click()
    const wait=expected=>page.waitForFunction(x=>{
      const a=window.atlasMetrics?.()
      return a?.ready&&!a.moving&&Object.entries(x).every(([k,v])=>a[k]===v)
    },expected)
    await page.goto(base+'?lugar='+city,{waitUntil:'domcontentloaded'})
    await wait({id:city})
    const renderer=await page.evaluate(()=>{
      const g=document.querySelector('#world').getContext('webgl2')
      const dbg=g?.getExtension('WEBGL_debug_renderer_info')
      return dbg?g.getParameter(dbg.UNMASKED_RENDERER_WEBGL):''
    })
    if(rehearsal) assert.match(renderer,/SwiftShader/i)
    else {
      assert.ok(/Metal/i.test(renderer)&&/Apple|AMD|Intel/i.test(renderer),'Expected a hardware Metal renderer: '+renderer)
      assert.doesNotMatch(renderer,/software|swiftshader|llvmpipe|WARP/i)
    }
    const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    const observations=[], unique=new Set(), transitions=[]
    let initial,idle
    async function inspect(stop,mode,since){
      await wait({id:city,renderer:'WebGL2',stop,mode,detail:true})
      await settle()
      const m=await page.evaluate(()=>{
        const m=atlasMetrics(),c=document.querySelector('#world'),gl=c.getContext('webgl2')
        return {...m,elapsed:performance.now(),lost:gl.isContextLost(),losses:observed.losses,
          ratio:Math.max(c.width/c.clientWidth,c.height/c.clientHeight),
          visible:c.clientWidth>0&&c.clientHeight>0&&!c.hidden,
          pageFits:document.documentElement.scrollWidth<=innerWidth+1}
      })
      if(since!==undefined){
        transitions.push(m.elapsed-since)
        gaps.push(...await page.evaluate(()=>{observed.recording=false;return observed.gaps.slice()}))
      }
      assert.ok(m.visible&&m.pageFits&&!m.lost&&!m.losses&&!m.warning,stop+' '+mode)
      assert.ok(m.draws>0&&m.triangles>0&&m.geometryBytes>0&&m.modelBytes>0)
      observations.push(m)
      if(!initial){
        await page.evaluate(()=>document.fonts.ready)
        await page.waitForTimeout(600)
        initial=await page.evaluate(()=>{
          const timing=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
          return {bodyBytes:timing.reduce((n,r)=>n+r.encodedBodySize,0),requests:timing.length,
            idleStart:observed.draws,elapsed:performance.now(),dpr:devicePixelRatio}
        })
        assert.ok(initial.bodyBytes>0&&initial.idleStart>0)
        await page.waitForTimeout(5000)
        idle=await page.evaluate(()=>({end:observed.draws,elapsed:performance.now()}))
      }
      // Check a reduced pixel sample in memory. No picture, trace or video is saved.
      const frame=await el('#world').screenshot({type:'jpeg',quality:70,scale:'css'})
      const colors=await page.evaluate(async encoded=>{
        const bytes=Uint8Array.from(atob(encoded),k=>k.charCodeAt(0))
        const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}))
        const ctx=new OffscreenCanvas(64,48).getContext('2d')
        ctx.drawImage(bitmap,0,0,64,48)
        bitmap.close()
        const d=ctx.getImageData(0,0,64,48).data,bins=new Set()
        for(let i=0;i<d.length;i+=4)bins.add((d[i]>>4)*256+(d[i+1]>>4)*16+(d[i+2]>>4))
        return bins.size
      },frame.toString('base64'))
      assert.ok(colors>8,stop+' flat frame '+colors)
      unique.add(digest(frame))
    }
    const gaps=[]
    async function change(control,id,mode){
      console.log(city,profile,id,mode)
      const since=await page.evaluate(()=>{observed.gaps=[];beginTrack();return performance.now()})
      await act(control)
      await inspect(id,mode,since)
      await settle()
    }
    for(const [i,s] of area.stops.entries()){
      if(!i)await inspect(s.id,'tour')
      else await change('#next',s.id,'tour')
      await change('#street',s.id,'calle')
    }
    assert.equal(unique.size,12)
    await act('#along')
    await wait({mode:'paseo'})
    const route=json('sources/'+city+'/streets.json')
    for(const s of route.stops){
      await el('#metres').evaluate((input,m)=>{input.value=m;input.dispatchEvent(new Event('input'))},s.metres)
      await wait({mode:'paseo',metres:s.metres,stop:s.id})
    }
    // The linear tour ends at Los Arcos facing the way back. The loop does not.
    const direction=await page.evaluate(()=>atlasMetrics().backwards)
    assert.equal(direction,!route.loop)
    await act('#flip')
    await wait({backwards:!direction})
    await act('#map-mode')
    await el('#flat').waitFor({state:'visible'})
    await act('#atlas-link')
    await page.waitForFunction(()=>!document.querySelector('#terrain').hidden&&document.querySelector('#relief').naturalWidth>0)
    assert.equal(await el('#region-links [data-area]').count(),2)
    await act('#region-choices [data-region="norte"]')
    await page.waitForFunction(()=>!document.querySelector('#terrain').hidden && document.querySelector('#region-links').children.length===5 && document.querySelector('#relief').naturalWidth>0)
    const results=await page.evaluate(()=>({lost:observed.losses,tasks:observed.tasks}))
    assert.equal(results.lost,0)
    assert.deepEqual(failures,[])
    const peak=k=>Math.max(...observations.map(m=>m[k]))
    assert.ok(gaps.length&&transitions.length===11)
    const first=observations[0]
    const entry={city,profile,viewport,dpr:initial.dpr,renderer,
      firstSubmittedMs:round(first.first),readyMs:round(first.ready),firstDetailObservedMs:round(first.elapsed),
      initialBodyBytes:initial.bodyBytes,requests:initial.requests,pixelRatio:round(first.ratio),initialDraws:first.draws,
      idleMs:round(idle.elapsed-initial.elapsed),idleGLDraws:idle.end-initial.idleStart,
      distinctWebGLFrames:unique.size,walkStops:route.stops.length,contextLosses:results.lost,
      longestObservedTaskMs:Math.max(0,...results.tasks),transitionMedianMs:round(quantile(transitions,.5)),
      transitionWorstMs:round(Math.max(...transitions)),frameGapP95Ms:round(quantile(gaps,.95)),frameGapMaxMs:round(Math.max(...gaps)),
      peakDraws:peak('draws'),peakTriangles:peak('triangles'),peakGeometryBytes:peak('geometryBytes'),
      peakModelBytes:peak('modelBytes'),peakEstimatedJSHeap:peak('heapBytes')}
    output.runs.push(entry)
    console.log(JSON.stringify(entry))
  } finally {await context.close()}
}

try{
  const gate=new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error('Time budget reached')),rehearsal?440000:300000)})
  const handle=async()=>{
    const lines=createInterface({input:server.stdout})
    ;[base]=await Promise.race([once(lines,'line'),exited.then(()=>{throw Error('Staged localhost failed')})])
    assert.match(base,/^http:\/\/127\.0\.0\.1:\d+\/$/)
    const args=['--disable-dev-shm-usage','--enable-precise-memory-info',
      ...(rehearsal?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--enable-gpu','--use-angle=metal'])]
    browser=await chromium.launch({executablePath:resolve(process.env.ATLAS_CHROMIUM),
      chromiumSandbox:process.platform==='darwin',headless:true,args,timeout:20000})
    output.chrome=browser.version()
    for(const phone of [false,true])for(const city of cities)await run(city,phone)
  }
  await Promise.race([handle(),gate])
  assert.equal(output.runs.length,4)
  output.wallSeconds=round((Date.now()-started)/1000)
  const target='work/slot/'+(rehearsal?'software':'hardware')+'.json'
  writeFileSync(target,JSON.stringify(output,null,2)+'\n')
  console.log(target,output.wallSeconds+'s')
} finally {
  clearTimeout(deadline)
  if(browser)await browser.close()
  server.stdin.end()
  await exited
}
