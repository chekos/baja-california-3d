"""Verify the recorded local checks without downloading cities. Success validates the evidence only."""
from hashlib import sha256
from pathlib import Path
from subprocess import check_output
import argparse
import json

HERE=Path(__file__).resolve().parent
P=HERE/'evidence'
def digest(p):return sha256(p.read_bytes()).hexdigest()
def read(name):return json.loads((HERE/(name+'.json')).read_bytes())
def refs(repo,keys):
    lines=check_output(['git','ls-remote','https://github.com/'+repo+'.git',*keys],text=True).strip().splitlines()
    actual={line.split()[1]:line.split()[0] for line in lines}
    for name,expected in keys.items():
        if actual.get(name)!=expected:raise ValueError('Ref moved or missing. Recheck '+repo+' '+name)
    return actual

def validate(remote=False):
    candidates=read('candidate-checks')
    intake=read('intake')['prs']
    data=read('evidence/download')
    prior=read('evidence/before')
    engines=read('engine-checks')['places']
    credit=read('evidence/source-links')
    pictures=read('evidence/additional-views')
    streets=read('street-audit')['places']
    names=read('name-review')['places']
    review=read('evidence/review-snapshot')
    assert set(candidates)==set(data['places'])==set(prior)==set(engines)==set(names)==set(credit)==set(pictures)=={'tijuana','mexicali','playas-de-rosarito'}
    assert all(not (P/name).exists() for name in ('names.txt','tour.jpg'))
    assert not list(HERE.rglob('names.txt')) and not list(HERE.rglob('tour.jpg'))
    assert not any(f.is_symlink() for f in HERE.rglob('*'))
    assert sum(v['reviewed']['buildingCount']+v['reviewed']['shopCount'] for v in names.values())==1012
    assert sum(v['candidate']['buildingCount']+v['candidate']['shopCount'] for v in names.values())==995
    assert sum(v['street']['recordCount'] for v in candidates.values())==1369
    assert sum(v['about']['recordCount'] for v in candidates.values())==161
    assert candidates['playas-de-rosarito']['branch'].endswith('-clean')
    archives=review['forkHeads']
    for s,r in candidates.items():
        folder=P/s
        gate=read('evidence/'+s+'/gate')
        tested=gate['identity']
        old=data['places'][s]['before']
        new=data['places'][s]['after']
        assert r['head']==tested['fork']==new['head']==engines[s]['head']==credit[s]['head']==pictures[s]['candidate']==archives[r['branch']]
        assert r['placeTree']==tested['placeTree']==new['placeTree']
        assert r['prior']==intake[s]['head']==prior[s]['submittedHead']==old['head']==archives[intake[s]['branch']]
        assert intake[s]['placeTree']==prior[s]['placeTree']==old['placeTree']
        assert len(prior[s]['pictures'])==6
        assert r['street']==streets[s]['kept']
        assert r['verifiedAfter']['fileBytes']==new['raw'] and r['rawBefore']['fileBytes']==old['raw']
        assert new['mapBytes']==sum(new['open'].values())<=data['mapLimit']
        assert all(v<=data['lateLimit'] for v in new['later'].values())
        assert len(engines[s]['pickable'])==5
        assert r['verifiedAfter']['counts']['drawn']==sum(r['verifiedAfter']['counts'][k] for k in ['recorded','floors','guessed'])
        assert credit[s]['geometrySHA256']==digest(HERE/'osm'/(s+'.json'))
        assert names[s]['candidate']['newSinceReview']==0
        if s!='tijuana':assert names[s]['candidate']['officialNamesFileCompared']
        assert gate['build']['exit']==0 and gate['build']['places']==12 and gate['build']['pages']>=1
        assert len(gate['staticPassed'])==5
        assert gate['officialPictures']['sheetSHA256']==digest(folder/'views.jpg')
        assert len(gate['officialPictures']['individualSHA256'])==6
        for key,v in pictures[s]['files'].items():
            if key not in ('preview.jpg','preview-small.webp'):raise ValueError('Unexpected frame')
            if s!='playas-de-rosarito':
                assert v['location']=='evidence/'+s+'/'+key and digest(folder/key)==v['sha256']
            else:
                assert v['location']=='https://github.com/chekos/opencities/blob/'+r['head']+'/places/mx/'+s+'/'+key
        for field,filename in [('ready','ready.txt'),('desktopWithTourPins','desktop.txt')]:
            speed=gate[field]['speed']
            actual=(folder/filename).read_text()
            line=next(l for l in actual.splitlines() if l.startswith('│ 0') and 'mx/'+s in l)
            numbers=list(map(float,line.split('│')[3:-1]))
            assert numbers==list(speed.values())
            check='ready' if field=='ready' else 'desktop'
            assert check+' exit '+str(gate[field]['exit']) in actual
        ready=gate['ready']
        assert ready['exceeded']==[key for key,limit in ready['thresholds'].items() if ready['speed'][key]>limit]
        assert not gate['suitableForSubmission']
        assert ready['exit']!=0 or not gate['tour']['ok'] or gate['manualMobileTour']=='not verified'
        print(s,r['head'],gate['build']['pages'],'pages',ready['exceeded'],gate['tour']['seen'],'of 5 visited')
    fresh=read('evidence/tijuana/subsequent-checks')
    assert fresh['fork']==candidates['tijuana']['head'] and fresh['failed']==0
    assert sum(fresh['passesPerSuite'])==fresh['passed']==2395
    assert fresh['build']['exit']==0 and all(v['ok'] for v in fresh['checks'])
    negative=read('evidence/first-mexicali/gate')
    assert negative['identity']['fork']==candidates['mexicali']['first']
    assert negative['officialPictures']['sheetSHA256']==digest(P/'first-mexicali'/'views.jpg')
    tj=candidates['tijuana']['verifiedAfter']
    assert (tj['denseRetained'],tj['originalGaps'],tj['exposedModelOutlines'],tj['plain'],tj['counts']['drawn'])==(29840,16565,12,29852,29871)
    assert len(archives)==7 and archives[intake['ensenada']['branch']]==intake['ensenada']['head']
    if remote:
        refs('chekos/opencities',{'refs/heads/'+name:sha for name,sha in archives.items()})
        refs('william-wei-zhu/opencities',{'refs/pull/'+r['request'].split('/')[-1]+'/head':r['head'] for r in intake.values()})
    print('Archived evidence is internally consistent. This does not certify submission readiness.')

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    parser=argparse.ArgumentParser()
    parser.add_argument('--remote',action='store_true',help='Require the original PR and candidate heads still to match')
    validate(parser.parse_args().remote)
