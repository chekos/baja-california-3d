"""Compare the cartographic layers against the first five-area preview, without a GPU."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

from playwright.sync_api import sync_playwright
from qa import ROOT, FLAGS, signature

WEB = ROOT / 'work/collection/fixture'

BASE = '0cd8301983380bdc3af1bb14b3cc451f9b761e17'
COMPARE = """async area=>{
  const id=area.id
  const { mapArtwork: original } = await import('/base.mjs')
  const { mapArtwork: current,frame,clamp } = await import('/new.mjs')
  const r=await fetch('/'+id+'/map.bin')
  const map=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
  const compare=(side,options)=>{
    const arrays=[]
    for(const draw of [original,current]){
      const ctx=draw(map,side,options).getContext('2d')
      arrays.push(ctx.getImageData(0,0,side,side).data)
    }
    const [a,b]=arrays
    let changed=0,opaque=0,exposed=0,alpha=0,sum=0,max=0
    for(let i=0;i<a.length;i+=4) {
      if(a[i+3]!==b[i+3])alpha++
      if(a[i+3]===0 && b[i+3]!==0)exposed++
      const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]),Math.abs(a[i+3]-b[i+3]))
      if(d)changed++
      if(d && a[i+3]===255&&b[i+3]===255)opaque++
      sum+=d
      max=Math.max(max,d)
    }
    return {pixels:side*side,changed,opaque,exposed,alpha,max,meanMaxChannelChange:Number((sum/(side*side)).toFixed(6))}
  }
  const maps={
    phone:compare(1536,{}),desktop:compare(2048,{}),
    phoneHeight:compare(1536,{color:true}),desktopHeight:compare(2048,{color:true}),
    flat:compare(2048,{flat:true}),classified:compare(2048,{flat:true,color:true})
  }
  for(const stop of area.stops) {
    const center=frame(area).to(stop.at)
    const extent=clamp(stop.camera[1]*1.54,170,840)
    maps[stop.id+'-phone']=compare(1024,{extent,center})
    maps[stop.id+'-desktop']=compare(1536,{extent,center,color:true})
  }
  return maps
}"""


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--record', action='store_true')
    cli.add_argument('--chromium', type=Path)
    args = cli.parse_args()
    old = subprocess.check_output(['git', 'show', BASE + ':app/map.mjs'], cwd=ROOT)
    subprocess.run(['node', 'pipeline/render_fixture.mjs'], cwd=ROOT, check=True)
    src = ROOT / 'app/map.mjs'
    avenue = ROOT / 'app/revu.mjs'
    origin = 'https://atlas.invalid/'
    areas = json.loads((WEB / 'catalog.json').read_bytes())
    files = {'': (b'<!doctype html><title>Local scope</title>', 'text/html'),
             'base.mjs': (old, 'text/javascript'), 'new.mjs': (src.read_bytes(), 'text/javascript'),
             'revu.mjs': (avenue.read_bytes(), 'text/javascript')}
    for a in areas:
        path = a['id'] + '/map.bin'
        files[path] = ((WEB / 'data' / path).read_bytes(), 'application/octet-stream')

    def local(route):
        if not route.request.url.startswith(origin):
            return route.abort()
        body, mime = files[route.request.url[len(origin):]]
        route.fulfill(body=body, content_type=mime)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium.resolve() if args.chromium else None,
                                     args=FLAGS)
        report = dict(base=BASE, baseSha256=hashlib.sha256(old).hexdigest(), newSha256=signature(src),
                      avenueSha256=signature(avenue),
                      engine=browser.version, catalogSha256=signature(WEB / 'catalog.json'), areas={})
        page = browser.new_page()
        page.route('**/*', local)
        page.goto(origin)
        for a in areas:
            result = page.evaluate(COMPARE, a)
            print(a['id'], {k: [v['changed'], v['max'], v['alpha'], v['exposed'],
                               v['meanMaxChannelChange']] for k, v in result.items() if v['changed']}, flush=True)
            report['areas'][a['id']] = dict(mapSha256=signature(WEB / 'data' / a['id'] / 'map.bin'),
                                           layers=result)
            for layer, delta in result.items():
                if layer in ('phone', 'phoneHeight', 'desktop', 'desktopHeight'):
                    assert delta['exposed'] == delta['alpha'] == 0, (a['id'], layer, delta)
                    assert delta['max'] <= 12 and delta['meanMaxChannelChange'] < .05, (a['id'], layer, delta)
                else:
                    assert delta['changed'] == 0, (a['id'], layer, delta)
        browser.close()
    out = ROOT / ('review/collection' if args.record else 'work/collection')
    out.mkdir(parents=True, exist_ok=True)
    (out / 'render-check.json').write_text(json.dumps(report, indent=2) + '\n')


if __name__ == '__main__':
    run()
