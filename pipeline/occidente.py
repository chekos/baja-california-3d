"""Shared relief for the Teocaltiche and Nochistlán study windows."""
import argparse
import gzip
from html import escape
import hashlib
import json

import numpy as np

from capture import projection, sample_skadi
from north import W, H, png
from setup import ROOT, PINS

CENTER = (-102.711, 21.4)
STEP = 60
to, back = projection(CENTER)


def make():
    x, y = np.meshgrid((np.arange(W)*2+1-W)*STEP, (H-np.arange(H)*2-1)*STEP)
    grid, tiles = sample_skadi(*back(x, y))
    z = np.rint(grid).astype("<i2")
    low, high = int(z.min()), int(z.max())
    assert 1200 < low < high < 3300
    ticks = [(low//100)*100, ((high+99)//100)*100]
    raster = png(z, STEP, np.linspace(low, high, 16))
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">',
           '<title>Altos de Jalisco y sur de Zacatecas</title>',
           f'<image width="{W}" height="{H}" href="data:image/png;base64,{raster}"/>',
           '<g font-family="sans-serif" font-weight="bold" fill="#153b34">']
    areas = sorted((json.loads(p.read_text()) for p in (ROOT/"places").glob("*.json")), key=lambda a: a["order"])
    labels = []
    for area in areas:
        if area.get("collection") != "occidente":
            continue
        a, b = to(*area["center"])
        u, v = round(W/2+a/(STEP*2), 2), round(H/2-b/(STEP*2), 2)
        r = round(area["reach"]/STEP, 2)
        assert r < u < W-r and r < v < H-r
        labels.append({"id": area["id"], "name": area["name"], "center": area["center"],
                       "point": [u, v], "reach": area["reach"]})
        east = u > W/2
        anchor = "end" if east else "start"
        tx = -r-14 if east else r+14
        svg += [f'<g transform="translate({u} {v})">',
                f'<rect x="{-r}" y="{-r}" width="{2*r}" height="{2*r}" fill="#fffcf0" fill-opacity=".25" stroke="#3e3b31" stroke-width="2"/>',
                '<circle r="9" fill="#a53620" stroke="#fffaf0" stroke-width="3"/>',
                f'<g text-anchor="{anchor}" stroke="#fff8e8" stroke-width="6" stroke-linejoin="round" paint-order="stroke">',
                f'<text x="{tx}" y="-3" font-size="26">{escape(area["name"])}</text>',
                f'<text x="{tx}" y="23" font-size="19">{escape(area["state"])}</text></g></g>']
    svg += ['<rect x="19" y="450" width="121" height="45" rx="9" fill="#fffae9" fill-opacity=".9"/>',
            '<text x="78" y="472" text-anchor="middle" font-size="17">5 km</text>',
            f'<path d="M36 477v7h{5000/STEP:.3f}v-7" fill="none" stroke="#193731" stroke-width="4"/>',
            '<text x="777" y="37" text-anchor="middle" font-size="20" stroke="#fffff0" stroke-width="5" paint-order="stroke">N</text>',
            '<path d="M777 44l-10 33 10-6 10 6Z" fill="#153b34" stroke="#fff8df" stroke-width="2"/>',
            '</g></svg>']
    assets = {"occidente.svg": "".join(svg).encode(), "occidente.bin": gzip.compress(z.tobytes(), compresslevel=9, mtime=0)}
    manifest = {"version": 1, "center": list(CENTER), "stepMeters": STEP, "profile": ticks, "size": [W, H],
                "bbox": [round(c, 7) for c in (*back(-W*STEP, -H*STEP), *back(W*STEP, H*STEP))],
                "noData": -32768, "samples": int(z.size), "min": low, "max": high,
                "format": "gzip · little endian int16 m EGM96 · centers of pixels · row major, north first",
                "terrain": tiles, "labels": labels, "osm": PINS["stateExtracts"],
                "credit": "© OpenStreetMap contributors · ODbL 1.0 · Mapzen Terrain Tiles, INEGI Relieve continental 2016, USGS, NOAA",
                "assets": {n: {"bytes": len(v), "sha256": hashlib.sha256(v).hexdigest()} for n, v in assets.items()}}
    return {**assets, "manifest.json": (json.dumps(manifest, ensure_ascii=False, indent=2)+"\n").encode()}


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--record", action="store_true")
    args = cli.parse_args()
    for name, data in make().items():
        target = ROOT/"sources"/"occidente"/name
        if args.record:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        if target.read_bytes() != data:
            raise ValueError(f"Regional asset changed: {name}")
        print(name, len(data), hashlib.sha256(data).hexdigest())
