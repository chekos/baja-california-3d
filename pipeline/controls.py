"""Extract only the public OSM objects cited as landmark controls, in WGS 84."""
import argparse
import json
from pathlib import Path

import osmium
from shapely.geometry import LinearRing, shape

from setup import ROOT, PINS, sha

OUT = ROOT / 'sources/landmark-controls.geojson'
KEYS = ('building', 'building:part', 'amenity', 'natural', 'man_made', 'landuse', 'highway',
        'leisure', 'waterway', 'tourism', 'historic')


def objects(area=None):
    result = {}
    for path in sorted((ROOT / 'sources').glob('*/anchors.json')):
        anchor = json.loads(path.read_bytes())
        spec = json.loads((ROOT/'places'/(path.parent.name+'.json')).read_text())
        pin = PINS['stateExtracts'][spec['extract']] if spec.get('extract') else PINS['osm']
        if anchor['osm'] != pin or anchor['area'] != spec['id']:
            raise ValueError(f'Different source epoch or area in {path}')
        if (area and area != spec['id']) or (not area and spec.get('extract')):
            continue
        for key, info in anchor['objects'].items():
            if result.setdefault(key, info) != info:
                raise ValueError(f'Inconsistent version for {key}')
    return dict(sorted(result.items()))


def extract(pbf, area=None):
    pin = PINS['stateExtracts'][area['extract']] if area else PINS['osm']
    if sha(pbf) != pin['sha256']:
        raise ValueError('Expected the reviewed OSM snapshot')
    reviewed = objects(area['id'] if area else None)
    features, ways, coords = {}, {}, {}

    def feature(obj, key):
        if reviewed[key]['version'] != obj.version:
            raise ValueError(f'Wrong object version for {key}')
        tags = {k: obj.tags[k] for k in KEYS if k in obj.tags}
        return dict(type='Feature', id=key, properties={**reviewed[key], **tags})

    wanted = [int(k[1:]) for k in reviewed if k.startswith('w')]
    for obj in osmium.FileProcessor(pbf, osmium.osm.WAY).with_filter(osmium.filter.IdFilter(wanted)):
        key = 'w' + str(obj.id)
        features[key] = feature(obj, key)
        ways[key] = [node.ref for node in obj.nodes]

    nodes = {int(k[1:]) for k in reviewed if k.startswith('n')}
    nodes.update(n for refs in ways.values() for n in refs)
    for obj in osmium.FileProcessor(pbf, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(sorted(nodes))):
        coords[obj.id] = [obj.location.lon, obj.location.lat]
        key = 'n' + str(obj.id)
        if key in reviewed:
            features[key] = feature(obj, key)
            features[key]['geometry'] = dict(type='Point', coordinates=coords[obj.id])
    for key, refs in ways.items():
        points = [coords[node] for node in refs]
        tags = features[key]['properties']
        # A closed path is still linework. Keep it separate from the site.
        area = len(refs) > 3 and refs[0] == refs[-1] and 'highway' not in tags
        if area and not LinearRing(points).is_ccw:
            points.reverse()
        features[key]['geometry'] = dict(type='Polygon' if area else 'LineString',
                                         coordinates=[points] if area else points)
    if any(not shape(f['geometry']).is_valid for f in features.values()):
        raise ValueError('Invalid control geometry')
    if set(features) != set(reviewed):
        raise ValueError('Missing cited features')
    return dict(type='FeatureCollection', attribution='© OpenStreetMap contributors',
                license='https://opendatacommons.org/licenses/odbl/1-0/',
                source=pin, features=[features[key] for key in reviewed])


def encode(data):
    return (json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n').encode()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--pbf', type=Path)
    cli.add_argument('--area', choices=sorted(file.stem for file in (ROOT/'places').glob('*.json')
                                              if json.loads(file.read_text()).get('extract')))
    cli.add_argument('--record', action='store_true')
    args = cli.parse_args()
    area = json.loads((ROOT/'places'/(args.area+'.json')).read_text()) if args.area else None
    source = area['extract'] if area else 'baja'
    pbf = args.pbf or ROOT/'.cache'/(source+'.osm.pbf')
    result = extract(pbf,area)
    output = ROOT/'sources' if args.record else ROOT/'work/controls'
    destination = output/(args.area or '')/OUT.name
    destination.parent.mkdir(exist_ok=True, parents=True)
    destination.write_bytes(encode(result))
    print(len(result['features']), 'control features', sha(destination))


if __name__ == '__main__':
    main()
