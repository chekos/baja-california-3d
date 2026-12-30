/** Free-camera cross-check against the current upstream engine. Does not award the walking badge.
 * With the official site running, pass its checkout path and the place slug.
 */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const [folder, slug] = process.argv.slice(2)
assert.ok(folder && /^[a-z-]+$/.test(slug))
const read = p => JSON.parse(readFileSync(p))
const receipt = read('contributions/opencities/candidates/' + slug + '/candidate.json')
const place = 'mx/' + slug
assert.equal(receipt.place, place)
const { chromium } = createRequire(resolve(folder, 'site/package.json'))('playwright-core')
const origin = 'http://127.0.0.1:' + Number(process.env.ATLAS_REVIEW_PORT ?? 3517)
const out = join('work', 'native-' + slug)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 750 }, reducedMotion: 'reduce' })
  const errors = [], near = new Set()
  await page.route('**/*', route => {
    const u = new URL(route.request().url())
    return u.origin === origin && !/^\/(music|audio|avatars)\//.test(u.pathname) ? route.continue() : route.abort()
  })
  page.on('pageerror', e => errors.push(e.message.split('\n')[0]))
  page.on('response', r => {
    const url = new URL(r.url())
    if (r.ok() && url.pathname.includes('/near/')) near.add(url.pathname.split('/').at(-1))
  })
  await page.goto(origin + '/places/index.json')
  const stops = await page.evaluate(async place => {
    document.body.innerHTML = '<div id="city" style="position:fixed;inset:0"></div>'
    const { mountCity } = await import('/opencities.js')
    const city = window.nativeCity = await new Promise((onReady, onError) =>
      mountCity('#city', { place, base: '/places', onReady, onError }))
    await city.complete()
    city.tour(city.place.landmarks)
    return city.place.landmarks
  }, place)
  const expected = read('places/' + slug + '.json').stops
  assert.deepEqual(stops.map(x => x.id), expected.map(x => x.osm))
  assert.deepEqual(stops.map(x => x.facing), expected.map(x => (x.camera[0] + 180) % 360))
  const camera = []
  for (const [index, s] of stops.entries()) {
    const sample = await page.evaluate(async i => {
      const city = window.nativeCity, all = city.place.landmarks, stop = all[i]
      city.tour(all, [], stop.id)
      city.show(stop)
      city.select(stop.id)
      await city.complete()
      for (let f = 0; f < 5; f++) await new Promise(requestAnimationFrame)
      return { id: stop.id, name: stop.name, facing: stop.facing, at: stop.at,
        spot: city.spotOf(stop.id), camera: city.gaze().cam }
    }, index)
    assert.ok(sample.spot && sample.camera.distance > 0)
    const delta = Math.hypot((sample.spot[0] - sample.camera.at[0]) * 111320,
      (sample.spot[1] - sample.camera.at[1]) * 111320 * Math.cos(sample.spot[0] * Math.PI / 180))
    assert.ok(delta < 150, sample.name)
    const path = join(out, index + '.jpg')
    await page.screenshot({ path, type: 'jpeg', quality: 80, timeout: 90000 })
    camera.push({ ...sample, centerDifferenceM: +delta.toFixed(2) })
    console.log(sample.name, 'target offset', delta.toFixed(1), 'm')
  }
  await page.evaluate(async () => {
    window.nativeCity.select(null)
    window.nativeCity.setCamera({ at: window.nativeCity.place.center, facing: 0,
      distance: window.nativeCity.place.reach * 2, rise: 1.0 })
    await window.nativeCity.complete()
    for (let f = 0; f < 5; f++) await new Promise(requestAnimationFrame)
  })
  await page.screenshot({ path: join(out, 'far.jpg'), type: 'jpeg', quality: 85, timeout: 90000 })
  const fetched = [...near].sort()
  const missed = expected.filter(s => !fetched.includes(s.id + '.bin') && !fetched.includes(s.id + '-small.bin')).map(s => s.id)
  const data = { place, base: receipt.base, tree: receipt.placeTree, runner: 'mountCity, tour, show, select, setCamera',
    mode: 'Native engine, free camera, motion reduced. No walking badge.', camera, fetched, missed, errors }
  writeFileSync(join(out, 'native.json'), JSON.stringify(data, null, 2) + '\n')
  assert.deepEqual(errors, [])
  assert.deepEqual(missed, [])
} finally {
  await browser.close()
}
