"""Validate the regional locator, height readout and cross-area navigation."""
import argparse
import functools
import gzip
import http.server
import json
import struct
import threading
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import sync_playwright

from qa import ROOT, WEB, FLAGS, Handler, audit, click, frame, idle, session, signature


def readout(page, meta, buf):
    width, height = meta['size']
    row = height - 1 - int(page.locator('#latitude').input_value())
    values = [x for x in struct.unpack_from('<' + 'h' * width, buf, 2 * row * width) if x != meta['noData']]
    assert values
    lat = meta['bbox'][3] - (row + .5) * (meta['bbox'][3] - meta['bbox'][1]) / height
    label = page.locator('#current-lat').inner_text()
    assert label == f'{lat:.3f}° N'
    measure = page.locator('#range').inner_text().replace(',', '').replace('−', '-')
    assert measure == f'{min(values)} a {max(values)} m', (measure, values[:2])
    return dict(row=row, latitude=label, count=len(values), low=min(values), high=max(values))


def walk(browser, profile, url, folder, local, meta, buf, areas):
    page, errors = session(browser, profile, url, local)
    idle(page)
    if local:
        click(page, 'atlas-link')
    page.wait_for_selector('#region[open] #terrain', timeout=10000)
    frame(page)
    assert page.locator('#region-links button').count() == len(areas)
    assert page.locator('#region-tour .credits a').get_attribute('href') == 'https://www.openstreetmap.org/copyright'
    assert page.locator('#region-source').get_attribute('href').endswith('/sources/norte')
    assert page.locator('#relief').evaluate('img => img.naturalWidth') == meta['size'][0]
    assert page.locator('#region').evaluate('r=>r.scrollWidth<=r.clientWidth+1')
    assert page.locator('#region-links [aria-current]').get_attribute('data-area') == areas[0]['id']
    assert page.locator('#atlas-link').get_attribute('aria-label').startswith('Baja California 3D')
    samples = [readout(page, meta, buf)]
    el = page.locator('#latitude')
    el.focus()
    page.keyboard.press('ArrowRight')
    samples.append(readout(page, meta, buf))
    assert samples[-1]['row'] == samples[0]['row']-1
    for key in ['Home','End']:
        page.keyboard.press(key)
        samples.append(readout(page, meta, buf))
    assert samples[-1]['row'] < samples[-2]['row']
    region = page.locator('#relief-map')
    width, height = region.evaluate('e=>[e.clientWidth,e.clientHeight]')
    target = dict(x=width*.68, y=height*.456)
    if profile == 'phone':
        region.tap(position=target)
    else:
        region.click(position=target)
    samples.append(readout(page, meta, buf))
    assert abs(samples[-1]['row']-meta['size'][1]*.456) < 5
    page.locator('#region').evaluate('e=>e.scrollTop=0')
    frame(page)
    shot = folder / (profile + '-region.jpg')
    page.screenshot(path=str(shot), type='jpeg', quality=91)
    audit(page,'regional profile')
    page.keyboard.press('Escape')
    assert not page.locator('#region').is_visible()
    if not local:
        page.wait_for_function('!new URLSearchParams(location.search).has("vista")')
    page.locator('#places').select_option('region')
    assert page.locator('#places').input_value() == areas[0]['id']
    assert page.locator('#region').is_visible()
    if not local:
        assert parse_qs(urlparse(page.url).query)['vista'] == ['region']
    click(page, 'close-region')
    assert not page.locator('#region').is_visible()
    tested = []
    if profile == 'phone':
        for w,h in [[320,568], [568,320], [844,390], [390,844]]:
            page.set_viewport_size({'width':w,'height':h})
            click(page,'atlas-link')
            frame(page)
            assert page.locator('#region').evaluate('r=>r.scrollWidth<=r.clientWidth+1')
            assert page.locator('#latitude').is_visible()
            click(page,'close-region')
            tested.append([w,h])
    click(page,'atlas-link' if local else 'show-region')
    last = page.locator('#region-links button').last
    last.tap() if local else last.click()
    page.wait_for_function("id=>window.atlasMetrics?.().id===id",arg=areas[-1]['id'], timeout=35000)
    idle(page)
    assert not page.locator('#region').is_visible()
    assert page.locator('#places').input_value() == areas[-1]['id']
    if not local:
        assert page.evaluate('atlasMetrics().renderer')=='2D'
    assert not errors, errors
    page.close()
    return dict(samples=samples, smallLayouts=tested, screenshot=shot.name, sha256=signature(shot),
                route=areas[-1]['id'], offline=local, axe21AA='passed')


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--chromium',type=Path)
    cli.add_argument('--record',action='store_true')
    args=cli.parse_args()
    html = ROOT / 'work/offline/Baja California 3D.html'
    folder = ROOT / ('review/collection' if args.record else 'work/collection')
    folder.mkdir(exist_ok=True, parents=True)
    areas=json.loads((WEB/'catalog.json').read_text())
    meta=json.loads((WEB/'norte/manifest.json').read_text())
    buf=gzip.decompress((WEB/'norte/norte.bin').read_bytes())
    host = http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(WEB)))
    threading.Thread(target=host.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(host.server_address[1])+'/?vista=region&motor=2d'
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=args.chromium.resolve() if args.chromium else None, args=FLAGS)
            report=dict(chromium=b.version, offlineSHA256=signature(html), mapSHA256=signature(WEB/'norte/norte.svg'))
            for profile in ['desktop','phone']:
                local=profile=='phone'
                report[profile]=walk(b,profile,html.resolve().as_uri() if local else url,folder,local,meta,buf,areas)
                print(profile,report[profile],flush=True)
            b.close()
        (folder/'profile.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    finally:
        host.shutdown()


if __name__=='__main__':
    run()
