"""Read-only signed-out checks against the public host, tied to the exact staged Worker."""
import concurrent.futures
import datetime as dt
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import urllib.request
import urllib.error

ROOT=Path(__file__).resolve().parents[1]
HOST='https://atlas.bns.studio/'
REVIEW=ROOT/'social/review'
STAGE=ROOT/'work/public-social'
metadata=json.loads((REVIEW/'cards.json').read_text())
digest=lambda b:sha256(b).hexdigest()
assert digest((STAGE/'worker.mjs').read_bytes())==metadata['workerSha256']
assert digest((REVIEW/'web.sha256').read_bytes())==metadata['webSha256']
assets={name:h for h,name in (s.split('  ') for s in (REVIEW/'web.sha256').read_text().splitlines())}
assert len(assets)==metadata['assets']
assert len({item['image'] for item in metadata['cards']})==len(metadata['cards'])
for item in metadata['cards']:
    assert assets[item['image']]==item['sha256']
# Generate expected HTML from the exact staged module, including metadata and body.
expected=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {htmlFor} from './work/public-social/worker.mjs'
import {read,json,sha,root} from './social/catalog.mjs'
const template=read('work/public-social/site/index.html').toString()
const cards=json('social/review/cards.json').cards
const urls=cards.flatMap(c=>[c.query,c.query+(c.query?'&':'?')+'v=6'])
console.log(JSON.stringify(Object.fromEntries(urls.map(q=>[q,sha(htmlFor(template,root+q))]))))
"""],cwd=ROOT))

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):return None


def read(path):
    request=urllib.request.Request(HOST+path,headers={'User-Agent':'Twitterbot/1.0','Accept-Encoding':'identity'})
    try:
        with urllib.request.build_opener(NoRedirect).open(request,timeout=30) as r:
            assert r.status==200,(path,r.status)
            return r.headers,r.read()
    except urllib.error.HTTPError as e:
        if path=='index.html' and e.code in (301,302,307,308) and e.headers['Location'] in ('/',HOST):
            return e.headers,None
        raise


def route(q):
    head,b=read(q)
    assert head.get_content_type()=='text/html' and head['Cache-Control']=='no-store',q
    assert digest(b)==expected[q],(q,digest(b))


def asset(path):
    head,b=read(path)
    if path=='index.html':
        if b is None:return 'redirect to canonical root'
        assert digest(b)==expected['']
        return 'root HTML via Worker'
    if path=='robots.txt' and digest(b)!=assets[path]:
        assert (STAGE/'site/robots.txt').read_bytes().strip() in b
        return 'managed directives and original rules'
    if path.endswith(('.jpg','.png')):
        assert head.get_content_type()==('image/jpeg' if path.endswith('.jpg') else 'image/png'),path
    assert digest(b)==assets[path],(path,digest(b))
    return 'exact'


if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(route,expected))
        print(len(expected),'exact signed-out HTML responses',flush=True)
        results=dict(zip(assets,pool.map(asset,assets)))
    report={'utc':dt.datetime.now(dt.timezone.utc).isoformat(),'webSha256':metadata['webSha256'],
            'plainAndVersionedHTML':len(expected),'exactImages':len(metadata['cards']),
            'exactStatic':sum(v=='exact' for v in results.values()),
            'specialResponses':{k:v for k,v in results.items() if v!='exact'}}
    print(json.dumps(report))
    out=ROOT/'work/revu'
    out.mkdir(parents=True,exist_ok=True)
    (out/'edge.json').write_text(json.dumps(report,indent=2)+'\n')
