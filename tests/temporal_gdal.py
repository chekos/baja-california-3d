import unittest
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
from temporal import estimate, strips, CELL


class HeightTest(unittest.TestCase):
    def test_scan_strips(self):
        self.assertEqual(list(strips([4, 4, 604, 1404])), [[4, 4, 604, 1404]])
        windows = list(strips([523712, 3533372, 553444, 3562964]))
        self.assertEqual(len(windows), 2)
        self.assertEqual(windows[0][1], 3533372)
        self.assertEqual(windows[0][3], windows[1][1])
        self.assertEqual(windows[1][3], 3562964)
        for x1, y1, x2, y2 in windows:
            self.assertTrue(all(i % CELL == 0 for i in (x1, y1, x2, y2)))
            self.assertLessEqual((x2-x1)*(y2-y1)//(CELL*CELL), 40_000_000)

    def test_ignore_outside_and_weak_scores(self):
        points = [(0, 0), (2, 0), (2, 2), (0, 2)]
        grid = np.array([[[2, 45, 100], [4, 8, 80]], [[.8, .2, 1], [.9, .7, 1]]])
        self.assertEqual(estimate(points, grid), (4, "estimated"))
        grid[1, 1, :] = .4
        self.assertEqual(estimate(points, grid), (None, "weakCoverage"))

    def test_no_data_is_not_a_height(self):
        square = [(0, 0), (3, 0), (3, 3), (0, 3)]
        grid = np.full((2, 5, 5), -99.)
        self.assertEqual(estimate(square, grid), (None, "weakCoverage"))
        self.assertEqual(estimate([(0, 0), (1, 0), (0, 1)], grid), (None, "tooSmall"))
        self.assertEqual(estimate([(8, 8), (8, 9), (9, 9)], grid), (None, "outside"))


if __name__ == "__main__":
    unittest.main()
