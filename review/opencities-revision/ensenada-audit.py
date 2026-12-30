"""Inspect the submitted Ensenada data without modifying that worktree. Only response metadata is retained."""
from pathlib import Path
from hashlib import sha256
from datetime import datetime, timezone
from urllib.parse import urlparse
import html
import json
import re
import subprocess as sp
import sys
import time

HERE=Path(__file__).resolve().parent
city=Path('ensenada/places/mx/ensenada')
pin=json.loads((HERE/'intake.json').read_bytes())['prs']['ensenada']
def git(*args):
    return sp.check_output(['git',*args],cwd='ensenada').decode().strip()
assert git('rev-parse','HEAD')==pin['head']
assert git('rev-parse','HEAD:places/mx/ensenada')==pin['placeTree']
assert not git('status','--porcelain')
def read(p):
    return json.loads((city/p).read_bytes())
def manifest():
    files=git('ls-tree','--name-only','-r','HEAD','--','places/mx/ensenada').splitlines()
    assert len(files)==22 and all(not p.endswith('/signs.json') for p in files)
    scene=read('scene.json')
    assert not set(scene).intersection({'avatars','signs','people','characters'})
    facts=read('facts.json')
    assert set(facts)=={l['id'] for l in read('place.json')['landmarks']}
    assert all(set(d)<=set(['name','use']) for d in facts.values())
    road=read('road-facts.json')
    assert set(road)=={'source','license','read','drives','fits','names','kinds','roads','decks'}
    assert all(not re.search(r'@|https?://',s) for s in road['names'])
    models={}
    for f in sorted((city/'models').glob('*.json')):
        item=read(f.relative_to(city))
        assert item['license']=='MIT' and item['building'] in facts
        assert all(face[1]=='plain' and (len(face)-2)%3==0 for face in item['faces'])
        assert len(item['corners'])%3==0
        models[f.stem]=dict(vertices=len(item['corners'])//3,triangles=sum((len(face)-2)//3 for face in item['faces']),
                            colors=len(item['faces']),source=item['source'],sha256=sha256(f.read_bytes()).hexdigest())
    return dict(pr=pin['request'],head=pin['head'],placeTree=pin['placeTree'],files=len(files),
                signsJSON=False,sceneKeys=sorted(scene),namedFacts=[f['name'] for f in facts.values()],
                roadNames=len(road['names']),models=models)

def references():
    raw=(city/'SOURCES.md').read_text().split('## Landmark references')[1].split('## Supplemental building outlines')[0]
    for url in re.findall(r'^- (https://\S+)',raw,flags=re.M):
        host=urlparse(url).hostname
        if host in ('commons.wikimedia.org','github.com'):continue
        assert host in {'rivieradeensenada.com.mx','dof.gob.mx','inba.gob.mx','sic.cultura.gob.mx','www.loguer.com',
                        'discoverbaja.com','repositorioinstitucional.uson.mx','www.bajacalifornia.gob.mx',
                        'es.puertoensenada.com.mx','sic.gob.mx'},host
        yield url
        if host=="dof.gob.mx":yield "https://dof.gob.mx/nota_detalle.php?codigo=5177030&fecha=04/02/2011"

def response(url,work):
    # No private headers or sessions. Retain a digest, not a copy of the page.
    pdf='.pdf' in url.lower()
    dest=work/('ensenada-'+sha256(url.encode()).hexdigest()[:10]+('.pdf' if pdf else '.html'))
    result=sp.run(['curl','-q','--silent','--show-error','--max-time','18','--max-filesize','4000000',
                   '--proto','=https','--proto-redir','=https','--location','--max-redirs','4',
                   *(["--range","0-8191"] if pdf else []),'-w','%{http_code} %{ssl_verify_result}',
                   '-o',dest,url],capture_output=True,text=True)
    status,tls=result.stdout.split()
    record=dict(url=url,utc=datetime.now(timezone.utc).isoformat(timespec='seconds'),
                status=int(status),exit=result.returncode,certificateCheck=int(tls),
                scope='first 8192 bytes requested' if pdf else 'text only')
    if result.returncode==0 and int(status) in (200,206):
        data=dest.read_bytes()
        record.update(received=len(data),sha256=sha256(data).hexdigest())
        if pdf:
            record.update(pdfHeader=data[:4]==b'%PDF')
        else:
            text=html.unescape(re.sub('<[^>]*>',' ',re.sub(r'(?is)<(script|style).*?</\1>',' ',data.decode('utf-8','replace'))))
            text=' '.join(text.split())
            dest.with_suffix('.txt').write_text(text)
            record.update(matchedTerms=[word for word in ['Caracol','Riviera','ex hotel','octagonal','arcos','asta','105','Aduana','museo'] if word.lower() in text.lower()])
    return record

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    data=manifest()
    print('files',data['files'],'triangles',data['models']['caracol']['triangles'])
    if '--web' in sys.argv:
        work=Path('source-audit')
        work.mkdir(exist_ok=True)
        data['responses']=[]
        for url in references():
            r=response(url,work)
            data['responses'].append(r)
            print(urlparse(url).hostname,r['exit'],r['status'],r.get('matchedTerms',[]),flush=True)
            time.sleep(.4)
        assert not git('status','--porcelain')
        (HERE/'ensenada-audit.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
