"""Cross-check hosted screenshots, PR payloads and full portal build receipts offline."""
from hashlib import sha256
import json
from pathlib import Path
import subprocess as sp

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PACK = ROOT / 'portfolio/mexico-3d'
ORIGIN = 'https://atlas.bns.studio/'
SLUGS = ['tijuana', 'mexicali', 'ensenada', 'playas-de-rosarito', 'valle-de-guadalupe']
QUERIES = {slug: '?lugar=' + slug for slug in SLUGS}
QUERIES.update({'tijuana-playas': '?lugar=tijuana&zona=playas&parada=malecon',
                'fallback': '?lugar=tijuana&motor=2d'})


def read(path):
    return json.loads(path.read_bytes())


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def build_checks():
    builds = read(HERE / 'registry.json')
    submitted = read(PACK / 'submission-receipt.json')['pull_requests']
    files = read(HERE / 'pr-files.json')['files']
    assert builds['passed'] and builds['starterDryRun']
    assert list(builds['entries']) == SLUGS and len(files) == len(submitted) == 5
    for slug, pr, change in zip(SLUGS, submitted, files):
        entry = builds['entries'][slug]
        path = PACK / ('cities/baja-' + slug + '.json')
        assert change['number'] == pr['number'] and change['head'] == pr['headRefOid']
        assert builds['target'] == pr['baseRefOid'] == change['base']
        assert len(pr['files']) == 1 and [pr['files'][0]['path']] == entry['changes']
        assert change['change'] == 'added' and change['file'] == str(path.relative_to(PACK)) == entry['path']
        assert change['blob'] == entry['gitBlob'] == sp.check_output(
            ['git', 'hash-object', str(path)], text=True).strip()
        assert entry['sha256'] == digest(path) and entry['bytes'] == path.stat().st_size
        assert entry['live_url'] == read(path)['live_url'] == ORIGIN + QUERIES[slug]
        log = HERE / change['log']
        assert digest(log) == change['logSha256'] and entry['urlInBundle']
        assert all(term in log.read_text() for term in (
            '25 proyectos válidos', 'tsc --noEmit && vite build', entry['portal']))
    print('5 submitted PR files match the isolated portal build receipts.')


def browser_checks(engine, retained):
    folder = HERE / engine
    report = read(folder / 'public.json')
    assert report['passed'] and not report['authenticated'] and report['origin'] == ORIGIN
    assert report['engine'].split()[0] == engine
    assert set(report['https']) == set(QUERIES.values()) | {'NOTICES.md', 'THIRD_PARTY.txt'}
    for query, row in report['https'].items():
        path = ROOT / 'site' / ('index.html' if query.startswith('?') else query)
        assert row['status'] == 200 and row['tlsVerifyResult'] == 0 and row['sha256'] == digest(path)
    expected = {}
    for layout, viewport in [('desktop', (1360, 860)), ('phone', (390, 664))]:
        profile = report['profiles'][layout]
        assert set(profile) == set(QUERIES) | {'requests'} and not profile['requests']['errors']
        for slug, query in QUERIES.items():
            row = profile[slug]
            assert row['response'] == 200 and row['url'] == ORIGIN + query
            assert row['viewport'] == dict(width=viewport[0], height=viewport[1])
            assert row['id'] == ('tijuana' if slug == 'fallback' else slug)
            assert row['renderer'] == ('2D' if slug == 'fallback' else 'WebGL2')
            assert not row['warning'] and not row['overflow'] and row['credits'] and row['references']
            if layout == retained:
                for field in ['view', 'creditView']:
                    if field in row:
                        expected[row[field]['file']] = row[field]['sha256']
    tour = report['tour']
    assert tour['webgl2'] and not tour['errors'] and len(tour['samples']) == 19
    assert tour['sourceLinksChecked'] == 34 and tour['orbitDomeColorFraction'] > 0.7
    samples = {s['name']: s for s in tour['samples']}
    assert samples['malecon']['metres'] == 25 and samples['malecon-fin']['metres'] == 1186
    assert samples['toreo-historico']['historic'] and not samples['toreo']['historic']
    assert samples['playas-plano']['canvas'] == 'flat' and samples['fallback']['renderer'] == '2D'
    for name, sample in samples.items():
        assert not sample['overflow'] and not sample['collisions'] and not sample['warning']
        if 'captureSHA256' in sample and retained == 'phone':
            expected['phone-tour/' + name + '.jpg'] = sample['captureSHA256']
    assert expected == {str(p.relative_to(folder)): digest(p) for p in folder.rglob('*.jpg')}
    print(report['engine'], '14 route checks, 19 phone samples,', len(expected), 'saved images verified.')


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Keep Python assertions enabled.')
    build_checks()
    browser_checks('webkit', 'phone')
    browser_checks('chromium', 'desktop')
