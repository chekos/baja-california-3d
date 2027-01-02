"""A small regional locator and individually mapped tree positions from the same PBF."""
import argparse
from collections import defaultdict
from html import escape
import gzip
import json
from pathlib import Path

import osmium
from shapely.geometry import box, LineString, Point, Polygon
from shapely.ops import polygonize, unary_union
from shapely.prepared import prep

from capture import projection, pairs, pack
from setup import ROOT, PINS, fetch, sha


def trees(path, area, base):
    to, _ = projection(area["center"])
    size = area["reach"] * 2
    coverage = prep(Polygon(pairs(base["coverage"])) if base.get("coverage") else box(-size, -size, size, size))
    sea = [prep(Polygon(pairs(p))) for p in base.get("sea", [])]
    points = []
    proc = osmium.FileProcessor(path, osmium.osm.NODE).with_filter(osmium.filter.TagFilter(("natural", "tree")))
    for node in proc:
        x, y = to(node.location.lon, node.location.lat)
        if max(abs(x), abs(y)) > size:
            continue
        p = Point(x, y)
        if not coverage.covers(p) or any(g.covers(p) for g in sea):
            continue
        palm = (node.tags.get("genus", "").lower() in {"washingtonia", "phoenix", "brahea", "syagrus"}
                or node.tags.get("leaf_type") == "palm" or node.tags.get("family") == "Arecaceae")
        points.append([node.id, x, y, int(palm)])
    return points


