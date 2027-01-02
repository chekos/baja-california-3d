"""A small, credited locator for the northern Baja tours, made from the same open data."""
import argparse
import base64
import hashlib
import json
import gzip
import struct
import zlib
from collections import defaultdict
from html import escape

import numpy as np
import osmium
from shapely import contains_xy
from shapely.geometry import Point, box, LineString
from shapely.ops import polygonize, unary_union, linemerge

from capture import pairs, projection, sample_skadi
from setup import ROOT, PINS, fetch

# Positions are half-metres relative to this WGS84 origin. 250 m per SVG unit.
CENTER = (-116.30, 32.19)
HALF_X, HALF_Y = 204000, 128000
W, H = HALF_X // 250, HALF_Y // 250
to, back = projection(CENTER)
rect = box(-HALF_X, -HALF_Y, HALF_X, HALF_Y)
# Label position in SVG units, then text anchor. Circles use actual study centres.
LABELS = {
    "tijuana": (20, 22, "start"),
    "mexicali": (-20, 34, "end"),
    "ensenada": (22, 28, "start"),
    "playas-de-rosarito": (20, 13, "start"),
    "valle-de-guadalupe": (70, 4, "start")
}
PLACES = sorted((json.loads((ROOT / 'places' / (key + '.json')).read_text()) for key in LABELS),
                key=lambda p: p['order'])


def xy(x, y):
    return round((x + HALF_X) / 500, 2), round((HALF_Y - y) / 500, 2)


def context_points():
    anchors = {3280130361: 'Tecate', 5256835161: 'La Rumorosa', 7042642248: 'La Misión'}
    p = PINS["osm"]
    path = fetch("baja.osm.pbf", p["url"], p["sha256"])
    matches = {}
    for node in osmium.FileProcessor(path, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(list(anchors))):
        if node.tags.get('name') != anchors[node.id]:
            raise ValueError('Check locality label')
        matches[node.id] = dict(osm='n' + str(node.id), name=anchors[node.id], version=node.version,
                                at=[node.location.lon, node.location.lat])
    return [matches[i] for i in anchors]


def extract():
    p = PINS["osm"]
    path = fetch("baja.osm.pbf", p["url"], p["sha256"])
    proc = osmium.FileProcessor(path).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
    layers = defaultdict(list)
    for way in proc.with_filter(osmium.filter.KeyFilter("natural", "admin_level", "highway", "waterway")):
        tags = way.tags
        if tags.get("boundary") == "administrative" and tags.get("admin_level") == "2":
            kind = "border"
        elif tags.get("natural") == "coastline":
            kind = "coast"
        elif tags.get("highway") in {"trunk", "motorway"}:
            kind = "main"
        elif tags.get("highway") == "primary" and tags.get("ref"):
            kind = "secondary"
        elif tags.get("waterway") == "river" and tags.get("name"):
            kind = "river"
        else:
            continue
        pts = [to(n.lon, n.lat) for n in way.nodes if n.location.valid()]
        if len(pts) < 2:
            continue
        clipped = LineString(pts).intersection(rect)
        for part in getattr(clipped, "geoms", [clipped]):
            if part.geom_type == "LineString" and part.length > 0:
                layers[kind].append(part)
    # The state extract ends just beyond the national line. Close the northwestern
    # mask at its westernmost endpoint and fade the sea into the empty margin.
    west = min(p for edge in layers['border'] for p in edge.coords)
    margin = LineString([(-HALF_X, west[1]), west])
    faces = list(polygonize(unary_union([rect.boundary, margin, *layers["coast"], *layers["border"]])))
    at = lambda pt: next(p for p in faces if p.covers(Point(*to(*pt))))
    ocean = at((-117.23, 32.13))
    land = at(PLACES[0]["center"])
    us = at((-116.30, 32.72))
    if ocean == us or land == ocean or land == us or not all(at(a["center"]) == land for a in PLACES):
        raise ValueError("Unexpected coastline or border topology")
    # Keep the islands off the peninsula. Exclude the northern margin.
    mexico = rect.difference(unary_union([ocean, us]))
    return layers, mexico, ocean, xy(*west)[1]

NODATA = -32768


def grid(land):
    # Column and row refer to the centre of a 250 m cell on this local grid.
    x, y = np.meshgrid(np.arange(W) * 500 + 250 - HALF_X, HALF_Y - 250 - np.arange(H) * 500)
    lon, lat = back(x, y)
    z, tiles = sample_skadi(lon, lat)
    mask = contains_xy(land, x, y)
    heights = np.rint(z).astype('<i2')
    heights[~mask] = NODATA
    if heights[mask].min() < -100 or heights[mask].max() > 3100:
        raise ValueError('Check elevation grid')
    return heights, tiles


