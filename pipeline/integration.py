"""Exercise all local and portable tours without rewriting any of the original per-place receipts."""
import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

from qa import ROOT, WEB, signature


def run():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--chromium',type=Path)
    cli.add_argument('--record',action='store_true')
    cli.add_argument('--report-only',action='store_true',help='Recheck recent local receipts against the current build')
    args=cli.parse_args()
    extra=['--chromium',str(args.chromium.resolve())] if args.chromium else []
    book=ROOT/'work/offline/Baja California 3D.html'
    target=ROOT/('review/collection' if args.record else 'work/collection')
    target.mkdir(exist_ok=True,parents=True)
    digest=signature(book)
    areas=json.loads((WEB/'catalog.json').read_text())
    reports={}
    for item in areas:
        key=item['id']
        print('Checking',key,flush=True)
        if not args.report_only:
            subprocess.run([sys.executable,'-u','pipeline/qa.py',key,'--offline',str(book),*extra],cwd=ROOT,check=True)
        work=ROOT/'work/qa'/key
        report=json.loads((work/'browser.json').read_text())
        assert report['offline']['sha256']==digest
        assert report['area']==key and report['offline']['networking']=='disabled'
        assert report['offline']['phoneAnimatedStops']==report['phoneMapTargetsTapped']==len(item['stops'])
        assert report['noWebGL']=='passed forced 2D'
        assert signature(WEB/'data'/key/'receipt.json')==signature(ROOT/'review'/key/'assets.json')
        for name,value in report['resourceSha256'].items():
            assert signature(WEB/name)==value
        for mode in ['desktop','phone']:
            result=report[mode]
            assert result['runtimeErrors']==[]
            assert [s['stop'] for s in result['stops']]==[s['id'] for s in item['stops']]
            for name,hash_value in result.pop('captures').items():
                assert signature(work/name)==hash_value
            for s in item['stops']:
                if s.get('ground'):
                    assert (work/(mode+'-'+s['id']+'-ground.jpg')).exists()
        reports[key]=report
    if not args.report_only:
        subprocess.run([sys.executable,'-u','pipeline/screens.py',str(book),*extra],cwd=ROOT,check=True)
        subprocess.run([sys.executable,'-u','pipeline/region_qa.py',*extra,*(['--record'] if args.record else [])],cwd=ROOT,check=True)
    profile=json.loads((target/'profile.json').read_text())
    assert profile['offlineSHA256']==digest
    tests=ROOT/'work/screen-review/report.json'
    sizes=json.loads(tests.read_text())
    assert sizes['sha256']==digest
    assert sizes['switches']==[a['id'] for a in areas[1:]+areas[:1]]
    checks=0
    for key in reports:
        for layout in sizes['screens'][key]:
            assert not layout['tour']['fail'] and not layout['map']['fail']
            assert layout['markers']==len(reports[key]['phone']['stops'])
            checks+=layout['markers']
    assert checks==4*sum(len(a['stops']) for a in areas)
    shutil.copyfile(tests,target/'layouts.json')
    output=dict(file=book.name,sha256=digest,bytes=book.stat().st_size,
                layoutsSha256=signature(tests),markerTaps=checks,regionalSha256=signature(target/'profile.json'),
                reports=reports)
    (target/'browser.json').write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n')
    print('Verified',digest,len(reports),'places,',checks,'marker taps',flush=True)


if __name__=='__main__':
    run()
