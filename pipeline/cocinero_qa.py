"""Test the public map symbol, its gate and the shared map in Chromium.
Use --public only after rollout. --visual writes ignored review files only.
"""
from contextlib import nullcontext
from time import monotonic
import argparse
from hashlib import sha256
from io import BytesIO
import json
import math
import os
from pathlib import Path
import runpy
from urllib.parse import urlsplit,parse_qs

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SCRATCH=ROOT/'work/coc'
SLUG='cocinero-chino'
NAME='El Cocinero Chino'
KEY='mexicali--'+SLUG
CARDS=json.loads((ROOT/'social/review/cards.json').read_bytes())
assert len(CARDS['cards'])==57 and not CARDS.get('reviewOnly')
CARD=next(c for c in CARDS['cards'] if c['key']==KEY)
WEB=ROOT/'work/public-social'
assert sha256((WEB/'cloudflare.config.ts').read_bytes()).hexdigest()==CARDS['configSha256']
assert sha256((WEB/'worker.mjs').read_bytes()).hexdigest()==CARDS['workerSha256']
assert sha256((WEB/'site'/CARD['image']).read_bytes()).hexdigest()==CARD['sha256']
manifest=(ROOT/'social/review/web.sha256').read_bytes()
assert sha256(manifest).hexdigest()==CARDS['webSha256']
hashes={path:sha for sha,path in (line.split('  ',1) for line in manifest.decode().splitlines())}
hashes['_headers']=CARDS['headersSha256']
actual={p.relative_to(WEB/'site').as_posix():sha256(p.read_bytes()).hexdigest()
        for p in (WEB/'site').rglob('*') if p.is_file()}
assert hashes==actual


