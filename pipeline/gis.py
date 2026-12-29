"""Build a local GeoPackage and GeoTIFFs. Independently read every layer back with GDAL."""
import argparse
from collections import Counter
import gzip
import hashlib
import json
import math
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory

import numpy as np
from osgeo import gdal, ogr, osr

gdal.UseExceptions()
ogr.UseExceptions()
osr.UseExceptions()

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'work/geojson'
REVIEW = ROOT / 'review/collection'
DIST = ROOT / 'dist'
GPKG = 'baja-california-3d.gpkg'


def check(ok, message):
    if not ok:
        raise ValueError(message)


def load(path, digest=None):
    data = path.read_bytes()
    if digest:
        check(hashlib.sha256(data).hexdigest() == digest, path.name)
    return json.loads(gzip.decompress(data) if path.suffix == '.bin' else data)


def pixel_grid(center, hills):
    """The first and last DEM samples are pixel centers, not outer corners."""
    lon, lat = center
    n, half = hills['across'], hills['half']
    sy = 2 * half / ((n - 1) * 111320)
    sx = sy / math.cos(math.radians(lat))
    transform = (lon - n * sx / 2, sx, 0, lat + n * sy / 2, 0, -sy)
    dm = np.cumsum(hills['steps'], dtype=np.int64) + round(10 * hills['low'])
    return transform, (dm.reshape(n, n) / 10).astype('<f4')


def raster(output, area, hills, digest):
    """Write the original, unmasked, north-first sample grid in meters."""
    filename = output / (area['id'] + '.tif')
    n = hills['across']
    transform, values = pixel_grid(area['center'], hills)
    geo = osr.SpatialReference()
    geo.ImportFromEPSG(4326)
    driver = gdal.GetDriverByName('GTiff')
    image = driver.Create(str(filename), n, n, 1, gdal.GDT_Float32,
                          options=['TILED=YES', 'COMPRESS=DEFLATE', 'PREDICTOR=3'])
    image.SetGeoTransform(transform)
    image.SetProjection(geo.ExportToWkt())
    image.SetMetadata({
        'AREA_OR_POINT': 'Point', 'ATLAS_AREA': area['id'], 'ATLAS_MAP_SHA256': digest,
        'SOURCE': 'Mapzen Terrain Tiles, Skadi. Fuente: INEGI, Relieve continental 2016. USGS and NOAA.',
        'PROCESSING': 'Bilinear resampling and rounding to 0.1 m. Unmasked visual context only.',
        'VERTICAL_REFERENCE': 'EGM96, meters',
        'ATTRIBUTION': 'See NOTICES.md and data/' + area['id'] + '/receipt.json',
    })
    image.GetRasterBand(1).SetUnitType('m')
    image.GetRasterBand(1).WriteArray(values)
    image.FlushCache()
    image = None
    reread = gdal.Open(str(filename), gdal.GA_ReadOnly)
    check(reread.GetSpatialRef().GetAuthorityCode(None) == '4326', filename.name)
    check(reread.GetMetadataItem('AREA_OR_POINT') == 'Point', filename.name)
    check(reread.GetMetadataItem('ATLAS_MAP_SHA256') == digest, filename.name)
    check(reread.GetRasterBand(1).GetUnitType() == 'm', filename.name)
    check(np.array_equal(reread.ReadAsArray(), values), filename.name)
    half = hills['half']
    lon, lat = area['center']
    xspan = half / (111320 * math.cos(math.radians(lat)))
    yspan = half / 111320
    for i, j, x, y in [(0.5, 0.5, lon - xspan, lat + yspan),
                       (n / 2, n / 2, lon, lat),
                       (n - 0.5, n - 0.5, lon + xspan, lat - yspan)]:
        u, v = gdal.ApplyGeoTransform(reread.GetGeoTransform(), i, j)
        check(abs(x - u) < 1e-10 and abs(y - v) < 1e-10, filename.name)
    return dict(size=[n, n], samples=n*n, min_m=round(float(values.min()), 1),
                max_m=round(float(values.max()), 1),
                sampleSha256=hashlib.sha256(values.tobytes()).hexdigest())


def package(path, layers):
    for i, (name, info) in enumerate(layers.items()):
        src = BASE / (name + '.geojson')
        check(hashlib.sha256(src.read_bytes()).hexdigest() == info['sha256'], src.name)
        db = gdal.VectorTranslate(
            str(path), str(src), format='GPKG', accessMode='update' if i else None,
            layerName=name, transactionSize=10000,
            geometryType='PROMOTE_TO_MULTI' if name == 'huellas' else None,
            layerCreationOptions=['SPATIAL_INDEX=YES',
                                  'DESCRIPTION=Baja California 3D. See NOTICES.md and exchange.json.'])
        check(db is not None, name)
        db = None
    db = gdal.OpenEx(str(path), gdal.OF_VECTOR | gdal.OF_UPDATE)
    db.SetMetadataItem('ATTRIBUTION', (BASE / 'NOTICES.md').read_text(encoding='utf-8'))
    db.SetMetadataItem('CDLA_2', (BASE / 'licenses/CDLA-Permissive-2.0.txt').read_text(encoding='utf-8'))
    db.SetMetadataItem('SOURCE_MANIFEST', (BASE / 'exchange.json').read_text(encoding='utf-8'))
    db = None
    with sqlite3.connect(path.as_uri() + '?mode=ro', uri=True) as db:
        check(db.execute('PRAGMA integrity_check').fetchall() == [('ok',)], 'SQLite integrity')
        check(not db.execute('PRAGMA foreign_key_check').fetchall(), 'Foreign keys')
        tables = dict(db.execute('SELECT table_name, srs_id FROM gpkg_geometry_columns'))
        check(tables == {name: 4326 for name in layers}, 'SRS table')
        indexes = {k for k, in db.execute(
            "SELECT table_name FROM gpkg_extensions WHERE extension_name='gpkg_rtree_index'")}
        check(indexes == set(layers), 'Spatial indexes')


