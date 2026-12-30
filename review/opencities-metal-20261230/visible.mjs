// Visible, isolated Chrome. One local map only. Keep the raw pictures on the test machine.
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync } from 'node:fs'
import { join,resolve } from 'node:path'
import { createInterface } from 'node:readline'
import assert from 'node:assert/strict'
const [slug,layout] = process.argv.slice(2)
assert(['tijuana','mexicali','playas-de-rosarito'].includes(slug))
assert(['desktop','phone'].includes(layout))
const work = resolve(process.env.D), repo = join(work,'oc'), org = 'http://localhost:3517'
const require = createRequire(join(repo,'package.json'))
const {chromium,devices} = require('playwright-core')
const git = (...args) => execFileSync('git',args,{cwd:repo,encoding:'utf8'}).trim()
const identity = git('rev-parse','HEAD','HEAD^1','HEAD^2','HEAD^{tree}','HEAD:places/mx/'+slug).split('\n')
const ledger = JSON.parse(readFileSync(join(process.env.R,'candidate-checks.json')))[slug]
assert.equal(identity[2],ledger.head)
assert.equal(identity[4],ledger.placeTree)
assert.equal(git('status','--porcelain'),'')
const place = JSON.parse(readFileSync(join(repo,'places/mx',slug,'place.json')))
const httpPlace = await fetch(org+'/places/mx/'+slug+'/place.json')
assert(httpPlace.ok)
const served=Buffer.from(await httpPlace.arrayBuffer())
assert.deepEqual(served,readFileSync(join(repo,'site/public/places/mx',slug,'place.json')))
const markers=JSON.parse(served).landmarks
assert.equal(markers.length,5)
for(const [i,landmark] of place.landmarks.entries())for(const k in landmark)assert.deepEqual(markers[i][k],landmark[k])
const prefix = join(work,'receipts',slug)
mkdirSync(prefix,{recursive:true})
const dir = mkdtempSync(join(prefix,'visible-'+layout+'-'))
const phone=layout==='phone'
const config=phone?{...devices['Pixel 7'],viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}:{viewport:{width:1200,height:750},deviceScaleFactor:1}
const iso=()=>new Date().toISOString()
const run={slug,layout,identity,started:iso(),input:phone?'touch emulation':'mouse',physicalPhone:false,actions:[],failedHttp:[],pageErrors:0}
const root=org+'/'+slug
const browser=await chromium.launch({channel:'chrome',headless:false,args:['--use-angle=metal','--enable-gpu']})
const context=await browser.newContext({...config,locale:'en-US'})
const page=await context.newPage()
page.setDefaultTimeout(12000)
run.version=browser.version()
run.renderer=await page.evaluate(()=>{
 const g=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true})
 const m=g?.getExtension('WEBGL_debug_renderer_info')
 return m ? g.getParameter(m.UNMASKED_RENDERER_WEBGL) : null
})
assert(run.renderer && !/llvmpipe|software|swiftshader/i.test(run.renderer))
page.on('pageerror',err=>{run.pageErrors++;console.log('page error',err.message.slice(0,120))})
page.on('response',r=>{
 if(r.status()>=400){const u=new URL(r.url());run.failedHttp.push([r.status(),u.origin===org?u.pathname.split('/')[1]:'other'])}
})
const button=(name)=>page.getByRole('button',{name}).first()
const use=async control=>phone ? control.tap() : control.click()
function visited(n){
 const screen=[...document.querySelectorAll('button[aria-label]')].filter(b=>b.offsetWidth&&b.offsetHeight).map(b=>b.getAttribute('aria-label')).join(' ')+' '+document.body.innerText
 const value=Number(screen.match(/(\d+) of 5 visited/)?.[1]||screen.match(/([1-5])\/5\b/)?.[1]||0)
 return n===-1?value:value>n||screen.includes('You visited all five!')
}
const count=()=>page.evaluate(visited,-1)
const badge=()=>page.getByRole('dialog').getByText('You visited all five!').isVisible()
const go=async(i=0)=>{
 const target=i?root+'?building='+encodeURIComponent(place.landmarks[i-1].id):root
 const rsp=await page.goto(target,{waitUntil:'domcontentloaded',timeout:60000})
 assert.equal(rsp.status(),200)
 assert.equal(new URL(page.url()).origin,org)
 await page.getByLabel(/^3D map of/).first().waitFor({state:'visible',timeout:50000})
 await page.getByRole('status').filter({hasText:/\S/}).first().waitFor({state:'detached',timeout:45000})
 if(i)await page.getByRole('main').getByRole('button',{name:/^Back to /}).waitFor({timeout:50000})
 else await button(/^Tour the top 5 landmarks/).waitFor({timeout:50000})
}
const save=()=>writeFileSync(join(dir,'run.json'),JSON.stringify(run,null,2)+'\n')
async function record(action,error){
 const path=String(run.actions.length).padStart(2,'0')+'.jpg'
 const s=await page.evaluate(()=>({viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,touch:navigator.maxTouchPoints,
  overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),visible:document.visibilityState,
  path:location.pathname+(new URL(location.href).searchParams.has('building')?'?building='+new URL(location.href).searchParams.get('building'):''),
  canvases:[...document.querySelectorAll('canvas')].filter(c=>c.offsetWidth&&c.offsetHeight).map(c=>[c.width,c.height])}))
 const won=await badge(),seen=won?5:await count()
 const buttons=(await page.getByRole('button').evaluateAll(bs=>bs.filter(b=>b.offsetWidth&&b.offsetHeight).map(b=>(b.getAttribute('aria-label')||b.title||b.textContent).trim().slice(0,72))))
 const selected=buttons.filter(t=>/^Next:|of 5 visited|^Tour the top|visited all five|top 5 landmarks|^Fly to |^Back to |^Close|^Zoom /.test(t))
 const jpg=await page.screenshot({path:join(dir,path),type:'jpeg',quality:82,scale:'css',timeout:10000})
 const arrival=await page.locator('[role=status]').allInnerTexts()
 const row={action,at:iso(),...s,seen,badge:won,controls:selected,arrival,screenshot:path,sha256:createHash('sha256').update(jpg).digest('hex')}
 if(error)row.error=error.name
 run.actions.push(row);save()
 console.log(JSON.stringify({...row,sha256:undefined,canvases:s.canvases.slice(0,1)}))
 if(!selected.length)console.log('controls',buttons.slice(0,14))
}
async function step(action){
 let error
 try{
  if(action==='open')await go()
  else if(/^detail [1-5]$/.test(action))await go(Number(action.slice(-1)))
  else if(action==='back'){await use(page.getByRole('main').getByRole('button',{name:/^Back to /}).first());await page.getByRole('main').getByRole('button',{name:/^Back to /}).first().waitFor({state:'detached'})}
  else if(action==='begin'||action==='next'){
   const before=await count()
   const b=button(action==='begin'?/^Tour the top 5 landmarks/:/^Next: /)
   if(action==='next' && !(await b.isVisible()))await use(button(/of 5 visited/))
   console.log('control',await b.getAttribute('aria-label')||await b.innerText())
   await use(b)
   await page.waitForFunction(visited,before,{timeout:45000})
   if(await count()===5||await badge())await page.getByRole('dialog').getByText('You visited all five!').waitFor({timeout:20000})
  }
  else if(action==='list')await use(button(/of 5 visited/))
  else if(action==='tools')await use(page.locator('[aria-controls="map-tools"]'))
  else if(action==='map')await use(button(/^Map view/))
  else if(/^fly [1-5]$/.test(action)){
    const fly=page.locator('section button[aria-pressed]').nth(Number(action.slice(-1))-1)
    console.log('fly',await fly.getAttribute('title'))
    await use(fly)
    await page.waitForTimeout(4500)
  }
  else if(action==='close')await use(page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).first())
  else if(action==='in'||action==='out'){
   const zoom=button(action==='in'?/^Zoom in/:/^Zoom out/)
   if(!await zoom.isVisible())await use(page.locator('[aria-controls="map-tools"]'))
   await use(zoom)
   if(phone)await use(page.locator('[aria-controls="map-tools"]'))
  }
  else if(action==='inspect')console.log((await page.locator('body').ariaSnapshot()).split('\n').slice(0,85).join('\n'))
  else if(action==='look'){}
  else throw new Error('Unknown command')
  await page.waitForTimeout(action==='open'||action.startsWith('detail')?2200:1050)
 }catch(e){console.log('check',e.name,e.message.split('\n')[0].slice(0,200));error=e}
 await record(action,error)
}
try{
 console.log(JSON.stringify({dir,version:run.version,renderer:run.renderer,landmarks:place.landmarks.map(l=>[l.id,l.name])}))
 const rl=createInterface({input:process.stdin,terminal:false})
 await step('open')
 console.log('ready')
 for await(const line of rl){
  if(line.trim()==='done')break
  if(line.trim()==='next' && (await badge()||await count()===5)){console.log('badge reached');continue}
  await step(line.trim())
  console.log('ready')
 }
 rl.close()
}finally{
 run.ended=iso();save()
 await context.close();await browser.close()
}
