"""Keep the official gate's verdicts, measurements and six ordinary landmark captions. No tour or avatar files."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess as sp

HERE=Path(__file__).resolve().parent
LOG=Path('logs')
def hashfile(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def read(f):
    return json.loads(f.read_bytes())

def speeds(text,slug):
    lines=[line for line in text.splitlines() if line.startswith('│ 0') and "mx/"+slug in line]
    assert len(lines)==1,lines
    values=[v.strip() for v in lines[0].split('│')[3:-1]]
    keys=['opensMs','allInMs','longestFreezeMs','shapesMB','pageMB','openingMB','millionTriangles','draws']
    assert len(values)==len(keys)
    return dict(zip(keys,[float(v) if '.' in v else int(v) for v in values]))

def public(log):
    raw=log.read_text()
    safe=raw.replace(str(Path('official').resolve()),'.')
    assert not re.search(r'/workspace/|/home/|/Users/|\bBearer |gh[pousr]_|\bsk-\w{10}|@[^ ]+\.(com|io)\b',safe)
    return '\n'.join(line.rstrip() for line in safe.splitlines()).rstrip()+'\n'

def finish(slug,study=False):
    key='first-mexicali' if study else slug
    checks=read(HERE/'candidate-checks.json')[slug]
    target=HERE/'evidence'/key
    target.mkdir(exist_ok=True,parents=True)
    archived=slug=='tijuana'
    folder=LOG/key if study else LOG/'full-first-tijuana' if archived else LOG
    gallery=folder/('gallery.jpg' if study else slug+'-gallery.jpg')
    prepared=folder/'official' if (study or archived) else Path('official/.cache/ready')/('mx-'+slug)
    def text(suffix):return public(folder/(slug+'-'+suffix))
    local,base,head,tree,city=text('integration.txt').strip().splitlines()
    assert checks['first' if study else 'head']==head
    def revision(ref):
        return sp.check_output(['git','-C',slug,'rev-parse',ref],text=True).strip()
    assert revision(head+':places/mx/'+slug)==city
    assert revision(local+'^1')==base and revision(local+'^2')==head
    assert revision(local+'^{tree}')==tree
    assert revision(local+':places/mx/'+slug)==city
    identity=dict(base=base,fork=head,integratedTree=tree,placeTree=city)
    calls={}
    for name in ('build','ready','desktop'):
        raw=text(name+'.log')
        calls[name]=raw
        (target/(name+'.txt')).write_text(raw)
    build=calls['build']
    assert 'Tree '+tree in build and 'build exit 0' in build
    places=int(re.search(r'(\d+) places ready',build)[1])
    pages=re.search(r'✓ Generating static pages .*\((\d+)/(\d+)\)',build)
    assert places==12 and pages and pages[1]==pages[2]
    ready=calls['ready']
    desktop=calls['desktop']
    static=['names in every language','check mx/'+slug,'neighbors mx/'+slug,'tests','typecheck']
    assert all('✓ '+label in ready for label in static)
    result={'identity':identity,'build':{'exit':0,'places':places,'pages':int(pages[1])},
            'staticPassed':static,'browser':next(l.removeprefix('Measured on ') for l in ready.splitlines() if l.startswith('Measured on ')),
            'ready':dict(exit=int(re.search(r'ready exit (\d+)',ready)[1]),speed=speeds(ready,slug)),
            'desktopWithTourPins':dict(exit=int(re.search(r'desktop exit (\d+)',desktop)[1]),speed=speeds(desktop,slug))}
    standard=result['ready']
    standard['thresholds']=dict(opensMs=2000,longestFreezeMs=200,shapesMB=250,pageMB=150,openingMB=2.5)
    standard['exceeded']=[k for k,limit in standard['thresholds'].items() if standard['speed'][k]>limit]
    assert (len(standard['exceeded'])==0)==('✓ speed' in ready)
    assert (standard['exit']==0)==('Ready. Take the tour' in ready)
    shots={f'{i}.jpg':hashfile(prepared/f'{i}.jpg') for i in range(6)}
    assert len(set(shots.values()))==6
    # Only the opening and static pages are in the sheet. Do not distribute the tour diagnostic.
    (target/'views.jpg').write_bytes(gallery.read_bytes())
    result['officialPictures']=dict(viewport=[1200,750],individualSHA256=shots,sheetSHA256=hashfile(target/'views.jpg'))
    result['tour']=json.loads(text('tour.json'))
    assert set(result['tour'])<=set(['ok','seen','problem']) and type(result['tour']['seen']) is int
    server=text('server.log')
    result['server']=dict(avatarProxyDNSFailures=len(re.findall(r'Failed to proxy https://[^/]+/avatars/[^ ]+ Error: getaddrinfo EAI_AGAIN',server)),
                          contributorImageDNSFailures=server.count('getaddrinfo EAI_AGAIN github.com'))
    result['officialScripts']={k:revision(base+':site/scripts/'+k+'.mjs') for k in ['ready','pull-request','speed','lean']}
    result['manualMobileTour']='not verified'
    result['physicalDevice']='not tested'
    result['suitableForSubmission']=False
    (target/'gate.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    print(key,identity['fork'],standard['exceeded'],result['server'],result['tour'])

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser()
    p.add_argument('place',nargs='+',choices=['tijuana','mexicali','playas-de-rosarito','first-mexicali'])
    for slug in p.parse_args().place:finish(slug.removeprefix('first-'),slug=='first-mexicali')
