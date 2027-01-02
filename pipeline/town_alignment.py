"""Check town installations against the exact OSM geometries and compiled meshes.

Run controls.py --area NAME --record first for a reviewed source update. This
comparison measures plan agreement only. It cannot check heights or the age of
a structure. A point, park, pitch or aqueduct is not a building outline.
"""
import argparse
import json

import shapely as sh

from alignment import project
from setup import PINS, ROOT, sha


def measure(area):
    key = area['id']
    folder = ROOT/'sources'/key
    pin = PINS['stateExtracts'][area['extract']]
    anchors = json.loads((folder/'anchors.json').read_text())
    review = ROOT/'review'/key
    assets = json.loads((review/'assets.json').read_text())['assets']
    by_id = {s['id']: s for s in assets}
    path = folder/'landmark-controls.geojson'
    controls = json.loads(path.read_text())
    geometries = {o['id']: o for o in controls['features']}
    if controls['source'] != pin or anchors['osm'] != pin:
        raise ValueError('Different extracts')
    if set(geometries) != set(anchors['objects']) or len(geometries) != len(controls['features']):
        raise ValueError('Unexpected control geometry')
    for obj,info in anchors['objects'].items():
        f = geometries[obj]
        if any(f['properties'].get(k) != v for k,v in info.items()) or not sh.geometry.shape(f['geometry']).is_valid:
            raise ValueError('Object version or geometry changed')
    out = []
    for stop in area['stops']:
        sid = stop['id']
        ids = anchors['stops'][sid]
        result = project(area,stop,ids,by_id[sid],geometries)
        record = result['record']
        site = result['refs'][stop['osm']]
        role = result['roles'][stop['osm']]
        solid = result['bands'][0]
        if role == 'building':
            buildings = [g for k,g in result['refs'].items() if result['roles'][k]=='building']
            mapped = sh.union_all(buildings)
            # The mesh projection uses a 1 mm snap grid. Give the mapped
            # ring the same precision to avoid a rounding excess at a seam.
            mapped = sh.set_precision(mapped,.001)
            overlap = solid.intersection(mapped).area
            detail = {'mappedM2':round(mapped.area,2),'projectedM2':round(solid.area,2),
                      'intersectionM2':round(overlap,2),'centroidSeparationM':round(solid.centroid.distance(mapped.centroid),2)}
        elif role == 'site':
            detail = {'siteM2':round(site.area,2),'modelInsideSiteM2':round(site.intersection(solid).area,2)}
        elif role == 'line':
            detail = {'mappedLengthM':round(site.length,2),'lineInsideProjectionM':round(site.intersection(solid).length,2)}
        else:
            detail = {'pointInsideProjection':solid.covers(site)}
        out.append({'id':sid,'glbSha256':record['glbSha256'],'primary':stop['osm'],'role':role,
                    'heightStatus':record['heightStatus'],'controls':record['controls'],
                    'boundsM':record['modelBoundsM'],'comparison':detail})
        print(key,sid,role,detail)
    return dict(area=key,sourceSha256=pin['sha256'],geometrySha256=sha(path),
                caution='Top-down LOD1 outline including steps and roofs. No surveyed heights, imagery or building inference from point, site or line.',
                stops=out)


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record',action='store_true')
    args=parser.parse_args()
    for f in sorted((ROOT/'places').glob('*.json')):
        area=json.loads(f.read_text())
        if not area.get('streetTour'):
            continue
        dest=ROOT/'review'/area['id']/'alignment.json'
        report=measure(area)
        if args.record:
            dest.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        if report!=json.loads(dest.read_text()):
            raise ValueError(f'Check changes in {dest}')
