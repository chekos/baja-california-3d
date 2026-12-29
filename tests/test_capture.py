import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
from capture import clip_faces, projection


class CaptureTest(unittest.TestCase):
    def test_project(self):
        to, back = projection([-117, 32])
        self.assertEqual(to(-117, 32), (0, 0))
        self.assertEqual(to(*back(100, -98)), (100, -98))

    def test_split_joins_across_ways_in_either_direction(self):
        edges = [["a", {}, [-2200, 0, 0, 0]], ["b", {}, [2200, 0, 0, 0]]]
        land, water = clip_faces(edges, 1000, [0, -100])
        self.assertEqual(land.area, 8000000)
        self.assertEqual(len(water), 1)

    def test_reject_gap(self):
        with self.assertRaises(ValueError):
            clip_faces([["a", {}, [-2100, 50, 0, 0]]], 1000, [0, -100])
