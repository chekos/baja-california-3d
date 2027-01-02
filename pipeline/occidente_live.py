"""Read-only production smoke for the two western towns or the existing Baja links.
Run from the atlas checkout after staging. Use --public to test the live host.
"""
import argparse, hashlib, json, os, runpy, sys
from contextlib import nullcontext
from pathlib import Path
from types import SimpleNamespace
from playwright.sync_api import Page, Error, sync_playwright
from unittest.mock import patch
import time


# Chromium may implement wait_for_function with eval when passed a string.
# Poll the exact same predicate via the browser's evaluation API without
# enabling unsafe-eval, bypassing the page CSP or changing any test result.
def poll(page, expression, timeout=40000):
    deadline=time.monotonic()+timeout/1000
    while True:
        try:
            if page.evaluate(expression):
                return
        except Error as error:
            if 'Execution context was destroyed' not in str(error):
                raise
            # A regional link causes navigation. The same poll continues in its new document.
        if time.monotonic()>=deadline:
            raise TimeoutError(expression)
        page.wait_for_timeout(75)

if not __debug__:
    raise SystemExit('Run without Python optimizations')
root = Path.cwd()
sys.path.insert(0,str(root/'pipeline'))
from occidente_qa import tour
cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument('--public',action='store_true')
cli.add_argument('--legacy',action='store_true',help='Check the original regional links instead')
args=cli.parse_args()
site=root/'work/public-social/site'
assert hashlib.sha256((site/'catalog.json').read_bytes()).hexdigest()=='d66d6f1304eabbe49bb1d412ce290c9b505cfc5d42c3102bc98a2e2b45cf507f'
targets=[a for a in json.loads((site/'catalog.json').read_bytes()) if a['id'] in ('teocaltiche','nochistlan')]
assert len(targets)==2
base=nullcontext('https://atlas.bns.studio/') if args.public else runpy.run_path(str(root/'social/check-browser.py'))['local']()
with base as url, sync_playwright() as pw, patch.object(Page, 'wait_for_function', poll):
    browser=pw.chromium.launch(executable_path=os.environ.get('ATLAS_CHROMIUM'),headless=True,
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    try:
        if args.legacy:
            checks=runpy.run_path(str(root/'social/check-browser.py'),init_globals={'base':url})
            checks['webgl'](browser)
            existing=[
                ('tijuana','avenida-revolucion'), ('mexicali','arco'), ('ensenada','riviera'),
                ('playas-de-rosarito','hotel'), ('valle-de-guadalupe','museo'),
                ('teocaltiche','dolores'), ('nochistlan','los-arcos')
            ]
            page=checks['page_for'](browser,viewport={'width':390,'height':844},has_touch=True,
                                    is_mobile=True,device_scale_factor=1,reduced_motion='reduce')
            for slug,stop in existing:
                q=f'?lugar={slug}&parada={stop}'
                checks['viewer'](page,q,slug,stop)
                print('2D',slug,stop,flush=True)
            page.context.close()
            report=checks['stats']
            assert not report['errors'] and not report['externalRequests'],report
            print(json.dumps(dict(origin=url,browser=browser.version,legacy3D=report['viewer'],
                                  fallback2D=existing,external=report['externalRequests'],errors=report['errors'])))
        for area in ([] if args.legacy else targets):
            res=tour(browser,url,area,390,844,SimpleNamespace(first=False,visual=False,accessibility=False))
            assert len(res['samples'])==12 and len(res['tests'])==6 and not res['problems']
            assert all(v['draws']>0 and v['triangles']>0 for v in res['samples'])
            print(json.dumps(dict(city=area['id'],origin=url,browser=res['browser'],touch=[390,844],
                                  checks=res['tests'],frames=len(res['samples']),errors=len(res['problems']))))
    finally:
        browser.close()
