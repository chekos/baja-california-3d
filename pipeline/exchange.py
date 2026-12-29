"""Recreate the atlas as open, georeferenced layers for desktop GIS and games."""
import argparse
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
import re
import shutil
from tempfile import TemporaryDirectory

import shapely as sh
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, shape

from capture import projection

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / 'review/collection'
DIST = ROOT / 'dist'
WORK = ROOT / 'work'
OSM = '© OpenStreetMap contributors, ODbL 1.0 · https://www.openstreetmap.org/copyright'
ODBL = 'https://opendatacommons.org/licenses/odbl/1-0/'
MAP = 'https://www.openstreetmap.org/'
# Enough digits to preserve intersections. Input coordinates are on a 0.5 m grid.
DIGITS = 8


def checked(ok, reason):
    if not ok:
        raise ValueError(reason)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def compact(value):
    return json.dumps(value, allow_nan=False, ensure_ascii=False, separators=(',', ':'))


def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, allow_nan=False, indent=2) + '\n',
                    encoding='utf-8')


def geometry_parts(geom):
    """Extract polygonal faces and report line or point remnants separately."""
    if isinstance(geom, Polygon):
        return ([] if geom.is_empty else [geom]), []
    if hasattr(geom, 'geoms'):
        polygons, remnants = [], []
        for part in geom.geoms:
            p, r = geometry_parts(part)
            polygons.extend(p)
            remnants.extend(r)
        return polygons, remnants
    return [], [geom.geom_type]


def repair(geom, key):
    if geom.is_valid and not geom.is_empty:
        return geom, None
    reason = sh.is_valid_reason(geom).split('[')[0]
    faces, remnants = geometry_parts(sh.make_valid(geom, method='linework'))
    checked(faces, f'{key} has no area after validation')
    result = faces[0] if len(faces) == 1 else MultiPolygon(faces)
    checked(result.is_valid and result.area > 0, f'{key} repair failed')
    return result, dict(id=key, reason=reason, faces=len(faces), nonArea=remnants)


class Grid:
    def __init__(self, center):
        self.back = projection(center)[1]

    def lonlat(self, east, north):
        lon, lat = self.back(east, north)
        return round(lon, DIGITS), round(lat, DIGITS)

    def ring(self, values):
        return [self.lonlat(x, y) for x, y in values]

    def linestring(self, flat):
        return LineString(self.ring(zip(flat[::2], flat[1::2], strict=True)))

    def polygon(self, flat, key, ledger=None):
        pairs = list(zip(flat[::2], flat[1::2], strict=True))
        checked(pairs and pairs[0] == pairs[-1], f'{key} unclosed ring')
        local, log = repair(Polygon(pairs), key)
        if log:
            checked(ledger is not None, f'{key} unexpected invalid surface')
            log['halfMetres'] = flat
            ledger.append(log)

        def convert(p):
            return Polygon(self.ring(p.exterior.coords),
                           [self.ring(r.coords) for r in p.interiors])

        if isinstance(local, Polygon):
            result = convert(local)
        else:
            result = MultiPolygon([convert(p) for p in local.geoms])
        # Repair happened on the integer grid. Never repair a second time in degrees.
        checked(result.is_valid and result.area > 0, f'{key} invalid after conversion')
        return sh.orient_polygons(result), bool(log)


def write_layer(folder, name, records, credits):
    """Stream one RFC 7946 collection. Retain both Feature.id and a join field."""
    dest = folder / (name + '.geojson')
    meta = dict(type='FeatureCollection', name=name, attribution=credits, license=ODBL)
    types, counts, keys = Counter(), Counter(), set()
    west, south, east, north = 180, 90, -180, -90
    with dest.open('w', encoding='utf-8', newline='\n') as out:
        out.write(compact(meta)[:-1] + ',"features":[\n')
        for key, geometry, properties in records:
            checked(key not in keys, f'{name} duplicate {key}')
            checked(geometry.is_valid and not geometry.is_empty, f'{key} invalid')
            x0, y0, x1, y1 = geometry.bounds
            checked(-180 <= x0 <= x1 <= 180 and -90 <= y0 <= y1 <= 90, f'{key} bounds')
            west, south, east, north = min(west, x0), min(south, y0), max(east, x1), max(north, y1)
            if keys:
                out.write(',\n')
            record = dict(type='Feature', id=key, properties=dict(uid=key, **properties))
            out.write(compact(record)[:-1] + ',"geometry":' + sh.to_geojson(geometry) + '}')
            types[geometry.geom_type] += 1
            counts[properties['area_id']] += 1
            keys.add(key)
        checked(keys, f'{name} empty')
        bbox = [west, south, east, north]
        out.write('\n],"bbox":' + compact(bbox) + '}\n')
    return dict(count=len(keys), geometry=dict(types), byArea=dict(counts), bbox=bbox,
                bytes=dest.stat().st_size, sha256=sha(dest))


def verify(path, info):
    checked(path.is_file() and sha(path) == info['sha256'], f'{path.name} digest mismatch')


