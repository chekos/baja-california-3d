"""Verify the reviewed one-place patches in empty indexes and bundle local copies."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from subprocess import check_output
from tempfile import TemporaryDirectory
import gzip
import json
import re
import tarfile

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2] / 'work/exports/opencities'
PLACES = ('teocaltiche', 'nochistlan')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def verify(key, proof):
    path = OUT / (key + '.patch')
    data = path.read_bytes()
    require(len(data) == proof['patchBytes'] and sha256(data).hexdigest() == proof['sha256'],
            key + ' does not match the reviewed patch')
    prefix = 'places/mx/' + key + '/'
    expected = {'LESSONS.md', 'SOURCES.md', 'facts.json', 'place.json',
                'road-facts.json', 'scene.json', 'trees.bin'}
    for name in proof['landmarks']:
        require(re.fullmatch('[a-z-]+', name), 'Invalid landmark id')
        expected.update(['models/' + name + '.json', 'near/' + name + '.bin',
                         'near/' + name + '-small.bin'])
    with TemporaryDirectory(prefix='oc-verify-') as tmp:
        def git(*args):
            return check_output(['git', *args], cwd=tmp)
        git('init', '-q')
        git('apply', '--cached', '--whitespace=error-all', str(path))
        git('diff', '--cached', '--check')
        files = git('ls-files', '--stage').decode().splitlines()
        require(len(files) == len(expected) == proof['files'], key + ' file count')
        for row in files:
            mode, _, stage, name = row.split(maxsplit=3)
            require(mode == '100644' and stage == '0' and name.startswith(prefix)
                    and name[len(prefix):] in expected, 'Unexpected change ' + name)
            if name.endswith(('.md', '.json')):
                text = git('show', ':' + name).decode()
                require(not re.search(r'localhost|/workspace/|/Users/|127\.0\.0\.1|BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{20,}', text),
                        'Check possible local link or credential ' + name)
                if name.endswith('.json'):
                    json.loads(text)
        print(key, len(files), 'files', 'tree', git('write-tree').decode().strip())
    return data


def bundle():
    receipt = (HERE / 'validation.json').read_bytes()
    proof = json.loads(receipt)
    require(list(proof['results']) == list(PLACES), 'Check reviewed towns')
    contents = {key + '.patch': verify(key, proof['results'][key]) for key in PLACES}
    contents.update({'README.md': (HERE / 'README.md').read_bytes(), 'validation.json': receipt})
    contents['SHA256SUMS'] = ''.join(f'{sha256(data).hexdigest()}  {name}\n'
                                    for name, data in sorted(contents.items())).encode()
    output = BytesIO()
    with gzip.GzipFile(fileobj=output, mode='wb', mtime=0) as gz:
        with tarfile.open(fileobj=gz, mode='w', format=tarfile.USTAR_FORMAT) as tar:
            for name, data in sorted(contents.items()):
                item = tarfile.TarInfo(name)
                item.size, item.mode = len(data), 0o644
                tar.addfile(item, BytesIO(data))
    archive = output.getvalue()
    with tarfile.open(fileobj=BytesIO(archive), mode='r:gz') as tar:
        require(tar.getnames() == sorted(contents), 'Unexpected archive paths')
        for member in tar.getmembers():
            require(member.isfile() and tar.extractfile(member).read() == contents[member.name],
                    'Archive round trip ' + member.name)
    dest = OUT / 'Atlas-Occidente-OpenCities-drafts-20270102.tar.gz'
    dest.write_bytes(archive)
    print(dest.name, len(archive), 'bytes', sha256(archive).hexdigest())


if __name__ == '__main__':
    bundle()
