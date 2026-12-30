"""Verify the recorded runs. Optional local and remote checks are read-only. Python 3.9+."""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path

here = Path(__file__).resolve().parent
rev = here.parent / 'opencities-revision'
limits = dict(opensMs=2000, longestFreezeMs=200, shapesMB=250, pageMB=150, openingMB=2.5)
cities = ('tijuana', 'mexicali', 'playas-de-rosarito')
stops = [1, 2, 3, 4, 5]
base_url = 'https://github.com/william-wei-zhu/opencities.git'
fork_url = 'https://github.com/chekos/opencities.git'


def read(p):
    return json.loads(p.read_bytes())


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def check_files():
    for line in (here / 'SHA256SUMS').read_text().splitlines():
        sha, name = line.split('  ')
        path = here / name
        assert path.resolve().is_relative_to(here) and not path.is_symlink()
        assert path.name not in ('names.txt', 'tour.jpg') and digest(path) == sha, name


def check_runs(folder, city, revision):
    gate = read(folder / 'gate.json')
    src = gate['source']
    r = read(rev / 'candidate-checks.json')[city]
    old = read(rev / 'intake.json')['prs'][city]
    assert gate['place'] == city and src['base'] == revision['reviewedBase']
    assert src['candidate'] == r['head'] and src['branch'] == r['branch']
    assert src['placeTree'] == r['placeTree'] and src['submitted'] == r['prior'] == old['head']
    assert src['pr'] == r['pr'] and old['branch'] == 'chekos/' + city
    assert src['changedFiles'] > 0 and gate['limits'] == limits
    assert gate['readyStatement'] and gate['gate']['exit'] == gate['first']['exit'] == 0
    assert gate['officialTour']['ok'] and gate['officialTour']['seen'] == 5 and gate['officialTour']['exit'] == 0
    names = read(rev / 'name-review.json')['places'][city]['candidate']
    assert names['sha256'] == gate['namesQueue']['sha256'] and names['newSinceReview'] == 0
    assert names['shopCount'] + names['buildingCount'] == gate['namesQueue']['count']
    assert digest(folder / 'views.jpg') == gate['officialPictures']['sheetSHA256']
    assert len(gate['officialPictures']['sha256']) == 6
    log = (folder / 'measurements.txt').read_text()
    assert 'Ready. Take the tour once yourself' in log and 'SwiftShader' not in log
    assert len(gate['checksPassed']) == 5 and all('✓ ' + c in log for c in gate['checksPassed'] + ['speed'])
    modes = ('ready', 'comparison', 'phonePins', 'desktopPins', 'first')
    chunks = re.split('^== .* ==$', log, flags=re.M)[2:]
    assert len(chunks) == len(modes) and set(gate['speeds']) == set(modes)
    for mode, text in zip(modes, chunks):
        assert 'Apple M1 Pro' in text and 'Metal Renderer' in text
        rows = [line.split('│') for line in text.splitlines() if re.match(r'^│\s*\d+\s*│', line)]
        places = ['mx/' + city] + (['gb/london'] if mode == 'comparison' else [])
        assert len(rows) == len(places) and set(places) == set(gate['speeds'][mode])
        for place, row in zip(places, rows):
            rec = gate['speeds'][mode][place]
            keys = ('opensMs','allInMs','longestFreezeMs','shapesMB','pageMB','openingMB','millionTriangles','draws')
            assert row[2].strip().strip("'\"") == place
            assert [float(x) for x in row[3:-1]] == [rec['result'][key] for key in keys]
            assert all(x >= 0 for x in rec['result'].values())
            if mode != 'desktopPins':
                assert rec['mobileExceeded'] == [] and all(rec['result'][k] <= n for k, n in limits.items())
    visible = read(folder / 'visible.json')
    assert set(visible) == {'desktop', 'phone'}
    for layout, data in visible.items():
        assert data['viewport'] == ([390, 844] if layout == 'phone' else [1200, 750])
        assert data['dpr'] == (2 if layout == 'phone' else 1) and not data['phoneHardware']
        assert data['detailPages'] == data['returned'] == 5 and data['zoomIn'] == 4 and data['zoomOut'] == ((8 if layout == 'phone' else 6) if (city == 'tijuana' and folder.parent.name != 'initial') else 2)
        assert data['visibleThroughout'] and data['horizontalOverflowMax'] == data['jsErrors'] == 0
        assert data['badge'] and data['visits'] == stops and 'Metal Renderer' in data['renderer']
        if (city == 'tijuana' and folder.parent.name != 'initial'):
            assert data['towerViewSHA256'] == digest(folder / ('torres-' + layout + '.jpg'))
        frames = data['frames']
        assert all('error' not in f and re.fullmatch('[0-9a-f]{64}', f['sha256']) for f in frames)
        visited = [f for f in frames if f['action'] in ('begin', 'next')]
        assert [f['seen'] for f in visited] == stops and visited[-1]['badge']
        assert all(f['announcements'] for f in visited)
        details = [f['path'] for f in frames if f['action'].startswith('detail ')]
        assert len(set(details)) == 5 and details == [f['path'] for f in visited]
        assert sum(f['action'] == 'back' and f['path'] == '/' + city for f in frames) == 5
    print(folder.relative_to(here), src['candidate'], src['integratedTree'], '3 badges')
    return src


