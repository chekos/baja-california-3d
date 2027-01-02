"""Prepare only the browser files from a clean, local atlas build. Never deploys."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import re
from shutil import copyfile


BASE = {
    'index.html', 'catalog.json', 'atlas.js', 'atlas.css', 'fraunces.woff2', 'manrope.woff2', 'plex.woff2',
    'NOTICES.md', 'THIRD_PARTY.txt', 'norte/norte.svg', 'norte/norte.bin', 'norte/manifest.json',
}
IDS = ['tijuana', 'mexicali', 'ensenada', 'playas-de-rosarito', 'valle-de-guadalupe']
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')


def check(condition, label):
    if not condition:
        raise ValueError(label)


def browser_paths(source):
    catalog = json.loads((source / 'catalog.json').read_text())
    check([area['id'] for area in catalog] == IDS, 'Unexpected catalog order')
    expected = BASE.copy()
    for parent in catalog:
        for area in [parent, *parent.get('districts', [])]:
            key = area['id']
            check(SLUG.fullmatch(key), 'Unexpected chapter')
            prefix = 'data/' + key + '/'
            expected.update((prefix + 'map.bin', prefix + 'receipt.json'))
            if area.get('context'):
                path = area['context']['path']
                check(path == 'review/' + key + '/region.svg', 'Unexpected regional image')
                expected.add(path)
            for stop in area['stops']:
                for site in [stop, stop.get('past')]:
                    if not site or not site.get('model'):
                        continue
                    check(SLUG.fullmatch(site['id']), 'Unexpected stop')
                    for lod in (0, 1):
                        expected.add(prefix + site['id'] + '/lod' + str(lod) + '.glb.bin')
    for relative in sorted(expected):
        p = source / relative
        check(p.is_file() and p.resolve() == p, 'Missing or linked file ' + relative)
        check(0 < p.stat().st_size < 10000000, 'Unexpected size ' + relative)
        if p.suffix in ('.js','.json','.html','.css','.svg','.txt','.md'):
            text = p.read_text()
            check(not re.search(r'BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{32,}|github_pat_[A-Za-z0-9_]{35,}|(?:sk|rk)_live_[A-Za-z0-9]{16,}|/(?:workspace|home|Users)/[a-zA-Z0-9._-]+/', text),
                  'Possible private material in ' + relative)
        if p.suffix=='.svg':
            check(not re.search(r'<script|onload=|href=["\']https?://', text, re.I), 'Active SVG ' + relative)
    for notice in ['OpenStreetMap', 'ODbL', 'INEGI', 'Microsoft', 'Copernicus', 'Open Buildings']:
        check(notice in (source/'NOTICES.md').read_text(), 'Missing credit ' + notice)
    return sorted(expected)


def manifest(source):
    paths = browser_paths(source)
    records = [sha256((source / k).read_bytes()).hexdigest() + '  ' + k + '\n' for k in paths]
    return ''.join(records).encode(), paths


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--compare', type=Path, help='Previously reviewed web.sha256')
    args = parser.parse_args()
    src, dest = args.source.resolve(), args.output.resolve()
    check(not dest.exists() and src not in dest.parents, 'Choose a new directory outside the input tree')
    raw, paths = manifest(src)
    if args.compare:
        check(args.compare.read_bytes()==raw, 'This build differs from the reviewed web manifest')
    dest.mkdir(parents=True)
    for k in paths:
        (dest / k).parent.mkdir(exist_ok=True, parents=True)
        copyfile(src / k, dest / k)
    check(manifest(dest)[0]==raw, 'Copy did not match')
    check(sorted(str(p.relative_to(dest)) for p in dest.rglob('*') if p.is_file())==paths, 'Unexpected output')
    print(len(paths), 'files', sum((dest / k).stat().st_size for k in paths), 'bytes')
    print('web.sha256 digest', sha256(raw).hexdigest())


if __name__=='__main__':
    main()
