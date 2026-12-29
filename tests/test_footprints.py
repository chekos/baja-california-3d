import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
from footprints import select, tiles_for


def square(x, y, size=10):
    return [(x, y), (x+size, y), (x+size, y+size), (x, y+size), (x, y)]


class FootprintsTest(unittest.TestCase):
    def test_mexicali(self):
        self.assertEqual(tiles_for([-115.50437, 32.61645, -115.43822, 32.67215]), ["023013231"])

    def test_offshore_island(self):
        a = {"reach": 100, "stops": []}
        rings = [sum(map(list, square(-80, -80, 160)), []),
                 sum(map(list, square(-15, -15, 30)), [])]
        raw = {"buildings": [], "ground": [], "roads": [], "sea": rings}
        stream = [("m1", [square(0, 0)], {}), ("m2", [square(50, 0)], {})]
        items, counts = select(stream, a, raw, lambda x, y: (x, y))
        self.assertEqual([w for w, _, _ in items], ["m1"])
        self.assertEqual(counts["outside"], 1)

    def test_filter_and_height(self):
        area = {"reach": 100, "stops": []}
        raw = {"buildings": [["w1", {}, sum(map(list, square(0, 0)), [])]],
               "ground": [], "roads": [["w2", {"highway": "service"}, [65, -100, 65, 100]]],
               "sea": [[-200, -200, -90, -200, -90, 200, -200, 200, -200, -200]]}
        stream = [("m"+str(i), [square(x, 0)], {"height": h}) for i, (x, h) in
                  enumerate([(0, 11), (60, -1), (20, -1), (20, 7), (25, 6), (40, 5.23), (-100, 1)])]
        items, counts = select(stream, area, raw, lambda x, y: (x, y))
        self.assertEqual([r[0] for r in items], ["m2", "m5"])
        self.assertNotIn("height", items[0][1])
        self.assertEqual(items[1][1]["height"], 5.2)
        self.assertEqual(counts, {"detectionOverlap": 1, "osmOverlap": 1, "outside": 1, "repeated": 1, "street": 1})
