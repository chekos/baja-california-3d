"""Small exchange fixtures independent of dist/ or any network connection."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
from exchange import Grid, footprints, roads, write_layer
from shapely.geometry import Point, shape


class ExchangeTest(unittest.TestCase):
    def setUp(self):
        self.grid = Grid([-117, 32])

    def test_longitude_latitude_and_axis_directions(self):
        self.assertEqual(self.grid.lonlat(0, 0), (-117, 32))
        self.assertEqual(self.grid.lonlat(0, 222640), (-117, 33))
        self.assertAlmostEqual(self.grid.lonlat(188812, 0)[0], -116, places=3)

    def test_intersection_splits_faces_preserves_exact_input(self):
        bow = [0, 0, 12, 12, 12, 0, 0, 12, 0, 0]
        log = []
        poly, repaired = self.grid.polygon(bow, 'a/w1', log)
        self.assertTrue(repaired)
        self.assertEqual(log[0]['halfMetres'], bow)
        self.assertEqual(log[0]['id'], 'a/w1')
        self.assertEqual(log[0]['faces'], 2)
        self.assertEqual(len(poly.geoms), 2)
        self.assertTrue(poly.is_valid)
        self.assertTrue(all(g.exterior.is_ccw for g in poly.geoms))

    def test_line_remnant_is_logged(self):
        log = []
        poly, repaired = self.grid.polygon(
            [0, 0, 0, 10, 12, 10, 12, 0, 18, 0, 12, 0, 0, 0], 'a/w2', log)
        self.assertTrue(repaired)
        self.assertEqual(log[0]['nonArea'], ['LineString'])
        self.assertEqual(poly.geom_type, 'Polygon')
        self.assertTrue(poly.exterior.is_ccw)

    def test_collapsed_unclosed_and_malformed_do_not_create_fake_shapes(self):
        for bad in ([0, 0, 5, 0, 10, 0, 0, 0], [0, 0, 0, 10, 10, 10], [0, 0, 0, 0, 1]):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                self.grid.polygon(bad, 'a/w1', [])

    def test_handling_fragments_and_null_height(self):
        a = {'id': 'area', 'stats': {'heights': {'unknown': 1, 'ml': 1}}}
        flat = [0, 0, 0, 20, 20, 20, 20, 0, 0, 0]
        data = {'roads': [['w123', 'path', 'Nombre', [0, 0, 2, 2], 0],
                          ['w123', 'path', 'Nombre', [6, 6, 8, 8], 1]],
                'buildings': [['w1', None, 'unknown', 'yes', flat], ['m123', 46, 'ml', 'yes', flat]]}
        areas = [(a, data, self.grid, {})]
        links = list(roads(areas))
        self.assertEqual([u for u, _, _ in links], ['area/w123.1', 'area/w123.2'])
        self.assertEqual([p['osm_id'] for _, _, p in links], ['w123', 'w123'])
        self.assertEqual([p['bridge'] for _, _, p in links], [False, True])
        parts = list(footprints(areas, []))
        self.assertEqual([p['height_m'] for _, _, p in parts], [None, 4.6])
        self.assertEqual([p['source'] for _, _, p in parts], ['OSM', 'Microsoft'])
        self.assertTrue(all(not p['geometry_repaired'] for _, _, p in parts))
        data['buildings'][0][1] = 0
        with self.assertRaises(ValueError):
            list(footprints(areas, []))

    def test_collection_wgs84_and_unique_keys(self):
        row = ('a/1', Point(-117, 32), {'area_id': 'a', 'name': 'Zona Río'})
        with TemporaryDirectory() as temp:
            folder = Path(temp)
            r = write_layer(folder, 'points', [row], ['Test'])
            layer = json.loads((folder / 'points.geojson').read_bytes())
            self.assertEqual(r['bbox'], [-117, 32, -117, 32])
            self.assertEqual(layer['bbox'], r['bbox'])
            self.assertNotIn('crs', layer)
            f = layer['features'][0]
            self.assertEqual(f['id'], f['properties']['uid'])
            self.assertEqual(f['properties']['name'], 'Zona Río')
            self.assertEqual(shape(f['geometry']), row[1])
            with self.assertRaises(ValueError):
                write_layer(folder, 'dupes', [row, row], ['Test'])
