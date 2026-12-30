"""Preserve the three local production builds after running production.sh."""
from datetime import datetime,timezone
from pathlib import Path
import hashlib,json,os,re

root=Path(__file__).resolve().parent
scratch=Path(os.environ['D'])
if os.environ.get('REFRESH')=='1':root=root/'current'
records={}


def utc(p):
    return datetime.strptime(p.read_text().strip(),'%a %b %d %H:%M:%S UTC %Y').replace(tzinfo=timezone.utc).isoformat()


for s in ['tijuana','mexicali','playas-de-rosarito']:
    out=root/s
    src=json.loads((out/'gate.json').read_bytes())['source']
    disk=scratch/'receipts'/s/'production'
    assert (disk/'identity.txt').read_text().splitlines()==[src[k] for k in ('localIntegration','base','candidate','integratedTree','placeTree')]
    ids=(disk/'places.txt').read_text().split()
    assert ids[0]=='mx/'+s and len(ids)==len(set(ids))==12
    status=(disk/'status.txt').read_text()
    assert status.splitlines()==['build exit 0','typecheck exit 0']
    raw=(disk/'build.log').read_text()+'\n'+(disk/'types.log').read_text()+'\n'+status
    raw=re.sub(r'\x1b\[[0-9;]*m','',raw).replace(str(scratch/'oc'),'.')
    raw='\n'.join(line.rstrip() for line in raw.strip().splitlines())+'\n'
    assert not re.search(r'/(Users|home|private)/|\.local\b|gh[pousr]_|github[_]pat_|Bearer\s|Authorization:',raw,re.I)
    assert '12 places ready' in raw and 'Compiled successfully' in raw and 'typecheck' in raw
    pages=re.findall(r'Generating static pages[^\r\n]*?\((\d+)/(\d+)\)',raw)
    assert pages and pages[-1][0]==pages[-1][1] and int(pages[-1][0])>0
    dest=out/'production.txt'
    dest.write_text(raw)
    warnings=dict(claimsUnavailable='Built without the places being built' in raw,
                  metricsUnavailable=raw.count('/dev/metrics: '),
                  github403=raw.count('GitHub answered 403'),github429=raw.count('GitHub answered 429'),
                  nodePublicAPIsRestricted=(root.name=='current' or s!='tijuana'))
    assert warnings['claimsUnavailable'] and warnings['metricsUnavailable'] and re.search(r'Saved \d+ merged pull requests',raw)
    records[s]=dict(source=src,scope=ids,warnings=warnings,pages=int(pages[-1][0]),start=utc(disk/'began.txt'),end=utc(disk/'ended.txt'),
                    buildExit=0,siteTypecheckExit=0,logSHA256=hashlib.sha256(dest.read_bytes()).hexdigest())
    print(s,records[s]['pages'],records[s]['logSHA256'])
(root/'production.json').write_text(json.dumps(records,indent=2)+'\n')
