"""Run OpenCities' SIZES diagnostic against the exact local patch, with no external hosting."""
import argparse
import functools
import http.server
import json
import os
import subprocess
import threading

from setup import ROOT, sha


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('area')
    cli.add_argument('--record', action='store_true')
    args = cli.parse_args()
    place = next(a for a in json.loads((ROOT/'dist/catalog.json').read_text()) if a['id']==args.area)
    assert place['kind']=='city'
    report=ROOT/'review'/args.area/'opencities.json'
    patch=json.loads(report.read_text())
    work=ROOT/'work/oc-preview'/(args.area+'-'+patch['sha256'][:12])
    assert subprocess.check_output(['git','rev-parse','HEAD^'],cwd=work,text=True).strip()==patch['pin']
    result=work/'.cache/atlas-sizes.json'
    result.parent.mkdir(exist_ok=True)
    city='mx/'+args.area
    handler=functools.partial(Quiet,directory=str(work/'site/public'))
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        env={**os.environ,'SITE':'http://127.0.0.1:'+str(server.server_address[1]),'SIZES':str(result)}
        for key in ['DESKTOP','FIRST','TOUR','SLOW']:
            env.pop(key,None)
        subprocess.run(['node','site/scripts/speed.mjs',city],cwd=work,env=env,check=True,timeout=480)
        record,=json.loads(result.read_text())
        assert record['place']==city
        limits={'opens ms':2000,'longest freeze ms':200,'shapes MB':250,'page MB':150,'data to open MB':2.5}
        if args.record:
            receipt=dict(patchReceiptSha256=sha(report),method='SIZES · Chromium software renderer · 390 × 844, DPR 2, 4× CPU slowdown · localhost',
                         diagnostic=record,limits=limits,exceeded=[k for k,v in limits.items() if record[k]>v])
            (ROOT/'review'/args.area/'speed.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
        print('Diagnostic only. The native readiness command is separate.')
    finally:
        server.shutdown()


if __name__=='__main__':
    run()
