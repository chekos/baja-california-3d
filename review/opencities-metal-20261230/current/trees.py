"""Materialize Git trees by reusing existing subtrees, with no push or PR writes."""
import os,json,subprocess as sp
from pathlib import Path
oc=Path(os.environ['D'])/'oc'
here=Path(__file__).resolve().parent
old=here.parent
latest=json.loads((here/'release.json').read_text())
base=latest['reviewedBase']
def git(*args,env=None):
    return sp.check_output(['git','--no-lazy-fetch','-C',oc,*args],env=env,text=True).strip()
assert git('rev-parse','HEAD^1')==base
delta=git('diff','--no-renames','--name-only',latest['previous'],base).splitlines()
assert delta==latest['files']
result={}
for s in ('tijuana','mexicali','playas-de-rosarito'):
    prev=json.load(open(old/s/'gate.json'))
    src=prev['source'].copy()
    path='places/mx/'+s
    candidate=src['candidate']
    assert src['base']==latest['previous']
    assert src['placeTree']==git('rev-parse',candidate+':'+path)
    git('merge-base','--is-ancestor',src['submitted'],candidate)
    tree=src['placeTree']
    for parent,child in [(base+':places/mx',s),(base+':places','mx'),(base,'places')]:
        rows=git('ls-tree',parent).splitlines()
        entries=[r for r in rows if r.split('\t')[1]!=child]
        if child==s:assert len(entries)==len(rows)
        entries.append('040000 tree '+tree+'\t'+child)
        tree=sp.check_output(['git','--no-lazy-fetch','-C',oc,'mktree','--missing'],input='\n'.join(entries)+'\n',text=True).strip()
    assert src['placeTree']==git('rev-parse',tree+':'+path)
    changes=git('diff','--name-only','--no-renames',base,tree).splitlines()
    assert len(changes)==src['changedFiles'] and all(p.startswith(path+'/') for p in changes)
    assert git('diff','--name-only','--no-renames',src['integratedTree'],tree).splitlines()==delta
    assert git('diff-tree','--raw','--no-commit-id','-r','--no-renames',src['base'],src['integratedTree'])==git('diff-tree','--raw','--no-commit-id','-r','--no-renames',base,tree)
    assert all(git('rev-parse',tree+':'+p)==v for p,v in latest['scripts'].items())
    if candidate==git('rev-parse','HEAD^2'):
        assert git('rev-parse','HEAD^{tree}')==tree
    src['base']=base
    src['hardwareTree']=src['integratedTree']
    src['hardwareBase']=latest['previous']
    src['integratedTree']=tree
    src.pop('localIntegration')
    src['paths']=changes
    result[s]=src
    print(s,tree,src['placeTree'],len(changes))
(here/'trees.json').write_text(json.dumps(result,indent=2)+'\n')
