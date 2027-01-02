"""Trace virtual street tours only across shared OSM nodes in the pinned extract.

Bidirectional for viewing. This is not a router for pedestrians or vehicles.
Coordinates use the same half-metre easting / northing grid as capture.py.
"""
import argparse
from collections import defaultdict
import gzip
import heapq
import json
import math
from pathlib import Path

import osmium
from shapely import STRtree, LineString, Polygon

from capture import projection
from setup import ROOT, extract_for, sha


def shortest(graph, a, b):
    todo = [(0, a)]
    costs, parent = {a: 0}, {}
    while todo:
        cost, u = heapq.heappop(todo)
        if cost > costs[u]:
            continue
        if u == b:
            edges = []
            while u != a:
                prev, way = parent[u]
                edges.append((u, way))
                u = prev
            return reversed(edges)
        for v, weight, way in graph[u]:
            if cost + weight < costs.get(v, math.inf):
                costs[v], parent[v] = cost + weight, (u, way)
                heapq.heappush(todo, (cost + weight, v))
    raise ValueError(f"No connected street trace for {a} to {b}")


def station(segments, anchor):
    way, x, y = anchor
    def nearest(edge):
        p, q = edge
        a, b = p[1]
        dx, dy = q[1][0]-a, q[1][1]-b
        f = max(0, min(1, ((x-a)*dx + (y-b)*dy)/(dx*dx+dy*dy)))
        hit = (round(a + f*dx, 3), round(b + f*dy, 3))
        return math.dist(hit, (x, y)), edge, hit
    dist, edge, hit = min(map(nearest, segments[way]))
    if dist > 4:
        raise ValueError(f"{anchor} is {dist:.2f} m off its reference")
    return way, edge, hit


def trace(area):
    folder = ROOT / "sources" / area["id"]
    osm = folder / "osm.json.gz"
    source, pbf = extract_for(area)
    data = json.loads(gzip.decompress(osm.read_bytes()))
    ways = {k: t for k, t, _ in data["roads"]}
    outlines = json.loads(gzip.decompress((folder/"ml.json.gz").read_bytes()))
    heights = json.loads(gzip.decompress((folder/"heights.json.gz").read_bytes()))
    # Some footpaths can legitimately cross a roof. A ground-level viewer
    # cannot pass through the solid base layer, so avoid those segments.
    polygons = [Polygon(list(zip(p[::2], p[1::2]))) for key,tags,p in data["buildings"]+outlines
                if not tags.get("needsRaster") or key in heights]
    obstacles = STRtree(polygons)
    to, _ = projection(area["center"])
    proc = osmium.FileProcessor(pbf).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
    segments = defaultdict(list)
    for way in proc.with_filter(osmium.filter.IdFilter([int(k[1:]) for k in ways])):
        tags = way.tags
        if (tags.get("name", "").lower().startswith("privada ") or
                tags.get("access") in {"private", "no", "customers", "delivery"} or tags.get("foot") in {"private", "no"}
                or tags.get("highway") in {"trunk", "motorway", "motorway_link", "trunk_link", "cycleway", "track"}
                or tags.get("tunnel") not in {None, "no"} or tags.get("bridge") not in {None, "no"}):
            continue
        key = "w" + str(way.id)
        nodes = [(v.ref, tuple(q/2 for q in to(v.location.lon, v.location.lat))) for v in way.nodes]
        for a, b in zip(nodes, nodes[1:]):
            if max(map(abs, a[1] + b[1])) < area["reach"] and a[1] != b[1]:
                segments[key].append((a, b))

    graph, coords, splits, route = defaultdict(list), {}, defaultdict(list), []
    targets = [stop["street"] for stop in area["stops"]] + area.get("via", [])
    for i, anchor in enumerate(targets, 1):
        key, (p, q), point = station(segments, anchor)
        node = p[0] if point == p[1] else q[0] if point == q[1] else -i
        if node == -i:
            splits[key, p, q].append((node, point))
        route.append(node)
    if area.get("loop"):
        route.append(route[0])
    for key, edges in segments.items():
        for p, q in edges:
            middle = sorted(splits[key, p, q], key=lambda v: math.dist(p[1], v[1]))
            chain = [p, *middle, q]
            for (u, a), (v, b) in zip(chain, chain[1:]):
                coords[u], coords[v] = a, b
                segment = LineString([(x*2,y*2) for x,y in (a,b)])
                if any(segment.intersection(polygons[k]).length > 0.002
                       for k in obstacles.query(segment,predicate="intersects")):
                    continue
                cost = math.dist(a, b)
                if ways[key]["highway"] in {"primary", "secondary", "tertiary"}:
                    cost *= 1.15
                graph[u].append((v, cost, key))
                graph[v].append((u, cost, key))
    path, sections, stops = [list(coords[route[0]])], [], [0]
    for a, b in zip(route, route[1:]):
        for u, way in shortest(graph, a, b):
            if not sections or sections[-1]["way"] != way:
                sections.append({"start": len(path)-1, "way": way, "name": ways[way].get("name", "")})
            path.append(list(coords[u]))
        if len(stops) < len(area["stops"]):
            stops.append(len(path)-1)
    metres = [0]
    for a, b in zip(path, path[1:]):
        metres.append(metres[-1]+math.dist(a, b))
    for sec in sections:
        sec["metres"] = round(metres[sec["start"]])
    markers = [{"id": s["id"], "vertex": i, "metres": round(metres[i])}
               for s, i in zip(area["stops"], stops)]
    return {"version": 1, "kind": "streets", "area": area["id"], "source": source["sha256"],
            "map": sha(osm), "outlines": sha(folder/"ml.json.gz"),
            "heights": sha(folder/"heights.json.gz"), "license": "ODbL-1.0", "loop": bool(area.get("loop")),
            "metres": round(metres[-1]), "stops": markers, "sections": sections, "path": path}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("place", type=Path)
    parser.add_argument("--record", action="store_true")
    args = parser.parse_args()
    spec = json.loads(args.place.read_text())
    result = trace(spec)
    dest = ROOT / "sources" / spec["id"] / "streets.json"
    if args.record:
        dest.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    if result != json.loads(dest.read_text()):
        raise ValueError("Tour changed, review manually")
    print(result["area"], result["metres"], "m", len(result["path"]), "vertices")
    print([(s["name"] or s["way"], s["metres"]) for s in result["sections"]])
