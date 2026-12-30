"""Recreate five registry files from their reviewed Git drafts and check each in isolation."""
from argparse import ArgumentParser
from datetime import datetime, timezone
from hashlib import sha256
import json
import os
from pathlib import Path
import shutil
import subprocess as sp
import sys
from tempfile import TemporaryDirectory

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'portfolio/mexico-3d'
VERSION = json.loads((DATA / 'review.json').read_bytes())
RELEASE = VERSION['atlasSource']
SLUGS = ('tijuana','mexicali','ensenada','playas-de-rosarito','valle-de-guadalupe')
SOURCE = 'https://github.com/chekos/baja-california-3d.git'
REGISTRY = 'https://github.com/CoyStan/mexico-3d.git'
ORIGIN = 'https://atlas.bns.studio'
REPORT = ROOT / 'work/delivery/registry'


def run(directory, *args):
    cmd = [str(item) for item in args]
    result = sp.run(cmd, cwd=directory, text=True, stdout=sp.PIPE, stderr=sp.STDOUT)
    if result.returncode:
        raise RuntimeError(' '.join(cmd) + '\n' + result.stdout[-2400:])
    return result.stdout


def get_drafts(path):
    pin = VERSION['draftSource']
    path.mkdir()
    run(path,'git','init','-q')
    run(path,'git','remote','add','origin',SOURCE)
    run(path,'git','config','remote.origin.promisor','true')
    run(path,'git','config','remote.origin.partialclonefilter','blob:none')
    run(path,'git','fetch','--quiet','--no-tags','--filter=blob:none','--depth=1','origin',pin)
    run(path,'git','sparse-checkout','set','--no-cone','/review/upstream/mexico-3d/*.draft.json')
    run(path,'git','checkout','--quiet','--detach',pin)
    assert run(path,'git','rev-parse','HEAD').strip() == pin
    return path / 'review/upstream/mexico-3d'


def generate(drafts, slug, origin):
    if origin != ORIGIN or slug not in SLUGS:
        raise ValueError('Review the origin and chapter before preparing a new submission.')
    key = 'baja-' + slug
    obj = json.loads((drafts / (key + '.draft.json')).read_bytes())
    assert obj['id'] == key and obj['live_url'] is None
    assert obj['repo_url'] == SOURCE.removesuffix('.git') + '/tree/' + RELEASE
    assert obj['kind'] == 'atlas' and len(obj['stats']) <= 3
    obj['live_url'] = origin + '/?lugar=' + slug
    return (json.dumps(obj,ensure_ascii=False,indent=2) + '\n').encode()


def main():
    if not __debug__:
        raise ValueError('Assertions must remain enabled.')
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--origin',required=True,choices=[ORIGIN])
    parser.add_argument('--export',type=Path,help='Write fresh copies to a new directory.')
    args = parser.parse_args()
    if args.export:
        (args.export / 'cities').mkdir(parents=True,exist_ok=False)
    REPORT.mkdir(exist_ok=True,parents=True)
    # Every test starts from the same upstream commit and contains exactly one proposed JSON.
    rec = {'checked':datetime.now(timezone.utc).isoformat(),'target':VERSION['head'],
           'origin':args.origin,'entries':{},'passed':False}
    try:
        with TemporaryDirectory(prefix='atlas-registry-') as folder:
            tmp = Path(folder)
            drafts = get_drafts(tmp / 'drafts')
            base = tmp / 'mx'
            run(tmp,'git','clone','--quiet','--depth=1','--single-branch','--branch','main',REGISTRY,base)
            assert run(base,'git','rev-parse','HEAD').strip()==VERSION['head'], 'Check upstream changes first.'
            validator = Draft202012Validator(json.loads((base / 'spec/city.schema.json').read_text()))
            assert (base / VERSION['regionalPrecedent']).is_file()
            assert len(list((base / 'cities').glob('[a-z]*.json'))) == VERSION['registryCount']
            run(base,sys.executable,'starter/city_starter.py','--name','acapulco','--bbox','-99.96,16.78,-99.80,16.92','--dry-run')
            rec['starterDryRun']=True
            rec['node'] = run(base,'node','--version').strip()
            rec['npm'] = run(base,'npm','--version').strip()
            # npm's lockfile is identical in the five worktrees.
            run(base,'npm','--prefix','web','ci','--ignore-scripts','--no-fund','--no-audit')
            for slug in SLUGS:
                target = tmp / slug
                run(base,'git','worktree','add','--quiet','--detach',target,VERSION['head'])
                rel = 'cities/baja-' + slug + '.json'
                card = generate(drafts,slug,args.origin)
                assert card == (DATA / rel).read_bytes() and not (target / rel).exists()
                if args.export:
                    (args.export / rel).write_bytes(card)
                obj = json.loads(card)
                validator.validate(obj)
                (target / rel).write_bytes(card)
                assert run(target,'git','status','--porcelain','--untracked-files=all').strip()=='?? '+rel
                official = run(target,sys.executable,'scripts/validate_registry.py')
                assert VERSION['registryCount']+1 == len(list((target/'cities').glob('[a-z]*.json')))
                assert (target/'web/public/mexico.webp').stat().st_size > 0
                modules = target / 'web/node_modules'
                modules.symlink_to(base / 'web/node_modules',target_is_directory=True)
                try:
                    built = run(target,'npm','--prefix','web','run','build')
                finally:
                    modules.unlink()
                assert 'built in' in built
                dist = target / 'web/dist'
                assert (dist / 'index.html').is_file()
                scripts = list((dist / 'assets').glob('*.js'))
                assert any(obj['live_url'].encode() in s.read_bytes() and obj['id'].encode() in s.read_bytes()
                           for s in scripts)
                assert run(target,'git','status','--porcelain','--untracked-files=all').strip()=='?? '+rel
                rec['entries'][slug] = dict(path=rel,live_url=obj['live_url'],bytes=len(card),
                    sha256=sha256(card).hexdigest(),gitBlob=run(target,'git','hash-object',rel).strip(),
                    validator=official.strip().splitlines()[-1],portal=built.strip().splitlines()[-1],
                    urlInBundle=True,changes=[rel],coverAdded=False)
                print(slug, json.dumps(rec['entries'][slug],ensure_ascii=False),flush=True)
                (REPORT / (slug + '.log')).write_text((official + '\n' + built).replace(str(tmp),'.'))
            rec['passed'] = len(rec['entries']) == 5
    finally:
        (REPORT / 'registry.json').write_text(json.dumps(rec,ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    main()
