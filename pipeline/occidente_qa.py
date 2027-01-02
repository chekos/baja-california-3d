"""Local signed-out tests for the integrated atlas. Visuals are opt-in and ignored."""
import argparse
from contextlib import contextmanager
import functools
import http.server
import json
import os
from pathlib import Path
import threading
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
        samples.append({k:metrics[k] for k in ['stop','mode','triangles','draws','geometryBytes','modelBytes','heapBytes']})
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
    assert not problems,problems
    print(prefix,'frames',len(samples),flush=True)
    env.close()
    return {'viewport':[width,height],'city':city,'browser':browser.version,'renderer':driver,
            'samples':samples,'requests':len(seen),'problems':problems}


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--visual',action='store_true')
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
