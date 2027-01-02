"""Scale, clipping and provenance checks for the north-up landmark plans."""
from collections import Counter
import json
from pathlib import Path
import struct
import sys
from tempfile import TemporaryDirectory
import unittest

import numpy as np
import shapely as sh

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'pipeline'))
from controls import KEYS, OUT, PINS, encode, extract, objects
from mesh_plan import local_geometry, read_mesh, shadow


class ControlTest(unittest.TestCase):
    def test_committed_snapshot_contains_exactly_the_public_landmark_controls(self):
        data = json.loads(OUT.read_bytes())
        self.assertEqual(OUT.read_bytes(), encode(data))
        self.assertEqual(data['source'], PINS['osm'])
        self.assertEqual(data['attribution'], '© OpenStreetMap contributors')
        self.assertTrue(data['license'].endswith('/odbl/1-0/'))
        reviewed = objects()
        self.assertEqual([f['id'] for f in data['features']], sorted(reviewed))
        shapes = Counter()
        for feature in data['features']:
            p = feature['properties']
            self.assertEqual({k: v for k, v in p.items() if k not in KEYS}, reviewed[feature['id']])
            g = sh.geometry.shape(feature['geometry'])
            self.assertTrue(g.is_valid and not g.is_empty)
            if g.geom_type == 'Polygon':
                self.assertTrue(g.exterior.is_ccw)
            shapes[g.geom_type] += 1
        self.assertEqual(shapes, {'Polygon': 52, 'Point': 2, 'LineString': 18})

    def test_rotating_pbf_is_rejected_before_opening(self):
        with self.assertRaisesRegex(ValueError, 'reviewed OSM'):
            extract(OUT)

    def test_local_coordinates_are_east_and_south_in_metres(self):
        f = {'geometry': {'type': 'Point', 'coordinates': [-116.999, 32.001]}}
        g = local_geometry(f, {'at': [-117, 32]}, 60)
        self.assertAlmostEqual(g.x, 55.66)
        self.assertAlmostEqual(g.y, -111.32)


class ProjectionTest(unittest.TestCase):
    def test_sloping_roof_is_clipped_prior_to_projection(self):
        t = np.array([[[0., 0, 0], [4, 0, 0], [0, 4, 4]]])
        self.assertEqual(shadow(t).area, 8)
        self.assertEqual(shadow(t, 2).area, 2)
        self.assertEqual(shadow(t, 2).bounds, (0, 2, 2, 4))
        self.assertTrue(shadow(t, 4).is_empty)

    def test_vertical_walls_cast_no_plan_area_and_layers_merge(self):
        t = np.array([[[0., 2, 0], [4, 2, 0], [0, 2, 4]],
                      [[0., 2, 0], [4, 2, 0], [0, 0, 0]],
                      [[0., 1, 0], [4, 1, 0], [0, 1, 4]]])
        self.assertEqual(shadow(t).area, 8)
        self.assertEqual(shadow(t, 2).area, 8)
        self.assertTrue(shadow(t, 2.1).is_empty)

    @staticmethod
    def mesh(path, **options):
        doc = {'nodes': [options.get('node', {'mesh': 0})],
               'buffers': [{'byteLength': 42}],
               'bufferViews': [{'buffer': 0, 'byteLength': 36},
                               {'buffer': 0, 'byteOffset': 36, 'byteLength': 6}],
               'accessors': [{'bufferView': 0, 'type': 'VEC3', 'count': 3, 'componentType': 5126},
                             {'bufferView': 1, 'type': 'SCALAR', 'count': 3, 'componentType': 5123}],
               'materials': [{'name': 'test'}],
               'meshes': [{'primitives': [{'attributes': {'POSITION': 0}, 'indices': 1, 'material': 0}]}]}
        meta = json.dumps(doc).encode()
        meta += b' ' * (-len(meta) % 4)
        values = struct.pack('<9f3Hxx', 0, 0, 0, 2, 0, 0, 0, 1, 2, 0, 1, options.get('last', 2))
        path.write_bytes(struct.pack('<4sIII4s', b'glTF', 2, 28 + len(meta) + len(values), len(meta), b'JSON')
                         + meta + struct.pack('<I4s', len(values), b'BIN\x00') + values)

    def test_reader_checks_indices_and_refuses_unapplied_transforms(self):
        with TemporaryDirectory() as directory:
            path = Path(directory) / 'test.glb'
            self.mesh(path)
            self.assertEqual(shadow(read_mesh(path)['test']).area, 2)
            self.mesh(path, last=3)
            with self.assertRaisesRegex(ValueError, 'Missing vertex'):
                read_mesh(path)
            self.mesh(path, node={'mesh': 0, 'scale': [2, 2, 2]})
            with self.assertRaisesRegex(ValueError, 'untransformed'):
                read_mesh(path)
