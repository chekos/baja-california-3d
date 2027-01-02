"""Run unmodified upstream tests on a bounded subset of publicly licensed fixtures."""
import argparse
import hashlib
import json
import os
import re
import subprocess

from verify_patches import git, version, OC, ROOT, REVIEW, patches

TARGET = ROOT / 'work' / ('oc-checks-' + REVIEW[:12])
LOG = ROOT / 'work' / 'oc-suite'
GRID = ROOT / 'work' / ('oc-fixtures-' + REVIEW[:12])
CASES = """
ae/dubai ar/cordoba au/sydney br/sao-paulo fi/turku fr/paris fr/rouen gb/london
it/rome jp/osaka jp/yokohama kr/seoul mx/mexico-city nl/amsterdam pl/warsaw th/ayutthaya
us/boston us/camden us/chicago us/hanover us/oakland us/las-vegas us/mesa us/new-york
us/philadelphia us/san-francisco us/scottsdale us/seattle us/washington us/yosemite
""".split()
EXTRA = """
ae/dubai/buildings/w1047288986.json ar/cordoba/buildings/*.json ar/cordoba/facts.json
au/sydney/buildings/*.json fi/turku/*.json fi/turku/LESSONS.md
fr/paris/street.json kr/seoul/facts.json us/philadelphia/trees.bin
fr/paris/road-facts.json fr/rouen/road-facts.json gb/london/road-facts.json
gb/london/near/elizabeth-tower*.bin gb/london/near/county-hall-small.bin
gb/london/near/tower-bridge.bin it/rome/interiors/r3374342.json it/rome/interiors/r3374342.glb
jp/osaka/lights.json jp/yokohama/models/yokohama-marine-tower.json kr/seoul/lights.json
mx/mexico-city/buildings/w862852010.json nl/amsterdam/road-facts.json nl/amsterdam/street.json
pl/warsaw/near/*saxon-garden*.bin pl/warsaw/near/lazienki-chopin*.bin pl/warsaw/rails.json
pl/warsaw/buildings/w1325609735.json pl/warsaw/buildings/w628930715.json
th/ayutthaya/buildings/w242169849.json us/boston/border.json
us/chicago/street.json us/las-vegas/lights.json us/new-york/road-facts.json
us/mesa/near/mesa-arizona-temple-north-gardens*.bin us/mesa/near/mesa-arizona-temple-grounds*.bin
us/philadelphia/buildings/*.json us/philadelphia/facts.json us/philadelphia/sites.json
us/san-francisco/street.json us/seattle/buildings/w12903132.json us/seattle/buildings/w37056442.json
us/washington/trees.bin
""".split()


def patterns(wide):
    base = [
        '/*', '!/*/', '/packages/opencities/', '/site/', '!/site/public/', '/site/public/drive/',
        '/live/', '/.agents/skills/submit-pr/', '/examples/links.json', '/examples/shared-decks.json',
        '/examples/*/*/place.json', '/examples/*/*/*/place.json', '/examples/bay/*.mjs',
        '/examples/bay/*.json', '/examples/bay/bridge/scene.json', '/examples/three/', '/examples/react/',
    ]
    if wide:
        base.extend(['/places/*/*/place.json', '/places/*/*/style.json', '/places/*/*/signs.json',
                     '/.github/workflows/', '/.github/*.md', '/docs/', '/.agents/skills/',
                     '/places/us/oakland/border.json', '/places/us/redwood-city/border.json',
                     '/places/id/bandung/border.json'])
    for area in CASES:
        base.extend(f'/places/{area}/{name}.json' for name in ('place', 'scene', 'style', 'signs'))
    return base + ['/places/' + file for file in EXTRA]


def prepare(target):
    files = patches()
    if not target.exists():
        git(OC, 'worktree', 'add', '--detach', '--no-checkout', str(target), REVIEW)
        git(target, 'sparse-checkout', 'set', '--no-cone', *patterns(target == TARGET),
            *['/places/mx/' + name + '/' for name in files])
        git(target, 'read-tree', '-mu', 'HEAD')
    assert version(target, 'HEAD') == REVIEW
    assert version(target, 'HEAD:package-lock.json') == version(OC, 'HEAD:package-lock.json')
    for group in ('.', 'packages/opencities', 'site', 'live'):
        src, dest = OC / group / 'node_modules', target / group / 'node_modules'
        if src.exists() and not dest.exists():
            dest.symlink_to(src, target_is_directory=True)
    if not git(target, 'diff', '--cached', '--name-only'):
        exports = [str(ROOT / 'work/exports/opencities' / (k + '.patch')) for k in files]
        git(target, 'apply', '--index', '--check', *exports)
        git(target, 'apply', '--index', *exports)
    assert not git(target, 'diff', '--name-only')
    changed = sorted(git(target, 'diff', '--cached', '--name-only').decode().splitlines())
    assert changed == sorted(path for file in files.values() for path in file['files'])
    for key, file in files.items():
        content = git(target, 'diff', '--cached', '--binary', '--full-index', '--no-color',
                      '--', 'places/mx/' + key)
        assert hashlib.sha256(content).hexdigest() == file['sha256']
    return {key: file['sha256'] for key, file in files.items()}

