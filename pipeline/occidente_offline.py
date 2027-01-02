"""Verify the two-town export and the complete file, blocking external network requests."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'work/occidente'
TOWNS = ('teocaltiche', 'nochistlan')


def check(browser, path, areas, size, complete):
    mobile = size[0] < 760
    errors = []
    # WPE's offline switch also rejects a file: navigation to a plain empty
    # document. Deny network access explicitly while keeping local files usable.
    webkit = browser.browser_type.name == 'webkit'
    context = browser.new_context(offline=not webkit, service_workers='block', reduced_motion='reduce',
        is_mobile=mobile, has_touch=mobile, viewport={'width':size[0], 'height':size[1]})
    if webkit:
        def guard(route):
            if route.request.url.startswith(('file:', 'data:', 'blob:')):
                return route.continue_()
            errors.append('External request blocked')
            route.abort()
        context.route('**/*',guard)
    page = context.new_page()
    page.set_default_timeout(40000)
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('request',lambda r:None if r.url.startswith(('file:', 'blob:', 'data:'))
            else errors.append(r.url.split('?',1)[0]))
    el = page.locator
    def act(selector):
        if mobile:
            el(selector).tap()
        else:
            el(selector).click()
    def ready(city, renderer='WebGL2', **kwargs):
        page.wait_for_function("""wanted=>window.atlasMetrics &&
            (s=>s.ready && !s.moving && Object.keys(wanted).every(k=>wanted[k]===s[k]))(atlasMetrics())""",
            arg=dict(id=city, renderer=renderer, **kwargs))

    page.goto(path.resolve().as_uri(),wait_until='domcontentloaded')
    ready('tijuana' if complete else TOWNS[0])
    assert el('#places optgroup option').count() == (8 if complete else 2)
    assert 'OpenStreetMap' in el('#licenses').text_content()
    if complete:
        el('#places').select_option('tijuana-playas')
        ready('tijuana-playas',stop='malecon')
        el('#places').select_option(TOWNS[0])
        ready(TOWNS[0])
    checked = []
    for city in TOWNS:
        for i,stop in enumerate(areas[city]['stops']):
            if complete and i:
                break
            if i:
                act('#next')
            ready(city, stop=stop['id'], mode='tour', detail=True)
            act('#street')
            ready(city, stop=stop['id'], mode='calle', detail=True)
            assert el('#world').is_visible()
            checked.append(city+'/'+stop['id'])
        act('#along')
        ready(city, mode='paseo')
        assert el('#metres').is_visible()
        act('#atlas-link')
        page.wait_for_function("!document.querySelector('#terrain').hidden && document.querySelector('#relief').naturalWidth>0")
        assert el('#region-links [data-area]').count() == 2
        assert el('#region-choices').is_visible() == complete
        if city==TOWNS[0]:
            act('#region-links [data-area="nochistlan"]')
            ready('nochistlan')
    for city in TOWNS:
        stop = areas[city]['stops'][-1]['id']
        page.goto(path.resolve().as_uri()+f'?motor=2d&lugar={city}&parada={stop}', wait_until='domcontentloaded')
        ready(city, renderer='2D', stop=stop)
        assert el('#flat').is_visible()
    assert not errors, errors
    context.close()
    return {'viewport':size,'stops':checked,'twoDimensional':2,'errors':errors}


if __name__=='__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--webkit',action='store_true',help='Run the WebKit file test with a network deny rule')
    cli.add_argument('pair',type=Path)
    cli.add_argument('complete',type=Path)
    cli.add_argument('--report',default='offline.json',choices=['offline.json','delivery.json'])
    args=cli.parse_args()
    areas={a['id']:a for a in json.loads((ROOT/'dist/catalog.json').read_text())}
    results={}
    with sync_playwright() as pw:
        browser=pw.webkit.launch(executable_path=pw.webkit.executable_path) if args.webkit else pw.chromium.launch(executable_path=os.environ.get('ATLAS_CHROMIUM'),
            args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
        try:
            for complete, path in enumerate([args.pair, args.complete]):
                key='all' if complete else 'pair'
                sizes=[(390,844)] if complete else [(390,844),(1280,800)]
                print(key, len(path.read_bytes()), flush=True)
                results[key]={'bytes':path.stat().st_size,'sha256':sha256(path.read_bytes()).hexdigest(),
                    'browser':browser.version,'runs':[]}
                for size in sizes:
                    run=check(browser,path,areas,size,bool(complete))
                    results[key]['runs'].append(run)
                    print(size, len(run['stops']), 'stops, street views, walks, relief switch, 2D', flush=True)
        finally:
            browser.close()
    OUT.mkdir(exist_ok=True,parents=True)
    report=('webkit-' if args.webkit else '')+args.report
    (OUT/report).write_text(json.dumps(results,indent=2)+'\n')
