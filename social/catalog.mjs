// Read the actual post-extension catalog. No user input participates in this build.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const root = 'https://atlas.bns.studio/'
export const path = p => fileURLToPath(new URL('../' + p, import.meta.url))
export const read = p => readFileSync(path(p))
export const json = p => JSON.parse(read(p))
export const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const slug = x => {
  assert.match(x, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  return x
}
const short = s => {
  const t = s.replace(/\s+/g, ' ').trim()
  if (t.length <= 196) return t
  const sentence = t.slice(0, 196).lastIndexOf('. ')
  return sentence > 68 ? t.slice(0, sentence + 1) : t.slice(0, 194).replace(/\s+\S*$/, '') + '…'
}

const approved = {
  regional: {
    title: 'Baja California 3D · Atlas interactivo',
    desc: 'Recorre Tijuana, Mexicali, Ensenada, Playas de Rosarito y Valle de Guadalupe en 3D: mapas de datos abiertos, maquetas originales y recorridos por sus lugares emblemáticos.',
    alt: 'Ilustración de cinco maquetas de Tijuana, Mexicali, Ensenada, Playas de Rosarito y Valle de Guadalupe.',
    image: 'social/atlas-regional-diorama-v3.png',
    digest: '9ede3bb1ca2519617d0a152d20ccbe4611e1fa0635fbc50ad996ff4acc94ecc3'
  },
  'tijuana--cecut': {
    title: 'La Bola del CECUT · Tijuana | Baja California 3D',
    desc: 'Explora en 3D La Bola del CECUT, sus fuentes y el Centro Cultural Tijuana en el atlas interactivo de Baja California.',
    alt: 'Ilustración del modelo tridimensional de La Bola del CECUT y su explanada en Tijuana.',
    image: 'social/atlas-cecut-diorama-v3.png',
    digest: '9b3658a73e63aa3fa86147faeecd9f58b68ed5b343a51d75b7a7f7bd1ef276f1'
  }
}

export function routes(areas = json('dist/catalog.json')) {
  const settings = json('social/styling.json')
  const details = json('social/descriptions.es.json')
  const entries = [{ key:'regional', query:'', kind:'region', ...approved.regional }]
  function add(base, area) {
    const district = area !== base
    const areaID = slug(area.id)
    const q = new URLSearchParams({lugar:slug(base.id)})
    if (district) {
      assert.equal(base.id, area.parent)
      assert.ok(area.id.startsWith(base.id + '-'))
      q.set('zona', slug(area.id.slice(base.id.length + 1)))
    }
    const names = (settings[areaID]?.collection ?? area.stops.slice(0,3).map(s=>s.id))
      .map(id=>area.stops.find(s=>s.id===id).name)
    const group = new Intl.ListFormat('es-MX').format(names)
    const brand = area.collection==='occidente' ? ' | Atlas en relieve 3D' : ' | Baja California 3D'
    const common = { area:areaID, place:base.id, name:area.name }
    entries.push({
      ...common, key:areaID, kind:district ? 'district' : 'place', query:'?' + q,
      title:area.name + (area.state ? ' · ' + area.state : '') + brand, desc:short(area.description),
      alt:'Maquetas de ' + area.name + ' a distintas escalas. Se muestran ' + group + '.'
    })
    for (const stop of area.stops) {
      for (const historic of (stop.past ? [false,true] : [false])) {
        const state = historic ? {...stop, ...stop.past} : stop
        const p = new URLSearchParams(q)
        p.set('parada', slug(stop.id))
        if (historic) p.set('vista','historia')
        const key = areaID + '--' + slug(state.id)
        const title = state.name + ' · ' + area.name + brand
        const alt = state.representation==='map-symbol' ? details[key] : historic
          ? 'Reconstrucción ilustrativa de ' + state.name + ', Tijuana. La plaza fue demolida en 2007.'
          : 'Maqueta ilustrativa de ' + state.name + ' en ' + area.name + '. ' + (details[key] ?? '')
        entries.push({
          ...common, key, kind:historic ? 'history' : 'stop', query:'?' + p, stop:stop.id,
          id:state.id, label:state.name, title, desc:short(state.text), alt, ...approved[key]
        })
      }
    }
  }
  for (const place of areas) {
    add(place,place)
    for (const district of place.districts ?? []) add(place,district)
  }
  for (const k of ['query','key','title','desc','alt']) {
    assert.equal(new Set(entries.map(item=>item[k])).size,entries.length,'Duplicate ' + k)
  }
  for (const entry of entries) {
    if (entry.stop && entry.kind==='stop' && !entry.image) assert.ok(details[entry.key],'Describe the actual scene for '+entry.key)
    if (entry.image) assert.equal(sha(read('app/' + entry.image)),entry.digest)
    assert.ok(entry.title.length <= 85 && entry.desc.length < 200 && entry.alt.length < 300)
  }
  for (const key of Object.keys(approved)) assert.ok(entries.some(item=>item.key===key))
  return entries
}
