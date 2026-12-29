"""Repeat the upstream software diagnostic sequentially, without editing the per-place receipts."""
import argparse
import hashlib
import json
import os
import statistics
import subprocess
import sys

from setup import ROOT, PINS, sha


def prepare(key):
    receipt = ROOT / 'review' / key / 'opencities.json'
    note = json.loads(receipt.read_text())
    folder = ROOT / 'work/oc-preview' / (key + '-' + note['sha256'][:12])
    assert note['pin'] == PINS['upstream']['oc']['revision']
    assert note['path'] == 'places/mx/' + key
    for path in [ROOT / 'work/exports/opencities' / (key + '.patch'), receipt]:
        if not path.exists():
            raise ValueError('Run the city export and oc-worktree.py first')
    assert sha(ROOT / 'work/exports/opencities' / (key + '.patch')) == note['sha256']
    diff = subprocess.check_output(['git', 'diff', '--binary', '--full-index', '--no-color', 'HEAD^', 'HEAD',
                                    '--', 'places/mx'], cwd=folder)
    assert hashlib.sha256(diff).hexdigest() == note['sha256']
    subprocess.run(['git', 'diff', '--quiet', 'HEAD', '--', note['path'], 'site/scripts/speed.mjs'], cwd=folder, check=True)
    return folder / '.cache/atlas-sizes.json', dict(patchSha256=note['sha256'], trials=[])


def verify(args):
    areas = [a['id'] for a in json.loads((ROOT / 'dist/catalog.json').read_text()) if a['kind'] == 'city']
    data = {k: prepare(k) for k in areas}
    limits = json.loads((ROOT / 'review' / areas[0] / 'speed.json').read_text())['limits']
    machine = None
    for trial in range(3):
        for key, (path, result) in data.items():
            print('Trial', trial + 1, key, flush=True)
            env = {**os.environ, 'CHANNEL': 'chromium'}
            run = subprocess.run([sys.executable, 'pipeline/oc-speed.py', key], cwd=ROOT, env=env,
                                 text=True, check=True, stdout=subprocess.PIPE)
            line, = (s.split('Measured on ',1)[1] for s in run.stdout.splitlines() if s.startswith('Measured on '))
            if machine is None:
                machine = line
            assert machine == line
            item, = json.loads(path.read_text())
            assert item.pop('place') == 'mx/' + key
            print(item, flush=True)
            result['trials'].append(item)
    for path, result in data.values():
        result['medians'] = {key: statistics.median(row[key] for row in result['trials']) for key in limits}
        result['exceedances'] = {key: sum(row[key] > limit for row in result['trials']) for key, limit in limits.items()}
    receipt = {
        'pin': PINS['upstream']['oc']['revision'], 'machine': machine,
        'test': 'OpenCities SIZES · default phone · 390 × 844 · DPR 2 · 4× CPU slowdown · loopback',
        'order': areas * 3, 'limits': limits, 'cities': {k: result for k, (_, result) in data.items()}
    }
    folder = ROOT / ('review/collection' if args.record else 'work/collection')
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / 'native-trials.json'
    path.write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + '\n')
    print(path, sha(path))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--record', action='store_true')
    verify(cli.parse_args())
