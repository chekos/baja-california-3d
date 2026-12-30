"""Exercise the actual La Revu controls on local staged assets or the signed-out public atlas."""
import argparse
from contextlib import nullcontext
from hashlib import sha256
import json
import os
from pathlib import Path
import runpy
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'work/revu'
PUBLIC = 'https://atlas.bns.studio/'
SLUG = 'avenida-revolucion'
QUERY = '?lugar=tijuana&parada='+SLUG
STOPS = ['arco','pasaje-rodriguez','caesars','sexta','jai-alai']
REPORT = json.loads((ROOT/'social/review/cards.json').read_text())
CARD = next(c for c in REPORT['cards'] if c['query']==QUERY)
STATIC = (ROOT/'work/public-social/site/index.html').read_bytes()
BODY = STATIC[STATIC.index(b'</head>'):]
DIGESTS = {name:digest for digest,name in
           (line.split('  ') for line in (ROOT/'social/review/web.sha256').read_text().splitlines())}
cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('--public', action='store_true')
cli.add_argument('--system-proxy', action='store_true',help='Use the existing HTTPS proxy for this signed-out public check')
cli.add_argument('--visual', action='store_true', help='Temporary ignored files in work/revu only')
cli.add_argument('--extras', action='store_true',help='Check the new route controls with axe-core and open both offline editions locally')
cli.add_argument('--screens', nargs='+', default=['1280x800','320x568','390x844'])
args = cli.parse_args()
if args.extras and args.public:
    cli.error('--extras uses only local assets')
OUT.mkdir(parents=True,exist_ok=True)