def read_area(area, folder):
    slug = area['id']
    checked(re.fullmatch('[a-z][a-z0-9-]*', slug), 'Invalid area id')
    data = DIST / 'data' / slug
    receipt = data / 'receipt.json'
    checked(receipt.read_bytes() == (ROOT / 'review' / slug / 'assets.json').read_bytes(),
            f'{slug} data differ from reviewed receipt, run npm run receipts and review first')
    r = json.loads(receipt.read_bytes())
    checked(r['id'] == slug and r['stats'] == area['stats'], f'{slug} receipt mismatch')
    verify(data / 'map.bin', r['map'])
    spec = ROOT / 'places' / (slug + '.json')
    verify(spec, r['index'])
    checked(all(area[k] == v for k, v in json.loads(spec.read_bytes()).items()),
            f'{slug} stale catalog')
    target = folder / 'data' / slug
    target.mkdir(parents=True)
    shutil.copyfile(receipt, target / 'receipt.json')
    models = {}
    for model in r['assets']:
        key = model['id']
        checked(re.fullmatch('[a-z][a-z0-9-]*', key), key)
        models[key] = model
        (target / key).mkdir()
        for level in model['levels']:
            filename = level['file']
            checked(filename in ('lod0.glb', 'lod1.glb'), filename)
            verify(data / key / filename, level)
            shutil.copyfile(data / key / filename, target / key / filename)
    m = json.loads(gzip.decompress((data / 'map.bin').read_bytes()))
    checked(m['version'] == 1 and m['center'] == area['center'] and m['reach'] == area['reach'],
            f'{slug} unsupported map')
    return area, m, Grid(m['center']), models


def source_link(ref):
    kind = {'w': 'way', 'n': 'node', 'r': 'relation'}[ref[0]]
    return f'{MAP}{kind}/{ref[1:]}'


def stops(areas):
    for a, _, _, assets in areas:
        for index, stop in enumerate(a['stops'], 1):
            slug, sid = a['id'], stop['id']
            key = f'{slug}/{sid}'
            model = assets[sid]
            height = stop.get('measuredHeight')
            checked(model['center'] == stop['at'] and model['name'] == stop['name'], key)
            checked(model.get('height_m') == height and (height is None or stop.get('heightSource')), key)
            checked(model['license'] == 'MIT' and model['up'] == 'Y', key)
            yield key, Point(stop['at']), dict(
                area_id=slug, area=a['name'], area_kind=a['kind'], area_order=a['order'],
                stop_id=sid, stop_order=index, name=stop['name'], district=stop['district'],
                osm_id=stop['osm'], osm_url=source_link(stop['osm']), published_m=height,
                height_source=stop.get('heightSource'), reference=stop['sources'][0],
                description=stop['text'], checked=a['checked'],
                lod0=f'data/{key}/lod0.glb', lod1=f'data/{key}/lod1.glb',
                model_license='MIT', data_license='ODbL-1.0')

def footprints(areas, repairs):
    for a, m, grid, _ in areas:
        slug = a['id']
        for ref, dm, method, kind, flat in m['buildings']:
            key = f'{slug}/{ref}'
            geom, fixed = grid.polygon(flat, key, repairs)
            checked((method == 'unknown') == (dm is None), key)
            checked(ref[0] in 'wm' and method in a['stats']['heights'], key)
            yield key, geom, dict(area_id=slug, source_id=ref,
                                  source='OSM' if ref.startswith('w') else 'Microsoft',
                                  building=kind, height_m=dm / 10 if dm is not None else None,
                                  height_method=method, geometry_repaired=fixed)


def roads(areas):
    for a, m, grid, _ in areas:
        parts = Counter()
        for ref, highway, name, flat, bridge in m['roads']:
            parts[ref] += 1
            key = f"{a['id']}/{ref}.{parts[ref]}"
            yield key, grid.linestring(flat), dict(area_id=a['id'], osm_id=ref,
                                                   part=parts[ref], highway=highway,
                                                   name=name or None, bridge=bool(bridge))


def trees(areas):
    for a, m, grid, _ in areas:
        for node, x, y, palm in m['trees']:
            ref = f'n{node}'
            yield f"{a['id']}/{ref}", Point(grid.lonlat(x, y)), dict(
                area_id=a['id'], osm_id=ref, palm_tag=bool(palm))


def ground(areas, waterways):
    for a, m, grid, _ in areas:
        for ref, tags, flat in m['ground']:
            key = f"{a['id']}/{ref}"
            props = dict(area_id=a['id'], osm_id=ref, name=tags.get('name'))
            if waterways and tags.get('waterway'):
                yield key, grid.linestring(flat), dict(
                    **props, waterway=tags['waterway'], intermittent=tags.get('intermittent'))
            elif not waterways and tags.get('landuse') in ('vineyard', 'orchard'):
                yield key, grid.polygon(flat, key)[0], dict(**props, landuse=tags['landuse'])


def coast(areas):
    for a, m, grid, _ in areas:
        for index, flat in enumerate(m.get('sea', []), 1):
            key = f"{a['id']}/sea.{index}"
            yield key, grid.polygon(flat, key)[0], dict(area_id=a['id'], part=index)