def png(heights, spacing=250, ramp_heights=None):
    """Draw hillshade in a 16 × 16 palette. Keep the raw grid separate."""
    z = heights.astype(float)
    z[heights == NODATA] = 0
    # A soft northwest light emphasizes the ridges. Colors reflect height.
    v, u = np.gradient(z, spacing)
    variation = np.clip((v + u) * 1.8, -.45, .4)
    glare = np.rint(np.interp(variation, [-.45, 0, .4], [0, 8, 15])).astype('uint8')
    stops = ramp_heights if ramp_heights is not None else np.array([-45, 0, 25, 70, 130, 220, 330, 455, 575, 725, 910, 1100, 1300, 1500, 1720, 1900])
    levels = np.rint(np.interp(z, stops, np.arange(len(stops)))).astype('uint8')
    indexed = levels * 16 + glare
    colors = [[188, 195, 158], [207, 211, 175], [228, 218, 181],
              [212, 193, 150], [192, 155, 111], [174, 125, 97], [223, 196, 165], [254, 244, 215]]
    axes = [0, 2, 4, 6, 9, 11, 13, 15]
    ramp = np.column_stack([np.interp(np.arange(16), axes, channel) for channel in np.array(colors).T])
    light = np.arange(16)[None, :, None] - 8
    palette = np.clip(ramp[:, None] + light * np.array([10, 10, 9]), 0, 255).astype('uint8')
    # PNG indexed color via standard chunks. No cached tiles or imagery are embedded.
    def chunk(code, raw):
        return struct.pack('>I', len(raw)) + code + raw + struct.pack('>I', zlib.crc32(code + raw))
    scan = b''.join(b'\x00' + row.tobytes() for row in indexed)
    raw = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', W, H, 8, 3, 0, 0, 0))
           + chunk(b'PLTE', palette.tobytes()) + chunk(b'IDAT', zlib.compress(scan, 9)) + chunk(b'IEND', b''))
    return base64.b64encode(raw).decode()


def line(coords):
    return 'M' + ' '.join(f'{a:g},{b:g}' for a, b in [xy(*pt) for pt in coords])


def path(g):
    polys = getattr(g, 'geoms', [g])
    return ''.join(line(p.exterior.coords) + 'Z' + ''.join(line(r.coords) + 'Z' for r in p.interiors)
                   for p in polys if p.geom_type == 'Polygon' and p.area > 50000)

