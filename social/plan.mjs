import assert from 'node:assert/strict'
import { mkdirSync,writeFileSync } from 'node:fs'
import { json,read,sha,path,routes } from './catalog.mjs'

const catalog=json('dist/catalog.json')
const areas=catalog.flatMap(c=>[c,...(c.districts??[])])
const entries=routes(catalog)
const tiles=[]
const overviews=[]
for(const c of entries) {
  if(!c.area) continue
  const area=areas.find(a=>a.id===c.area)
  const settings=json('social/styling.json')[c.area]??{}
  if(!c.stop) {
    const ids=settings.collection??area.stops.slice(0,3).map(s=>s.id)
    assert.equal(new Set(ids).size,ids.length)
    const members=ids.map(id=>{
      const s=area.stops.find(s=>s.id===id)
      assert.ok(s,area.id+' '+id)
      return area.id+'--'+s.id
    })
    overviews.push({...c,members,layout:settings.layout,caption:[area.name,area.state??'Baja California 3D']})
    continue
  }
  const s=area.stops.find(s=>s.id===c.stop)
  const state=c.kind==='history'?{...s,...s.past}:s
  const opt=settings[c.id]??{}
  const folder='dist/data/'+area.id+'/'
  const receipt=json(folder+'receipt.json')
  const lod=receipt.assets.find(a=>a.id===state.id)?.levels[1]
  const source=folder+(lod ? state.id+'/lod1.glb' : 'map.bin')
  const digest=sha(read(source))
  assert.equal(digest,lod?.sha256??receipt.map.sha256)
  if(!lod) assert.equal(area.id,'tijuana-playas','A new non-model stop needs an approved cartographic scene')
  const bearing=opt.bearing??state.camera[0]
  const pitch=opt.pitch??Math.max(22,Math.min(state.camera[2],42))
  const caption=opt.caption??[state.name,area.name]
  const context=opt.window||opt.crossing?{map:folder+'map.bin',mapDigest:receipt.map.sha256}:{}
  if(context.map)assert.equal(sha(read(context.map)),context.mapDigest)
  if(opt.crossing) {
    const neighbor=area.stops.find(s=>s.id===opt.crossing)
    assert.equal(state.detailAlongside,neighbor.id)
    const source=folder+neighbor.id+'/lod1.glb'
    const digest=receipt.assets.find(a=>a.id===neighbor.id).levels[1].sha256
    assert.equal(sha(read(source)),digest)
    context.neighbor={source,digest,at:neighbor.at}
  }
  tiles.push({...c,caption,source,digest,lod:!!lod,bearing,pitch,at:state.at,pad:state.pad,style:opt,...context})
}
const jobs=[...tiles,...overviews]
const folder=path('work/cards/')
mkdirSync(folder,{recursive:true})
writeFileSync(folder+'plan.json',JSON.stringify(jobs,null,2)+'\n')
console.log(entries.length+' routes, '+tiles.length+' individual tiles (including the CECUT collection model), '+overviews.length+' overview compositions.')
console.log(entries.filter(e=>e.image).length+' locked illustrations, '+jobs.filter(j=>!j.image).length+' renders to publish.')
