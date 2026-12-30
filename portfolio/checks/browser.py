"""Unsigned public atlas checks. Normal HTTPS environment, verified TLS and empty browser profiles."""
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import os
import socket
import subprocess
from time import monotonic
import sys
from urllib.parse import urlsplit
from urllib.request import getproxies, proxy_bypass

from playwright.sync_api import Error as PlaywrightError, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'pipeline'))
from extension_smoke import exercise, FLAGS, frame, IDS

BASE = 'https://atlas.bns.studio/'
HOST = urlsplit(BASE).hostname
OUT = ROOT / 'work/delivery' / os.getenv('ATLAS_ENGINE', 'chromium')
ROUTES = {slug: '?lugar=' + slug for slug in IDS}
ROUTES.update({'tijuana-playas': '?lugar=tijuana&zona=playas&parada=malecon',
               'fallback': '?lugar=tijuana&motor=2d'})


def verify_https(report):
    # Hosted runtimes may leave resolution to the standard HTTPS proxy.
    try:
        native = socket.getaddrinfo(HOST, 443, type=socket.SOCK_STREAM)
        report['nativeDNS'] = {'resolved': bool(native)}
    except socket.gaierror as exc:
        report['nativeDNS'] = {'resolved': False, 'errno': exc.errno}
    proxy = getproxies().get('https') if not proxy_bypass(HOST) else None
    if proxy:
        parts = urlsplit(proxy)
        assert parts.scheme in ('http', 'https') and parts.hostname
        assert not parts.username and not parts.password and not parts.query
    else:
        assert report['nativeDNS']['resolved']
    report['environmentHttpsProxy'] = bool(proxy)
    for name in [*ROUTES.values(), 'NOTICES.md', 'THIRD_PARTY.txt']:
        url = BASE + name
        expected = ROOT / 'site' / ('index.html' if name.startswith('?') else name)
        output = subprocess.check_output([
            'curl', '-q', '--silent', '--show-error', '--max-time', '30', '--proto', '=https',
            '--write-out', r'\n%{response_code} %{ssl_verify_result} %{http_connect}', url])
        body, codes = output.rsplit(b'\n', 1)
        status, tls, tunnel = map(int, codes.split())
        assert status == 200 and tls == 0 and tunnel == (200 if proxy else 0), name
        assert body == expected.read_bytes(), name
        report['https'][name] = dict(status=status, tlsVerifyResult=tls, bytes=len(body),
                                      sha256=sha256(body).hexdigest())
    print('Verified HTTPS GETs for seven routes and two license files.')
    return {'server': proxy} if proxy else None


class HostedPage:
    """Poll from the test driver. Playwright's in-page waiter uses eval, blocked by site CSP."""
    def __init__(self, page):
        self.page = page

    def __getattr__(self, name):
        return getattr(self.page, name)

    def wait_for_function(self, predicate, *, arg, timeout):
        end = monotonic() + timeout / 1000
        while monotonic() < end:
            try:
                if self.page.evaluate(predicate, arg):
                    return
            except PlaywrightError as exc:
                # A region change can replace the document during this one read.
                if 'Execution context was destroyed' not in str(exc):
                    raise
            self.page.wait_for_timeout(125)
        raise TimeoutError(f'Atlas did not finish loading {arg}')


class HostedContext:
    def __init__(self, context):
        self.context = context

    def __getattr__(self, name):
        return getattr(self.context, name)

    def new_page(self):
        return HostedPage(self.context.new_page())


