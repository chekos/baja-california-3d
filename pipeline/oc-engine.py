"""Visit five native OpenCities targets from a local, prepared static directory without an avatar."""
import argparse
import functools
import http.server
import json
import math
import threading
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from qa import Handler, FLAGS, ROOT, frame, signature

MOUNT = """async place => {
  document.body.innerHTML = '<div id="city" style="position:fixed;inset:0"></div>'
  const { mountCity } = await import('/opencities.js')
  const city = window.testCity = await new Promise((resolve,reject) =>
    mountCity('#city', {place,base:'/places',onReady:resolve,onError:reject}))
  await city.complete()
  city.tour(city.place.landmarks)
  return city.place.landmarks
}"""
SHOW = """async ({n, camera, height}) => {
  const city = testCity, stops = city.place.landmarks, stop = stops[n]
  city.tour(stops, [], stop.id)
  city.show(stop)
  const at=stop.at
  city.setCamera({at,height,facing:(camera[0]+180)%360,distance:camera[1]*1.4,rise:camera[2]*Math.PI/180})
  await city.complete()
  return city.gaze().cam
}"""


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('area')
    cli.add_argument('--chromium', type=Path)
    cli.add_argument('--record', action='store_true')
    args = cli.parse_args()
    area = next(x for x in json.loads((ROOT/'dist/catalog.json').read_text()) if x['id'] == args.area)
    patch = json.loads((ROOT/'review'/args.area/'opencities.json').read_text())
    place = args.area + '-' + patch['sha256'][:12]
    preview = ROOT/'work/oc-preview'/place/'site/public'
    scene = json.loads((preview/'places/mx'/args.area/'scene.json').read_text())
    assert scene['roads'] and scene['land']
    assert len(scene['roads']) == patch['ground']['roads']
    if 'pierSegments' in patch['ground']:
        assert len(scene['piers']) == patch['ground']['pierSegments'] + patch['ground']['pierPolygons']
    folder = ROOT/'work/oc-tour'/args.area
    folder.mkdir(exist_ok=True, parents=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1',0), functools.partial(Handler,directory=str(preview)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    site = 'http://127.0.0.1:' + str(server.server_address[1])
    errors, sights, details = [], [], set()
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=args.chromium.resolve() if args.chromium else None, args=FLAGS)
            p = b.new_page(viewport={'width':780,'height':540},reduced_motion='reduce')
            p.route('**/*', lambda r: r.continue_() if urlsplit(r.request.url).netloc==urlsplit(site).netloc
                    else r.abort('blockedbyclient'))
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('response',lambda res: details.add(urlsplit(res.url).path.rsplit('/',1)[-1])
                 if '/near/' in res.url and res.ok else None)
            p.goto(site+'/places/index.json')
            stops=p.evaluate(MOUNT,'mx/'+area['id'])
            assert [s['id'] for s in stops]==[s['osm'] for s in area['stops']]
            foundations={m['name']:m['foot']/10 for m in scene['models']}
            for i, s in enumerate(area['stops']):
                # Use the model's decimeter foundation in the prepared scene. The
                # default nine-point average can miss a small site on a hillside.
                aim=round(foundations[s['id']]+s.get('focus',[0,6,0])[1],3)
                pose=p.evaluate(SHOW,dict(n=i,camera=s['camera'],height=aim))
                p.wait_for_function('id => testCity.spotOf(id) !== null',arg=s['osm'],timeout=45000)
                frame(p)
                at=p.evaluate('id => testCity.spotOf(id)',s['osm'])
                delta=math.hypot((at[0]-pose['at'][0])*111320,
                                 (at[1]-pose['at'][1])*111320*math.cos(math.radians(at[0])))
                assert delta < 150, (s['id'],at,pose)
                frame(p)
                shot=folder/(s['id']+'.jpg')
                p.screenshot(path=str(shot),type='jpeg',quality=80,timeout=45000)
                sights.append(dict(id=s['osm'], name=s['name'], targetLatLon=stops[i]['at'],
                                    engineLatLon=at, focusHeightM=aim, centerDifferenceM=round(delta,2)))
                print(sights[-1],flush=True)
            assert not errors,errors
            assert all(any(name in details for name in [s['id']+'.bin',s['id']+'-small.bin'])
                       for s in area['stops']), details
            report=dict(mapLayers={name:len(scene[name]) for name in ['roads','green','land','water','piers']},
                        place='mx/'+area['id'],engine='Chromium '+b.version+' · SwiftShader',
                        method='mountCity, tour, show, setCamera, complete, spotOf. No avatar or badge.',
                        viewport=[780,540],sights=sights,nearResponses=sorted(details),
                        patchReceiptSha256=signature(ROOT/'review'/args.area/'opencities.json'))
            b.close()
        output = (ROOT/'review'/args.area if args.record else folder) / 'engine.json'
        captures={}
        for stop in area['stops']:
            photo=folder/(stop['id']+'.jpg')
            name='opencities-'+stop['id']+'.jpg'
            if args.record:
                (output.parent/name).write_bytes(photo.read_bytes())
                captures[name]=signature(photo)
        if args.record:
            report['captures']=captures
        output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        print('5/5 targets',sorted(details))
    finally:
        server.shutdown()


if __name__ == '__main__':
    run()
