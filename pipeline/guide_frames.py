"""Capture the same offline atlas in Print frames. No remote requests or source photos."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

from qa import ROOT, WEB, FLAGS, session, idle, frame, signature

OUT = ROOT / 'work/guide'
BOOK = ROOT / 'work/offline/Baja California 3D.html'
# Render the underlying map at the print aspect ratio and move all credits to the PDF page.
PRINT = 'body>header,#panel,#stage>:not(canvas){display:none!important}#stage{height:100%}'


def record(browser, area):
    key = area['id']
    page, errors = session(browser, 'desktop', BOOK.as_uri() + '?lugar=' + key, True)
    saved = {}
    page.add_style_tag(content=PRINT)
    panel = page.locator('#stage')

    def capture(title, size, mode, stop=None):
        width, height = size
        page.set_viewport_size(dict(width=width, height=height))
        frame(page)
        idle(page,stop)
        frame(page)
        metrics = page.evaluate('atlasMetrics()')
        assert metrics['id'] == key and metrics['mode'] == mode and 'warning' not in metrics
        assert metrics['renderer'] == 'WebGL2'
        assert page.locator('#flat' if mode == 'mapa' else '#world').is_visible()
        assert [panel.bounding_box()[k] for k in ('width','height')] == list(size)
        dest = OUT / (key + '-' + title + '.jpg')
        panel.screenshot(path=str(dest), type='jpeg', quality=90)
        saved[dest.name] = dict(size=list(size), sha256=signature(dest), mode=mode, stop=stop)
        if mode == 'mapa':
            targets = metrics['mapTargets']
            assert len(targets) == len(area['stops'])
            saved[dest.name]['targets'] = {s['id']:[round(x,3),round(y,3)] for s,(x,y) in zip(area['stops'],targets)}
        print(dest.name, dest.stat().st_size, flush=True)

    idle(page,area['stops'][0]['id'])
    page.locator('#map-mode').evaluate('b=>b.click()')
    capture('map', (600,522), 'mapa')
    for i,s in enumerate(area['stops'],1):
        page.locator('#world').evaluate('c=>c.blur()')
        page.keyboard.press(str(i))
        target = (908,512) if s.get('ground') else (908,750)
        capture(s['id'],target,'tour',s['id'])
        if s.get('ground'):
            page.locator('#street').evaluate('b=>b.click()')
            capture(s['id']+'-ground',target,'calle',s['id'])
    assert not errors,errors
    page.close()
    return saved


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--chromium',type=Path)
    args = cli.parse_args()
    OUT.mkdir(exist_ok=True,parents=True)
    areas=json.loads((WEB/'catalog.json').read_text())
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium.resolve() if args.chromium else None,args=FLAGS)
        frames={}
        cover=browser.new_page(viewport=dict(width=816,height=512),device_scale_factor=2)
        cover.context.set_offline(True)
        cover.goto((WEB/'norte/norte.svg').as_uri())
        dest=OUT/'norte.jpg'
        cover.screenshot(path=str(dest),type='jpeg',quality=94)
        frames[dest.name]=dict(size=[1632,1024],sha256=signature(dest),mode='locator')
        locator=json.loads((WEB/'norte/manifest.json').read_text())
        assert locator['size']==[816,512]
        frames[dest.name]['targets']={s['id']:[2*p for p in s['point']] for s in locator['labels']}
        cover.close()
        for area in areas:
            frames.update(record(browser,area))
        receipt=dict(offlineSha256=signature(BOOK),catalogSha256=signature(WEB/'catalog.json'),
                     browser=browser.version,networking='disabled',frames=frames)
        browser.close()
    assert len(frames) == 1+sum(1+len(a['stops'])+sum(bool(s.get('ground')) for s in a['stops']) for a in areas)
    (OUT/'frames.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    run()
