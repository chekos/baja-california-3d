"""Summarize the latest separate build and all four fast checks for an unchanged candidate."""
import json
from pathlib import Path
import re
from subprocess import check_output
from capture import HERE, LOG, read, public

def verify(s):
    def log(suffix):return public(LOG/(s+'-'+suffix))
    def rev(ref):return check_output(['git','-C',s,'rev-parse',ref],text=True).strip()
    results=json.loads(log('fast.json'))
    local,base,head,tree,place=log('integration.txt').strip().splitlines()
    candidate=read(HERE/'candidate-checks.json')[s]
    assert rev(local+'^1')==results['base']==base
    assert rev(local+'^2')==candidate['head']==head
    assert rev(local+'^{tree}')==tree
    assert rev(local+':places/mx/'+s)==place==candidate['placeTree']
    assert {c['name'] for c in results['checks'] if c['ok']}=={'tests','typecheck','check mx/'+s,'neighbors mx/'+s}
    tests=log('tests.log')
    passes=[int(p) for p in re.findall(r'^ℹ pass (\d+)$',tests,re.M)]
    assert len(passes)==3 and passes==[int(p) for p in re.findall(r'^ℹ tests (\d+)$',tests,re.M)]
    assert [int(p) for p in re.findall(r'^ℹ fail (\d+)$',tests,re.M)]==[0,0,0]
    b=log('build.log')
    assert 'Tree '+tree in b and 'build exit 0' in b and '12 places ready' in b
    pages=re.search(r'✓ Generating static pages .*\((\d+)/(\d+)\)',b)
    assert pages and pages[1]==pages[2]
    results.update(fork=head,integratedTree=tree,placeTree=place,
                   passesPerSuite=passes,passed=sum(passes),failed=0,build={'exit':0,'places':12,'pages':int(pages[1])},
                   commands=['npm run build','site/scripts/pull-request.mjs checks()'],
                   graphicsAndTour='Previous full gate retained separately. No new graphics run for identical geometry.')
    dest=HERE/'evidence'/s
    (dest/'subsequent-build.txt').write_text(b)
    (dest/'subsequent-checks.json').write_text(json.dumps(results,indent=2)+'\n')
    print(s,results['passed'],results['build'])

def initial_rosarito():
    s='playas-de-rosarito'
    source=LOG/('initial-'+s)
    b=public(source/(s+'-build.log'))
    local,base,head,tree,place=public(source/(s+'-integration.txt')).strip().splitlines()
    rev=lambda ref:check_output(['git','-C',s,'rev-parse',ref],text=True).strip()
    candidate=read(HERE/'candidate-checks.json')[s]
    assert rev(local+'^1')==base and rev(local+'^2')==head==candidate['head']
    assert rev(local+'^{tree}')==tree
    assert place==candidate['placeTree']==rev(local+':places/mx/'+s)
    assert 'Tree '+tree in b and 'build exit 0' in b and '12 places ready' in b
    assert '(422/422)' in b
    path=HERE/'evidence'/s
    (path/'earlier-build.txt').write_text(b)
    print(s,head,base,'422 pages. Main advanced before ready.')

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    verify('tijuana')
    initial_rosarito()
