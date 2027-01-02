"""Test an allowlisted local deployment tree, using Playwright's iPhone 13 profile."""
from argparse import ArgumentParser
from functools import partial
import gzip
from hashlib import sha256
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from urllib.request import build_opener, ProxyHandler

from PIL import Image
from playwright.sync_api import sync_playwright

from qa import FLAGS, Handler, ROOT, frame
from verified_site import IDS, manifest


def verify(site, base):
    raw, paths=manifest(site.resolve())
    assert raw==(ROOT/'review/tijuana-extension/web.sha256').read_bytes()
    assert sorted(str(p.relative_to(site)) for p in site.rglob('*') if p.is_file())==paths
    get=build_opener(ProxyHandler({}))
    models=0
    maps=0
    for path in paths:
        with get.open(base + path, timeout=10) as response:
            assert response.status==200 and response.geturl()==base+path
            body=response.read()
            assert body==(site/path).read_bytes()
            if path.endswith('.glb.bin'):
                gltf=gzip.decompress(body)
                assert gltf[:4]==b'glTF' and int.from_bytes(gltf[8:12],'little')==len(gltf)
                models+=1
            if path.endswith('map.bin'):
                data=json.loads(gzip.decompress(body))
                assert data['buildings'] and data['roads'] and data['reach']>0
                maps+=1
    return dict(manifestSHA256=sha256(raw).hexdigest(),localGETs=len(paths),models=models,maps=maps)


def exercise(ctx,base,result,work):
    work.mkdir(parents=True,exist_ok=True)
    page=ctx.new_page()
    page.set_default_timeout(55000)
    local=urlsplit(base).netloc
    rows, errors, links=[],[],set()
    result.update(samples=rows,errors=errors)

    def route(r):
        u=urlsplit(r.request.url)
        if u.scheme in ('http','https') and u.netloc!=local:
            errors.append('Unexpected external request')
            r.abort()
        else:
            r.continue_()

    ctx.route('**/*',route)
    page.on('pageerror', lambda e: errors.append(str(e)[:200]))
    page.on('response', lambda r: errors.append([r.status,urlsplit(r.url).path]) if r.status>=400 else None)
    page.on('console', lambda msg: errors.append(msg.text[:180]) if msg.type=='error' else None)

    def tap(key):
        page.locator('#'+key).tap()

    def wait(area,stop=None,model=False):
        page.wait_for_function("""([id,stop,model])=>{
          const m=window.atlasMetrics?.()
          return m?.ready && !m.moving && m.id===id && (!stop||m.stop===stop) &&
             (!model || m.renderer==='2D' || m.detail)
        }""",arg=[area,stop,model],timeout=120000)
        page.evaluate('document.fonts.ready')
        frame(page)

    def capture(name, image=False):
        frame(page)
        m=page.evaluate("""()=>{
          const s=atlasMetrics(),c=document.querySelector('canvas:not([hidden])')
          const ids=['switches','street','along','coastbar','tools','legend']
          const boxes=ids.map(id=>document.getElementById(id)).filter(el=>el.getClientRects().length)
          const collisions=[]
          for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++) {
            const a=boxes[i].getBoundingClientRect(),b=boxes[j].getBoundingClientRect()
            if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&
               Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)collisions.push([boxes[i].id,boxes[j].id])
          }
          return {name:null,area:s.id,stop:s.stop,mode:s.mode,renderer:s.renderer,canvas:c.id,
             warning:s.warning||null,readyMs:Math.round(s.ready),metres:s.metres,historic:s.historic,
             overflow:document.documentElement.scrollWidth-innerWidth,collisions}
        }""")
        m['name']=name
        rows.append(m)
        print(name,m['area'],m['stop'],m['mode'],m['renderer'],m['collisions'],flush=True)
        assert not m['collisions'] and not m['overflow'] and not m['warning']
        if image:
            shot=page.screenshot(path=work/(name+'.jpg'),scale='css',type='jpeg',quality=86)
            m['captureSHA256']=sha256(shot).hexdigest()
        return m

    def sources(compare=False):
        tap('sources')
        dialog=page.locator('dialog[open]')
        if compare:
            txt=dialog.inner_text()
            assert '89.9 m' in txt and '110 m' in txt
        urls=dialog.locator('a').evaluate_all('nodes=>nodes.map(a=>a.href)')
        assert all(urlsplit(url).scheme=='https' for url in urls)
        assert any('openstreetmap.org/' in url for url in urls)
        if compare:
            assert all(any('/'+id in url for url in urls) for id in ('49075','49076'))
        links.update(urls)
        tap('done')

    def stop(n,slug):
        tap('tour-open')
        page.locator('dialog[open] button.stop').nth(n-1).tap()
        wait('tijuana',slug,True)

    def select(area):
        with page.expect_navigation(wait_until='domcontentloaded'):
            page.select_option('#places',area)
        wait(area,model=area!='tijuana-playas')

    try:
        page.goto(base,wait_until='domcontentloaded')
        wait('tijuana','cecut',True)
        result['viewport']=page.viewport_size
        result['dpr']=page.evaluate('devicePixelRatio')
        view=capture('cecut',True)
        three=view['renderer']=='WebGL2'
        if three:
            tap('street')
            wait('tijuana','cecut',True)
            first=capture('cecut-plaza',True)
            page.locator('#world').focus()
            page.keyboard.press('d')
            frame(page)
            turn=capture('cecut-orbit',True)
            assert first['captureSHA256']!=turn['captureSHA256']
            # For this CSS viewport, the upper middle of La Bola occupies this patch.
            # Previously a tree symbol filled 95% of it after one right turn.
            with Image.open(work/'cecut-orbit.jpg') as im:
                assert im.size==(390,664)
                pixels=im.load()
                n=sum(1 for y in range(179,249) for x in range(145,230)
                      for r,g,b in [pixels[x,y]] if r>132 and r>g+14 and g>b+24)
            result['orbitDomeColorFraction']=round(n/(85*70),3)
            assert result['orbitDomeColorFraction']>.7, 'Review the CECUT sight line'
        sources()
        stop(3,'torre-agua-caliente')
        capture('torre')
        stop(4,'las-torres')
        capture('las-torres',True)
        sources(True)
        tap('atlas-link')
        page.locator('#region[open]').wait_for()
        assert page.locator('#region-links button').count()==5
        frame(page)
        with page.expect_navigation(wait_until='domcontentloaded'):
            page.locator('#region-links button[data-area="valle-de-guadalupe"]').tap()
        wait('valle-de-guadalupe','museo',True)
        capture('valle')
        for area in IDS[1:4]+['tijuana']:
            select(area)
            capture('return-'+area)
        for number,slug in ((6,'plaza-rio'),(7,'mercado-hidalgo'),(8,'toreo')):
            stop(number,slug)
            if three and number<8:
                tap('street')
                wait('tijuana',slug,True)
            capture(slug,True)
            sources()
        if three:
            tap('era')
            wait('tijuana','toreo',True)
            assert capture('toreo-historico',True)['historic']
            tap('era')
            wait('tijuana','toreo',True)
            assert not page.evaluate('atlasMetrics().historic')
        select('tijuana-playas')
        wait('tijuana-playas','malecon')
        sources()
        tap('along')
        tap('advance')
        assert capture('malecon',True)['metres']==25
        page.locator('#metres').focus()
        page.keyboard.press('End')
        assert capture('malecon-fin')['metres']==1186
        tap('map-mode')
        assert capture('playas-plano')['canvas']=='flat'
        tap('along')
        if three:
            tap('tour-mode')
        tap('back')
        wait('tijuana-playas','monumental',True)
        capture('monumental',True)
        page.goto(base+'?lugar=tijuana&motor=2d',wait_until='domcontentloaded')
        wait('tijuana','cecut')
        assert capture('fallback',True)['renderer']=='2D'
        result.update(sourceLinksChecked=len(links),sourceCheck='Inspected HTTP scheme, OSM and both tower references in dialogs. External sites not opened.',
                      webgl2=three)
        assert not errors,errors
    except Exception:
        if not page.is_closed():
            page.screenshot(path=work/'failed.jpg',type='jpeg',quality=85,scale='css')
        raise
    finally:
        page.close()


