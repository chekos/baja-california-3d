// Recreate the original pre-model OpenCities rows from the licensed atlas snapshots.
// The conversion follows pipeline/opencities.mjs at the pinned atlas revision.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {join, resolve} from 'node:path'

const [atlas, input, workspace] = process.argv.slice(2).map(p => resolve(p))
const intake=JSON.parse(readFileSync(join(import.meta.dirname,'intake.json')))
const pin = (repo, commit) => assert.equal(execFileSync('git', ['rev-parse','HEAD'], {cwd:repo, encoding:'utf8'}).trim(), commit)
pin(atlas, 'ef1ba3c15b29dcbe03988f54e6ef777ce7c9021c')
pin(input, '1fa64e24ff311b095699b372ec57b5050f212b74')
const {source, sortedAreas, project, digest} = await import(join(atlas, 'pipeline/data.mjs'))
const {modelGround, terrainMask, extraOutlines, linePier, pierStrokes, keepTrees} =
    await import(join(atlas, 'pipeline/opencities.mjs'))
const lib = join(input, 'packages/opencities/src/builder')
const {buildScene} = await import(join(lib,'scene.mjs'))
const {ROADS} = await import(join(lib,'roads.mjs'))
const flip = ([x,y]) => [y,x]
const prepared = join(workspace, 'baseline')
mkdirSync(prepared, {recursive:true})
for (const area of sortedAreas().filter(a=>['tijuana','mexicali','playas-de-rosarito'].includes(a.id))) {
  const {features,hills} = source(area)
  const {from} = project(area.center)
  function way([key,tags,points]) {
    const geometry = []
    for (let i=0;i<points.length;i+=2) {
      const [lon, lat] = from([points[i]/2,points[i+1]/2])
      geometry.push({lat,lon})
    }
    const {municipal,...t}=tags
    if (municipal && Number(tags.height)===Number(tags['building:levels'])*3.5) delete t.height
    return {type:'way',id:Number(key.slice(1)),tags:t,geometry}
  }
  const roads=features.roads.filter(([,t])=>Object.hasOwn(ROADS,t.highway)).map(way)
  const mapped=(features.trees ?? []).map(([id,x,y,palm])=>{
    const [lon,lat]=from([x/2,y/2])
    return {type:'node',id,lat,lon,tags:{natural:'tree',...(palm&&{leaf_type:'palm'})}}
  })
  const map={
    buildings: features.buildings.filter(([id])=>id.startsWith('w')).map(way),parts:[],
    ground:[...mapped,...roads,...features.ground.filter(row=>!area.coast||!linePier(row)).map(way),
      ...(area.coast?features.coast.map(way):[])],beyond:!area.coast
  }
  const more=extraOutlines(features,from), center=flip(area.center), reach=area.reach
  const {scene,half,trees,facts,counts}=buildScene({center,reach,kind:'city',map,
    hills:modelGround(hills,area,features.sea),more,
    most:Math.min(44200,Math.max(26000,map.buildings.length+more.length)),looked:area.stops.map(s=>flip(s.at))})
  terrainMask(scene,half,area.coast)
  if (area.coast) scene.piers.push(...pierStrokes(features.ground.filter(linePier),reach))
  const retained=keepTrees(trees,features.trees??[],area)
  counts.trees=retained.length/6
  const id=area.id, root=join(workspace,id), folder='places/mx/'+id+'/'
  // Always compare with the submitted head, even after the candidate advances.
  const submitted=intake.prs[id]
  const tree=execFileSync('git',['rev-parse',submitted.head+':'+folder.slice(0,-1)],{cwd:root,encoding:'utf8'}).trim()
  assert.equal(tree,submitted.placeTree)
  const before = path=>execFileSync('git',['show',submitted.head+':'+folder+path],{cwd:root,maxBuffer:12500000})
  const previous=JSON.parse(before('scene.json'))
  const info=JSON.parse(before('place.json'))
  assert.equal(digest(retained),digest(before('trees.bin')))
  const dropped=new Set(previous.gone??[])
  const baseline=join(workspace,'proof/contributions/opencities/candidates',id,'candidate.json')
  const existing=JSON.parse(readFileSync(baseline))
  const output=join(workspace,'baseline',id+'-dense.json')
  const denseBytes=readFileSync(output)
  assert.equal(digest(denseBytes),existing.files[folder+'scene.json'].sha256)
  const dense=JSON.parse(denseBytes), hidden=new Set(dense.gone??[])
  assert.ok([...hidden].every(i=>dropped.has(i)))
  assert.equal(digest(JSON.stringify(scene.buildings.filter((_,i)=>!hidden.has(i)))),digest(JSON.stringify(dense.buildings)))
  const afterDrop=scene.buildings.filter((_,i)=>!dropped.has(i))
  assert.deepEqual(digest(JSON.stringify(afterDrop)),digest(JSON.stringify(previous.buildings)),id+' surviving rows')
  for(const key of Object.keys(previous)) {
    if (['buildings','models','gone','parts','stadiums'].includes(key))continue
    assert.equal(digest(JSON.stringify(scene[key])), digest(JSON.stringify(previous[key])),id+' '+key)
  }
  assert.equal(counts.recorded+counts.floors+counts.guessed,counts.drawn)
  if(id==='tijuana') {
    assert.equal(previous.buildings.length,13275)
    assert.equal(scene.buildings.length,29852)
    assert.equal(dropped.size,16577)
    assert.equal(dense.buildings.length,29840)
    assert.equal(dropped.size-hidden.size,16565)
  }
  const first=info.landmarks.map(l=>l.id)
  const details = {counts,plain:scene.buildings.length,parts:scene.parts?.length,stadiums:scene.stadiums?.length,
    dense:dense.buildings.length,missing:dropped.size-hidden.size,modelFootprints:hidden.size,
    addedBack:scene.buildings.length-previous.buildings.length,plainSHA256:digest(JSON.stringify(scene.buildings)),
    coveredSourceIDs:scene.buildings.filter((_,i)=>dropped.has(i)).map(r=>r[0]).filter(id=>first.includes(id))}
  assert.deepEqual(details,submitted.restored)
  console.log(id,JSON.stringify(details))
  writeFileSync(join(prepared,id+'.json'),JSON.stringify({counts,scene,details,facts})+'\n')
}
