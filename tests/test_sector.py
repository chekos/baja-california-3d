import json
import sys
import unittest
from pathlib import Path

from shapely.geometry import shape

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "pipeline"))
from sector import parse_table


class SectorTest(unittest.TestCase):
    def test_incomplete_table_rejected(self):
        with self.assertRaisesRegex(ValueError, "missing vertices"):
            parse_table("1 531750.0250 3536150.0384\n267 531750.0250 3536150.0384")

    def test_settlements_and_dated_perimeter(self):
        folder = ROOT / "sources/valle-de-guadalupe"
        scope = json.loads((folder / "scope.json").read_text())
        ring, *nodes = json.loads((folder / "sector.geojson").read_text())["features"]
        props = ring["properties"]
        self.assertEqual(props["year"], 2018)
        self.assertEqual(props["publishedHa"], scope["publishedHa"])
        self.assertLess(abs(props["publishedHa"] - props["simplifiedHa"]), 30)
        poly = shape(ring["geometry"])
        self.assertTrue(poly.is_valid)
        self.assertEqual(len(poly.exterior.coords), 267)
        self.assertEqual([n["properties"]["node"] for n in nodes], [n["node"] for n in scope["settlements"]])
        for node in nodes:
            self.assertEqual(poly.covers(shape(node["geometry"])), node["properties"]["within2018"])
        self.assertEqual({n["properties"]["name"] for n in nodes if not n["properties"]["within2018"]},
                         {"La Misión", "San José de la Zorra"})
