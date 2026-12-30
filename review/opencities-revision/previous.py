"""Read only the six public site pictures of each earlier PR. Check Git blob IDs before opening."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha1
import json
from pathlib import Path
import re
from subprocess import check_output,run

HERE=Path(__file__).resolve().parent
read=lambda path:json.loads(path.read_bytes())
ROOT='https://raw.githubusercontent.com/chekos/baja-california-3d/'
def fetch_image(task):
    item,path=task
    if not path.exists():
        raw=check_output(['curl','-q','-fsS','--max-time','35','--retry','1',item['url']])
    else:
        raw=path.read_bytes()
    if len(raw)!=item['bytes']:raise ValueError('Size mismatch')
    key=sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    if key!=item['gitBlob']:raise ValueError('Wrong Git object')
    if not path.exists():path.write_bytes(raw)
    return path
def main():
    intake=read(HERE/'intake.json')['prs']
    source=read(HERE/'evidence'/'before.json')
    for slug,r in source.items():
        assert slug in ('tijuana','mexicali','playas-de-rosarito')
        assert r['submittedHead']==intake[slug]['head']
        assert r['placeTree']==intake[slug]['placeTree']
        assert check_output(['git','-C',slug,'rev-parse',r['submittedHead']+':places/mx/'+slug],text=True).strip()==r['placeTree']
        folder=Path('logs','previous',slug)
        folder.mkdir(exist_ok=True,parents=True)
        assert len(r['pictures'])==6
        tasks=[]
        for i,item in enumerate(r['pictures']):
            assert re.fullmatch(re.escape(ROOT)+r'[a-f0-9]{40}/review/upstream/hardware-gate-20261230/[a-z0-9-]+/pictures/'+str(i)+r'\.jpg',item['url'])
            tasks.append((item,folder/(str(i)+'.jpg')))
        with ThreadPoolExecutor(3) as pool:
            files=list(pool.map(fetch_image,tasks))
        js='import {sheet} from "./site/scripts/pull-request.mjs";await sheet(process.argv.slice(1,-1),process.argv.at(-1))'
        run(['node','--input-type=module','-e',js,*[str(f.resolve()) for f in files],str((folder/'views.jpg').resolve())],check=True,cwd='official')
        print(slug,len(files),sum(p.stat().st_size for p in files),r['placeTree'],flush=True)
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    main()