def route_check(context, profile, routes, record):
    errors, seen = [], set()
    def check_request(route):
        u = urlsplit(route.request.url)
        if u.scheme in ['https', 'http']:
            if u.scheme != 'https' or u.netloc != HOST or route.request.method != 'GET':
                errors.append('Unexpected origin or method')
                return route.abort()
            if any(k in route.request.all_headers() for k in ['authorization', 'cf-access-jwt-assertion']):
                errors.append('Unexpected authentication')
                return route.abort()
            seen.add(u.path)
        return route.continue_()
    context.route('**/*', check_request)
    context.on('response', lambda r: errors.append([r.status, urlsplit(r.url).path]) if r.status >= 400 else None)
    for key, query in routes.items():
        slug = 'tijuana' if key == 'fallback' else key
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)[:160]))
        page.set_default_timeout(75000)
        try:
            url = BASE + query
            res = page.goto(url, wait_until='domcontentloaded')
            assert res.status == 200 and not res.request.redirected_from and res.url == url, key
            assert res.body() == (ROOT/'site/index.html').read_bytes(), key
            assert "script-src 'self'" in res.headers['content-security-policy']
            page.wait_for_function("""slug => {
                const m=window.atlasMetrics?.()
                return m?.ready && !m.moving && m.id===slug && (m.detail || slug==='tijuana-playas' || m.renderer==='2D')
            }""", arg=slug, timeout=120000)
            page.evaluate('document.fonts.ready')
            frame(page)
            m = page.evaluate("""() => {
                const m=atlasMetrics()
                return {id:m.id,stop:m.stop,renderer:m.renderer,warning:m.warning||null,
                    overflow:document.documentElement.scrollWidth-innerWidth}
            }""")
            assert not m['warning'] and not m['overflow'], m
            assert m['renderer'] == ('2D' if key == 'fallback' else 'WebGL2'), m
            m.update(url=url, viewport=page.viewport_size, response=res.status)
            def capture(label):
                path = OUT / (profile+'-'+label+'.jpg')
                buf = page.screenshot(path=path, type='jpeg', scale='css', quality=86)
                assert len(buf) > 4000
                return {'file': path.name, 'sha256': sha256(buf).hexdigest(), 'bytes': len(buf)}
            m['view'] = capture(key)
            page.locator('#credits').click()
            modal = page.locator('dialog[open]')
            text = modal.inner_text()
            assert all(s in text for s in ('OpenStreetMap', 'ODbL', 'INEGI', 'Mapzen')), key
            if slug not in ('tijuana', 'tijuana-playas'):
                assert 'Microsoft' in text and 'Open Buildings' in text, key
            if slug == 'valle-de-guadalupe':
                assert 'Programa sectorial' in text and '2018' in text, key
            links = modal.locator('a').evaluate_all('nodes => nodes.map(a=>a.href)')
            assert all(u.startswith('https://') for u in links)
            assert any(u.endswith('/NOTICES.md') for u in links), key
            m.update(credits=links)
            if key in ('tijuana', 'valle-de-guadalupe', 'tijuana-playas'):
                modal.locator('a[href*="openstreetmap.org/copyright"]').first.scroll_into_view_if_needed()
                m['creditView'] = capture(key+'-credits')
            page.locator('#done').click()
            page.locator('#sources').click()
            cited = page.locator('dialog[open] a').evaluate_all('nodes => nodes.map(a=>a.href)')
            assert len(cited) and all(s.startswith('https://') for s in cited)
            m['references'] = len(cited)
            record[key] = m
            print(profile, key, m['renderer'], m['stop'], len(links), len(cited), flush=True)
        finally:
            page.close()
    assert not errors, errors
    assert len([p for p in seen if p.endswith('/map.bin')]) == 6
    record['requests'] = {'errors':errors, 'sameOriginPaths':len(seen)}


def main():
    assert __debug__
    OUT.mkdir(parents=True, exist_ok=True)
    result = dict(origin=BASE, started=datetime.now(timezone.utc).isoformat(), authenticated=False,
                  https={}, profiles={}, physicalDevice=False, hardwareGPU=False, passed=False)
    try:
        proxy = verify_https(result)
        with sync_playwright() as p:
            engine = os.getenv('ATLAS_ENGINE', 'chromium')
            assert engine in ('chromium','webkit')
            executable = os.getenv('ATLAS_BROWSER') or None
            browser = getattr(p,engine).launch(executable_path=executable, headless=True, proxy=proxy,
                                                args=FLAGS if engine=='chromium' else [])
            result['engine'] = engine+' '+browser.version
            for name, args in [('desktop',dict(viewport={'width':1360,'height':860})),
                               ('phone',p.devices['iPhone 13'])]:
                ctx = browser.new_context(**args, locale='es-MX', reduced_motion='reduce', service_workers='block')
                assert not ctx.cookies()
                result['profiles'][name] = {}
                route_check(HostedContext(ctx),name,ROUTES,result['profiles'][name])
                ctx.close()
            ctx = browser.new_context(**p.devices['iPhone 13'], locale='es-MX',
                                      reduced_motion='reduce', service_workers='block')
            result['tour'] = {}
            assert not ctx.cookies()
            exercise(HostedContext(ctx), BASE, result['tour'], OUT / 'phone-tour')
            assert len(result['tour']['samples']) == 19 and result['tour']['webgl2']
            ctx.close()
            browser.close()
        result['passed']=True
    finally:
        result['ended'] = datetime.now(timezone.utc).isoformat()
        (OUT/'public.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')


if __name__ == '__main__':
    main()
