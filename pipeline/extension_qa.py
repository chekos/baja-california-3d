"""Exercise locally built atlas chapters in Chromium. No public or signed-in pages."""
import argparse
import functools
import http.server
import json
import threading
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright
from qa import AXE, FLAGS, Handler, OBSERVE, ROOT, WEB, frame, signature

PROFILES = {'desktop': (1360, 860, 1), 'phone': (390, 844, 2), 'narrow': (320, 640, 2)}
CENTRE = ['plaza-rio', 'mercado-hidalgo', 'toreo']
COAST = ['monumental', 'malecon', 'mondragon', 'parque-mexico', 'acantilado']


def inspect(browser, base, profile, chapter, folder, reduced_motion, light=False):
    w, h, dpr = PROFILES[profile]
    mobile = profile != 'desktop'
    page = browser.new_page(viewport={'width': w, 'height': h}, device_scale_factor=dpr,
                            is_mobile=mobile, has_touch=mobile, locale='es-MX',
                            reduced_motion=reduced_motion)
    page.set_default_timeout(28000)
    page.add_init_script('(' + OBSERVE + ')()')
    errors, samples, shots, audits, transfers = [], [], {}, {}, {}
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text[:250]) if msg.type == 'error' else None)
    page.on('requestfailed', lambda req: errors.append([req.failure, urlparse(req.url).path]))
    page.on('request', lambda req: errors.append('external') if
            urlparse(req.url).scheme in ('http','https') and
            urlparse(req.url).netloc != urlparse(base).netloc else None)
    page.on('response', lambda res: errors.append([res.status, urlparse(res.url).path])
            if res.status >= 400 else None)

    def hit(key):
        loc = page.locator('#' + key)
        loc.tap() if mobile else loc.click()

    def wait(target=None, detail=False):
        page.wait_for_function("""([id, lod]) => {
          const m=window.atlasMetrics?.()
          return m?.ready && !m.moving && (!id || m.stop===id) && (!lod || m.detail)
        }""", arg=[target, detail], timeout=150000)
        page.evaluate('document.fonts.ready')
        frame(page)

    def open_url(q, target, lod=False):
        page.goto(base + '?lugar=tijuana&' + q, wait_until='domcontentloaded')
        wait(target, lod)

    def record(name, shot=True, audit=False):
        frame(page)
        m = page.evaluate("""() => {
          const m=window.atlasMetrics()
          const overflow=document.documentElement.scrollWidth-window.innerWidth
          const visible = document.querySelector('canvas:not([hidden])')
          const collisions=[]
          const keys=['switches','street','along','coastbar','tools','legend']
          const ui=keys.map(id=>document.getElementById(id)).filter(n=>n.getClientRects().length)
          for(const [i,a] of ui.entries())for(const b of ui.slice(i+1)) {
            const r=a.getBoundingClientRect(),s=b.getBoundingClientRect()
            if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>2 &&
                Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>2) collisions.push([a.id,b.id])
          }
          return {...m,overflow,collisions,canvas:visible.id,query:location.search,
                  maxTask:Math.max(0,...window.pauses.map(p=>p[1]))}
        }""")
        print(profile, chapter, name, m['stop'], m['mode'], m['canvas'], m['collisions'],
              m['overflow'], m.get('triangles'), flush=True)
        if m['overflow'] or m['collisions'] or m.get('warning'):
            errors.append([name, m['overflow'], m['collisions'], m.get('warning')])
        m['name'] = name
        samples.append(m)
        if shot:
            path = folder / (profile + '-' + name + '.jpg')
            page.screenshot(path=path, type='jpeg', quality=85, scale='css')
            shots[path.name] = signature(path)
        if audit and not light:
            if not page.evaluate("typeof window.axe==='object'"):
                page.add_script_tag(path=str(ROOT / 'node_modules/axe-core/axe.min.js'))
            audits[name] = page.evaluate(AXE)
            if audits[name]:
                errors.append(['axe', name, audits[name]])
        return m

    def network(name):
        transfers[name] = page.evaluate("""() => {
            const r=performance.getEntriesByType('resource')
            return {bytes:r.reduce((s,x)=>s+x.encodedBodySize,0),
                    assets:r.filter(x=>x.name.includes('/data/')).map(x=>new URL(x.name).pathname)}
        }""")

    def source():
        hit('sources')
        links = page.locator('dialog[open] a').evaluate_all('ns=>ns.map(n=>n.href)')
        assert links and all(x.startswith('https://') for x in links), links
        assert any('openstreetmap.org/' in x for x in links)
        assert any('/blob/atlas/tijuana-cuatro/review/tijuana-extension/' in x for x in links)
        hit('done')
        hit('credits')
        refs = page.locator('dialog[open] a').evaluate_all('ns=>ns.map(n=>n.href)')
        assert all(x.startswith('https://') for x in refs)
        for marker in ('openstreetmap.org/copyright', 'inegi.org.mx/', '/NOTICES.md', '/sources/tijuana/extension.md',
                       '/tree/atlas/tijuana-cuatro/sources/tijuana', '/blob/atlas/tijuana-cuatro/review/tijuana-extension/'):
            assert any(marker in x for x in refs), marker
        hit('done')

    def walk(flat=False):
        suffix = '-map' if flat else ''
        hit('along')
        wait('malecon')
        first = record('walk-start' + suffix, True, True)
        assert first['metres'] == 0 and first['mode'] == 'paseo'
        hit('advance')
        assert page.locator('#metres').input_value() == '25'
        hit('rewind')
        assert page.locator('#metres').input_value() == '0'
        slider = page.locator('#metres')
        slider.focus()
        page.keyboard.press('ArrowRight')
        assert slider.input_value() == '1'
        slider.evaluate("""n=>{n.value='565';n.dispatchEvent(new Event('input',{bubbles:true}))}""")
        page.wait_for_function("new URL(location).searchParams.get('m')==='565'")
        page.locator('#flat' if flat else '#world').focus()
        for key, expected in [('ArrowUp',566), ('Shift+ArrowDown',541), ('Shift+ArrowUp',566), ('ArrowDown',565)]:
            page.keyboard.press(key)
            assert int(slider.input_value()) == expected
        mid = record('walk-mid' + suffix)
        assert mid['metres'] == 565 and 'm=565' in mid['query']
        if not flat:
            hit('flip')
            page.wait_for_function("new URL(location).searchParams.get('rumbo')==='norte'")
            turn = record('walk-reverse')
            assert turn['backwards'] and 'rumbo=norte' in turn['query']
            page.locator('#world').focus()
            page.keyboard.press('ArrowUp')
            assert int(slider.input_value()) == 564
            hit('map-mode')
            page.wait_for_function("new URL(location).searchParams.get('plano')==='1'")
            same = record('walk-in-plan')
            assert same['canvas']=='flat' and same['metres']==564
            hit('tour-mode')
            page.wait_for_function("!new URL(location).searchParams.has('plano')")
            restored = record('walk-resumed')
            assert restored['canvas']=='world' and restored['metres']==564 and restored['backwards']
        slider.focus()
        page.keyboard.press('End')
        last = record('walk-end' + suffix)
        assert last['metres'] == 1186 and page.locator('#advance').is_disabled()
        hit('along')
        wait('malecon')
        assert page.locator('#coastbar').is_hidden()

    try:
        if chapter == 'centro':
            open_url('parada=plaza-rio', CENTRE[0], True)
            network('centro')
            assert not any('tijuana-playas' in s for s in transfers['centro']['assets'])
            for i, name in enumerate(CENTRE):
                if i:
                    hit('next')
                    wait(name, True)
                m = record(name, True, i == 0)
                assert m['renderer'] == 'WebGL2' and not m['historic']
                if not light:
                    source()
                if page.locator('#street').is_visible():
                    hit('street')
                    wait(name, True)
                    record(name + '-street')
                    hit('street')
                    wait(name, True)
            hit('era')
            wait('toreo', True)
            past = record('toreo-historico', True, True)
            assert past['historic'] and past['mode'] == 'historia' and 'historia' in past['query']
            assert '1957' in page.locator('#summary').inner_text()
            if not light:
                source()
            hit('era')
            wait('toreo', True)
            assert not page.evaluate('atlasMetrics().historic')
            hit('map-mode')
            wait('toreo')
            record('centro-map')
            if page.locator('#tour-open').is_visible():
                hit('tour-open')
                assert page.locator('dialog[open] .stop').count() == 8
                hit('done')
            else:
                assert page.locator('#tour-list .stop').count() == 8
        elif chapter == 'playas':
            open_url('zona=playas&parada=malecon', 'malecon')
            network('playas')
            assert not any('/data/tijuana/' in s for s in transfers['playas']['assets'])
            assert record('malecon', True, True)['renderer'] == 'WebGL2'
            if not light:
                source()
            walk()
            hit('back')
            wait('monumental', True)
            record('monumental')
            hit('street')
            wait('monumental', True)
            record('monumental-street')
            for name in COAST[1:]:
                hit('next')
                wait(name)
                record(name + '-tour', name != 'malecon')
            hit('map-mode')
            wait()
            record('playas-map')
        elif chapter == 'links':
            open_url('parada=toreo&vista=historia', 'toreo', True)
            assert record('direct-history')['historic']
            hit('era')
            wait('toreo', True)
            assert not page.evaluate('atlasMetrics().historic')
            assert 'historia' not in page.url
            open_url('zona=playas&parada=malecon&vista=paseo&m=565&rumbo=norte', 'malecon')
            assert record('direct-walk')['backwards']
            assert page.locator('#metres').input_value() == '565'
            if mobile:
                page.set_viewport_size({'width': h, 'height': w})
                frame(page)
                assert page.evaluate('atlasMetrics().metres') == 565
                page.set_viewport_size({'width': w, 'height': h})
                frame(page)
            open_url('zona=playas&parada=malecon&vista=paseo&plano=1&m=866', 'malecon')
            junction = record('direct-junction')
            assert junction['canvas']=='flat' and junction['metres']==866
            open_url('motor=2d&zona=playas&parada=malecon&vista=paseo&m=2000', 'malecon')
            clamped = record('direct-flat')
            assert clamped['metres']==1186 and clamped['renderer']=='2D'
            open_url('parada=mercado-hidalgo&vista=historia', 'mercado-hidalgo', True)
            assert record('direct-rejected-history')['mode']=='tour'
            open_url('parada=cecut', 'cecut', True)
            assert record('direct-return')['id']=='tijuana'
        elif chapter == 'plano':
            open_url('motor=2d&parada=toreo', 'toreo')
            assert record('flat-centro', True, True)['renderer'] == '2D'
            assert page.locator('#era').is_hidden()
            if page.locator('#tour-open').is_visible():
                hit('tour-open')
                button = page.locator('dialog[open] button.eta')
                button.tap() if mobile else button.click()
            else:
                hit('chapter')
            wait('malecon')
            assert 'zona=playas' in page.url and 'motor=2d' in page.url
            assert record('flat-playas')['renderer'] == '2D'
            walk(True)
            hit('atlas-link')
            page.locator('#region[open]').wait_for()
            record('regional', True, True)
            page.keyboard.press('Escape')
            page.select_option('#places', 'valle-de-guadalupe')
            page.wait_for_url('**/*lugar=valle-de-guadalupe*')
            wait()
            assert page.evaluate('atlasMetrics().id') == 'valle-de-guadalupe'
            page.select_option('#places', 'tijuana')
            wait('cecut')
            assert page.evaluate('atlasMetrics().id') == 'tijuana'
    except Exception as err:
        errors.append(str(err)[:700])
        print('Problem:', errors, flush=True)
        if not page.is_closed():
            page.screenshot(path=folder/(profile+'-'+chapter+'-failure.jpg'), quality=80, scale='css')
    finally:
        page.close()
    report = {'viewport': [w,h], 'dpr': dpr, 'motion': reduced_motion, 'browser': browser.version,
              'samples': samples, 'transfers': transfers, 'shots': shots, 'audits': audits, 'errors': errors}
    (folder/(profile+'-'+chapter+'.json')).write_text(json.dumps(report, indent=2, ensure_ascii=False)+'\n')
    return not errors


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--chromium', type=Path)
    parser.add_argument('--out', type=Path, default=ROOT/'work/extension')
    parser.add_argument('--profiles', nargs='+', choices=PROFILES, default=['desktop','phone'])
    parser.add_argument('--chapters', nargs='+', choices=['centro','playas','plano','links'], default=['centro','playas','plano'])
    parser.add_argument('--motion', choices=['reduce','no-preference'], default='reduce')
    parser.add_argument('--light', action='store_true')
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=WEB))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = 'http://127.0.0.1:%d/' % server.server_port
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=args.chromium.resolve() if args.chromium else None, args=FLAGS)
            results = [inspect(browser, base, profile, chapter, args.out, args.motion, args.light)
                       for profile in args.profiles for chapter in args.chapters]
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    if not all(results):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