def draw(data, layers, land, ocean, margin, context):
    land_d = path(land.simplify(100))
    sea_d = path(ocean.simplify(100))
    art = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" '
           'font-family="system-ui, sans-serif">',
           '<title>Norte de Baja California · ventanas de estudio y relieve</title>',
           '<desc>De la costa del Pacífico a Mexicali. El sombreado muestra la elevación del terreno. '
           'Cada contorno oscuro indica un recorte del atlas. Norte arriba.</desc>',
           '<defs>',
           f'<clipPath id="mx"><path clip-rule="evenodd" d="{land_d}"/></clipPath>',
           f'<linearGradient id="sea" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="{margin}" y2="{H}">'
           '<stop stop-color="#f5efe2"/><stop offset=".17" stop-color="#acd1d4"/>'
           '<stop offset="1" stop-color="#6aa5ae"/></linearGradient>',
           '<pattern id="paper" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">'
           '<path d="M0 0V7" stroke="#9c997b" stroke-opacity=".32" stroke-width="1.4"/></pattern>',
           '</defs><rect width="100%" height="100%" fill="#f5efe2"/>'
           '<rect width="100%" height="100%" fill="url(#paper)"/>',
           f'<path fill-rule="evenodd" fill="url(#sea)" d="{sea_d}"/>',
           '<g clip-path="url(#mx)">',
           f'<image width="{W}" height="{H}" href="data:image/png;base64,{png(data)}"/>']
    for kind, color, width, shortest in [('river', '#3e8697', 1.1, 1100), ('secondary', '#fff9ea', 1, 2000),
                                         ('main', '#fff9e1', 1.8, 450), ('coast', '#4e8e98', 2, 0),
                                         ('border', '#454741', 3, 0)]:
        merged = linemerge(layers[kind])
        lines = [g for g in getattr(merged, 'geoms', [merged]) if g.length >= shortest]
        joined = ''.join(line(g.simplify(210).coords) for g in lines)
        if kind == 'main':
            art.append(f'<path fill="none" stroke="#745134" stroke-width="3.5" stroke-opacity=".7" d="{joined}"/>')
        if kind == 'border':
            art.append('</g>')
        dash = ' stroke-dasharray="7 5"' if kind == 'border' else ''
        art.append(f'<path fill="none" stroke="{color}" stroke-width="{width}"{dash} d="{joined}"/>')
    art.append('<g font-size="15" letter-spacing="2.6" fill="#575346">'
               '<text x="178" y="55">ESTADOS UNIDOS</text>'
               '<text x="665" y="465" fill="#483c32" stroke="#f9edcf" stroke-width="4" paint-order="stroke">MÉXICO</text></g>'
               '<text transform="translate(32,290) rotate(25)" font-family="serif" font-size="24" '
               'font-style="italic" fill="#184958">Océano Pacífico</text>')
    for point in context:
        x, y = xy(*to(*point['at']))
        dx, dy = (-33, -17) if point['name'] == 'La Misión' else (3, 25)
        art.append(f'<circle cx="{x}" cy="{y}" r="3.8" fill="#234c4d" stroke="#fff9ea" stroke-width="1.7"/>')
        art.append(f'<text x="{x+dx:g}" y="{y+dy:g}" text-anchor="middle" fill="#1b3b38" stroke="#fff9ea" '
                   f'stroke-width="4" stroke-linejoin="round" paint-order="stroke" font-size="15" '
                   f'font-weight="550">{escape(point["name"])}</text>')
    anchors = []
    for place in PLACES:
        name = escape(place["name"])
        px, py = xy(*to(*place["center"]))
        reach = place["reach"]
        dx, dy, align = LABELS[place["id"]]
        # Border-clipped urban footprints, not municipal or regional jurisdictions.
        raw = json.loads(gzip.decompress((ROOT / 'sources' / place["id"] / 'osm.json.gz').read_bytes()))
        _, to_lonlat = projection(place["center"])
        shape = pairs(raw["coverage"]) if raw.get("coverage") else box(-2*reach, -2*reach, 2*reach, 2*reach).exterior.coords
        outline = line([to(*to_lonlat(*pt)) for pt in shape])
        art.append(f'<path fill="#fff9ea" fill-opacity=".21" stroke="#662b22" stroke-width="2.1" d="{outline}Z"/>')
        art.append(f'<circle cx="{px}" cy="{py}" r="6.2" fill="#af3a1f" stroke="#fff9ef" stroke-width="2.6"/>')
        art.append(f'<text x="{px+dx:g}" y="{py+dy:g}" text-anchor="{align}" fill="#152c26" stroke="#fff9ea" '
                   f'stroke-width="5.8" stroke-linejoin="round" paint-order="stroke" font-size="22.5" '
                   f'font-weight="740">{name}</text>')
        anchors.append(dict(id=place["id"], center=place["center"], reach=reach, point=[px, py]))
    art.append('<g fill="#163c38" font-size="15" font-weight="600">'
               '<path d="M43 64V23M32 50L43 24L54 50L43 43Z" fill="#163c38" stroke="#163c38" stroke-width="2"/>'
               '<text x="43" y="83" text-anchor="middle">N</text>'
               '<path d="M24 460V451H124V460" fill="none" stroke="#163c38" stroke-width="2.5"/>'
               '<text x="74" y="441" text-anchor="middle">25 km</text></g>'
               '<rect x="0" y="482" width="409" height="30" rx="0" fill="#f8f5e9" fill-opacity=".95"/>'
               '<text x="12" y="502" fill="#203b34" font-size="13">'
               '© OpenStreetMap · ODbL · Mapzen · INEGI · USGS · NOAA</text></svg>')
    return ('\n'.join(art) + '\n').encode(), anchors


def make():
    layers, land, ocean, margin = extract()
    z, inputs = grid(land)
    context = context_points()
    art, sites = draw(z, layers, land, ocean, margin, context)
    files = {'norte.svg': art, 'norte.bin': gzip.compress(z.tobytes(), compresslevel=9, mtime=0)}
    rows = z[z != NODATA]
    manifest = {
        'version': 1, 'center': list(CENTER), 'size': [W, H], 'stepMeters': 250,
        'bbox': [round(c, 7) for c in (*back(-HALF_X, -HALF_Y), *back(HALF_X, HALF_Y))],
        'format': 'gzip · little endian int16 m EGM96 · centers of pixels · row major, north first',
        'noData': NODATA, 'samples': int(len(rows)), 'min': int(rows.min()), 'max': int(rows.max()),
        'osm': PINS['osm'], 'terrain': inputs,
        'credit': '© OpenStreetMap contributors · ODbL 1.0 · Mapzen Terrain Tiles, INEGI Relieve continental 2016, USGS, NOAA',
        'labels': sites, 'context': context,
        'assets': {k: {'bytes': len(v), 'sha256': hashlib.sha256(v).hexdigest()} for k, v in files.items()}
    }
    return {**files, 'manifest.json': (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode()}


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--record', action='store_true')
    args = cli.parse_args()
    for name, data in make().items():
        out = ROOT / 'sources/norte' / name
        if args.record:
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_bytes(data)
        if out.read_bytes() != data:
            raise ValueError('Inspect source changes before replacing ' + name)
        print(name, len(data), hashlib.sha256(data).hexdigest())
