"""Exercise the portable atlas without a network under a denser, slower phone profile."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright
from qa import ROOT, WEB, FLAGS, OBSERVE, audit, frame, idle, signature

SIZE = {'width': 390, 'height': 844}
SCALE = 2
SLOW = 4


def modal(page, trigger, label):
    button, dialog = page.locator('#' + trigger), page.locator('#details')
    button.focus()
    page.keyboard.press('Enter')
    dialog.wait_for(state='visible', timeout=7000)
    assert page.evaluate("document.activeElement.id") == 'done'
    assert label in page.locator('#details-head').inner_text()
    assert page.evaluate('document.body.scrollWidth<=innerWidth')
    assert dialog.evaluate('(d)=>d.scrollWidth<=d.clientWidth+1')
    page.keyboard.press('Tab')
    assert page.evaluate("document.activeElement.closest('dialog')?.id") == 'details'


def close(page, trigger):
    page.keyboard.press('Escape')
    page.locator('#details').wait_for(state='hidden', timeout=4000)
    assert page.evaluate("document.activeElement.id") == trigger


def locator(page, area, stop):
    # Check the rendered canvas, independently of the production camera transform.
    sample = page.locator('#inset').evaluate("""(c,{at, center, reach})=>{
        const {width:w,height:h}=c
        const data=c.getContext('2d').getImageData(0,0,w,h).data
        let n=0,x=0,y=0
        for(let i=0;i<data.length;i+=4) {
            if(data[i]!==170 || data[i+1]!==62 || data[i+2]!==36 || data[i+3]!==255)continue
            n++
            x+=(i/4)%w+.5
            y+=Math.floor(i/4/w)+.5
        }
        if(!n)throw Error("Missing locator dot")
        const pixelsPerDegree=111320*143/reach
        const east=(at[0]-center[0])*pixelsPerDegree*Math.cos(center[1]*Math.PI/180)
        const south=(center[1]-at[1])*pixelsPerDegree
        const expected=(a,size)=>Math.max(18,Math.min(size-18,size/2+a))
        const err=Math.hypot(x/n-expected(east,w),y/n-expected(south,h))
        return {pixels:n, errorPx:Number(err.toFixed(3)),
                panned:Math.abs(east)>w/2-18||Math.abs(south)>h/2-18}
    }""", dict(at=stop['at'], center=area['center'], reach=area['reach']))
    assert 135 <= sample['pixels'] <= 210 and sample['errorPx'] < .5, (stop['id'], sample)
    return sample


def probe(browser, book, area):
    ctx = browser.new_context(viewport=SIZE, device_scale_factor=SCALE, has_touch=True,
                              is_mobile=True, locale='es-MX', reduced_motion='reduce',
                              offline=True)
    page = ctx.new_page()
    wire = ctx.new_cdp_session(page)
    wire.send('Emulation.setCPUThrottlingRate', dict(rate=SLOW))
    page.add_init_script('(' + OBSERVE + ')()')
    failures = []
    page.on('pageerror', lambda err: failures.append(str(err)))
    page.on('request', lambda r: failures.append(r.url)
            if urlparse(r.url).scheme in ('http', 'https') else None)
    url = book.as_uri() + '?lugar=' + area['id']
    page.goto(url, wait_until='domcontentloaded', timeout=60000)
    page.evaluate('document.fonts.ready')
    stops = area['stops']
    idle(page, stops[0]['id'])
    first = page.evaluate("""() => {
        const m=atlasMetrics()
        return {firstSubmissionMs:Math.round(m.first), baseReadyMs:Math.round(m.ready),
                longestStartupTaskMs:Math.max(0,...pauses.filter(t=>t[0]<=m.ready).map(t=>t[1])),
                backingCanvas:m.backingCanvas, deviceScale:devicePixelRatio,renderer:m.renderer}
    }""")
    assert first['renderer'] == 'WebGL2' and first['deviceScale'] == SCALE
    print(area['id'], first, flush=True)
    modal(page, 'help', 'Cómo explorar')
    audit(page, 'keyboard help')
    close(page, 'help')
    modal(page, 'tour-open', area['name'])
    assert page.locator('#content .stop').count() == len(stops)
    audit(page, 'stop menu')
    close(page, 'tour-open')
    links = 0
    visits, markers = [], {}
    for n, stop in enumerate(stops, 1):
        # A numeric shortcut should honor reduced motion, even during detail loading.
        page.keyboard.press(str(n))
        assert not page.evaluate("atlasMetrics().moving")
        idle(page, stop['id'])
        assert page.locator('#title').inner_text() == stop['name']
        markers[stop['id']] = locator(page, area, stop)
        modal(page, 'sources', stop['name'])
        hrefs = page.locator('#content a').evaluate_all('a=>a.map(x=>x.getAttribute("href"))')
        for href in stop['sources']:
            assert href in hrefs, (stop['id'], href, hrefs)
        assert all(href.startswith('https://') for href in hrefs)
        links += len(hrefs)
        audit(page, 'landmark evidence')
        close(page, 'sources')
        visits.append(stop['id'])
    # An actual WebGL context-loss event must trigger a navigable canvas fallback.
    available = page.evaluate("""() => {
        const canvas=document.getElementById("world")
        const loss=canvas.getContext("webgl2").getExtension("WEBGL_lose_context")
        if(!loss) return false
        loss.loseContext()
        return true
    }""")
    assert available
    page.wait_for_function("atlasMetrics().renderer==='2D'", timeout=8000)
    assert page.locator('#world').is_hidden() and page.locator('#flat').is_visible()
    assert page.evaluate("atlasMetrics().stop") == stops[-1]['id']
    page.locator('#next').tap(timeout=8000)
    frame(page)
    assert page.evaluate("atlasMetrics().stop") == stops[0]['id']
    page.locator('#data-mode').tap(timeout=8000)
    assert page.locator('#data-mode').get_attribute('aria-pressed') == 'true'
    page.locator('#map-mode').tap(timeout=8000)
    frame(page)
    assert page.evaluate("atlasMetrics().mapTargets.length") == 5
    audit(page, '2D after loss of 3D')
    assert not failures, failures
    ctx.close()
    return dict(startup=first, stops=visits, locator=markers, sourceLinks=links, focusReturned=True,
                reducedMotion=True, contextLoss='retained stop, wrapped to first and classified in 2D',
                axe=['help', 'menu', 'all source dialogs', '2D after context loss'], errors=failures)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--record', action='store_true')
    cli.add_argument('--chromium', type=Path)
    args = cli.parse_args()
    book = ROOT / 'work/offline/Baja California 3D.html'
    digest = signature(book)
    baseline = json.loads((ROOT / 'review/collection/browser.json').read_bytes())
    assert digest == baseline['sha256']
    areas = json.loads((WEB / 'catalog.json').read_bytes())
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium.resolve() if args.chromium else None,
                                     args=FLAGS)
        receipt = dict(sha256=digest, chromium=browser.version, viewport=SIZE, deviceScale=SCALE,
                       cpuSlowdown=SLOW, networking='disabled', renderer='SwiftShader',
                       sample='One file open per fresh browser context. No physical device.')
        receipt['areas'] = {a['id']: probe(browser, book, a) for a in areas}
        browser.close()
    out = ROOT / ('review/collection' if args.record else 'work/collection')
    out.mkdir(parents=True, exist_ok=True)
    (out / 'resilience.json').write_text(json.dumps(receipt, indent=2, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main()
