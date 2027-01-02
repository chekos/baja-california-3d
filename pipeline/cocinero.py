"""Extract one attributed OSM point from the same pinned regional snapshot as Mexicali."""
import argparse
import hashlib
import json
from pathlib import Path
import osmium

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'sources/mexicali/cocinero.geojson'
PIN = json.loads((ROOT / 'pipeline/versions.json').read_text())['osm']
NODE = 13648432432


def extract(path):
    with path.open('rb') as stream:
        digest = hashlib.file_digest(stream, 'sha256').hexdigest()
    if digest != PIN['sha256']:
        raise ValueError('Use the pinned Baja extract, not a newer latest.osm.pbf')
    for n in osmium.FileProcessor(path, osmium.osm.NODE):
        if n.id != NODE:
            continue
        # Only the three tags needed to identify the work. No user or inscription fields.
        return {
            'type': 'Feature', 'id': f'n{n.id}',
            'geometry': {'type': 'Point', 'coordinates': [n.location.lon, n.location.lat]},
            'properties': {
                'source': '© OpenStreetMap contributors', 'license': 'ODbL-1.0',
                'url': f'https://www.openstreetmap.org/node/{n.id}/history/{n.version}',
                'sha256': digest, 'asOf': PIN['asOf'], 'version': n.version,
                'timestamp': n.timestamp.isoformat().replace('+00:00', 'Z'),
                'tags': {k: n.tags[k] for k in ('name', 'historic', 'wikidata')},
                'hasHeight': 'height' in n.tags, 'hasDirection': 'direction' in n.tags
            }
        }
    raise ValueError('Missing landmark in pinned extract')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pbf', type=Path, default=ROOT / '.cache/baja.osm.pbf')
    parser.add_argument('--record', action='store_true')
    args = parser.parse_args()
    feature = extract(args.pbf)
    if args.record:
        OUTPUT.write_text(json.dumps(feature, indent=2, ensure_ascii=False) + '\n')
    if feature != json.loads(OUTPUT.read_text()):
        raise ValueError('Committed source control does not match pinned point')
    print(feature['id'], feature['geometry']['coordinates'], feature['properties']['sha256'])