def journey(browser,base,size):
    w,h=map(int,size.split('x'))
    mobile=w<=760
    ctx=browser.new_context(viewport=dict(width=w,height=h),locale='es-MX',device_scale_factor=1,
                            has_touch=mobile,is_mobile=mobile,service_workers='block',reduced_motion='reduce')
    errors=[]
    def guard(route):
        url=route.request.url
        if url.startswith((base,'data:','blob:')):
            return route.continue_()
        errors.append('external request to '+str(urlsplit(url).hostname))
        route.abort()
    ctx.route('**/*',guard)
    page=ctx.new_page()
    page.set_default_timeout(30000)
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.on('response',lambda res:errors.append(str(res.status)+' '+urlsplit(res.url).path)
            if res.status>=400 else None)
    metrics=lambda:page.evaluate('atlasMetrics()')
    read=lambda selector:page.locator(selector)
    wait=lambda expr:page.wait_for_function('()=>'+expr)
    peak={k:0 for k in ['triangles','draws','geometryBytes','modelBytes']}
    def snap(label):
        if args.visual:
            page.screenshot(path=OUT/(size+'-qc-'+label+'.jpg'),type='jpeg',quality=90)
    def click(selector,position=None):
        btn=read(selector) if isinstance(selector,str) else selector
        (btn.tap if mobile else btn.click)(position=position)
    def open_page(query,engine='WebGL2'):
        res=page.goto(base+query,wait_until='domcontentloaded',timeout=60000)
        assert res.status==200 and res.body().endswith(BODY)
        wait('window.atlasMetrics?.()?.ready')
        data=metrics()
        assert data['renderer']==engine and data['id']=='tijuana',data
        if 'parada='+SLUG in query:
            assert read('link[rel="canonical"]').get_attribute('href')==PUBLIC+QUERY
            assert read('meta[name="twitter:image"]').get_attribute('content')==PUBLIC+CARD['image']
    def confirm(stop,mode):
        wait('!atlasMetrics().moving')
        if metrics()['renderer']=='WebGL2' and mode in ('tour','calle','eje') and (stop!='sexta' or mode=='eje'):
            wait('atlasMetrics().detail')
        page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        data=metrics()
        assert data['stop']==SLUG and data['station']==stop and data['mode']==mode,data
        assert read('#site').input_value()==stop
        assert read('#title').inner_text()=='Avenida Revolución'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if 320<=w<=760 and h>=320:
            overlap=page.evaluate('''document.getElementById("measure").getBoundingClientRect().bottom
                                      -document.querySelector(".nav").getBoundingClientRect().top''')
            assert overlap<=1,(size,stop,mode,overlap)
        if data['renderer']=='WebGL2' and 'mapTargets' not in data:
            assert data['triangles']>0 and data['draws']>0,data
            for key in peak:peak[key]=max(peak[key],data[key])
        assert not errors,errors
    def map_labels(shaded=False):
        targets=metrics()['mapTargets']
        assert len(targets)==5,targets
        for i,point in enumerate(targets):
            blocked=page.evaluate('''([x,y])=>{
              const el=document.getElementById("flat"), rect=el.getBoundingClientRect()
              const hit=document.elementFromPoint(rect.left+x,rect.top+y)
              return hit===el ? null : hit?.closest("[id]")?.id??"offscreen"
            }''',point)
            if blocked:snap('blocked-'+str(i)+'-'+str(shaded))
            assert not blocked,(size,i,point,blocked,shaded)
            click('#flat',position=dict(x=point[0],y=point[1]))
            confirm(STOPS[i],'mapa')
    try:
        open_page('?lugar=tijuana')
        assert metrics()['stop']=='cecut'
        if mobile:click('#tour-open')
        menu='#content' if mobile else '#tour-list'
        click(read(menu+' .stop').filter(has_text='Avenida Revolución'))
        for i,stop in enumerate(STOPS):
            if i:click('#next-site')
            confirm(stop,'tour')
            if i:assert 'tramo='+stop in page.url
            snap(stop)
            click('#street')
            confirm(stop,'calle')
            snap(stop+'-calle')
            click('#street')
            confirm(stop,'tour')
            click('#sources')
            assert read('#content h3').inner_text().split(' · ')[0] in read('#site option:checked').inner_text()
            assert read('#content a[href$="/sources/tijuana/revolucion.md"]').count()==1
            click('#done')
        assert read('#next-site').is_disabled()
        click('#prev-site')
        confirm('sexta','tour')
        read('#site').select_option('arco')
        confirm('arco','tour')
        assert read('#prev-site').is_disabled()
        print(size,'5 station pairs, deep links and sources OK',flush=True)
        click('#follow')
        confirm('arco','eje')
        assert metrics()['metres']==3
        click('#axis-minus')
        assert metrics()['metres']==0 and read('#axis-minus').is_disabled()
        click('#axis-plus')
        assert metrics()['metres']==25
        read('#axis-m').press('ArrowRight')
        assert metrics()['metres']==26
        click('#reverse')
        assert metrics()['backwards']
        read('#axis-m').press('End')
        assert metrics()['metres']==925 and read('#axis-plus').is_disabled()
        confirm('jai-alai','eje')
        snap('axis')
        wait("location.search.includes('m=925')&&location.search.includes('rumbo=norte')")
        open_page(page.url[len(base):])
        confirm('jai-alai','eje')
        assert metrics()['metres']==925 and metrics()['backwards']
        click('#map-mode')
        click('#axis-minus')
        assert metrics()['metres']==900
        wait("location.search.includes('m=900')&&location.search.includes('plano=1')")
        snap('axis-plan')
        click('#follow')
        confirm('jai-alai','mapa')
        map_labels()
        click('#data-mode')
        assert metrics()['classified']
        snap('legend')
        map_labels(True)
        click('#data-mode')
        click('#tour-mode')
        confirm('jai-alai','tour')
        click('#next')
        wait("atlasMetrics().stop==='cecut'")
        assert 'tramo' not in page.url and 'm=' not in page.url
        click('#back')
        confirm('arco','tour')
        open_page(QUERY+'&tramo=pasaje-rodriguez&vista=calle')
        confirm('pasaje-rodriguez','calle')
        open_page(QUERY+'&tramo=caesars&motor=2d','2D')
        confirm('caesars','tour')
        assert read('#tour-mode').is_disabled()
        click('#map-mode')
        map_labels()
        click('#follow')
        confirm('jai-alai','eje')
        assert metrics()['metres']==867
        assert not errors,errors
        print(size,'axis, direction, restore, labels, heights, menu wrap, 2D OK',flush=True)
        return dict(stationPairs=5,planLabelTaps=15,restoreMetres=925,mapMetres=900,
                    wrapped=True,sourcePanels=5,fallback=True,peak=peak,errors=errors)
    finally:
        ctx.close()