def check_build_and_draft(city, src, data_dir):
    folder = data_dir / city
    build = read(data_dir / 'production.json')[city]
    assert build['source'] == src and build['buildExit'] == build['siteTypecheckExit'] == 0
    assert len(set(build['scope'])) == 12 and build['scope'][0] == 'mx/' + city
    log = (folder / 'production.txt').read_text()
    assert digest(folder / 'production.txt') == build['logSHA256'] and build['pages'] == 423
    assert '12 places ready' in log and '(423/423)' in log and 'build exit 0\ntypecheck exit 0' in log
    assert build['warnings']['metricsUnavailable'] == log.count('/dev/metrics: ')
    assert build['warnings']['claimsUnavailable'] == ('Built without the places being built' in log)
    for status in ('403', '429'):
        assert log.count('GitHub answered ' + status) == build['warnings']['github' + status]
    assert build['warnings']['nodePublicAPIsRestricted'] == (data_dir.name == 'current' or city != 'tijuana')
    draft = (folder / 'draft.md').read_text()
    assert src['placeTree'] in draft and src['base'] in draft and '423 pages' in draft
    expected = ('views.jpg','phone.jpg','badge.jpg') + (('torres-desktop.jpg','torres-phone.jpg') if city == 'tijuana' else ())
    for name in expected:
        assert (folder / name).is_file() and ('/' + city + '/' + name + ')') in draft
    assert len(re.findall(r'^\d\. ', draft, flags=re.M)) == 5
    assert all(row in draft for row in (folder / 'measurements.txt').read_text().split('== Mobile with pins ==')[0].splitlines() if row.startswith(('│ 0','│ 1')))
    print(city, '423 pages, site typecheck, build warnings and draft verified')


def check_local(oc, city, src, revision):
    def git(*args):
        return subprocess.check_output(['git', '--no-lazy-fetch', '-C', oc, *args], text=True).strip()

    base, head, previous = src['base'], src['candidate'], src['submitted']
    tree = src['integratedTree']
    folder = 'places/mx/' + city
    assert git('rev-parse', tree + '^{tree}') == tree
    assert git('rev-parse', tree + ':' + folder) == git('rev-parse', head + ':' + folder) == src['placeTree']
    assert git('rev-parse', base + ':places/gb/london') == git('rev-parse', tree + ':places/gb/london')
    assert all(git('rev-parse', tree + ':' + f) == h for f, h in revision['scripts'].items())
    git('merge-base', '--is-ancestor', previous, head)
    for left, right in ((base, tree), (previous, head)):
        paths = git('diff', '--no-renames', '--name-only', left, right).splitlines()
        assert paths and all(p.startswith(folder + '/') for p in paths)
        if left == base:
            assert len(paths) == src['changedFiles']
            assert all(mode in ('100644', '100755') for mode in
                       (line.split()[0] for line in git('ls-tree', '-r', tree, folder).splitlines()))
    print(city, 'verified tree, ancestry, scope, scripts and London')


