"""Collect the Mac runner's logs. Review the static images before sharing. Keep visitor files local."""
import json, os, re, sys
from pathlib import Path
from datetime import datetime,timezone
from hashlib import sha256
import subprocess as sp

HERE=Path(__file__).resolve().parent
D=Path(os.environ['D']).resolve()
ACTIVE=HERE/'current' if os.environ.get('REFRESH')=='1' else HERE
oc=D/'oc'
R=HERE.parent/'opencities-revision'
old=json.loads((R/'candidate-checks.json').read_bytes())
pre=json.loads((HERE/'preflight.json').read_bytes())
columns=['opensMs','allInMs','longestFreezeMs','shapesMB','pageMB','openingMB','millionTriangles','draws']
limits=dict(opensMs=2000,longestFreezeMs=200,shapesMB=250,pageMB=150,openingMB=2.5)
def git(*a):
    return sp.check_output(['git','--no-lazy-fetch','-C',oc,*a],text=True).strip()
def digest(p):return sha256(p.read_bytes()).hexdigest()
def dump(p,data):p.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
def one(d,k):
    hits=list(d.glob(k+'-*'))
    if len(hits)!=1:raise ValueError('Select the run explicitly for '+k)
    return hits[0]
def stamp(p):
    return datetime.strptime(p.read_text().strip(),'%a %b %d %H:%M:%S UTC %Y').replace(tzinfo=timezone.utc).isoformat()
def clock(d,identity):
    assert (d/'identity.txt').read_text().splitlines()==identity
    return dict(start=stamp(d/'began.txt'),end=stamp(d/'ended.txt'),exit=int((d/'result.txt').read_text().split()[-1]))
def clean(t):
    t=t.replace(str(oc),'.').replace(str(D),'[scratch]')
    t='\n'.join(l.rstrip() for l in t.strip().splitlines())+'\n'
    assert not re.search(r'/(?:Users|home|private)/|[a-z0-9_-]+\.local(?:\s|$)|github[_]pat_|gh[pousr]_|Authorization:',t,re.I)
    return t
def table(text):
    rows={}
    for line in text.splitlines():
        if not re.match(r'^│\s*\d+\s*│',line):continue
        fields=line.split('│')
        k=fields[2].strip().strip('\'"')
        values=list(map(float,fields[3:-1]))
        assert len(values)==len(columns) and k not in rows and all(v>=0 for v in values)
        rows[k]={c:int(v) if v.is_integer() else v for c,v in zip(columns,values)}
    return rows
def exceeded(measured):return [k for k,v in limits.items() if measured[k]>v]
def collect(s):
    r=old[s]
    initial=os.environ.get('INITIAL')=='1'
    if initial:assert s=='tijuana'
    source=D/('receipts-initial' if initial else 'receipts')/s
    output=(HERE/'initial' if initial else ACTIVE)/s
    output.mkdir(exist_ok=True,parents=True)
    gate=one(source,'gate')
    shots=gate/'ready'
    tour=one(source,'tour')
    first=one(source,'first')
    exact=(source/'identity.txt').read_text().splitlines()
    integration,base,head,tree,place=exact
    assert git('rev-parse',integration,integration+'^1',integration+'^2',integration+'^{tree}',integration+':places/mx/'+s).splitlines()==exact
    assert pre['candidates'][s]['head']==head==r['head']
    baseRef=pre if initial else json.loads((ACTIVE/'release.json').read_bytes())
    assert r['placeTree']==place and baseRef['reviewedBase']==base
    assert git('rev-parse',head+':places/mx/'+s)==place
    assert git('rev-parse',r['prior']+':places/mx/'+s)==json.loads((R/'evidence/before.json').read_bytes())[s]['placeTree']
    git('merge-base','--is-ancestor',r['prior'],head)
    paths=git('diff','--name-only',base,integration).splitlines()
    assert all(p.startswith('places/mx/'+s+'/') for p in paths)
    assert all(p.startswith('places/mx/'+s+'/') for p in git('diff','--name-only',r['prior'],head).splitlines())
    assert all(git('rev-parse',integration+':'+f)==h for f,h in baseRef['scripts'].items())
    names=json.loads((R/'name-review.json').read_bytes())['places'][s]['candidate']
    assert digest(shots/'names.txt')==names['sha256']
    assert names['newSinceReview']==0
    speeds={}
    records={}
    for k,f in [('ready',shots/'pull-request.md'),('comparison',gate/'comparison.log'),('phonePins',gate/'mobile-pins.log'),('desktopPins',gate/'desktop-pins.log'),('first',first/'first.log')]:
        t=clean(f.read_text())
        if k=='ready':
            t=t.partition('## Load speed')[2].split(chr(96)*3)[1].strip()+'\n'
        assert 'Apple M1 Pro' in t and 'Metal Renderer' in t and 'SwiftShader' not in t
        assert 'old engine' not in t and 'engine is older' not in t
        rows=table(t)
        assert list(rows)==['mx/'+s]+(['gb/london'] if k=='comparison' else [])
        speeds[k]={name:dict(result=o,mobileExceeded=exceeded(o) if k!='desktopPins' else None) for name,o in rows.items()}
        records[k]=t
    progress=clean((gate/'ready.log').read_text())
    static=['names in every language','check mx/'+s,'neighbors mx/'+s,'tests','typecheck']
    staticOK=[i for i in static if '✓ '+i+'\n' in progress]
    msg='Ready. Take the tour once yourself, then open the pull request.' in progress
    assert msg or 'Not ready yet' in progress or 'Only the pictures are missing' in progress
    assert msg==(len(staticOK)==5 and not exceeded(speeds['ready']['mx/'+s]['result']) and 'No picture of' not in progress)
    if '│ 0' in progress:assert table(progress)==table(records['ready'])
    lines=[('npm run ready',progress),('Default speed table from the generated description',records['ready']),
           ('npm run speed with London',records['comparison']),('Mobile with pins',records['phonePins']),
           ('Desktop with pins',records['desktopPins']),('First visit',records['first'])]
    (output/'measurements.txt').write_text('\n'.join('== '+title+' ==\n'+txt for title,txt in lines))
    rt=json.loads((tour/'tour.json').read_bytes())
    assert set(rt).issubset({'ok','seen','problem'})
    if 'problem' in rt:rt['problem']=clean(rt['problem']).strip()
    assert bool(rt['ok'])==(rt['seen']==5 and clock(tour,exact)['exit']==0)
    frames={str(i)+'.jpg':digest(shots/(str(i)+'.jpg')) for i in range(6)}
    single=gate/'maps.jpg'
    assert single.is_file()
    (output/'views.jpg').write_bytes(single.read_bytes())
    event=dict(place=s,source=dict(pr=r['pr'],submitted=r['prior'],candidate=head,branch=r['branch'],base=base,placeTree=place,
              localIntegration=integration,integratedTree=tree,changedFiles=len(paths)),gate=clock(gate,exact),readyStatement=msg,
              first=clock(first,exact),checksPassed=staticOK,limits=limits,speeds=speeds,
              officialTour={**clock(tour,exact),**rt},namesQueue=dict(sha256=names['sha256'],count=names['buildingCount']+names['shopCount']),
              officialPictures=dict(sha256=frames,sheetSHA256=digest(single)))
    out=output/'gate.json'
    dump(out,event)
    print(s,head,'gate',event['gate']['exit'],'ready',msg,'official tour',rt)
    for k,o in speeds.items():print(k,[(name,v['result']['opensMs'],v['result']['longestFreezeMs'],v['mobileExceeded']) for name,v in o.items()])
    return event

