"""Verify the independent city branches together against a second, detached OpenCities tree."""
import argparse
import gzip
import hashlib
import json
import subprocess
from pathlib import Path

from setup import PINS, ROOT, sha

REVIEW = 'd01d83dd73e8633dc8fde42636179773376f1bde'
OC = ROOT / 'work/oc'
MARKS = ROOT / 'review/collection/checkpoints.json'


def git(cwd,*args):
    return subprocess.check_output(['git',*args],cwd=cwd)


def version(cwd,key):
    return git(cwd,'rev-parse',key).decode().strip()


def patches():
    results = {}
    assert version(OC,'HEAD') == PINS['upstream']['oc']['revision']
    for entry in json.loads(MARKS.read_text())['checkpoints']:
        key = entry['id']
        if 'patchCommit' not in entry:
            continue
        source = entry['patchCommit']
        prefix = 'contributions/opencities/' + key + '.patch.gz'
        assert version(ROOT,source+'^') == entry['commit']
        archived = git(ROOT,'show',source+':'+prefix)
        meta = json.loads(git(ROOT,'show',source+':'+prefix+'.json'))
        assert meta['source'] == entry['commit']
        report = json.loads((ROOT/'review'/key/'opencities.json').read_text())
        assert report['pin'] == meta['base'] == version(OC,'HEAD')
        assert hashlib.sha256(archived).hexdigest() == meta['gzipSha256']
        raw = gzip.decompress(archived)
        assert hashlib.sha256(raw).hexdigest() == meta['patchSha256'] == report['sha256']
        assert all(path.startswith('places/mx/' + key + '/') for path in report['files'])
        rebuilt = ROOT / 'work/exports/opencities' / (key+'.patch')
        if not rebuilt.exists() or rebuilt.read_bytes() != raw:
            raise ValueError('Rebuild and check ' + key + ' before comparing the archive')
        git(OC,'apply','--check','--cached',str(rebuilt))
        results[key] = dict(source=source,sha256=report['sha256'],gzipSha256=meta['gzipSha256'],
                            bytes=len(raw),files=report['files'],baseApply=True,regenerated=True)
    return results


def current(records, replacements=None):
    replacements = replacements or {}
    suffix = ''.join('-' + records[k]['sha256'][:12] for k in sorted(replacements))
    target = ROOT / 'work' / ('oc-compat-' + REVIEW[:12] + suffix)
    if not target.exists():
        git(OC,'worktree','add','--detach','--no-checkout',str(target),REVIEW)
        git(target,'sparse-checkout','set','--no-cone','/package.json','/package-lock.json',
            '/packages/opencities/','/site/package.json','/site/scripts/check-neighbors.mjs',
            '/live/package.json','/places/*/*/place.json',*['/places/mx/'+k+'/' for k in records])
        git(target,'read-tree','-mu','HEAD')
    assert version(target,'HEAD') == REVIEW
    if not (target/'examples/links.json').exists():
        git(target,'sparse-checkout','add','/examples/links.json','/examples/shared-decks.json',
            '/examples/*/*/place.json','/examples/*/*/*/place.json')
    assert version(target,'HEAD:package-lock.json') == version(OC,'HEAD:package-lock.json')
    for name in ['.', 'packages/opencities', 'site', 'live']:
        modules = OC / name / 'node_modules'
        local = target / name / 'node_modules'
        if modules.exists() and not local.exists():
            local.symlink_to(modules,target_is_directory=True)
    all_files = sorted(p for v in records.values() for p in v['files'])
    pending = git(target,'diff','--cached','--name-only').decode().splitlines()
    if not pending:
        if any((target/'places/mx'/k).exists() for k in records):
            raise ValueError('Place already exists in the new tree')
        files = [str(replacements.get(k, ROOT/'work/exports/opencities'/(k+'.patch'))) for k in records]
        git(target,'apply','--check','--index',*files)
        git(target,'apply','--index',*files)
    assert sorted(git(target,'diff','--cached','--name-only').decode().splitlines()) == all_files
    assert git(target,'diff','--name-only') == b''
    for key,row in records.items():
        place = 'places/mx/'+key
        diff = git(target,'diff','--cached','--binary','--full-index','--no-color','--',place)
        assert hashlib.sha256(diff).hexdigest() == row['sha256']
        for label, args in [('place',['packages/opencities/bin/opencities.mjs','check',place]),
                            ('neighbors',['site/scripts/check-neighbors.mjs','mx/'+key])]:
            run=subprocess.run(['node',*args],cwd=target,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=120)
            row[label]='passed' if run.returncode==0 else 'failed'
            print(key,label,row[label],run.stdout[-800:],flush=True)
        row['files']=len(row['files'])
    return dict(checkpointsSha256=sha(MARKS), base=PINS['upstream']['oc']['revision'], secondTree=REVIEW,
                cities=records, stagedPaths=len(all_files), scope='Local apply, regenerated patch, place and neighborhood only')


def run():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--record',action='store_true')
    cli.add_argument('--revision', nargs=2, metavar=('CITY', 'CHECKOUT'),
                     help='Also check a re-generated candidate from an isolated source checkout')
    args=cli.parse_args()
    records = patches()
    replacements = {}
    target = ROOT / ('review/collection' if args.record else 'work/collection')
    if args.revision:
        key, folder = args.revision
        if key not in records:
            raise ValueError('Expected a reviewed city')
        base = Path(folder).resolve()
        if not base.is_relative_to((ROOT / 'work').resolve()):
            raise ValueError('Expected a local review checkout under work/')
        receipt = json.loads((base / 'review' / key / 'opencities.json').read_bytes())
        file = base / 'work/exports/opencities' / (key + '.patch')
        raw = file.read_bytes()
        assert sha(file) == receipt['sha256']
        assert receipt['files'] == records[key]['files']
        assert receipt['pin'] == version(OC, 'HEAD')
        assert (base / 'work/first-hash').read_text().split()[0] == receipt['sha256']
        assert version(base,'HEAD') == version(ROOT,'atlas/' + key + '-refinements')
        archive = ROOT / 'contributions/opencities' / (key + '-refinements.patch.gz')
        meta = json.loads(Path(str(archive) + '.json').read_bytes())
        assert meta['base'] == receipt['pin']
        assert meta['source'] == version(base, 'HEAD')
        assert meta['patchSha256'] == receipt['sha256']
        assert meta['gzipSha256'] == sha(archive)
        assert meta['patchReceiptSha256'] == sha(base / 'review' / key / 'opencities.json')
        assert gzip.decompress(archive.read_bytes()) == raw
        git(OC, 'apply','--check','--cached',str(file))
        records[key] = dict(source=meta['source'], sha256=receipt['sha256'],
                            gzipSha256=meta['gzipSha256'], bytes=len(raw),
                            files=receipt['files'], baseApply=True, regenerated=True)
        replacements[key] = file
        target = ROOT / ('review' if args.record else 'work') / key / 'revised-opencities'
    result=current(records, replacements)
    target.mkdir(exist_ok=True,parents=True)
    (target/'patches.json').write_text(json.dumps(result,indent=2)+'\n')
    assert all(v['place']=='passed' and v['neighbors']=='passed' for v in result['cities'].values())


if __name__=='__main__':
    run()
