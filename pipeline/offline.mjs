/** Write a self-contained review file. Never contacts a host. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { digest, root, save } from './data.mjs'

const read = name => readFileSync(join(root, 'dist', name))
const encode = bytes => bytes.toString('base64')
const wanted = process.argv.slice(2)
const catalog = JSON.parse(read('catalog.json')).filter(a => !wanted.length || wanted.includes(a.id))
assert.ok(catalog.length && (!wanted.length || catalog.length === wanted.length), 'Unknown or duplicate place')
const archive = { 'catalog.json': encode(Buffer.from(JSON.stringify(catalog))) }
if (catalog.length > 1) for(const group of new Set(catalog.map(a=>a.collection??'norte')))
  for(const file of [group+'.bin',group+'.svg','manifest.json'])archive[group+'/'+file]=encode(read(group+'/'+file))
for (const area of catalog.flatMap(a=>[a,...(a.districts??[])])) {
  if (area.context) archive[area.context.path] = encode(read(area.context.path))
  const directory = 'data/' + area.id + '/'
  archive[directory + 'map.bin'] = encode(read(directory + 'map.bin'))
  for (const stop of area.stops.flatMap(s=>[s,...(s.past?[s.past]:[]),
    ...(s.stations??[]).filter(v=>v.model).map(v=>({id:v.model,model:v.model}))])) if (stop.model) {
    for (const level of [0, 1]) {
      const name = directory + stop.id + '/lod' + level + '.glb'
      archive[name] = encode(read(name + '.bin'))
    }
  }
}
const css = read('atlas.css').toString().replace(/url\(\.\/([a-z]+\.woff2)\)/g,
  (_, name) => 'url(data:font/woff2;base64,' + encode(read(name)) + ')')
const script = 'window.ATLAS_ARCHIVE=' + JSON.stringify(archive) + ';\n' + read('atlas.js')
const license = ['THIRD_PARTY.txt','NOTICES.md'].map(name => read(name).toString()).join('\n\n')
const inline = text => text.replace(/<\/script/gi, '<\\/script')
const html = read('index.html').toString()
  .replace('<link rel="stylesheet" href="./atlas.css">', () => '<style>' + css + '</style>')
  .replace('<script defer src="./atlas.js"></script>', () =>
    '<script type="text/plain" id="licenses">' + inline(license) + '</script>\n<script>' + inline(script) + '</script>')
const path = join(root, 'work', 'offline', (catalog.some(a=>a.collection)?'Atlas en relieve 3D':'Baja California 3D') + (catalog.length === 1 ? ' - ' + catalog[0].name : '') + '.html')
save(path, html)
console.log(path, Buffer.byteLength(html), 'bytes', digest(Buffer.from(html)))
