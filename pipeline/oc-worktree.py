"""Create a detached local OpenCities preview from a verified patch, isolated from its source tree."""
import argparse
import os
import re
import shutil
import json
import subprocess as sp
from pathlib import Path

from setup import ROOT, PINS, sha


def prepare(area):
    if not re.fullmatch('[a-z0-9-]+', area):
        raise ValueError(area)
    patch = ROOT / 'work/exports/opencities' / (area + '.patch')
    report = json.loads((ROOT / 'review' / area / 'opencities.json').read_text())
    upstream = PINS['upstream']['oc']
    source = ROOT / 'work/oc'
    target = ROOT / 'work/oc-preview' / (area + '-' + report['sha256'][:12])
    code = 'mx/' + area
    place = 'places/' + code
    if sha(patch) != report['sha256'] or report['pin'] != upstream['revision'] or report['path'] != place:
        raise ValueError('Unexpected patch or builder revision')
    if not all(name.startswith(place + '/') for name in report['files']):
        raise ValueError('Patch receipt must contain exactly one city')

    def git(*args, folder=target):
        return sp.check_output(['git', *args], cwd=folder, text=True).strip()

    if not target.exists():
        target.parent.mkdir(exist_ok=True, parents=True)
        git('worktree', 'add', '--detach', '--no-checkout', str(target), report['pin'], folder=source)
        git('sparse-checkout', 'set', '--no-cone', '/*', '!/*/', *upstream['paths'],
            '/examples/links.json', '/examples/shared-decks.json', '/examples/*/*/place.json',
            '/examples/*/*/*/place.json', '/site/assets/', '/site/public/drive/', '/site/public/brand/logo.png',
            '/site/public/brand/logo-large.webp', '/' + place + '/')
        git('read-tree', '-mu', 'HEAD')
        git('apply', '--check', '--index', str(patch))
        git('apply', '--index', str(patch))
        if sorted(git('diff', '--cached', '--name-only').splitlines()) != sorted(report['files']):
            raise ValueError('Review worktree contains unexpected additions')
        git('-c', 'user.name=Atlas preview', '-c', 'user.email=preview@localhost.invalid', 'commit',
            '--quiet', '-m', 'Local trial ' + code, '--', place)
    if git('rev-parse', 'HEAD^') != report['pin'] or git('diff', '--name-only'):
        raise ValueError('Use a fresh preview worktree for a different revision')
    git('apply', '--reverse', '--check', '--cached', str(patch))
    # Turbopack enforces that workspace dependencies resolve below the root.
    for part in ['.', 'packages/opencities', 'site', 'live']:
        deps = source / part / 'node_modules'
        dest = target / part / 'node_modules'
        if deps.exists() and not dest.exists():
            shutil.copytree(deps, dest, symlinks=True, copy_function=os.link)
    env = {**os.environ, 'NEXT_TELEMETRY_DISABLED': '1', 'PREPARE_ONLY': code}
    for task in [['neighbors', '--', code], ['check', '--', place], ['prepare-data', '-w', 'site']]:
        sp.run(['npm', 'run', '-s', *task], cwd=target, env=env, check=True)
    print('node pipeline/oc-tour.mjs', area, target.relative_to(ROOT))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('area')
    prepare(cli.parse_args().area)
