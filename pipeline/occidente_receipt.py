"""Summarize reviewed numerical evidence, keeping media and traces in work/."""
from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'work/occidente'
CITIES = ('teocaltiche', 'nochistlan')


def read(name):
    return json.loads((ROOT/name).read_text())


def digest(name):
    return sha256((ROOT/name).read_bytes()).hexdigest()


def collect():
    cards = read('social/review/cards.json')
    crawl = read('work/cards/browser.json')
    assert cards['workerSha256'] == crawl['workerSha256'] == digest('work/public-social/worker.mjs')
    assert cards['webSha256'] == crawl['webSha256'] == digest('social/review/web.sha256')
    assert not crawl['errors'] and not crawl['externalRequests']
    assert crawl['crawler'] == crawl['decoded'] == len(cards['cards']) == 56
    assert all(r['reliefDecodedBothRegions'] for r in crawl['destinations'].values())
    assert {r['twoDimensional'] for r in crawl['destinations'].values()} == {55}
    result = dict(scope="Local staged assets and browser emulation. No live release, physical device, GPU speed or survey claim.",
        browser=crawl, assets={k:cards[k] for k in ['assets','assetBytes','unchanged','changed','added']},
        accessibility="axe-core 4.14.1, wcag2a/2aa/21a/21aa/22aa. Automatic violations only.",
        metrics="Maxima in settled tour and street views, sampled after detail load. Heap is the browser estimate, not total process RAM.",
        areas={})
    for city in CITIES:
        prefix = 'review/'+city+'/'
        data = read(prefix+'assets.json')
        alignment = read(prefix+'alignment.json')
        walk = read('sources/'+city+'/streets.json')
        ids = [s['id'] for s in walk['stops']]
        assert len(ids)==6 and ids==[v['id'] for v in data['assets']]==[a['id'] for a in alignment['stops']]
        assert not data['stats']['measuredBaseHeights']
        levels = [level for asset in data['assets'] for level in asset['levels']]
        assert len(levels)==12 and not any(a['errors'] or a['warnings'] for a in levels)
        offsets = [s['comparison']['centroidSeparationM'] for s in alignment['stops'] if s['role']=='building']
        summary = dict(assetsSha256=digest(prefix+'assets.json'), routeSha256=digest('sources/'+city+'/streets.json'),
            tourMetres=walk['metres'], controlsSha256=alignment['geometrySha256'],
            buildingControls=len(offsets), maxPlanCentroidSeparationM=max(offsets),
            glb=len(levels), errors=0, warnings=0, maxLodBytes=[max(a['levels'][i]['bytes'] for a in data['assets']) for i in (0,1)],
            profiles={})
        result['areas'][city]=summary
        for size in ('1280x800', '390x844', '320x568'):
            m = read(OUT/f'{city}-{size}.json')
            assert not m['problems'] and m['city']==city and m['browser']==crawl['chromium']
            assert 'x'.join(map(str,m['viewport']))==size
            assert set(m['axe'])=={'walk','street','map','credits','relief'} and not any(m['axe'].values())
            assert len(m['tests'])==6
            assert [(v['stop'],v['mode']) for v in m['samples']]==[(s,mode) for s in ids for mode in ('tour','calle')]
            for key,value in {'device':m['renderer'],'checks':m['tests'],'axeStates':list(m['axe'])}.items():
                assert result.setdefault(key,value)==value
            fields=('triangles','draws','geometryBytes','modelBytes','heapBytes')
            summary['profiles'][size] = dict(frames=len(m['samples']), axeViolations=0,
                maxima={k:max(v[k] for v in m['samples']) for k in fields})
    offline=read(OUT/'offline.json')
    result['offline']={}
    for name,data in offline.items():
        expected = 12 if name=='pair' else 2
        assert len(data['runs'])==(2 if name=='pair' else 1)
        assert all(not r['errors'] and len(set(r['stops']))==expected and r['twoDimensional']==2 for r in data['runs'])
        assert data['browser']==crawl['chromium']
        result['offline'][name]=dict(bytes=data['bytes'],sha256=data['sha256'],streetStopsPerRun=expected,
            viewport=[r['viewport'] for r in data['runs']],errors=0)
    return result


if __name__=='__main__':
    print(json.dumps(collect(),ensure_ascii=False,indent=2))
