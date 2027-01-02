"""Reproducible local review. Run after npm run build and npm run offline."""
import argparse
import functools
import hashlib
import http.server
import json
import threading
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'dist'
PROFILES = {'desktop': [1360, 860], 'phone': [390, 844]}
FLAGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage',
         '--enable-precise-memory-info', '--ignore-gpu-blocklist']
OBSERVE = """() => {
  window.pauses = []
  new PerformanceObserver(list=>pauses.push(...list.getEntries().map(e=>[e.startTime, e.duration])))
    .observe({type:'longtask', buffered:true})
}"""
AXE = """async () => {
  const results = await axe.run(document, {runOnly: {type:'tag',
    values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})
  return results.violations.map(t=>[t.id,t.nodes.map(n=>[n.target,n.failureSummary])])
}"""


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def signature(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def frame(page):
    page.evaluate('() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))')


def idle(page, stop=None):
    page.wait_for_function("""id => {
        const m=window.atlasMetrics?.()
        return m?.ready && !m.moving && (!id || m.stop===id && m.detail)
    }""", arg=stop, timeout=45000)
    frame(page)


def audit(page, name):
    if not page.evaluate("typeof window.axe==='object'"):
        page.add_script_tag(path=str(ROOT / 'node_modules/axe-core/axe.min.js'))
    errors = page.evaluate(AXE)
    if errors:
        raise AssertionError((name, errors))


def session(browser, profile, url, offline=False, motion='reduce'):
    width, height = PROFILES[profile]
    mobile = profile == 'phone'
    page = browser.new_page(viewport=dict(width=width, height=height), device_scale_factor=1,
                            is_mobile=mobile, has_touch=mobile, reduced_motion=motion, locale='es-MX')
    page.context.set_offline(offline)
    page.add_init_script('(' + OBSERVE + ')()')
    errors = []
    page.on('request', lambda req: errors.append('unexpected request ' + req.url)
            if urlparse(req.url).scheme in ('http', 'https') and
            (offline or urlparse(req.url).netloc != urlparse(url).netloc) else None)
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('response', lambda res: errors.append(str(res.status) + ' ' + res.url) if res.status >= 400 else None)
    page.on('requestfailed', lambda req: errors.append(str(req.failure) + ' ' + req.url))
    page.goto(url, wait_until='domcontentloaded')
    page.evaluate('document.fonts.ready')
    return page, errors


def click(page, key):
    button = page.locator('#' + key)
    if page.evaluate('navigator.maxTouchPoints>0'):
        button.tap(timeout=8000)
    else:
        button.click(timeout=8000)


def walkthrough(browser, url, area, profile, folder):
    page, errors = session(browser, profile, url)
    cdp = page.context.new_cdp_session(page)
    shots = {}
    samples = []
    stops = area['stops']
    def shot(name):
        frame(page)
        path = folder / (profile + '-' + name + '.jpg')
        page.screenshot(path=str(path), type='jpeg', quality=84)
        shots[path.name] = signature(path)
    def measure():
        cdp.send('HeapProfiler.collectGarbage')
        m = page.evaluate('window.atlasMetrics()')
        return {k: m[k] for k in ['stop', 'triangles', 'draws', 'geometryBytes', 'modelBytes',
                                  'heapBytes', 'textureCount', 'backingCanvas']}
    for i, stop in enumerate(stops):
        if i:
            click(page, 'next')
        idle(page, stop['id'])
        assert page.locator('#title').inner_text().replace('\n', ' ') == stop['name']
        assert 'parada=' + stop['id'] in page.url
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.evaluate("document.querySelector('#next').getBoundingClientRect().bottom <= innerHeight+1")
        m = page.evaluate('window.atlasMetrics()')
        assert m['id'] == area['id'] and m['renderer'] == 'WebGL2' and m['triangles'] > 0 and 'warning' not in m
        if not i:
            first = dict(firstRenderSubmissionMs=round(m['first']), sceneReadyMs=round(m['ready']),
                         decodedMapMs=round(m['mapReady']),
                         longestStartupTaskMs=page.evaluate(
                             "Math.max(0,...pauses.filter(t=>t[0]<=atlasMetrics().ready).map(t=>t[1]))"),
                         responseBodyBytes=page.evaluate(
                             "[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]"
                             ".reduce((s,e)=>s+e.encodedBodySize,0)"))
        samples.append(measure())
        print(profile, stop['id'], samples[-1], flush=True)
        shot(stop['id'])
        if stop.get('ground'):
            click(page, 'street')
            idle(page, stop['id'])
            assert page.evaluate("atlasMetrics().mode==='calle'")
            shot(stop['id'] + '-ground')
            click(page, 'street')
            idle(page, stop['id'])
        click(page, 'sources')
        assert page.locator('#content a').count() >= len(stop['sources'])
        page.keyboard.press('Escape')
        assert not page.locator('#details').is_visible()
    click(page, 'next')
    idle(page, stops[0]['id'])
    audit(page, 'tour')
    for key in ['plus', 'minus', 'north', 'center', 'overview']:
        click(page, key)
        idle(page)
    assert page.evaluate("atlasMetrics().mode==='general'")
    if profile == 'desktop':
        shot('overview')
    click(page, 'map-mode')
    assert page.locator('#flat').is_visible()
    shot('map')
    parcel = {}
    if area.get('inspectionCheck'):
        check = area['inspectionCheck']
        for _ in range(check['zoom']):
            click(page, 'plus')
        frame(page)
        canvas = page.locator('#flat')
        if profile == 'phone':
            canvas.tap()
        else:
            canvas.click()
        link = page.locator('#way')
        assert link.is_visible()
        assert link.get_attribute('href') == 'https://www.openstreetmap.org/way/' + check['way'][1:]
        assert page.locator('#kind').inner_text().startswith(check['label'])
        parcel['inspection'] = dict(layer=check['label'], way=check['way'], href=link.get_attribute('href'))
        shot('parcel')
        page.keyboard.press('Escape')
        assert not page.locator('#inspection').is_visible()
        click(page, 'center')
    page.locator('#flat').focus()
    for key in ['+', 'ArrowUp', '0']:
        page.keyboard.press(key)
    click(page, 'data-mode')
    assert page.locator('#legend').is_visible()
    audit(page, 'map')
    if profile == 'desktop':
        shot('heights')
    click(page, 'data-mode')
    click(page, 'tour-mode')
    idle(page, stops[0]['id'])
    click(page, 'credits')
    assert page.locator('#details img').get_attribute('alt')
    page.wait_for_function("document.querySelector('#details img')?.naturalWidth>0")
    audit(page, 'credits')
    click(page, 'done')
    page.locator('#world').focus()
    for key in ['d','a','ArrowLeft','2','1']:
        page.keyboard.press(key)
    idle(page, stops[0]['id'])
    assert not errors, errors
    page.close()
    return dict(viewport=PROFILES[profile], startup=first, stops=samples, captures=shots,
                axe21AA=['tour', 'map with height classification', 'credits'], runtimeErrors=errors, **parcel)


def fallback(browser, url, area):
    page, errors = session(browser, 'phone', url + '&motor=2d')
    idle(page)
    assert page.locator('#flat').is_visible()
    assert page.locator('#tour-mode').is_disabled()
    for i, stop in enumerate(area['stops']):
        click(page, 'map-mode')
        page.wait_for_function("atlasMetrics().mode==='mapa'")
        target = page.evaluate("i => atlasMetrics().mapTargets[i]", i)
        page.locator('#flat').tap(position=dict(x=target[0], y=target[1]), timeout=4000)
        assert page.evaluate("atlasMetrics().stop") == stop['id'], (i, target)
    click(page, 'tour-open')
    page.locator('#content .stop').last.tap()
    assert page.evaluate("atlasMetrics().stop") == area['stops'][-1]['id']
    assert page.locator('#flat').is_visible()
    assert not errors, errors
    page.close()


def standalone(browser, path, area):
    page, errors = session(browser, 'phone', path.as_uri() + '?lugar=' + area['id'], True, 'no-preference')
    for i, stop in enumerate(area['stops']):
        if i:
            click(page, 'next')
        idle(page, stop['id'])
        assert page.evaluate('atlasMetrics().id') == area['id']
    assert not errors, errors
    page.close()
    return dict(bytes=path.stat().st_size, sha256=signature(path), phoneAnimatedStops=len(area['stops']),
                networking='disabled')


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument('area')
    parser.add_argument('--chromium', type=Path, help='Optional installed Chromium executable')
    parser.add_argument('--offline', type=Path, help='Standalone HTML containing this area')
    parser.add_argument('--record', action='store_true', help='Replace tracked review evidence')
    args = parser.parse_args()
    area = next(a for a in json.loads((WEB / 'catalog.json').read_text()) if a['id'] == args.area)
    folder = ROOT / ('review' if args.record else 'work/qa') / args.area
    folder.mkdir(exist_ok=True, parents=True)
    host = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(WEB)))
    threading.Thread(target=host.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:' + str(host.server_address[1]) + '/?lugar=' + args.area
    html = args.offline or ROOT / 'work/offline' / ('Baja California 3D - ' + area['name'] + '.html')
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=args.chromium.resolve() if args.chromium else None, args=FLAGS)
            receipt = dict(area=args.area, engine='Chromium ' + browser.version + ' · SwiftShader',
                           conditions='Loopback, no throttling, DPR 1, emulated touch. One cold load per viewport. '
                                      'Heap after requested GC. Geometry includes retained buffers and instances. '
                                      'Excludes textures, framebuffer, driver allocations and process overhead.',
                           resourceSha256={p:signature(WEB/p) for p in ['index.html','atlas.js','atlas.css','catalog.json',
                                                                  'data/' + args.area + '/receipt.json']})
            for key in PROFILES:
                receipt[key] = walkthrough(browser, url, area, key, folder)
            fallback(browser, url, area)
            receipt['noWebGL'] = 'passed forced 2D'
            receipt['phoneMapTargetsTapped'] = len(area['stops'])
            receipt['offline'] = standalone(browser, html.resolve(), area)
            browser.close()
        (folder / 'browser.json').write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + '\n')
        print(args.area, 'review passed', folder)
    finally:
        host.shutdown()


if __name__ == '__main__':
    run()
