import { originalAreas } from './history.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { root, json } from '../pipeline/data.mjs'

const read = filename => readFileSync(filename, 'utf8')

test('Local review links point to files and named sections in the same checkout',()=>{
  const docs = ['README.md','NOTICES.md']
  for(const dir of ['contributions','docs','landmarks','review','sources']) {
    docs.push(...readdirSync(join(root,dir),{recursive:true})
      .filter(s=>s.endsWith('.md')).map(s=>join(dir,s)))
  }
  for(const path of docs) {
    const page=join(root,path)
    for(const [,href] of read(page).matchAll(/\]\(([^)]+)\)/g)) {
      if(/^(https?:|mailto:)/.test(href)) continue
      const [link,id]=href.split('#')
      const file=link?resolve(dirname(page),decodeURIComponent(link)):page
      const context=path+' → '+href
      assert.ok(!relative(root,file).startsWith('..') && existsSync(file),context)
      if(id && file.endsWith('.md')) {
        const anchors=Array.from(read(file).matchAll(/^#+ (.+)$/gm),([,h])=>
          h.toLowerCase().replace(/[^\p{Letter}\p{Number} _-]/gu,'').replaceAll(' ','-'))
        assert.ok(anchors.includes(decodeURIComponent(id)),context)
      }
    }
  }
})

test('Collection page quotes each viewport, map transfer and height count from the receipts',()=>{
  const folder=join(root,'review','collection')
  const page=read(join(folder,'README.md'))
  const {reports}=json(join(folder,'browser.json'))
  const mb=value=>(value/1e6).toFixed(2)
  const format=value=>value.toLocaleString('en-US').replaceAll(',',' ')
  const row=values=>'| '+values.join(' | ')+' |'
  for(const area of originalAreas()) {
    const {stats,webBaseBytes,webFirstStopBytes}=json(join(root,'review',area.id,'assets.json'))
    const items=[area.name,area.reach/500+' km',format(stats.footprints),
                 format(stats.heights.unknown),mb(webBaseBytes)+' MB',mb(webFirstStopBytes)+' MB']
    assert.ok(page.includes(row(items)),row(items))
    for(const view of ['phone','desktop']) {
      const {startup:s,stops}=reports[area.id][view]
      const max=key=>Math.max(...stops.map(stop=>stop[key]))
      const numbers=[area.name,mb(s.responseBodyBytes),s.firstRenderSubmissionMs,s.sceneReadyMs,
                     s.longestStartupTaskMs,format(max('triangles')),max('draws'),mb(max('heapBytes')),
                     mb(max('geometryBytes'))]
      assert.ok(page.includes(row(numbers)),row(numbers))
    }
  }
})