def extras(browser,base):
    p=browser.new_page(viewport={'width':320,'height':568},is_mobile=True,has_touch=True,reduced_motion='reduce')
    p.add_init_script(path=ROOT/'node_modules/axe-core/axe.min.js')
    p.goto(base+QUERY+'&motor=2d')
    p.wait_for_function('()=>window.atlasMetrics?.()?.ready')
    count={}
    for mode in ['tour','eje']:
        if mode=='eje':p.tap("#follow")
        result=p.evaluate("""async()=>{
            const r=await axe.run('#avenue',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})
            return [r.passes.length,r.violations.map(x=>x.id),r.incomplete.map(x=>x.id)]}""")
        assert result[0] and not result[1] and not result[2],result
        count[mode]=result[0]
    p.context.close()
    offline={}
    for filename in ['Baja California 3D - Tijuana.html','Baja California 3D.html']:
        ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
                                offline=True,reduced_motion='reduce')
        p=ctx.new_page()
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        file=ROOT/'work/offline'/filename
        p.goto(file.as_uri()+QUERY+'&tramo=jai-alai&vista=calle')
        p.wait_for_function('()=>window.atlasMetrics?.()?.ready&&atlasMetrics().detail',timeout=55000)
        assert p.evaluate("atlasMetrics().station==='jai-alai'&&atlasMetrics().renderer==='WebGL2'&&atlasMetrics().mode==='calle'")
        p.tap('#follow')
        p.wait_for_function('()=>atlasMetrics().detail')
        assert p.evaluate('atlasMetrics().metres===867')
        assert not errors,errors
        offline[filename]=sha256(file.read_bytes()).hexdigest()
        ctx.close()
    return {'axePassesInRouteGroup':count,'offlineWebGL':offline}


def verify(bot,base):
    # No credentials or redirects. Compare raw assets including the public favicon.
    selected=[name for name in DIGESTS if name in REPORT['changed'] or 'favicon' in name
              or name==CARD['image'] or any('/'+model+'/' in name for model in
                  [SLUG,'revu-pasaje','revu-caesars','revu-jai-alai'])]
    for name in selected:
        if name=='index.html':continue  # the Worker adds the head
        res=bot.get(base+name,max_redirects=0)
        assert res.status==200 and sha256(res.body()).hexdigest()==DIGESTS[name],(res.status,name)
    for q in (QUERY,QUERY+'&vista=eje&m=250',QUERY+'&tramo=sexta&motor=2d',
              '?parada='+SLUG+'&lugar=tijuana&vista=calle&tramo=caesars'):
        res=bot.get(base+q,max_redirects=0)
        assert res.status==200 and res.body().endswith(BODY)
        assert res.headers['cache-control']=='no-store'
        head=res.body().split(b'</head>')[0].decode()
        assert 'Avenida Revolución' in head and head.count(PUBLIC+CARD['image'])>=2
        assert head.count(PUBLIC+QUERY.replace('&','&amp;'))>=2
    return dict(canonical=PUBLIC+QUERY,aliases=3,matchedAssetHashes=len(selected)-1,
                unchangedBody=True,imageSha256=CARD['sha256'])


if __name__=='__main__':
    origin = nullcontext(PUBLIC) if args.public else runpy.run_path(str(ROOT/'social/check-browser.py'))['local']()
    network={}
    if args.system_proxy:
        if not args.public:cli.error('Use the system proxy only with --public')
        server=os.environ['HTTPS_PROXY']
        parsed=urlsplit(server)
        if parsed.scheme not in ('http','https') or not parsed.hostname or parsed.username or parsed.password:
            cli.error('This check accepts only a plain proxy address with no credentials')
        network={'proxy':{'server':server}}
    with origin as base, sync_playwright() as pw:
        summary=dict(target='public' if args.public else 'loopback',webSha256=REPORT['webSha256'])
        bot=pw.request.new_context(user_agent='Twitterbot/1.0',**network)
        try:
            summary['bot']=verify(bot,base)
        finally:
            bot.dispose()
        browser=pw.chromium.launch(executable_path=os.getenv('ATLAS_CHROMIUM'),**network,
            args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
        try:
            summary.update(chromium=browser.version,webgl='SwiftShader',screens={})
            if args.extras:summary['local']=extras(browser,base)
            for screen in args.screens:
                summary['screens'][screen]=journey(browser,base,screen)
        finally:
            browser.close()
        (OUT/('checks-'+summary['target']+'.json')).write_text(json.dumps(summary,indent=2)+'\n')
