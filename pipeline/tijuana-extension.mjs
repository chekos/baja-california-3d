// Optional atlas-only controls. The five-stop native exports always use places/*.json.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { json, project, record, root, versions } from './data.mjs'
import { controls } from '../models/tijuana-sites.mjs'
import market from '../models/mercado-hidalgo.mjs'
import plaza from '../models/plaza-rio.mjs'
import toreo from '../models/toreo.mjs'
import { monumental, historical } from '../models/tijuana-arenas.mjs'

import { arco, pasaje, caesars, foro } from '../models/revolucion.mjs'
import { corridor } from './revolucion.mjs'

export const extraModels = {
  'avenida-revolucion': [arco,'models/revolucion.mjs'],
  'revu-pasaje': [pasaje,'models/revolucion.mjs'],
  'revu-caesars': [caesars,'models/revolucion.mjs'],
  'revu-jai-alai': [foro,'models/revolucion.mjs'],
  'mercado-hidalgo': [market,'models/mercado-hidalgo.mjs'],
  'plaza-rio': [plaza,'models/plaza-rio.mjs'],
  toreo: [toreo,'models/toreo.mjs'],
  'toreo-historico': [historical,'models/tijuana-arenas.mjs'],
  monumental: [monumental,'models/tijuana-arenas.mjs']
}
const folder = 'extensions/tijuana/'
const settings = slug => json(join(root,folder + slug + '.json'))
export const playas = () => settings('playas')
const names = ['plaza-rio','mercado-hidalgo','toreo','avenida-revolucion']
const file = source => ({...record(join(root,source)), source})

export function extensionMetadata(area) {
  const inputs = ['sources/tijuana/extension.geojson','pipeline/tijuana-extension.mjs','models/tijuana-sites.mjs']
  if(area.kind==='district')inputs.push(folder+'playas.json','app/paseo.mjs','sources/tijuana-playas/README.md')
  for(const stop of area.stops) {
    if(extraModels[stop.id]) inputs.push(extraModels[stop.id][1])
    if(stop.stations) inputs.push('pipeline/revolucion.py','pipeline/revolucion.mjs','sources/tijuana/revolucion.geojson','sources/tijuana/revolucion.md')
    if(stop.past) inputs.push(extraModels[stop.past.id][1])
    if(names.includes(stop.id))inputs.push(folder + stop.id + '.json')
  }
  return { inputs:[...new Set(inputs)].map(file), controlsDate:controls.asOf,
    alternativeViews:area.stops.flatMap(s=>s.past?[s.past.id]:[]) }
}

export function extend(area, features) {
  if(!['tijuana','tijuana-playas'].includes(area.id)) return area
  assert.equal(controls.sourceSha256,versions.osm.sha256)
  const {to} = project(area.center)
  const projectWay = ring => ring.flatMap(p => to(p).map(n=>Math.round(n*2)))
  const next = {...area, extension:true, assetReceipt:'review/tijuana-extension/'+area.id+'.json'}
  const shapes = []
  if(area.id==='tijuana') {
    assert.equal(area.stops.length,5)
    const extra = names.map(settings)
    next.stops = area.stops.concat(extra)
    next.branch='atlas/tijuana-revolucion-20261230'
    next.baseChecked=area.checked
    next.checked='2026-12-30'
    next.description='Nueve paradas entre La Revu, el Centro, la Zona Río y Agua Caliente. Cambia al mapa de Playas para caminar junto al Pacífico.'
    next.scope='Ventana urbana de 6.4 km de lado, recortada en la frontera. Playas está en una ventana costera separada. La zona este y gran parte del municipio quedan fuera.'
    const loaded = new Set([...features.buildings,...features.ground].map(([id])=>id))
    const sites = new Set(extra.flatMap(s=>[s.osm,...s.replace]))
    for(const {id,properties,geometry} of controls.features) {
      if(!sites.has(id)) continue
      const path = projectWay(geometry.coordinates[0])
      const {zone,version,...tags} = properties
      const group = tags.building?'buildings':'ground'
      if(!loaded.has(id))features[group].push([id,tags,path])
      if(tags.building || tags.amenity==='fountain') shapes.push([id,tags,path])
    }
    assert.equal(shapes.length,28)
    features.shapes=shapes
    corridor(area,features,extra.find(s=>s.stations))
    assert.equal(shapes.length,32)
    // Site boundaries are not building envelopes. A site cannot remove another stop's polygon.
    assert.equal(sites.size,extra.reduce((n,s)=>n+1+s.replace.length,0))
  } else {
    const select = id => controls.features.find(f=>f.id===id)
    const route = select('walk')
    const metric = f => f.geometry.coordinates.map(p=>to(p).map(v=>+v.toFixed(3)))
    const path = metric(route)
    const steps = controls.features.filter(f=>f.properties.highway==='steps')
      .map(f=>({id:f.id,line:metric(f)}))
    assert.equal(steps.length,9)
    assert.ok(path.every(p=>p.every(v=>Math.abs(v)<area.reach)))
    const geometry = select('w15584519').geometry
    shapes.push(['w15584519',{leisure:'stadium'},projectWay(geometry.coordinates[0])])
    features.walk = {path,steps,metres:route.properties.approxMetres,ways:route.properties.fromWays,
      junction:route.geometry.coordinates.findIndex(p=>p.every((v,i)=>v===route.properties.join[i])),
      cliff:projectWay(select('w1072083568').geometry.coordinates)}
    assert.ok(features.walk.junction>0)
  }
  features.shapes = shapes
  return next
}
