"""Check the four submitted refs, three review branches and current public upstream."""
from datetime import datetime, timezone
import json
from pathlib import Path
from subprocess import check_output

HERE=Path(__file__).resolve().parent
def read(f):return json.loads((HERE/f).read_bytes())
def git(folder,*args):return check_output(['git','-C',folder,*args],text=True).strip()
def remote(name,wanted):
    lines=git('official','ls-remote','https://github.com/'+name+'.git',*wanted).splitlines()
    values={ref:sha for sha,ref in (line.split() for line in lines)}
    assert set(values)==set(wanted)
    return values

def snapshot():
    intake=read('intake.json')['prs']
    candidates=read('candidate-checks.json')
    original={'refs/pull/'+r['request'].split('/')[-1]+'/head':r['head'] for r in intake.values()}
    fork={'refs/heads/'+r['branch']:r['head'] for r in list(intake.values())+list(candidates.values())}
    assert len(original)==4 and len(fork)==7
    assert remote('chekos/opencities',list(fork))==fork
    upstream=remote('william-wei-zhu/opencities',[*original,'refs/heads/main'])
    base=upstream.pop('refs/heads/main')
    assert upstream==original
    rec={'checkedUTC':datetime.now(timezone.utc).isoformat(timespec='seconds'),
         'remoteMainAtReadback':base,'pullHeads':upstream,
         'forkHeads':{k.removeprefix('refs/heads/'):v for k,v in fork.items()},'places':{}}
    for s,prev in intake.items():
        assert not git(s,'status','--porcelain')
        h=git(s,'rev-parse','HEAD')
        folder='places/mx/'+s
        assert git(s,'rev-parse',prev['head']+':'+folder)==prev['placeTree']
        if s=='ensenada':
            assert h==prev['head']
            rec['places'][s]={'auditOnly':True,'head':h,'changedFiles':0}
            continue
        r=candidates[s]
        assert h==r['head'] and git(s,'rev-parse','HEAD^{tree}')==r['tree']
        assert git(s,'rev-parse','HEAD:'+folder)==r['placeTree']
        assert git(s,'branch','--show-current')==r['branch']
        git(s,'merge-base','--is-ancestor',prev['head'],h)
        git(s,'diff','--check',prev['head'],h)
        files=git(s,'diff','--no-renames','--name-only',prev['head'],h).splitlines()
        assert files and all(f.startswith(folder+'/') for f in files)
        assert not git(s,'rev-list','--merges',prev['head']+'..'+h)
        rec['places'][s]={'auditOnly':False,'head':h,'prior':prev['head'],
                         'ancestryVerified':True,'scope':folder+'/','changedFiles':len(files),
                         'commitsSinceSubmission':int(git(s,'rev-list','--count',prev['head']+'..'+h))}
    path=HERE/'evidence'/'review-snapshot.json'
    path.write_text(json.dumps(rec,ensure_ascii=False,indent=2)+'\n')
    print(rec['checkedUTC'],base,[(s,v['changedFiles']) for s,v in rec['places'].items()])
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    snapshot()
