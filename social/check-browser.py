"""Local release proof. Serve the checked Worker, never visit the production host."""
from contextlib import contextmanager
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SITE=ROOT/'work/public-social/site'
PUBLIC='https://atlas.bns.studio/'
receipt=json.loads((ROOT/'social/review/cards.json').read_text())
catalog=json.loads((SITE/'catalog.json').read_text())
cards=receipt['cards']
areas={a['id']:a for c in catalog for a in [c,*c.get('districts',[])]}
static=(SITE/'index.html').read_bytes()
digest=lambda b:hashlib.sha256(b).hexdigest()
body=lambda data:data[data.index(b'</head>'):]
stats={'scope':'Local prebuilt Worker and ASSETS simulation, no live requests',
       'webSha256':receipt['webSha256'],'workerSha256':receipt['workerSha256'],
       'playwright':importlib.metadata.version('playwright'),
       'crawler':0,'decoded':0,'destinations':{},'viewer':{},'errors':[],
       'externalRequests':[]}


@contextmanager
def local():
    process=subprocess.Popen(['node','social/loopback.mjs'],cwd=ROOT,stdin=subprocess.PIPE,
                             stdout=subprocess.PIPE,text=True)
    try:
        url=process.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:') and url.endswith('/')
        yield url
    finally:
        process.stdin.close()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.terminate()
            process.wait(timeout=10)
        assert process.returncode==0


def page_for(browser, **options):
    context=browser.new_context(service_workers='block',locale='es-MX',**options)
    def guard(route):
        url=route.request.url
        if url.startswith((base,'data:','blob:')):
            return route.continue_()
        stats['externalRequests'].append(urlsplit(url).hostname)
        route.abort()
    context.route('**/*',guard)
    page=context.new_page()
    page.set_default_timeout(9000)
    page.on('crash',lambda p:stats['errors'].append('Renderer crash'))
    page.on('pageerror',lambda err:stats['errors'].append(str(err)))
    page.on('response',lambda res:stats['errors'].append(str(res.status)+' '+urlsplit(res.url).path)
            if res.status>=400 else None)
    return page


def crawler(browser):
    # Browser DOM and image decoder checks while application JavaScript is disabled.
    page=page_for(browser,java_script_enabled=False,user_agent='Twitterbot/1.0')
    titles=set()
    for index,card in enumerate(cards):
        q=card['query']
        r=page.goto(base+q,wait_until='domcontentloaded')
        assert r.status==200 and r.headers['cache-control']=='no-store'
        policy=next(v.partition(':')[2].strip() for v in (SITE/'_headers').read_text().splitlines()
                    if v.strip().lower().startswith('content-security-policy:'))
        assert r.headers['content-security-policy']==policy
        assert r.request.headers['user-agent']=='Twitterbot/1.0'
        assert body(r.body())==body(static)
        assert page.locator('link[rel=canonical]').get_attribute('href')==PUBLIC+q
        def meta(k):
            return page.locator('meta[property="'+k+'"],meta[name="'+k+'"]').get_attribute('content')
        assert meta('og:url')==PUBLIC+q
        assert meta('og:image')==meta('twitter:image')==PUBLIC+card['image']
        assert meta('og:image:alt')==meta('twitter:image:alt')
        assert meta('twitter:card')=='summary_large_image'
        assert meta('og:title')==meta('twitter:title')==page.title()
        assert meta('og:description')==meta('twitter:description')==meta('description')
        assert meta('og:image:width')=='1200' and meta('og:image:height')=='630'
        assert page.locator('#places option').count()==0
        titles.add(page.title())
        mime=meta('og:image:type')
        image=page.goto(base+card['image'])
        assert image.status==200 and image.headers['content-type']==mime
        assert digest(image.body())==card['sha256']
        assert page.locator('img').evaluate('(img) => [img.naturalWidth,img.naturalHeight]')==[1200,630]
        stats['crawler']+=1
        stats['decoded']+=1
    assert len(titles)==len(cards)
    page.context.close()
    print('No-JS browser validated',len(titles),'previews and decoded all images',flush=True)


def viewer(page,query,area,stop,engine='2D',mode='tour'):
    target=query
    if engine=='2D':target+=('&' if query else '?')+'motor=2d'
    r=page.goto(base+target,wait_until='domcontentloaded',timeout=45000)
    assert r.status==200 and body(r.body())==body(static)
    page.wait_for_function('() => window.atlasMetrics?.().ready',timeout=60000)
    data=page.evaluate('() => window.atlasMetrics()')
    expected=(area,stop,engine,mode)
    got=tuple(data.get(k) for k in ['id','stop','renderer','mode'])
    assert got==expected,(target,expected,got)
    assert page.locator('#places').input_value()==area
    assert page.locator('#flat' if engine=='2D' else '#world').is_visible()
    item=next(s for s in areas[area]['stops'] if s['id']==stop)
    title=item['past']['name'] if mode=='historia' else item['name']
    assert page.locator('#title').text_content()==title
    assert page.evaluate('() => document.documentElement.scrollWidth<=window.innerWidth+1')
    return data