def read_browser(s,event):
    initial=event['source']['base']==pre['reviewedBase'] and s=='tijuana'
    output=(HERE/'initial' if initial else ACTIVE)/s
    root=(D/('receipts-initial' if initial else 'receipts'))/s
    gate=one(root,'gate')
    exported={}
    for layout in ['desktop','phone']:
        folder=one(root,'visible-'+layout)
        raw=json.loads((folder/'run.json').read_bytes())
        assert raw['slug']==s and raw['layout']==layout and not raw['physicalPhone']
        assert raw['identity']==(root/'identity.txt').read_text().splitlines()
        assert 'Apple M1 Pro' in raw['renderer'] and 'Metal' in raw['renderer']
        vp=[390,844] if layout=='phone' else [1200,750]
        actions=raw['actions']
        frames=[]
        for r in actions:
            assert digest(folder/r['screenshot'])==r['sha256']
            assert r['viewport']==vp and r['path'].startswith('/'+s)
            assert r['touch']==(1 if layout=='phone' else 0)
            assert r['dpr']==(2 if layout=='phone' else 1)
            assert r['visible']=='visible' and r['canvases'] and r['overflow']==0
            m={k:r[k] for k in ['action','at','seen','badge','path','sha256']}
            if r.get('error'):m['error']=r['error']
            m['announcements']=[t.split('\n')[0] for t in r['arrival'] if t.startswith('✓ ') and 'visited' in t]
            frames.append(m)
        results=[m for m in frames if m['action'].startswith('detail ') and 'error' not in m]
        assert len({m['path'] for m in results})==5
        visits=[m['seen'] for m in frames if m['action'] in ('begin','next') and 'error' not in m]
        buttons=[m['action'] for m in frames if 'error' not in m]
        stats=dict(viewport=vp,dpr=actions[0]['dpr'],input=raw['input'],phoneHardware=False,started=raw['started'],ended=raw['ended'],
          chrome=raw['version'],renderer=raw['renderer'],jsErrors=raw['pageErrors'],responses400Plus=len(raw['failedHttp']),
          failedResponseGroups=sorted({str(v[0])+' '+v[1] for v in raw['failedHttp']}),horizontalOverflowMax=max(r['overflow'] for r in actions),
          visibleThroughout=all(r['visible']=='visible' for r in actions),detailPages=len(results),returned=sum(r['action']=='back' and r['path']=='/'+s and 'error' not in r for r in frames),
          zoomIn=buttons.count('in'),zoomOut=buttons.count('out'),visits=visits,badge=any(r['badge'] for r in frames),frames=frames)
        exported[layout]=stats
        print(layout,stats['detailPages'],stats['returned'],visits,stats['badge'],stats['jsErrors'],stats['failedResponseGroups'])
    (output/'phone.jpg').write_bytes((gate/'phone.jpg').read_bytes())
    (output/'badge.jpg').write_bytes((gate/'badge.jpg').read_bytes())
    if s=='tijuana' and not initial:
        for layout in exported:
            filename='torres-'+layout+'.jpg'
            (output/filename).write_bytes((gate/filename).read_bytes())
            exported[layout]['towerViewSHA256']=digest(output/filename)
    dump(output/'visible.json',exported)

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    for s in sys.argv[1:]:
        if s not in old:raise ValueError(s)
        read_browser(s,collect(s))
