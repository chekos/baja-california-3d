"""Local signed-out tests for the integrated atlas. Visuals are opt-in and ignored."""
import argparse
from contextlib import contextmanager
import functools
import http.server
import json
import os
from pathlib import Path
import threading
import time
from urllib.parse import urlsplit, parse_qs

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'work/occidente'
OUT.mkdir(parents=True,exist_ok=True)
CITIES = ('teocaltiche','nochistlan')


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


@contextmanager
def server(folder):
    handler = functools.partial(Handler, directory=str(folder))
    with http.server.ThreadingHTTPServer(("127.0.0.1",0),handler) as srv:
        thread = threading.Thread(target=srv.serve_forever,daemon=True)
        thread.start()
        try:
            yield 'http://127.0.0.1:'+str(srv.server_port)+'/'
        finally:
            srv.shutdown()
            thread.join()


def tour(browser, base, area, width, height, args):
    mobile = width<=760 or height<=510
    env = browser.new_context(viewport={'width':width,'height':height}, locale='es-MX',
                              has_touch=mobile, is_mobile=mobile, device_scale_factor=1,
                              reduced_motion='reduce',service_workers='block')
    page=env.new_page()
    page.set_default_timeout(40000)
    problems, seen, samples=[],[],[]
    def guard(route):
        url=route.request.url
        if url.startswith((base,'data:','blob:')):
            return route.continue_()
        problems.append('external '+str(urlsplit(url).hostname))
        route.abort()
    env.route('**/*',guard)
    page.on('pageerror',lambda error:problems.append(str(error)))
    page.on('response',lambda response: seen.append(urlsplit(response.url).path) if response.status<400
            else problems.append(str(response.status)+' '+urlsplit(response.url).path))
    city=area['id']
    prefix=f'{city}-{width}x{height}'
    el=page.locator
    def view(name):
        if args.visual:
            page.screenshot(path=OUT/f'{prefix}-{name}.jpg',quality=87,type='jpeg')
    def check(js):
        try:
            if browser.browser_type.name=='webkit':
                # WPE implements waitForFunction via eval. Keep the actual CSP intact.
                deadline=time.monotonic()+40
                while not page.evaluate(js):
                    if time.monotonic()>=deadline:
                        raise TimeoutError(js)
                    page.wait_for_timeout(75)
            else:
                page.wait_for_function(js,timeout=40000)
        except Exception:
            print(city,js,problems,page.evaluate("window.atlasMetrics?.()"),flush=True)
            view('failure')
            raise
    def act(selector):
        if mobile:el(selector).tap()
        else:el(selector).click()
    def settle():
        page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))')
    def sample(stop,viewpoint):
        check(f'window.atlasMetrics && atlasMetrics().ready && !atlasMetrics().moving && atlasMetrics().stop==="{stop}" && atlasMetrics().mode==="{viewpoint}" && atlasMetrics().detail')
        settle()
        metrics=page.evaluate('atlasMetrics()')
        assert metrics['renderer']=='WebGL2',metrics
        samples.append({k:metrics[k] for k in ['stop','mode','triangles','draws','geometryBytes','modelBytes']})
        # WebKit does not expose performance.memory.
        samples[-1]['heapBytes']=metrics.get('heapBytes')
        assert el('#world').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        view(stop+'-'+viewpoint)
    def choose(i):
        if el('#tour-list').is_visible():
            act(f'#tour-list .stop:nth-child({i+1})')
        else:
            act('#tour-open')
            act(f'#content .stop:nth-of-type({i+1})')
    page.goto(base+'?lugar='+city,wait_until='domcontentloaded')
    check('window.atlasMetrics && atlasMetrics().ready')
    driver=page.evaluate("""()=>{const g=document.querySelector('#world').getContext('webgl2')
       return g?.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL)}""")
    print(prefix,driver,flush=True)
    for i,stop in enumerate(area['stops']):
        if i:act('#next')
        sample(stop['id'],'tour')
        act('#street')
        sample(stop['id'],'calle')
        if args.first:break
    tests=[]
    axe={}
    def accessibility(stage):
        if not args.accessibility:
            return
        if not page.evaluate('!!window.axe'):
            page.add_script_tag(path=str(ROOT/'node_modules/axe-core/axe.min.js'))
        failures=page.evaluate("""async()=>{const report=await axe.run(document,{runOnly:{
           type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
           return report.violations.map(v=>[v.id,v.nodes.map(n=>n.target.join(' '))])}""")
        axe[stage]=failures
        if failures:
            print(prefix,'accessibility',stage,failures,flush=True)
    def layout():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert page.evaluate("""[...document.querySelectorAll('button:not(:disabled),select,input')].every(n=>{
          if (n.closest('dialog,#tour-list,#tour,.modal-body'))return true
          const b=n.getBoundingClientRect()
          return !b.width||b.left>=-1&&b.right<=innerWidth+1
        })""")
    def tour_regression():
        route=json.loads((ROOT/'sources'/city/'streets.json').read_text())
        def query():
            # The viewer coalesces history.replaceState during slider movement.
            check("""()=>{const s=atlasMetrics(),q=new URL(location).searchParams
               return q.get('parada')===s.stop && (s.mode!=='paseo'||
                 q.get('m')===String(s.metres)&&q.has('rumbo')===s.backwards&&
                 q.has('plano')===!!s.mapTargets)}""")
            return parse_qs(urlsplit(page.url).query)
        state=lambda:page.evaluate('atlasMetrics()')
        assert el('#places optgroup').count()==2
        assert el('#places optgroup option').count()==8
        layout()
        accessibility('street')
        for i,s in enumerate(area['stops']):
            choose(i)
            check("atlasMetrics().stop==='"+s['id']+"' && !atlasMetrics().moving && atlasMetrics().detail")
            assert query()['parada']==[s['id']]
            act('#sources')
            assert s['name'] in el('#details-head').inner_text()
            links=el('#content a').evaluate_all('(list)=>list.map(a=>a.getAttribute("href"))')
            assert all(a in links for a in s['sources']),(s['id'],links)
            assert el('#details').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
            act('#done')
        tests.append('stop-list-and-credits')
        act('#credits')
        assert area['locality'] in el('#content').inner_text()
        for name in ['Microsoft','Google','OpenStreetMap','INEGI']:
            assert name in el('#content').inner_text()
        assert el('#details').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
        accessibility('credits')
        act('#done')
        choose(0)
        check("atlasMetrics().stop==='"+area['stops'][0]['id']+"' && !atlasMetrics().moving")
        act('#along')
        check('atlasMetrics().mode==="paseo" && atlasMetrics().metres===0')
        act('#advance')
        assert query()['m']==['25']
        act('#flip')
        assert query()['rumbo']==['inverso'] and state()['backwards']
        act('#rewind')
        assert el('#rewind').is_disabled()
        act('#flip')
        act('#advance')
        el('#world').focus()
        page.keyboard.press('ArrowUp')
        assert state()['metres']==26
        layout()
        settle()
        view('walk')
        accessibility('walk')
        for v in [*route['stops'],dict(metres=route['metres'])]:
            m=v['metres']
            el('#metres').evaluate("""(e,m)=>{e.value=m;e.dispatchEvent(new Event('input'))}""",m)
            assert state()['metres']==m and query()['m']==[str(m)]
            if 'id' in v:
                assert state()['stop']==v['id'],(v,state())
        assert el('#advance').is_disabled()
        tests.append('street-stations-endpoints-keyboard')
        act('#map-mode')
        assert query()['plano']==['1'] and el('#flat').is_visible()
        act('#rewind')
        assert state()['metres']==route['metres']-25 and query()['m']==[str(route['metres']-25)]
        page.reload(wait_until='domcontentloaded')
        check('window.atlasMetrics && atlasMetrics().ready && atlasMetrics().mode==="paseo"')
        assert state()['metres']==route['metres']-25 and el('#flat').is_visible()
        layout()
        settle()
        view('walk-map')
        tests.append('reload-on-route')
        act('#along')
        check('atlasMetrics().mode==="mapa"')
        settle()
        layout()
        view('map')
        pins=state()['mapTargets']
        assert len(pins)==len(area['stops'])
        box=el('#flat').bounding_box()
        for i,(x,y) in enumerate(pins):
            assert 0<x<box['width'] and 0<y<box['height'],(pins,box)
            assert all((x-u)**2+(y-v)**2>=28**2 for u,v in pins[:i]),pins
            visible=page.evaluate("""([x,y])=>document.elementFromPoint(x,y)?.id""",[x+box['x'],y+box['y']])
            assert visible=='flat',(pins,visible,i)
        act('#data-mode')
        assert state()['classified']
        settle()
        view('heights')
        for i,(x,y) in enumerate(state()['mapTargets']):
            visible=page.evaluate('([x,y])=>document.elementFromPoint(x,y)?.id',[x+box['x'],y+box['y']])
            assert visible=='flat',(state()['mapTargets'],visible,i)
        act('#data-mode')
        accessibility('map')
        click=page.touchscreen.tap if mobile else page.mouse.click
        click(box['x']+pins[2][0],box['y']+pins[2][1])
        check("atlasMetrics().stop==='"+area['stops'][2]['id']+"' && atlasMetrics().mode==='tour'")
        tests.append('map-selection')
        act('#atlas-link')
        def region(key,count):
            check('document.querySelector("#terrain").hidden===false && document.querySelector("#relief").naturalWidth>0')
            assert el('#region-links [data-area]').count()==count
            assert el('#region-choices [data-region="'+key+'"]').get_attribute('aria-pressed')=='true'
            assert el('#region').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
            before=el('#current-lat').inner_text()
            el('#latitude').focus()
            page.keyboard.press('ArrowRight')
            assert el('#current-lat').inner_text()!=before
        region('occidente',2)
        view('region')
        accessibility('relief')
        act('#region-choices [data-region="norte"]')
        region('norte',5)
        act('#region-choices [data-region="occidente"]')
        region('occidente',2)
        target=CITIES[1] if city==CITIES[0] else CITIES[0]
        act('#region-links [data-area="'+target+'"]')
        check("window.atlasMetrics && atlasMetrics().ready && atlasMetrics().id==='"+target+"'")
        assert query()['lugar']==[target]
        tests.append('regional-navigation')
        for v in route['stops']:
            page.goto(base+'?motor=2d&lugar='+city+'&parada='+v['id'],wait_until='domcontentloaded')
            check("window.atlasMetrics && atlasMetrics().ready && atlasMetrics().renderer==='2D'")
            assert state()['stop']==v['id'] and el('#flat').is_visible()
        tests.append('2d-deep-links')
    if not args.first:
        tour_regression()
    assert not problems,problems
    assert not any(axe.values()),axe
    print(prefix,'frames',len(samples),tests,flush=True)
    env.close()
    return {'viewport':[width,height],'city':city,'browser':browser.version,'renderer':driver,
            'samples':samples,'tests':tests,'axe':axe,'requests':len(seen),'problems':problems}


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--visual',action='store_true')
    cli.add_argument('--accessibility',action='store_true')
    cli.add_argument('--first',action='store_true')
    cli.add_argument('--sizes',nargs='+',default=['1280x800','390x844','320x568'])
    cli.add_argument('--cities',nargs='+',default=list(CITIES),choices=CITIES)
    args=cli.parse_args()
    catalog=json.loads((ROOT/'dist/catalog.json').read_text())
    with server(ROOT/'dist') as base,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("ATLAS_CHROMIUM"),
                   args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
        try:
            for size in args.sizes:
                for name in args.cities:
                    area=next(d for d in catalog if d['id']==name)
                    result=tour(browser,base,area,*map(int,size.split('x')),args)
                    (OUT/f'{name}-{size}.json').write_text(json.dumps(result,indent=2)+'\n')
        finally:
            browser.close()