def main():
    if not __debug__:
        raise RuntimeError('Keep assertions enabled')
    p=ArgumentParser(description=__doc__)
    p.add_argument('site',type=Path)
    p.add_argument('--engine',choices=['webkit','chromium'],default='webkit')
    p.add_argument('--executable',type=Path)
    args=p.parse_args()
    root=args.site.resolve()
    work=ROOT/'work'/('release-'+args.engine)
    work.mkdir(parents=True,exist_ok=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=root))
    thread=Thread(target=server.serve_forever,daemon=True)
    thread.start()
    base='http://127.0.0.1:%d/'%server.server_port
    report=dict(engine=args.engine,profile='Playwright iPhone 13, Linux, emulated, local bundle only')
    try:
        report.update(verify(root,base))
        with sync_playwright() as pw:
            driver=getattr(pw,args.engine)
            browser=driver.launch(executable_path=args.executable.resolve() if args.executable else None,
                                  headless=True,args=FLAGS if args.engine=='chromium' else [])
            report['version']=browser.version
            ctx=browser.new_context(**pw.devices['iPhone 13'],locale='es-MX',reduced_motion='reduce')
            try:
                exercise(ctx,base,report,work)
            finally:
                ctx.close()
                browser.close()
        report['passed']=True
    finally:
        server.shutdown()
        server.server_close()
        (work/'smoke.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print('Browser checks passed',report['version'],len(report['samples']))


if __name__=='__main__':
    main()
