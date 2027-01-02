"""Assemble versioned evidence from the public local build and the reviewed screenshots."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from shutil import copyfile
import subprocess
from verified_site import manifest

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'dist'
OUT = ROOT / 'review' / 'tijuana-extension'
VIEWS = [
    'phone-plaza-rio-street.jpg',
    'phone-mercado-hidalgo-street.jpg',
    'phone-toreo.jpg',
    'phone-toreo-historico.jpg',
    'phone-monumental.jpg',
    'phone-walk-mid.jpg',
    'phone-walk-start.jpg',
    'phone-walk-mid-map.jpg',
    'desktop-mercado-hidalgo.jpg',
    'desktop-plaza-rio.jpg',
    'desktop-playas-map.jpg',
    'desktop-monumental.jpg',
    'desktop-toreo.jpg',
    'narrow-walk-resumed.jpg',
]
PROFILES = {'desktop': [1360, 860], 'phone': [390, 844], 'narrow': [320, 640]}
COUNTS = {'centro': 8, 'playas': 14, 'plano': 6, 'links': 6}


def record(p):
    return dict(bytes=p.stat().st_size, sha256=sha256(p.read_bytes()).hexdigest())


def read(p):
    return json.loads(p.read_text())


def write(s, data):
    (OUT / s).write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')


def git(*args):
    return subprocess.check_output(['git', '-C', str(ROOT), *args], text=True).strip()


def main():
    if not __debug__:
        raise ValueError("Run with assertions enabled")
    args = ArgumentParser(description=__doc__)
    args.add_argument('source', help='Exact reviewed atlas commit')
    args.add_argument('--primary', type=Path, default=ROOT/'work'/'verified')
    args.add_argument('--motion', type=Path, default=ROOT/'work'/'motion')
    a = args.parse_args()
    assert git('rev-parse', a.source + '^{commit}') == a.source
    assert not git('diff', '--name-only', a.source, '--', 'app', 'models', 'places', 'sources', 'extensions',
                   'pipeline/web.mjs', 'pipeline/compile.mjs', 'pipeline/offline.mjs', 'pipeline/extension_qa.py')
    assets = {}
    for f in sorted(SITE.rglob('*')):
        assert not f.is_symlink()
        if not f.is_file():
            continue
        rel = f.relative_to(SITE)
        assert not any(p.startswith('.') for p in rel.parts)
        assert rel.suffix in {'.html','.bin','.glb','.json','.txt','.md','.css','.js','.woff2','.svg'}
        assets[str(rel)] = record(f)
    contents = ''.join(row['sha256'] + '  ' + path + '\n' for path,row in assets.items())
    payload = contents.encode()
    (OUT / 'static.sha256').write_bytes(payload)
    web, paths = manifest(SITE.resolve())
    (OUT / 'web.sha256').write_bytes(web)
    packages = {}
    for area in ('tijuana', 'tijuana-playas'):
        receipt = read(OUT / (area + '.json'))
        data = 'data/' + area + '/'
        assert receipt['map']['sha256'] == assets[data + 'map.bin']['sha256']
        packages[area] = {'stats':receipt['stats'], 'mapBytes':receipt['map']['bytes'],
                          'baseAndLOD0Bytes':receipt['baseAndLOD0Bytes'],
                          'webBaseBytes':receipt['webBaseBytes'],'webFirstStopBytes':receipt['webFirstStopBytes']}
    runs, gallery = [], {}
    profiles = [(k,c,'reduce') for k in PROFILES for c in ['centro','playas','plano']]
    profiles.extend([('phone',c,'no-preference') for c in ['links','playas']])
    for key,chapter,motion in profiles:
        folder = a.primary if motion=='reduce' else a.motion
        report = read(folder / f'{key}-{chapter}.json')
        assert not report['errors'] and not any(report['audits'].values()), (key, chapter, report['errors'])
        assert report['motion']==motion and report['viewport']==PROFILES[key]
        samples = report['samples']
        assert len(samples)==COUNTS[chapter], (key,chapter)
        assert all(not row.get('warning') and row['ready'] and not row['overflow'] and
                   not row['collisions'] and not row['moving'] for row in samples)
        if motion=='reduce':
            for name, digest in report['shots'].items():
                if name not in VIEWS:
                    continue
                item = folder/name
                assert record(item)['sha256']==digest
                copyfile(item, OUT/name)
                gallery[name]=record(OUT/name)
        for info in report['transfers'].values():
            assert all(path.removeprefix('/') in paths for path in info['assets'])
            assert not any('toreo-historico' in p for p in info['assets'])
        summary = dict(profile=key,chapter=chapter,motion=motion,viewport=report['viewport'],dpr=report['dpr'],
                       browser=report['browser'],accessibility=sorted(report['audits']),
                       violations=0,errors=0,transfers=report['transfers'],sampleCount=len(samples))
        for field in ('ready','first','heapBytes','geometryBytes','triangles','draws','maxTask'):
            values=[x[field] for x in samples if field in x]
            if values:
                summary[field]=round(max(values),1)
        summary['views']=[{k:s[k] for k in ('name','stop','mode','renderer','canvas','metres','backwards',
                                             'historic','draws','triangles','geometryBytes','heapBytes','maxTask') if k in s}
                          for s in samples]
        runs.append(summary)
    assert set(gallery)==set(VIEWS)
    offline=read(a.primary/'offline.json')
    assert not offline['errors'] and offline['offline'] and len(offline['samples'])==14
    assert record(ROOT/'work'/'offline'/'Baja California 3D.html')['sha256']==offline['sha256']
    report=dict(source=a.source, staticFiles=len(assets),staticBytes=sum(x['bytes'] for x in assets.values()),
                staticManifestSHA256=sha256(payload).hexdigest(),packages=packages,
                webManifestSHA256=sha256(web).hexdigest(),webFiles=len(paths),
                webBytes=sum(assets[k]['bytes'] for k in paths),
                environment='Local static build. Chromium on Linux with SwiftShader. Touch and scale emulated.',
                measurement='Maxima across sampled frames per chapter. JS heap excludes GPU memory. Durations are milliseconds. Long tasks include initialisation, automation and accessibility checks. Network totals cover Resource Timing encodedBodySize entries before interaction, excluding the main HTML document.',
                liveSamples=sum(r['sampleCount'] for r in runs),accessibilityScans=sum(len(r['accessibility']) for r in runs),
                runs=runs,offline=offline,gallery=dict(sorted(gallery.items())))
    write('browser.json',report)
    print(report['liveSamples'],'samples,',report['accessibilityScans'],'axe scans,',len(gallery),'local images')
    print('Static files:',report['staticFiles'],report['staticBytes'],report['staticManifestSHA256'])


if __name__=='__main__':
    main()
