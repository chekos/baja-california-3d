"""Match the atlas' own detailed GLBs to the cited, versioned OSM controls."""
import argparse
import json
import numpy as np
import shapely as sh

from controls import OUT, PINS, objects
from mesh_plan import read_mesh, local_geometry, shadow
from setup import ROOT, sha

ORIGIN = sh.Point(0, 0)
HERO = {
    'Domo': ['w32455876'],
    'Vasos de la fuente': ['w546464907', 'w546464908'],
    'El Cubo': ['w685729073'],
}


def controls():
    dataset = json.loads(OUT.read_bytes())
    data = {o['id']: o for o in dataset['features']}
    if len(data) != len(dataset['features']) or set(data) != set(objects()) or dataset['source'] != PINS['osm']:
        raise ValueError('Control list or epoch changed')
    for key, tags in objects().items():
        if not all(data[key]['properties'].get(k) == v for k, v in tags.items()):
            raise ValueError(f'Changed OSM object {key}')
    return data


def role(feature):
    p = feature['properties']
    return {'Point': 'point', 'LineString': 'line',
            'Polygon': 'building' if 'building' in p or 'building:part' in p
            else 'water' if p.get('natural') == 'water' else 'site'}[feature['geometry']['type']]


def bounds(g):
    return [round(v, 3) for v in g.bounds]


def component(model, mapped, keys):
    # Only compare specifically named parts. This is a 2D projection, not an
    # estimate of physical dimensions or an independent accuracy survey.
    overlap = model.intersection(mapped).area
    return dict(osm=keys, modelBoundsM=bounds(model), mappedBoundsM=bounds(mapped),
                centroidSeparationM=round(model.centroid.distance(mapped.centroid), 3),
                projectedM2=round(model.area, 2), mappedM2=round(mapped.area, 2),
                overlapM2=round(overlap, 2),
                intersectionOverUnion=round(overlap / (model.area + mapped.area - overlap), 5))


def project(area, stop, ids, asset, features):
    key = stop['id']
    if (ids[0] != stop['osm'] or asset['center'] != stop['at'] or
            asset['units'] != 'm' or asset['up'] != 'Y' or asset['base_y'] != 0):
        raise ValueError(f'Check frame for {key}')
    path = ROOT / 'dist/data' / area['id'] / key / 'lod1.glb'
    level = next(v for v in asset['levels'] if v['file'] == path.name)
    digest = sha(path)
    if digest != level['sha256']:
        raise ValueError(f'Unexpected GLB for {key}. Check the model and rebuild its receipt.')
    layers = read_mesh(path)
    triangles = np.concatenate(list(layers.values()))
    if len(triangles) != level['triangles']:
        raise ValueError('Inconsistent triangle count')
    upper_cut = .65 * float(np.max(triangles[:, :, 1]))
    bands = [shadow(triangles), shadow(triangles, 2), shadow(triangles, upper_cut)]
    if upper_cut <= 2 or any(x.is_empty or not x.is_valid for x in bands):
        raise ValueError(f'Review projection thresholds for {key}')
    refs = {k: local_geometry(features[k], stop, area['center'][1]) for k in ids}
    types = {k: role(features[k]) for k in ids}
    parts = {}
    matches = {}
    if (area['id'], key) == ('tijuana', 'cecut'):
        for title, keys in HERO.items():
            parts[title] = shadow(layers[title])
            mapped = sh.union_all([refs[k] for k in keys])
            matches[title] = component(parts[title], mapped, keys)
    record = dict(id=key, name=stop['name'], lonLat=stop['at'], glbSha256=digest,
                  triangles=len(triangles), primary=ids[0], heightStatus=asset['heightStatus'],
                  controls={k: dict(role=types[k], distanceFromAnchorM=round(ref.distance(ORIGIN), 3))
                            for k, ref in refs.items()},
                  modelBoundsM=bounds(bands[0]), upperBandModelM=round(upper_cut, 3),
                  planAreaM2=[round(b.area, 2) for b in bands], components=matches)
    return dict(record=record, bands=bands, refs=refs, roles=types, parts=parts)


def areas(features):
    places = [json.loads(file.read_bytes()) for file in (ROOT / 'places').glob('*.json')]
    for area in sorted(places, key=lambda v: v['order']):
        if area.get('extract'):
            continue  # Independent state snapshots use town_alignment.py.
        key = area['id']
        ids = json.loads((ROOT / 'sources' / key / 'anchors.json').read_bytes())['stops']
        assets = json.loads((ROOT / 'review' / key / 'assets.json').read_bytes())['assets']
        by_id = {s['id']: s for s in assets}
        yield area, [project(area, s, ids[s['id']], by_id[s['id']], features) for s in area['stops']]


def generate(out):
    from plates import campus, plate
    out.mkdir(parents=True, exist_ok=True)
    features = controls()
    report = dict(version=1, epoch=PINS['osm'], attribution='© OpenStreetMap contributors',
                  dataLicense='ODbL-1.0', controlSha256=sha(OUT), controls=len(features),
                  axes=['east', 'south'], unit='metre', projection='atlas local, north up',
                  layers=['full geometry', 'at or above 2 m', 'at or above 65% of model height'],
                  caveat='Plan agreement only. No independent survey or height inference.',
                  areas=[], plates={})
    outputs = {}
    for area, rows in areas(features):
        key = area['id']
        report['areas'].append(dict(id=key, latitude=area['center'][1], stops=[r['record'] for r in rows]))
        if key == 'tijuana':
            outputs['cecut.svg'] = campus(next(r for r in rows if r['record']['id'] == 'cecut'))
        outputs[key+'.svg'] = plate(area, rows)
        print(key, len(rows), 'plans')
    for name, drawing in outputs.items():
        path = out / name
        path.write_bytes(drawing.encode())
        report['plates'][name] = dict(sha256=sha(path), bytes=path.stat().st_size)
    (out / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print('Saved', len(outputs), 'plates and their source report')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--record', action='store_true', help='Refresh committed review files')
    args = cli.parse_args()
    generate(ROOT / ('review' if args.record else 'work') / 'alignment')
