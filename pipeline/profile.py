"""Inspect anonymous research estimates around an anchor without inferring a peak height."""
import argparse
import gzip
import json
import math
from pathlib import Path

from temporal import CELL, MIN_SCORE, ROOT, projection, raster


def profile(area, stop, reach, turn, grid):
    folder = ROOT / 'sources' / area['id']
    raw = json.loads(gzip.decompress((folder / 'osm.json.gz').read_bytes()))
    lon, lat = stop['at']
    x, y = area['center']
    k = 111320 * math.cos(math.radians(y))
    east, north = (lon - x) * k, (lat - y) * 111320
    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))

    def local(e, n):
        a, b = e/2-east, north-n/2
        return round(c*a-s*b, 1), round(s*a+c*b, 1)

    relevant = {stop['osm'], *stop.get('replace', [])}
    for group in ['buildings', 'ground', 'roads']:
        for key, tags, points in raw[group]:
            pts = [local(a, b) for a, b in zip(points[::2], points[1::2])]
            if key in relevant:
                print(key, pts)
            elif group == 'roads' and tags.get('name') and min(math.hypot(*p) for p in pts) < reach:
                near = min(pts, key=lambda p: math.hypot(*p))
                print(tags['name'], 'near', near)
    if not grid:
        return
    meta = json.loads((folder / 'height-ranges.json').read_text())
    west, _, _, top = meta['bounds']
    _, (levels, confidence), _ = raster(meta['bounds'], meta['pieces'])
    transform = projection()
    steps = int(reach // CELL)
    print('Each character samples one location every 4 m. Letters continue from 9. Periods are missing.')
    print('Model estimates only. Even one cell can span two roofs, trees or open ground.')
    print('       ' + ''.join(str(abs(i)//10 or ' ') for i in range(-steps, steps+1)))
    print('       ' + ''.join(str(abs(i)%10) for i in range(-steps, steps+1)))
    for j in range(-steps, steps+1):
        row = ''
        for i in range(-steps, steps+1):
            a, b = (c*i+s*j)*CELL, (s*i-c*j)*CELL
            u, v, _ = transform.TransformPoint(lon+a/k, lat+b/111320)
            col, line = math.floor((u-west)/CELL), math.floor((top-v)/CELL)
            sample = '.'
            if 0 <= col < levels.shape[1] and 0 <= line < levels.shape[0]:
                value = levels[line,col]
                if confidence[line,col] >= MIN_SCORE and 2 <= value <= 100:
                    sample = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ*'[min(36, round(float(value)))]
            row += sample
        print(f'{j*CELL:5}  {row}')


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('place', type=Path)
    p.add_argument('stop')
    p.add_argument('--reach', type=int, default=56, choices=range(4, 201), metavar='4..200')
    p.add_argument('--turn', type=float, default=0)
    p.add_argument('--grid', action='store_true')
    options = p.parse_args()
    place = json.loads(options.place.read_text())
    landmark = next(s for s in place['stops'] if s['id'] == options.stop)
    profile(place, landmark, options.reach, options.turn, options.grid)
