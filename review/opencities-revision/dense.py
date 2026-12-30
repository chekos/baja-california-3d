"""Materialize only the three original scene blobs from the archived public patches.

Run in the workspace. Optional --archives DIRECTORY uses previously downloaded
<slug>.patch.gz files. Without it, read public pinned Git blobs through git show.
"""
from pathlib import Path
from hashlib import sha256
import argparse
import gzip
import json
import subprocess as sp
import tempfile

HERE=Path(__file__).resolve().parent
PROOF=HERE.parents[1]
def sha(data):
    return sha256(data).hexdigest()

def dense(city,archives=None):
    folder=PROOF/'contributions/opencities/candidates'/city
    receipt=json.loads((folder/'candidate.json').read_bytes())
    assert receipt['place']=='mx/'+city
    if archives:
        data=(archives/(city+'.patch.gz')).read_bytes()
    else:
        blob=receipt['archiveCommit']+':'+receipt['archive']
        data=sp.check_output(['git','show',blob],cwd=PROOF)
    assert sha(data)==receipt['archiveSha256']
    patch=gzip.decompress(data)
    assert sha(patch)==receipt['archiveDiffSha256']
    overlay=(folder/'credits.diff').read_bytes()
    assert sha(overlay)==receipt['creditDiffSha256']
    path='places/mx/'+city+'/scene.json'
    with tempfile.TemporaryDirectory() as temp:
        sp.run(['git','init','-q'],cwd=temp,check=True)
        for change in (patch,overlay):
            sp.run(['git','apply','--whitespace=nowarn','--include='+path,'-'],input=change,cwd=temp,check=True)
        scene=(Path(temp)/path).read_bytes()
    assert receipt['files'][path]==dict(bytes=len(scene),sha256=sha(scene))
    target=Path('baseline')/(city+'-dense.json')
    target.parent.mkdir(exist_ok=True)
    if target.exists():
        assert target.read_bytes()==scene and not target.is_symlink()
    else:
        with target.open('xb') as f:f.write(scene)
    print(city,len(scene),sha(scene))

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    ap=argparse.ArgumentParser()
    ap.add_argument('--archives',type=Path)
    opts=ap.parse_args()
    for city in ('tijuana','mexicali','playas-de-rosarito'):dense(city,opts.archives)