def review(browser,url,w,h,visual=False):
    handheld=w<=760
    mode='live' if url.startswith('https://') else 'local'
    context=browser.new_context(viewport={'width':w,'height':h},has_touch=handheld,is_mobile=handheld,
        device_scale_factor=1,locale='es-MX',reduced_motion='reduce',service_workers='block')
    # The browser's accessibility fixture runs independently of application assets.
    context.add_init_script(path=ROOT/'node_modules/axe-core/axe.min.js')
    errors,requests,shots,frames,access=[],[],{},[],{}
    def guard(route):
        u=route.request.url
        if u.startswith((url,'data:','blob:')):
            requests.append(urlsplit(u).path)
            route.continue_()
        else:
            errors.append('nonlocal request')
            route.abort()
    context.route('**/*',guard)
    page=context.new_page()
    page.set_default_timeout(45000)
    el=page.locator
    page.on('pageerror',lambda e:errors.append(str(e)[:200]))
    page.on('response',lambda r:errors.append(r.status) if r.status>=400 else None)
    def act(selector):
        control=el(selector)
        if handheld:control.tap()
        else:control.click()
    def pick_pin(metrics,index):
        x,z=metrics['mapTargets'][index]
        canvas=el('#flat')
        if handheld:canvas.tap(position={'x':x,'y':z})
        else:canvas.click(position={'x':x,'y':z})
    def accessibility(label):
        issues=page.evaluate("""async()=>{const r=await axe.run(document,{runOnly:{type:'tag',
            values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
            return r.violations.map(v=>[v.id,v.nodes.map(n=>n.target.join(' '))])}""")
        access[label]=issues
        print(w,mode,label,'axe',issues,flush=True)
    def state(stop,view,kind='WebGL2'):
        ready="""([id,mode,kind])=>{
          const s=window.atlasMetrics?.()
          return s?.ready && s.stop===id && !s.moving && s.mode===mode && s.renderer===kind &&
             (mode==='mapa'||kind==='2D'||s.detail)
        }"""
        # DevTools evaluate runs the predicate directly, respecting the page CSP.
        deadline=monotonic()+60
        while not page.evaluate(ready,[stop,view,kind]):
            if monotonic()>=deadline:
                raise TimeoutError([stop,view,kind,page.evaluate('window.atlasMetrics?.()')])
            page.wait_for_timeout(80)
        page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        m=page.evaluate('atlasMetrics()')
        assert not m.get('warning'),m
        assert m['id']=='mexicali'
        assert el('#title').text_content()==(NAME if stop==SLUG else 'Umbral de La Chinesca')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert el('.neighbor').is_visible()
        bb=el('.neighbor').bounding_box()
        assert bb['height']>=24 and bb['x']+bb['width']<=w+1 and bb['y']>=0 and bb['y']+bb['height']<=h+1,bb
        q=parse_qs(urlsplit(page.url).query)
        assert q['parada']==[stop] and q['lugar']==['mexicali']
        if kind=='WebGL2' and view!='mapa':
            assert m['triangles']>0 and m['draws']>0
            assert not page.evaluate("document.querySelector('#world').getContext('webgl2').isContextLost()")
            assert el('#world').is_visible()
            frames.append({k:m[k] for k in ['mode','stop','triangles','draws','geometryBytes','modelBytes']})
        elif kind=='2D' or view=='mapa':
            assert el('#flat').is_visible()
        return m
    def sample(key):
        pixels=el('#stage').screenshot(type='png')
        im=Image.open(BytesIO(pixels)).convert('RGB')
        crop=im.crop((int(im.width*.2),int(im.height*.23),int(im.width*.80),int(im.height*.77)))
        assert len(crop.resize((64,40)).getcolors(2560))>45
        shots[key]=sha256(pixels).hexdigest()
        if visual:
            page.screenshot(path=SCRATCH/f'{mode}-{w}-{key}.jpg',quality=90)
    try:
        response=page.goto(url+CARD['query'],wait_until='domcontentloaded')
        state(SLUG,'tour')
        assert response.status==200 and response.headers['cache-control']=='no-store'
        assert el('meta[property="og:image"]').get_attribute('content').endswith('/'+CARD['image'])
        assert el('meta[name="twitter:image"]').get_attribute('content')==el('meta[property="og:image"]').get_attribute('content')
        assert el('link[rel=canonical]').get_attribute('href')=='https://atlas.bns.studio/'+CARD['query']
        assert all(f'/data/mexicali/{s}/lod1.glb.bin' in requests for s in [SLUG,'arco'])
        assert 'La Chinesca' in el('#story').inner_text()
        assert 'sin escala' in el('#measure').text_content()
        sample('oblique')
        act('#street')
        state(SLUG,'calle')
        sample('street')
        accessibility('street')
        act('#sources')
        el('#details[open]').wait_for()
        src=el('#content').inner_text()
        assert all(term in src for term in ('20 m','23 m','Óscar Ortega Corral','2025','símbolo del atlas','Juárez y López Mateos','Umbral','no reproduce la figura')),src
        assert el('#content a[href="https://www.openstreetmap.org/node/13648432432"]').count()==1
        assert el('#content a[href$="/sources/mexicali/cocinero.md"]').count()==1
        assert el('#details').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        accessibility('sources')
        if visual:page.screenshot(path=SCRATCH/f'{mode}-{w}-sources.jpg',quality=87)
        act('#done')
        act('.neighbor')
        state('arco','calle')
        sample('arch')
        assert page.evaluate("document.activeElement.matches('.neighbor')")
        page.keyboard.press('Enter')
        state(SLUG,'calle')
        assert parse_qs(urlsplit(page.url).query)['vista']==['calle']
        page.reload(wait_until='domcontentloaded')
        state(SLUG,'calle')
        act('#map-mode')
        data=state(SLUG,'mapa')
        pins=data['mapTargets']
        assert len(pins)==6
        assert math.dist(pins[0],pins[5])>=28
        screen=el('#flat').bounding_box()
        for x,z in pins:
            assert page.evaluate('([x,z])=>document.elementFromPoint(x,z)?.id',[screen['x']+x,screen['y']+z])=='flat'
        sample('map')
        act('#data-mode')
        assert page.evaluate('atlasMetrics().classified')
        act('#data-mode')
        accessibility('map')
        act('.neighbor')
        state('arco','mapa')
        pick_pin(page.evaluate('atlasMetrics()'),5)
        state(SLUG,'tour')
        act('#map-mode')
        pick_pin(state(SLUG,'mapa'),0)
        state('arco','tour')
        act('#back')
        state(SLUG,'tour')
        act('#next')
        state('arco','tour')
        page.goto(url+'?motor=2d&parada=cocinero-chino&lugar=mexicali',wait_until='domcontentloaded')
        state(SLUG,'tour','2D')
        act('.neighbor')
        pick_pin(state('arco','mapa','2D'),5)
        state(SLUG,'tour','2D')
        assert not errors,errors
        assert len(set(shots.values()))==len(shots)==4
        assert not any(access.values()),access
        return {'profile':[w,h],'transport':mode,'emulatedTouch':handheld,'browser':browser.version,
            'views':len(shots),'maxDraws':max(s['draws'] for s in frames),
            'maxTriangles':max(s['triangles'] for s in frames),'peakModelBytes':max(s['modelBytes'] for s in frames),
            'peakGeometryBytes':max(s['geometryBytes'] for s in frames),'accessibility':access,
            'mapSelections':3,'errors':errors,'reloadAndFallback':True}
    finally:
        context.close()



if __name__=='__main__':
    if not __debug__:raise SystemExit('Run with assertions enabled')
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--visual',action='store_true')
    cli.add_argument('--public',action='store_true')
    cli.add_argument('--system-proxy',action='store_true')
    args=cli.parse_args()
    SCRATCH.mkdir(exist_ok=True,parents=True)
    proxy=None
    if args.system_proxy:
        server=os.environ['HTTPS_PROXY']
        u=urlsplit(server)
        assert args.public and u.scheme in ('https','http') and u.hostname and not u.username and not u.password
        proxy={'server':server}
    base=nullcontext('https://atlas.bns.studio/') if args.public else runpy.run_path(str(ROOT/'social/check-browser.py'))['local']()
    results=[]
    with base as url,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('ATLAS_CHROMIUM'),proxy=proxy,
            args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
        try:
            for w,h in [(320,568),(1280,800),(390,844)]:
                row=review(browser,url,w,h,args.visual)
                results.append(row)
                print(json.dumps(row),flush=True)
        finally:
            browser.close()
    summary={'renderer':'Chromium SwiftShader · no hardware claim',
        'web':CARDS['webSha256'],'worker':CARDS['workerSha256'],'profiles':results}
    (SCRATCH/('live.json' if args.public else 'local.json')).write_text(json.dumps(summary,indent=2,ensure_ascii=False)+'\n')