def make_svg(path, area, base):
    cfg = area["context"]
    w, h = cfg["sizeKm"]
    width, height = 2000 * w, 2000 * h
    rect = box(-width/2, -height/2, width/2, height/2)
    to, _ = projection(cfg["center"])
    _, back = projection(area["center"])
    k = 840 / width
    def xy(x, y):
        return f"{round(420+x*k, 1):g},{round((height/2-y)*k, 1):g}"

    def line(pts):
        return "M" + " ".join(xy(*p) for p in pts)

    lines = defaultdict(list)
    proc = osmium.FileProcessor(path).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
    for way in proc.with_filter(osmium.filter.KeyFilter("natural", "admin_level", "highway", "waterway")):
        t = way.tags
        if t.get("boundary") == "administrative" and t.get("admin_level") == "2":
            kind = "border"
        elif t.get("natural") == "coastline":
            kind = "coast"
        elif t.get("waterway") in {"river", "canal"}:
            kind = "seasonal" if area.get("planning") and t.get("intermittent") == "yes" else "river"
        elif t.get("highway") in {"motorway", "trunk", "primary"}:
            kind = "main"
        elif t.get("highway") == "secondary":
            kind = "street"
        else:
            continue
        if len(way.nodes) < 2:
            continue
        pts = [to(n.lon, n.lat) for n in way.nodes if n.location.valid()]
        if len(pts) < 2:
            continue
        geom = LineString(pts)
        if not geom.intersects(rect):
            continue
        clipped = geom.intersection(rect)
        for g in getattr(clipped, "geoms", [clipped]):
            if g.geom_type == "LineString" and g.length >= .1:
                lines[kind].append(g)
    # The locator shows only the supplied extract. Shared nodes at the coast
    # and border separate the Pacific from the Mexican land area.
    faces = list(polygonize(unary_union([rect.boundary, *lines["coast"], *lines["border"]])))
    svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="840" height="' + str(round(height*k)) +
           '" viewBox="0 0 840 ' + str(round(height*k)) + '" font-family="sans-serif">',
           '<title>' + escape(cfg["alt"]) + '</title>',
           '<rect width="100%" height="100%" fill="#e8e2d5"/>']
    if cfg.get("ocean"):
        ocean = next(g for g in faces if g.covers(Point(*to(*cfg["ocean"]))))
        if ocean.covers(Point(*to(*area["center"]))):
            raise ValueError("Unresolved coastline in context")
        if area.get("border"):
            # The Mexican extract ends at the international line. Do not
            # color unmapped land north of the coastal endpoint as ocean.
            crossing = unary_union(lines["coast"]).intersection(unary_union(lines["border"]))
            if crossing.is_empty:
                raise ValueError("National border crossing missing at coast")
            limit_y = crossing.bounds[1]
            ocean = ocean.intersection(box(-width/2, -height/2, width/2, limit_y))
        shape = line(ocean.exterior.simplify(15).coords) + "Z"
        for inner in ocean.interiors:
            shape += line(inner.simplify(4).coords) + "Z"
        rule = ' fill-rule="evenodd"' if ocean.interiors else ''
        svg.append('<path fill="#93c2cb"' + rule + ' d="' + shape + '"/>')
    places = list(cfg.get("points", []))
    if area.get("planning"):
        sector = ROOT / "sources" / area["id"] / "sector.geojson"
        if sha(sector) != area["planning"]["sha256"]:
            raise ValueError("The planning perimeter has changed")
        perimeter, *points = json.loads(sector.read_text())["features"]
        places.extend([p["properties"]["name"], *p["geometry"]["coordinates"]] for p in points)
        ring = [to(*ll) for ll in perimeter["geometry"]["coordinates"][0]]
        vineyard = "".join(line([to(*back(x, y)) for x, y in pairs(pts)]) + "Z"
                           for _, t, pts in base["ground"] if t.get("landuse") == "vineyard")
        svg.append('<path fill="#829946" stroke="#586e39" stroke-width=".35" d="' + vineyard + '"/>')
        svg.append('<path fill="none" stroke="#733854" stroke-width="2.5" stroke-dasharray="7 4" d="' + line(ring) + 'Z"/>')
    for key, color, weight in [("seasonal", "#358caa", 2), ("street", "#c2bcac", 1.3), ("main", "#faf9f2", 2.5),
                               ("river", "#6da7be", 2.3), ("coast", "#397d89", 2), ("border", "#4b5153", 2)]:
        if lines[key]:
            d = "".join(line(g.simplify(20).coords) for g in lines[key])
            dashed = ' stroke-dasharray="9 6"' if key in {"border", "seasonal"} else ""
            svg.append(f'<path fill="none" stroke="{color}" stroke-width="{weight}"{dashed} d="{d}"/>')
    v = 2*area["reach"]
    study = pairs(base["coverage"]) if base.get("coverage") else box(-v, -v, v, v).exterior.coords
    window = [to(*back(x, y)) for x, y in study]
    svg.append('<path fill="#c5583325" stroke="#a23e23" stroke-width="3" d="' + line(window) + 'Z"/>')
    for name, lon, lat in places:
        a, b = xy(*to(lon, lat)).split(",")
        svg.append(f'<circle cx="{a}" cy="{b}" r="5" fill="#254942" stroke="#fff" stroke-width="2"/>')
        dx, dy = cfg.get("pointLabels", {}).get(name, (9, -7))
        if abs(dx) > 15 or abs(dy) > 24:
            offset = dx if dx > 0 else max(-6, dx)
            svg.append(f'<path d="M{a} {b}l{offset} {dy}" stroke="#254942" stroke-width="1.1"/>')
        svg.append(f'<text x="{float(a)+dx}" y="{float(b)+dy}" font-size="19" font-weight="bold" fill="#153f39" stroke="#f5f2e9" stroke-width="4" paint-order="stroke">{escape(name)}</text>')
    for text, x, y in cfg.get("labels", []):
        svg.append(f'<text x="{x}" y="{y}" fill="#224c48" font-size="17" letter-spacing="1.2" font-weight="600">{escape(text)}</text>')
    for i, stop in enumerate(area["stops"], 1):
        a, b = xy(*to(*stop["at"])).split(",")
        if str(i) in cfg.get("spotLabels", {}):
            dx, dy = cfg["spotLabels"][str(i)]
            tx, ty = round(float(a)+dx, 1), round(float(b)+dy, 1)
            svg.append(f'<path d="M{a} {b}L{tx} {ty}" stroke="#8e331f" stroke-width="1.5"/>')
            svg.append(f'<circle cx="{a}" cy="{b}" r="3" fill="#8e331f" stroke="white"/>')
            a, b = tx, ty
        svg.append(f'<circle cx="{a}" cy="{b}" r="11" fill="#9d3922" stroke="#fff" stroke-width="2"/>')
        svg.append(f'<text x="{a}" y="{float(b)+5}" text-anchor="middle" font-size="14" font-weight="bold" fill="white">{i}</text>')
    if area.get("planning"):
        svg.append('<g transform="translate(11,16)" font-size="14" fill="#203f3b">'
                   '<rect width="250" height="110" rx="8" fill="#fffdf6" opacity=".93"/>'
                   '<path d="M13 20h30" stroke="#a23e23" stroke-width="3"/><text x="52" y="25">Ventana del atlas</text>'
                   '<path d="M13 43h30" stroke="#733854" stroke-width="3" stroke-dasharray="7 4"/><text x="52" y="48">IMIP 2018 · sector aproximado</text>'
                   '<rect x="13" y="60" width="30" height="12" fill="#829946"/><text x="52" y="71">Viñedos cartografiados</text>'
                   '<path d="M13 89h30" stroke="#358caa" stroke-width="3" stroke-dasharray="9 6"/><text x="52" y="94">Arroyo intermitente</text></g>')
    size = round(2*k*1000*cfg.get("scaleKm", 2))
    svg.append(f'<g transform="translate(26,{round(height*k)-24})" fill="#143841"><path d="M0 -7V0H{size}V-7" fill="none" stroke="#143841" stroke-width="3"/><text x="0" y="-12" font-size="18">{cfg.get("scaleKm", 2)} km</text></g>')
    svg.append('<g transform="translate(805,41)" fill="#143841"><text y="-10" x="-6" font-size="17">N</text><path d="M0 0L-8 24L0 18L8 24Z"/></g>')
    svg.append('<text x="820" y="'+str(round(height*k)-15)+'" font-size="15" text-anchor="end" fill="#263c36" stroke="#f5f2e9" stroke-width="3" paint-order="stroke">© OpenStreetMap contributors · ODbL 1.0</text>')
    svg.append('</svg>')
    return "\n".join(svg)+"\n"


def capture(area):
    src = PINS["osm"]
    path = fetch("baja.osm.pbf", src["url"], src["sha256"])
    folder = ROOT / "sources" / area["id"]
    base = json.loads(gzip.decompress((folder / "osm.json.gz").read_bytes()))
    points = trees(path, area, base)
    info = {"version": 1, "osm": src, "symbols": {
        "tree": "Locations only. Generic crown and height for visual context.",
        "palm": "Only when mapped by leaf type, family or genus."
    }, "count": len(points), "trees": pack(folder / "trees.json.gz", points)}
    if area.get("context"):
        locator = ROOT / "review" / area["id"] / "region.svg"
        if locator != ROOT / area["context"]["path"]:
            raise ValueError("Unexpected locator path")
        locator.parent.mkdir(parents=True, exist_ok=True)
        locator.write_text(make_svg(path, area, base))
        info["locator"] = {"path": area["context"]["path"], "sha256": sha(locator)}
    (folder / "context.json").write_text(json.dumps(info, indent=2, ensure_ascii=False)+"\n")
    print(area["id"], info["count"], "mapped tree nodes", info.get("locator"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("place", type=Path)
    args = parser.parse_args()
    capture(json.loads(args.place.read_text()))