def run(name, *cmd, cwd=TARGET):
    env = {**os.environ, 'NEXT_TELEMETRY_DISABLED': '1', 'npm_config_offline': 'true',
           'NO_COLOR': '1', 'GIT_ALLOW_PROTOCOL': 'file:https'}
    file = LOG / (name + '.log')
    with file.open('w') as out:
        result = subprocess.run(cmd, cwd=cwd, env=env, text=True, stdout=out,
                                stderr=subprocess.STDOUT, timeout=900)
    log = file.read_text()
    counts = {key: int(n) for key, n in re.findall(
        r'^[#ℹ] (tests|pass|fail|skipped|cancelled|todo) (\d+)', log, re.M)}
    print(name, result.returncode, counts, flush=True)
    failures = re.findall(r'^test at (tests/[a-z0-9.-]+:\d+:\d+)$', log, re.M)
    return dict(code=result.returncode, counts=counts, failures=failures)


def checked_paths():
    # These two checks only ask whether image files exist. No image content is
    # requested or substituted. This inventory is separate from test results.
    loc = TARGET / 'site/src/lib/language.ts'
    locales = json.loads(subprocess.check_output([
        'node', '--input-type=module', '-e',
        f"import {{LANGUAGES}} from {json.dumps(loc.as_uri())};"
        "console.log(JSON.stringify(Object.keys(LANGUAGES)))"], cwd=TARGET))
    wanted = ['site/public/share/' + key + '.jpg' for key in locales if key != 'en']
    wanted.extend(['site/public/brand/logo.png', 'site/public/brand/mail-banner.jpg'])
    rows = git(TARGET, 'ls-tree', '-r', REVIEW, *wanted).decode().splitlines()
    files = {}
    for row in rows:
        header, path = row.split('\t')
        mode, kind, digest = header.split()
        assert mode == '100644' and kind == 'blob'
        files[path] = digest
    assert set(files) == set(wanted)
    return files


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--record', action='store_true', help='write actual results, including failures')
    args = cli.parse_args()
    LOG.mkdir(exist_ok=True)
    candidates = prepare(TARGET)
    assert prepare(GRID) == candidates
    locations = sorted(k.parent.relative_to(TARGET / 'places').as_posix()
                       for k in (TARGET / 'places').glob('*/*/place.json'))
    scenes = sorted(CASES + ['mx/' + k for k in candidates])
    for directory in [TARGET, GRID]:
        actual = sorted(k.parent.relative_to(directory / 'places').as_posix()
                        for k in (directory / 'places').glob('*/*/scene.json'))
        assert actual == scenes
    assert len(list((GRID / 'places').glob('*/*/place.json'))) == len(scenes)
    print('Catalog', len(locations), 'complete scenes', len(scenes), flush=True)
    tests = {w: run(w, 'npm', 'test', '-w', w) for w in ['opencities', 'opencities-live', 'site']}
    tests['typecheck'] = run('typecheck', 'npm', 'run', 'typecheck', '-w', 'site')
    tests['localGrid'] = run('grid', 'node', '--test', 'tests/grid.test.mjs',
                             cwd=GRID / 'packages/opencities')
    status = dict(revision=REVIEW, catalogEntries=len(locations), scenes=scenes, patches=candidates,
                  checks=tests, imagePathsInGitOnly=checked_paths(),
                  coverage='Sparse checkouts. Only localGrid uses the smaller catalog.',
                  scope='Unmodified test suites. Excludes other scenes, brand images and hosted media.')
    if args.record:
        path = ROOT / 'review/collection/fixtures.json'
        path.write_text(json.dumps(status, indent=2) + '\n', encoding='utf-8')
    if any(row['code'] for row in tests.values()):
        raise SystemExit('Incomplete upstream suite. Inspect work/oc-suite/.')


if __name__ == '__main__':
    main()
