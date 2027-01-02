import { build } from 'esbuild'
import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { root, save, sortedAreas } from './data.mjs'

const out=join(root,'dist')
mkdirSync(out,{recursive:true})
for(const path of ['index.html','atlas.css','robots.txt','sitemap.xml','manifest.webmanifest']) copyFileSync(join(root,'app',path),join(out,path))
mkdirSync(join(out,'social'),{recursive:true})
for(const name of ['atlas-cecut-v1.png','atlas-cecut-v2.png','atlas-regional-diorama-v3.png','atlas-cecut-diorama-v3.png','icon.svg','favicon-32.png','apple-touch-icon.png','icon-192.png','icon-512.png']) copyFileSync(join(root,'app/social',name),join(out,'social',name))
const licenses=[readFileSync(join(root,'licenses/CDLA-Permissive-2.0.txt'),'utf8')]
for(const [font,dir,name] of [['manrope','@fontsource-variable','manrope'],['fraunces','@fontsource-variable','fraunces'],['plex','@fontsource','ibm-plex-mono']]) {
  const src=join(root,'node_modules',dir,name)
  const weight=font==='plex'?'400':'wght'
  copyFileSync(join(src,'files',name+'-latin-'+weight+'-normal.woff2'),join(out,font+'.woff2'))
  licenses.push(readFileSync(join(src,'LICENSE'),'utf8'))
}
for(const area of sortedAreas()) if(area.context) {
  save(join(out,area.context.path),readFileSync(join(root,area.context.path)))
}
for(const group of new Set(sortedAreas().map(a=>a.collection??'norte')))
  for(const file of [group+'.bin',group+'.svg','manifest.json'])
    save(join(out,group,file),readFileSync(join(root,'sources',group,file)))
licenses.push(readFileSync(join(root,'node_modules/three/LICENSE'),'utf8'),readFileSync(join(root,'LICENSE'),'utf8'))
save(join(out,'THIRD_PARTY.txt'),licenses.join('\n\n'))
await build({entryPoints:[join(root,'app/main.mjs')],format:'iife',bundle:true,minify:true,
  legalComments:'inline',target:'es2022',outfile:join(out,'atlas.js')})
console.log('Local viewer JS',statSync(join(out,'atlas.js')).size,'bytes')