def screens(browser,mobile):
    profile='phone' if mobile else 'desktop'
    size={'width':390,'height':844} if mobile else {'width':1365,'height':830}
    page,previous=None,None
    count=0
    for card in cards:
        if card['kind']=='history':continue
        q=card['query']
        params=parse_qs(urlsplit(q).query)
        area=params.get('lugar',['tijuana'])[0]
        if 'zona' in params:area+='-'+params['zona'][0]
        stop=params.get('parada',[areas[area]['stops'][0]['id']])[0]
        if area!=previous:
            if page:
                page.context.close()
            page=page_for(browser,viewport=size,has_touch=mobile,is_mobile=mobile,
                          device_scale_factor=1,reduced_motion='reduce')
            previous=area
        print(profile,area,stop,flush=True)
        viewer(page,q,area,stop)
        # The meta element belongs to server HTML, and must be present immediately.
        actual=page.evaluate('''document.querySelector('meta[property="og:image"]')?.content''')
        assert actual==PUBLIC+card['image'],(q,actual,card['image'])
        count+=1
    viewer(page,'?lugar=tijuana&parada=toreo&vista=historia','tijuana','toreo')
    walk=viewer(page,'?vista=paseo&lugar=tijuana&zona=playas&m=87&rumbo=norte',
                'tijuana-playas','malecon',mode='paseo')
    assert walk['metres']==87 and walk['backwards']
    page.locator('#credits').click()
    page.locator('#details[open]').wait_for()
    info=page.locator('#content').inner_text()
    assert 'OpenStreetMap' in info and 'INEGI' in info
    page.locator('#done').click()
    page.locator('#places').select_option('mexicali')
    page.wait_for_function("() => window.atlasMetrics?.().id==='mexicali' && window.atlasMetrics().ready")
    page.locator('#next').click()
    page.wait_for_function("() => window.atlasMetrics?.().stop==='catedral'")
    assert parse_qs(urlsplit(page.url).query)['parada']==['catedral']
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('() => window.atlasMetrics?.().ready')
    assert 'Catedral' in page.locator('meta[property="og:title"]').get_attribute('content')
    page.locator('#places').select_option('region')
    def relief(key,count):
        page.locator('#region[open]').wait_for()
        page.wait_for_function('''([key,count])=>!document.querySelector('#terrain').hidden &&
          document.querySelector('#relief').naturalWidth>0 &&
          document.querySelector('#region-links').children.length===count &&
          document.querySelector('#region-choices [aria-pressed="true"]').dataset.region===key''',arg=[key,count])
    relief('norte',5)
    assert parse_qs(urlsplit(page.url).query)['vista']==['region']
    page.reload(wait_until='domcontentloaded')
    relief('norte',5)
    assert page.locator('link[rel=canonical]').get_attribute('href')==PUBLIC
    page.locator('#region-choices [data-region="occidente"]').click()
    relief('occidente',2)
    page.locator('#region-links [data-area="nochistlan"]').click()
    page.wait_for_function("() => window.atlasMetrics?.().id==='nochistlan' && window.atlasMetrics().ready")
    page.locator('#places').select_option('region')
    relief('occidente',2)
    page.reload(wait_until='domcontentloaded')
    relief('occidente',2)
    page.locator('#region-choices [data-region="norte"]').click()
    relief('norte',5)
    stats['destinations'][profile]={'viewport':size,'twoDimensional':count,
        'currentSiteFallback':True,'walkMetres':87,'credits':True,
        'citySwitchNextAndReload':True,'regionalReload':True,'reliefDecodedBothRegions':True}
    page.context.close()
    print(profile,count,'2D links, walk and viewer controls passed',flush=True)


def webgl(browser):
    page=page_for(browser,viewport={'width':950,'height':670},reduced_motion='reduce')
    def check(query,area,stop,mode):
        viewer(page,query,area,stop,'WebGL2',mode)
        stats['viewer'][stop]=mode
    check('?lugar=tijuana&parada=toreo&vista=historia','tijuana','toreo','historia')
    page.locator('#era').click()
    page.wait_for_function("() => window.atlasMetrics?.().mode==='tour'")
    assert 'vista' not in parse_qs(urlsplit(page.url).query)
    check('?lugar=tijuana&parada=cecut&v=4','tijuana','cecut','tour')
    check('?lugar=tijuana&zona=playas&parada=malecon&vista=paseo','tijuana-playas','malecon','paseo')
    page.context.close()
    print('Software WebGL2 checked El Toreo, CECUT and Playas',flush=True)


if __name__=='__main__':
    with local() as base,sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('ATLAS_CHROMIUM'),
                                  args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        stats['chromium']=browser.version
        try:
            crawler(browser)
            screens(browser,False)
            screens(browser,True)
            webgl(browser)
        except Exception:
            print('Page and request errors', stats['errors'],stats['externalRequests'],flush=True)
            raise
        finally:
            browser.close()
        assert not stats['errors'] and not stats['externalRequests'],stats
    (ROOT/'work/cards').mkdir(exist_ok=True,parents=True)
    (ROOT/'work/cards/browser.json').write_text(json.dumps(stats,ensure_ascii=False,indent=2)+'\n')
    print('Completed with no page errors or external requests.')
