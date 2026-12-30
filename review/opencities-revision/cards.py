"""Verify optional, unedited official card outputs against the exact branches."""
import hashlib
import json
from pathlib import Path
import subprocess as sp

HERE=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def rev(s,ref):return sp.check_output(['git','-C',s,'rev-parse',ref],text=True).strip()
views={
 'tijuana':('pair','32.512712,-117.007216,13,510,0.44'),
 'mexicali':('gate',None),
 'playas-de-rosarito':('pier','32.334878,-117.054256,283,560,0.55')
}
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    rows=read(HERE/'candidate-checks.json')
    records={}
    for s,(suffix,view) in views.items():
        root=Path('logs',s+'-'+suffix)
        assert ('mx/'+s+' pictured') in (root/'pictures.log').read_text()
        commit,base,head,tree,place=(root/'integration.txt').read_text().strip().splitlines()
        assert rev(s,commit+'^1')==base and rev(s,commit+'^2')==head
        assert rev(s,commit+'^{tree}')==tree and rev(s,commit+':places/mx/'+s)==place
        pictureRecord=dict(candidate=rows[s]['head'],renderedHead=head,base=base,renderedPlaceTree=place,
                           script=rev(s,base+':site/scripts/pictures.mjs'),view=view,zoom='1.08' if s=='mexicali' else '0.85',files={})
        cards=['preview.jpg','preview-small.webp']
        if s=='playas-de-rosarito':
            assert rev(s,rows[s]['head']+'^')==head
            files=sp.check_output(['git','-C',s,'diff','--name-only',head,rows[s]['head']],text=True).splitlines()
            assert sorted(files)==sorted('places/mx/'+s+'/'+f for f in cards)
        else:
            assert head==rows[s]['head'] and place==rows[s]['placeTree']
        for f in cards:
            src=root/f
            path=Path('places/mx',s,f)
            if s=='playas-de-rosarito':
                assert src.read_bytes()==sp.check_output(['git','-C',s,'show',rows[s]['head']+':'+str(path)])
                target='https://github.com/chekos/opencities/blob/'+rows[s]['head']+'/'+str(path)
            else:
                target='evidence/'+s+'/'+f
                (HERE/target).write_bytes(src.read_bytes())
            pictureRecord['files'][f]={'sha256':sha(src),'bytes':src.stat().st_size,'location':target}
        records[s]=pictureRecord
        print(s,head,place)
    (HERE/'evidence'/'additional-views.json').write_text(json.dumps(records,indent=2)+'\n')