def verify_refs(repo, refs):
    lines = subprocess.check_output(['git', 'ls-remote', repo, *refs], text=True).splitlines()
    current = {ref: sha for sha, ref in (line.split() for line in lines)}
    for ref, sha in refs.items():
        if current.get(ref) != sha:
            raise SystemExit(f'Review first. {repo} {ref} expected {sha}, observed {current.get(ref)}')
    print(repo, len(refs), 'refs verified')


def main():
    if not __debug__:
        raise SystemExit('Run without Python optimization')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--checkout', type=Path, help='local runner checkout containing the reviewed trees')
    parser.add_argument('--remote', action='store_true', help='require current main, fork and PR heads to match')
    parser.add_argument('--city', choices=cities, help='check just one current run')
    parser.add_argument('--current', action='store_true', help='verify the current/ follow-up')
    args = parser.parse_args()
    check_files()
    data_dir = here / 'current' if args.current else here
    release = read(data_dir / 'release.json')
    up = {'refs/heads/main': release['reviewedBase']}
    fork = {}
    if not args.city and not args.current:
        check_runs(here / 'initial' / 'tijuana', 'tijuana', read(here / 'preflight.json'))
    for city in ((args.city,) if args.city else cities):
        prior = check_runs(here / city, city, read(here / 'release.json'))
        check_build_and_draft(city, prior, here)
        src = prior
        if args.current:
            src = read(data_dir / 'trees.json')[city]
            scope = read(data_dir / 'eligibility.json')[city]
            assert src['hardwareTree'] == prior['integratedTree'] and src['hardwareBase'] == prior['base']
            assert src['base'] == release['reviewedBase']
            assert all(src[k] == prior[k] for k in ('candidate','placeTree','pr','submitted','branch','changedFiles'))
            assert scope['onlyPlaces'] and scope['kind'] == 'place' and not scope['authorCanClear']
            assert scope['eligibleCityReviewers'] > 0 and not (scope['code'] or scope['pathReasons'] or scope['dataReasons'])
            assert scope['total'] == src['changedFiles'] == len(src['paths'])
            assert all(p.startswith('places/mx/' + city + '/') for p in src['paths'])
            details = (data_dir / 'tests.txt').read_text()
            assert '# pass 148' in details and '# fail 0' in details and 'Ran 6 tests' in details
            assert city + ' ' + src['integratedTree'] in details and details.count('Everything passes.') == 3
            if city == 'tijuana':
                newer = check_runs(data_dir / city, city, release)
                assert newer['integratedTree'] == src['integratedTree']
            if args.checkout:
                def delta(left, right):
                    return subprocess.check_output(['git','--no-lazy-fetch','-C',args.checkout,'diff-tree',
                        '--raw','--no-commit-id','-r','--no-renames',left,right])
                assert delta(src['hardwareBase'],src['hardwareTree']) == delta(src['base'],src['integratedTree'])
                assert delta(src['hardwareBase'],src['base']) == delta(src['hardwareTree'],src['integratedTree'])
            print(city, src['integratedTree'], 'same city diff on updated base, eligible for review')
        if args.checkout:
            check_local(args.checkout, city, src, release)
        up['refs/pull/' + src['pr'].split('/')[-1] + '/head'] = src['submitted']
        fork['refs/heads/chekos/' + city] = src['submitted']
        fork['refs/heads/' + src['branch']] = src['candidate']
    if args.remote:
        verify_refs(base_url, up)
        verify_refs(fork_url, fork)


if __name__ == '__main__':
    main()
