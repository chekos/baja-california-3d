"""Pair cold offline opens of the first and current viewers using identical current data."""
import argparse
import json
from pathlib import Path
from statistics import median
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright
from qa import ROOT, WEB, FLAGS, OBSERVE, idle, signature
from resilience import SIZE, SCALE, SLOW

BASE = '0cd8301983380bdc3af1bb14b3cc451f9b761e17'
ORIGINAL = '8ad454c5d42014ed55b8edfdb3898f42ec9b0fc8069e6c712db99b821c38ccf5'
ROUNDS = 4
FIELDS = ['firstMs', 'baseMs', 'longestMs', 'settledMs']
READ = """() => {
  const m=atlasMetrics()
  return {
    firstMs:Math.round(m.first), baseMs:Math.round(m.ready),
    longestMs:Math.max(0,...pauses.filter(t=>t[0]<=m.ready).map(t=>t[1])),
    settledMs:Math.round(performance.now()),
    rendered:{renderer:m.renderer, canvas:m.backingCanvas, stop:m.stop,
              triangles:m.triangles, geometryBytes:m.geometryBytes, drawCalls:m.draws},
    decoder:typeof Uint8Array.fromBase64==='function'
  }
}"""


def measure(browser, book, area, legacy=False):
    ctx = browser.new_context(viewport=SIZE, device_scale_factor=SCALE, has_touch=True,
                              is_mobile=True, locale='es-MX', reduced_motion='reduce', offline=True)
    try:
        page = ctx.new_page()
        ctx.new_cdp_session(page).send('Emulation.setCPUThrottlingRate', dict(rate=SLOW))
        page.add_init_script('(' + OBSERVE + ')()')
        if legacy:
            page.add_init_script('Object.defineProperty(Uint8Array, "fromBase64", {value:undefined})')
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.on('request', lambda r: errors.append(r.url)
                if urlparse(r.url).scheme in ('http', 'https') else None)
        page.goto(book.as_uri() + '?lugar=' + area['id'], wait_until='domcontentloaded', timeout=60000)
        page.evaluate('document.fonts.ready')
        idle(page, area['stops'][0]['id'])
        data = page.evaluate(READ)
        assert not errors, errors
        assert data['rendered']['renderer'] == 'WebGL2' and data['rendered']['triangles'] > 0
        assert 0 < data['firstMs'] <= data['baseMs'] <= data['settledMs']
        if legacy:
            assert not data['decoder']
        return data
    finally:
        ctx.close()


def sections(book):
    """Separate the exact inline bundle from the data and surrounding document."""
    head, marker, body = book.partition(b'<script>window.ATLAS_ARCHIVE=')
    data, sep, tail = body.partition(b';\n')
    code, end, footer = tail.partition(b'</script>')
    if not marker or not sep or not end or not code or 'catalog.json' not in json.loads(data):
        raise ValueError('Unexpected portable viewer format')
    return head + marker + data + sep, code, end + footer


def control_file(prior, current):
    """Only swap the renderer. Both versions must load identical map and GLB bytes."""
    from hashlib import sha256
    if signature(prior) != ORIGINAL:
        raise ValueError('Expected the original collection built at ' + BASE)
    _, code, _ = sections(prior.read_bytes())
    head, new_code, footer = sections(current.read_bytes())
    if code == new_code:
        raise ValueError('No renderer change to test')
    control = ROOT / 'work/startup/control.html'
    control.parent.mkdir(parents=True, exist_ok=True)
    control.write_bytes(head + code + footer)
    if sections(control.read_bytes()) != (head, code, footer):
        raise ValueError('Could not isolate the original viewer')
    return control, dict(originalBuildSha256=ORIGINAL, identicalOutsideBundle=True,
                         surroundingSha256=sha256(head + footer).hexdigest(),
                         originalBundleSha256=sha256(code).hexdigest(),
                         candidateBundleSha256=sha256(new_code).hexdigest())


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('original', type=Path, help='Rebuild the collection at ' + BASE)
    cli.add_argument('--record', action='store_true')
    cli.add_argument('--chromium', type=Path)
    args = cli.parse_args()
    candidate = ROOT / 'work/offline/Baja California 3D.html'
    control, inputs = control_file(args.original.resolve(), candidate)
    files = dict(original=control, candidate=candidate)
    catalog = WEB / 'catalog.json'
    areas = json.loads(catalog.read_bytes())
    receipt = dict(base=BASE, control=inputs, sha256={k: signature(p) for k, p in files.items()},
                   catalogSha256=signature(catalog), viewport=SIZE, deviceScale=SCALE, cpuSlowdown=SLOW,
                   networking='disabled', reducedMotion=True, renderer='SwiftShader', rounds=ROUNDS,
                   procedure='Fresh context each time, same browser. Alternate order by round and area. '
                             'Two Tijuana warmups excluded. Candidate warmup disables native base64. '
                             'settledMs includes automation waiting for detail and two animation frames.')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium.resolve() if args.chromium else None,
                                     args=FLAGS)
        receipt['chromium'] = browser.version
        warm = [measure(browser, files[k], areas[0], legacy=k == 'candidate') for k in files]
        assert warm[0]['rendered'] == warm[1]['rendered']
        print('Warmups complete', warm[0]['rendered'], flush=True)
        results = {a['id']: dict(trials=[]) for a in areas}
        for turn in range(ROUNDS):
            for i, area in enumerate(areas):
                key = area['id']
                order = list(files) if (turn + i) % 2 == 0 else list(reversed(files))
                trial = {}
                for version in order:
                    reading = measure(browser, files[version], area)
                    entry = results[key]
                    rendered = reading.pop('rendered')
                    assert rendered == entry.setdefault('rendered', rendered), (key, version, rendered, entry)
                    native = reading.pop('decoder')
                    assert native == receipt.setdefault('nativeDecoderAvailable', native)
                    trial[version] = reading
                    print(turn + 1, key, version, list(reading.values()), flush=True)
                results[key]['trials'].append(trial)
        browser.close()
    for key, entry in results.items():
        entry['median'] = {k: {metric: median(t[k][metric] for t in entry['trials'])
                               for metric in FIELDS} for k in files}
        print(key, entry['median'])
    receipt['areas'] = results
    folder = ROOT / ('review/collection' if args.record else 'work/collection')
    folder.mkdir(exist_ok=True, parents=True)
    (folder / 'startup.json').write_text(json.dumps(receipt, indent=2) + '\n')


if __name__ == '__main__':
    main()