def windows(areas):
    for a, m, grid, _ in areas:
        r = m['reach'] * 2
        flat = m.get('coverage', [-r, -r, r, -r, r, r, -r, r, -r, -r])
        poly, _ = grid.polygon(flat, a['id'])
        checked(all(poly.covers(Point(stop['at'])) for stop in a['stops']), a['id'])
        yield a['id'], poly, dict(area_id=a['id'], name=a['name'], kind=a['kind'],
                                  scope=a['scope'], national_clip='coverage' in m,
                                  square_side_m=2 * a['reach'], official=False)


def planning(areas, settlements):
    for a, m, _, _ in areas:
        if 'sector' not in m:
            continue
        slug = a['id']
        source = ROOT / 'sources' / slug / 'sector.geojson'
        verify(source, a['planning'])
        sector, *towns = json.loads(source.read_bytes())['features']
        p = sector['properties']
        geom = sh.orient_polygons(shape(sector['geometry']))
        if not settlements:
            yield slug + '/sector', geom, dict(
                area_id=slug, name=p['name'], year=p['year'], source=p['source'],
                scope=p['scope'], official=False)
            continue
        visible = {s['node']: s for s in m['sector']['settlements']}
        for town in towns:
            props = town['properties']
            node = props['node']
            point = shape(town['geometry'])
            if node not in visible:
                continue
            checked(geom.covers(point) == visible[node]['within2018'] == props['within2018'], node)
            yield f'{slug}/n{node}', point, dict(
                area_id=slug, name=props['name'], osm_id=f'n{node}', within_2018=props['within2018'])


def generate(folder):
    catalog = DIST / 'catalog.json'
    entries = json.loads(catalog.read_bytes())
    areas = [read_area(a, folder) for a in entries]
    layer = {}
    repairs = []
    credits = [OSM, 'Cartografía derivada · Baja California 3D']
    sources = {a['id']: sha(folder / 'data' / a['id'] / 'receipt.json') for a in entries}
    extras = []
    for slug in sources:
        for line in json.loads((folder / 'data' / slug / 'receipt.json').read_bytes())['credits']:
            if line.startswith(('Microsoft ', 'Google Research,')) and line not in extras:
                extras.append(line)
    for name, records, additional in [
        ('paradas', stops(areas), ['Modelos originales MIT · ver LICENSE y data/<area>/receipt.json']),
        ('ventanas', windows(areas), []),
        ('vialidades', roads(areas), []),
        ('arboles', trees(areas), []),
        ('parcelas', ground(areas, False), []),
        ('cauces', ground(areas, True), []),
        ('mar', coast(areas), []),
        ('sector-2018', planning(areas, False), ['IMIP Ensenada · interpretación de la tabla 1 de 2018']),
        ('localidades', planning(areas, True), ['Clasificación frente al perímetro aproximado de 2018']),
        ('huellas', footprints(areas, repairs), extras),
    ]:
        attribution = credits[1:] if name == 'sector-2018' else credits
        layer[name] = write_layer(folder, name, records, attribution + additional)
        print(name, layer[name]['count'], flush=True)
    for a in entries:
        for key, stats in [('huellas', 'footprints'), ('vialidades', 'roads'),
                           ('arboles', 'mappedTrees'), ('paradas', 'models')]:
            checked(layer[key]['byArea'].get(a['id'], 0) == a['stats'][stats], key)
    save(folder / 'repairs.json', repairs)
    for file in ('NOTICES.md', 'LICENSE', 'licenses/CDLA-Permissive-2.0.txt'):
        (folder / file).parent.mkdir(exist_ok=True)
        shutil.copyfile(ROOT / file, folder / file)
    return dict(version=1, crs='OGC:CRS84', axes=['longitude', 'latitude'],
                catalogSha256=sha(catalog), receipts=sources, layers=layer,
                repairs=dict(software=f'Shapely {sh.__version__} / GEOS {sh.geos_version_string}',
                             method='linework, retain polygonal parts', count=len(repairs),
                             withNonArea=sum(bool(r['nonArea']) for r in repairs),
                             byArea=dict(Counter(r['id'].split('/')[0] for r in repairs)),
                             sha256=sha(folder / 'repairs.json')))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record', action='store_true', help='refresh small review copies')
    args = parser.parse_args()
    WORK.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=WORK, prefix='exchange-') as temp:
        stage = Path(temp)
        report = generate(stage)
        save(stage / 'exchange.json', report)
        output = WORK / 'geojson'
        output.mkdir(exist_ok=True)
        if not args.record and (REVIEW / 'exchange.json').exists():
            verify(REVIEW / 'paradas.geojson', report['layers']['paradas'])
            checked(json.loads((REVIEW / 'exchange.json').read_bytes()) == report,
                    'Layers differ from the recorded build')
        for file in stage.rglob('*'):
            if file.is_file():
                dest = output / file.relative_to(stage)
                dest.parent.mkdir(parents=True, exist_ok=True)
                file.replace(dest)
        if args.record:
            for name in ('paradas.geojson', 'exchange.json'):
                shutil.copyfile(output / name, REVIEW / name)
        print(report['repairs'])


if __name__ == '__main__':
    main()
