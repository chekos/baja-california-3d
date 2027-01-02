"""Optional massing checks on the exact 2023 cells already used for a regional record."""
import argparse
import json
import math
from pathlib import Path

import numpy as np

from setup import ROOT, sha
from temporal import CFG, CELL, MIN_SCORE, crop, projection


def profile(area, source):
    table = source / "height-ranges.json"
    receipt = json.loads(table.read_text())
    if receipt["dataset"] != CFG or receipt["cellMeters"] != CELL or receipt["version"] != 2:
        raise ValueError("Expected the recorded multi-strip raster and version")
    if sha(table) != json.loads((source / "heights.json").read_text())["samples"]["sha256"]:
        raise ValueError("Unreviewed input")
    transform = projection()
    budget = [0]
    results = []
    points = []
    # World-space integer distances in metres. The input is effectively a 4 m
    # overview. Transform cell centres to the Y-turned GLB frame for comparison.
    for stop in area["stops"]:
        lon, lat = stop["at"]
        x, y, _ = transform.TransformPoint(lon, lat)
        turn = math.radians(stop["pad"][4])
        points.append((x, y, math.cos(turn), math.sin(turn), {}))

    for section in receipt["pieces"]:
        for recorded in section["pieces"]:
            left, top = recorded["origin"]
            i, j, w, h = recorded["window"]
            west, north = left+i*CELL, top-j*CELL
            near = [(x, y, c, s, p) for x, y, c, s, p in points
                    if west-180 < x < west+w*CELL+180 and north-h*CELL-180 < y < north+180]
            if not near:
                continue
            tile = {k: v for k, v in recorded.items() if k != "ranges"}
            _, (heights, scores) = crop(tile, recorded, budget)
            for x, y, c, s, pixels in near:
                x0, y0 = math.floor((x-west)/CELL), math.floor((north-y)/CELL)
                for row in range(max(0, y0-46), min(h, y0+47)):
                    for col in range(max(0, x0-46), min(w, x0+47)):
                        cx = west + (col+.5)*CELL
                        cy = north - (row+.5)*CELL
                        value, score = heights[row, col], scores[row, col]
                        if not 2 <= value <= 100 or score < MIN_SCORE:
                            continue
                        old = pixels.get((cx, cy))
                        if old and old[2] >= score:
                            continue
                        u = (cx-x)*c + (cy-y)*s
                        v = (cx-x)*s - (cy-y)*c
                        pixels[(cx, cy)] = (u, v, score, value)
            del heights, scores

    for stop, (_, _, _, _, pixels) in zip(area["stops"], points):
        rows = []
        for label, bounds in stop.get("profileWindows", {}).items():
            x0, z0, x1, z1 = bounds
            values = [h for u, v, _, h in pixels.values() if x0 <= u < x1 and z0 <= v < z1]
            if len(values) < 2:
                raise ValueError("Insufficient support for " + label)
            rows.append(dict(window=label, bounds=bounds, cells=len(values),
                             p10MedianP90=np.rint(np.percentile(values, [10, 50, 90])).astype(int).tolist()))
        results.append(dict(id=stop["id"], anchor=stop["at"], turn=stop["pad"][4], windows=rows))
    return dict(version=1, source=CFG["name"], date=CFG["date"], license=CFG["license"],
                attribution=CFG["input"], ranges=sha(table), cellMeters=CELL, minScore=MIN_SCORE,
                note="Local x and south in metres after rotation around the OSM anchor. Window quantiles of eligible model cells, not a roof survey or landmark height. Cells can include neighbors. Local north approximated by grid north.",
                sites=results)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("area", type=Path)
    parser.add_argument("--record", action="store_true")
    args = parser.parse_args()
    area = json.loads(args.area.read_text())
    source = ROOT / "sources" / area["id"]
    result = profile(area, source)
    path = source / "mass-check.json"
    if args.record:
        path.write_text(json.dumps(result, indent=2, ensure_ascii=False)+"\n")
    if result != json.loads(path.read_text()):
        raise ValueError("Unexpected site estimate or input")
    print("Massing check verified", area["id"])
    for site in result["sites"]:
        print(site["id"], [(w["window"], w["cells"], w["p10MedianP90"]) for w in site["windows"]])
