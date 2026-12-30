// Extract the 770 x 686 map rectangle from the six official 1200 x 750 captures.
// Omit contributor profile pictures, site header and the sidebar. Preserve the map credits.
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {existsSync,readdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=process.env.D
const sharp=createRequire(join(root,'oc/package.json'))('sharp')
const slug=process.argv[2]
assert(['tijuana','mexicali','playas-de-rosarito'].includes(slug))
const base=join(root,process.env.INITIAL==='1'?'receipts-initial':'receipts',slug)
const folders=readdirSync(base).filter(n=>n.startsWith('gate-'))
assert.equal(folders.length,1)
const gate=join(base,folders[0])
const layers=[]
for(let n=0;n<6;n++){
  const source=join(gate,'ready',n+'.jpg')
  assert(existsSync(source))
  const meta=await sharp(source).metadata()
  assert.equal(meta.width,1200)
  assert.equal(meta.height,750)
  const input=await sharp(source).extract({left:430,top:64,width:770,height:686}).png().toBuffer()
  layers.push({input,left:(n%2)*774,top:Math.floor(n/2)*690})
}
await sharp({create:{width:1544,height:2066,channels:3,background:'#f7f8fc'}})
 .composite(layers).jpeg({quality:88}).toFile(join(gate,'maps.jpg'))
await sharp(join(gate,'maps.jpg')).resize(820).jpeg({quality:90}).toFile(join(base,'maps-review.jpg'))

// Visible phone layout. Take only the map including credits, above the profile area.
const sessions=readdirSync(base).filter(n=>n.startsWith('visible-phone-'))
if(sessions.length===0)process.exit(0)
assert.equal(sessions.length,1)
const phone=join(base,sessions[0])
const data=JSON.parse(readFileSync(join(phone,'run.json')))
const taps=data.actions.filter(x=>x.action==='open'||/^detail [1-5]$/.test(x.action))
assert.equal(taps.length,6)
const columns=[]
for(const [i,row] of taps.entries()){
  assert.equal(row.seen,0)
  assert.deepEqual(row.viewport,[390,844])
  assert.deepEqual(row.canvases[0],[780,936])
  assert.equal(row.dpr,2)
  const input=await sharp(join(phone,row.screenshot)).extract({left:0,top:64,width:390,height:468}).png().toBuffer()
  columns.push({input,left:(i%3)*394,top:Math.floor(i/3)*472})
}
await sharp({create:{width:1178,height:940,channels:3,background:'#f7f8fc'}})
 .composite(columns).jpeg({quality:89}).toFile(join(gate,'phone.jpg'))

const won=data.actions.find(x=>x.badge&&x.seen===5)
if(won){
  await sharp(join(phone,won.screenshot)).extract({left:22,top:116,width:346,height:281}).jpeg({quality:93}).toFile(join(gate,'badge.jpg'))
}

// Tijuana only, after four extra desktop zoom-outs or six on phone at landmark four.
if(slug==='tijuana'&&process.env.INITIAL!=='1'){
 for(const mode of ['desktop','phone']){
  const dirs=readdirSync(base).filter(n=>n.startsWith('visible-'+mode+'-'))
  assert.equal(dirs.length,1)
  const folder=join(base,dirs[0])
  const rows=JSON.parse(readFileSync(join(folder,'run.json'))).actions
  assert.equal(rows[13].action,'detail 4')
  assert(rows.slice(14,mode==='phone'?20:18).every(x=>x.action==='out'&&x.seen===0&&x.path===rows[13].path))
  const n=mode==='phone'?19:17
  const rect=mode==='phone'?{left:0,top:64,width:390,height:468}:{left:430,top:64,width:770,height:686}
  await sharp(join(folder,rows[n].screenshot)).extract(rect).jpeg({quality:93})
   .toFile(join(gate,'torres-'+mode+'.jpg'))
 }
}