def ring_order(geometry):
    kind = geometry.GetGeometryType()
    if kind == ogr.wkbMultiPolygon:
        return all(ring_order(g) for g in geometry)
    if kind == ogr.wkbPolygon:
        return all(bool(r.IsClockwise()) == (i > 0) for i, r in enumerate(geometry))
    return True

def compare(path, report, buildings, stops, fixes):
    db = gdal.OpenEx(str(path), gdal.OF_VECTOR)
    check(db.GetMetadataItem('CDLA_2') == (BASE / 'licenses/CDLA-Permissive-2.0.txt').read_text(),
          'CDLA missing')
    check(json.loads(db.GetMetadataItem('SOURCE_MANIFEST')) == report, 'Manifest missing')
    summary, methods = {}, Counter()
    for name, info in report['layers'].items():
        src = gdal.OpenEx(str(BASE / (name + '.geojson')), gdal.OF_VECTOR)
        a, b = src.GetLayer(0), db.GetLayerByName(name)
        check(a.GetFeatureCount() == b.GetFeatureCount() == info['count'], name)
        for layer in (a, b):
            sr = layer.GetSpatialRef()
            check(sr.GetAuthorityCode(None) == '4326', name)
            check(sr.GetDataAxisToSRSAxisMapping() == [2, 1], name)
        ids, areas = set(), Counter()
        for origin, result in zip(a, b, strict=True):
            uid = result['uid']
            check(uid not in ids and origin.items() == result.items(), uid)
            ids.add(uid)
            areas[result['area_id']] += 1
            g, h = origin.GetGeometryRef(), result.GetGeometryRef()
            check(not g.IsEmpty() and g.IsValid() and ring_order(g), uid)
            if name == 'huellas':
                # The package uses a single MultiPolygon column for all footprints.
                if g.GetGeometryType() == ogr.wkbPolygon:
                    g = ogr.ForceToMultiPolygon(g.Clone())
                source, dm, method, kind, coords = buildings.pop(uid)
                check(result['source_id'] == source and result['building'] == kind, uid)
                check(result['height_method'] == method, uid)
                check(result['height_m'] == (dm / 10 if dm is not None else None), uid)
                methods[method] += 1
                check(bool(result['geometry_repaired']) == (uid in fixes), uid)
                if uid in fixes:
                    check(fixes.pop(uid) == coords, uid)
            elif name == 'paradas':
                s = stops.pop(uid)
                check(result['published_m'] == s.get('measuredHeight'), uid)
                check(result['height_source'] == s.get('heightSource'), uid)
                check(list(h.GetPoint_2D()) == s['at'], uid)
                for k in ('lod0', 'lod1'):
                    check((BASE / result[k]).read_bytes() == (DIST / result[k]).read_bytes(), uid)
            check(g.ExportToWkb() == h.ExportToWkb(), uid)
        check(len(ids) == info['count'] and dict(areas) == info['byArea'], name)
        summary[name] = len(ids)
        print(name, len(ids), flush=True)
    check(not buildings and not fixes and not stops, 'Incomplete export')
    return summary, dict(methods)


def run(stage):
    report = load(BASE / 'exchange.json')
    check(report == load(REVIEW / 'exchange.json'), 'Rebuild GeoJSON before conversion')
    catalog = load(DIST / 'catalog.json', report['catalogSha256'])
    fixes = {r['id']: r['halfMetres'] for r in load(BASE / 'repairs.json', report['repairs']['sha256'])}
    buildings, stops, terrains = {}, {}, {}
    for area in catalog:
        slug = area['id']
        receipt = load(BASE / 'data' / slug / 'receipt.json', report['receipts'][slug])
        digest = receipt['map']['sha256']
        data = load(DIST / 'data' / slug / 'map.bin', digest)
        buildings.update({slug + '/' + row[0]: row for row in data['buildings']})
        stops.update({slug + '/' + s['id']: s for s in area['stops']})
        terrains[slug] = raster(stage, area, data['hills'], digest)
    package(stage / GPKG, report['layers'])
    summary, heights = compare(stage / GPKG, report, buildings, stops, fixes)
    return dict(gdal=gdal.VersionInfo('RELEASE_NAME'), layers=summary,
                features=sum(summary.values()), heightMethods=heights,
                rasterCells=sum(v['samples'] for v in terrains.values()), terrain=terrains,
                exchangeSha256=hashlib.sha256((BASE / 'exchange.json').read_bytes()).hexdigest())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record', action='store_true', help='save compact, checked counts')
    args = parser.parse_args()
    with TemporaryDirectory(dir=BASE, prefix='verify-') as folder:
        stage = Path(folder)
        status = run(stage)
        print(status['features'], 'features and', status['rasterCells'], 'raster cells')
        if not args.record and (REVIEW / 'gis.json').exists():
            prior = load(REVIEW / 'gis.json')
            # Container timestamps and GDAL patch versions can differ across machines.
            check(all(prior[k] == value for k, value in status.items() if k != 'gdal'),
                  'GIS dataset differs from recorded review')
        for path in stage.iterdir():
            path.replace(BASE / path.name)
        receipt = json.dumps(status, indent=2, ensure_ascii=False) + '\n'
        (BASE / 'gis.json').write_text(receipt, encoding='utf-8')
        if args.record:
            (REVIEW / 'gis.json').write_text(receipt, encoding='utf-8')


if __name__ == '__main__':
    main()
