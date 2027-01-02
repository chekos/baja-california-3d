"""Run with the same Python interpreter as pipeline/gis.py."""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

import numpy as np
from osgeo import gdal, ogr

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'pipeline'))
from gis import pixel_grid, raster, ring_order


class GISTest(unittest.TestCase):
    def test_north_first_and_center_not_corner(self):
        h = dict(across=3, half=111.32, low=-2.5, steps=[10, 0, 0, -10, 1, 1, 8, 10, 20])
        gt, values = pixel_grid([-117, 0], h)
        np.testing.assert_allclose(values, [
            [-1.5, -1.5, -1.5], [-2.5, -2.4, -2.3], [-1.5, -0.5, 1.5]])
        np.testing.assert_allclose(gdal.ApplyGeoTransform(gt, 0.5, 0.5), [-117.001, 0.001])
        np.testing.assert_allclose(gdal.ApplyGeoTransform(gt, 1.5, 1.5), [-117, 0], atol=1e-10)
        np.testing.assert_allclose(gdal.ApplyGeoTransform(gt, 2.5, 2.5), [-116.999, -0.001])

    def test_even_grid_roundtrip_and_negative_values(self):
        h = dict(across=2, half=40, low=-15, steps=[20, -20, 100, 200])
        with TemporaryDirectory() as temp:
            a = dict(id='test', center=[-115, 32])
            report = raster(Path(temp), a, h, 'sample')
            self.assertEqual(report['samples'], 4)
            self.assertEqual(report['min_m'], -15.0)
            self.assertEqual(report['max_m'], 15.0)
            img = gdal.Open(str(Path(temp) / 'test.tif'))
            gt = img.GetGeoTransform()
            self.assertGreater(gt[1], abs(gt[5]))
            self.assertLess(gt[5], 0)
            np.testing.assert_array_equal(img.ReadAsArray(), [[-13, -15], [-5, 15]])

    def test_hole_winding(self):
        outer = '(0 0, 8 0, 8 8, 0 8, 0 0)'
        good = '(1 1, 1 2, 2 2, 2 1, 1 1)'
        wrong = '(1 1, 2 1, 2 2, 1 2, 1 1)'
        self.assertTrue(ring_order(ogr.CreateGeometryFromWkt(f'POLYGON ({outer}, {good})')))
        self.assertFalse(ring_order(ogr.CreateGeometryFromWkt(f'POLYGON ({outer}, {wrong})')))
        self.assertTrue(ring_order(ogr.CreateGeometryFromWkt(f'MULTIPOLYGON (({outer}, {good}))')))


if __name__ == '__main__':
    unittest.main()
