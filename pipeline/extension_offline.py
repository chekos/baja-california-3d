"""Check the local review file with the browser offline, including both Tijuana chapters."""
import argparse
import hashlib
import json
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from qa import FLAGS, ROOT, frame

AREAS = ['tijuana', 'mexicali', 'ensenada', 'playas-de-rosarito', 'valle-de-guadalupe']


def inspect(browser, archive):
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                              is_mobile=True, has_touch=True, locale='es-MX', reduced_motion='reduce',
                              offline=True)
    p = ctx.new_page()
    errors, rows = [], []
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.on('request', lambda req: errors.append('Unexpected remote request') if
         urlsplit(req.url).scheme in ('http', 'https') else None)
    p.on('console', lambda msg: errors.append(msg.text[:180]) if msg.type == 'error' else None)
    p.set_default_timeout(60000)

    def sample(want, target=None, model=False, historical=False, renderer='2D'):
        p.wait_for_function("""([want, target, model, historical])=>{
          const a=window.atlasMetrics?.()
          return a?.ready && a.id===want && (!target||a.stop===target) && !a.moving &&
                 (!model||a.detail) && Boolean(a.historic)===historical
        }""", arg=[want, target, model, historical])
        frame(p)
        m = p.evaluate('atlasMetrics()')
        assert m['renderer'] == renderer and not m.get('warning'), m
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert p.evaluate("document.getElementById('licenses').textContent.includes('OpenStreetMap')")
        rows.append({k:m[k] for k in ('id','stop','mode','renderer','historic','metres') if k in m})
        return m

    try:
        p.goto(archive.as_uri() + '?lugar=tijuana&motor=2d')
        sample('tijuana', 'cecut')
        for name in AREAS[1:]+['tijuana']:
            with p.expect_navigation(wait_until='domcontentloaded'):
                p.select_option('#places', name)
            sample(name)
        p.goto(archive.as_uri() + '?lugar=tijuana&parada=plaza-rio&vista=calle')
        sample('tijuana', 'plaza-rio', True, renderer='WebGL2')
        for name in ['mercado-hidalgo','toreo']:
            p.locator('#next').tap()
            sample('tijuana', name, True, renderer='WebGL2')
        p.locator('#era').tap()
        sample('tijuana','toreo',True,True,'WebGL2')
        p.locator('#era').tap()
        sample('tijuana','toreo',True,False,'WebGL2')
        with p.expect_navigation(wait_until='domcontentloaded'):
            p.select_option('#places','tijuana-playas')
        sample('tijuana-playas','malecon',renderer='WebGL2')
        p.locator('#along').tap()
        p.locator('#metres').focus()
        p.keyboard.press('End')
        result=sample('tijuana-playas','malecon',renderer='WebGL2')
        assert result['metres']==1186 and result['mode']=='paseo'
        p.locator('#along').tap()
        p.locator('#back').tap()
        sample('tijuana-playas','monumental',True,renderer='WebGL2')
        assert not errors, errors
    finally:
        ctx.close()
    return {'browser':browser.version, 'source':'npm run offline', 'offline':True,
            'viewport':[390,844], 'dpr':2, 'bytes':archive.stat().st_size,
            'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(), 'samples':rows, 'errors':errors}


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--chromium',type=Path)
    parser.add_argument('--out',type=Path,default=ROOT/'work'/'verified'/'offline.json')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium.resolve() if args.chromium else None,args=FLAGS)
        report=inspect(browser,ROOT/'work'/'offline'/'Baja California 3D.html')
        browser.close()
    args.out.parent.mkdir(exist_ok=True,parents=True)
    args.out.write_text(json.dumps(report,indent=2)+'\n')
    print(len(report['samples']), 'offline samples', report['sha256'])


if __name__=='__main__':
    main()
