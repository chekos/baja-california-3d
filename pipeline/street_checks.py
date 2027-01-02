"""Cross-check the OSM walk with the displayed base and authored solids.

A collision test in model space does not guarantee real pedestrian access.
"""
import gzip
import json
import math

import numpy as np
import shapely as sh
from mesh_plan import read_mesh
from setup import ROOT


def slice_edges(triangles,height=1.7):
    """Intersect a horizontal plane with each non-horizontal triangle."""
    above = triangles[:,:,1] >= height
    triangles = triangles[above.any(axis=1) & ~above.all(axis=1)]
    if not triangles.size:
        return []
    other = np.roll(triangles,-1,axis=1)
    spans = (triangles[:,:,1] >= height) != (other[:,:,1] >= height)
    a = triangles[spans]
    b = other[spans]
    fraction = ((height-a[:,1])/(b[:,1]-a[:,1]))[:,None]
    pts = (a + fraction*(b-a))[:,::2].reshape(-1,2,2)
    segments = sh.linestrings(pts)
    return segments[sh.length(segments)>1e-6]


def check(area):
    base = ROOT/'dist/data'/area['id']
    data = json.loads(gzip.decompress((base/'map.bin').read_bytes()))
    path = data['walk']['path']
    road = sh.LineString([(x,-n) for x,n in path])
    polygons = [sh.Polygon([(x/2,-n/2) for x,n in zip(p[::2],p[1::2])]) for *_,p in data['buildings']]
    tree = sh.STRtree(polygons)
    occupied = [data['buildings'][i][0] for i in tree.query(road,predicate='intersects')
                if road.intersection(polygons[i]).length > .001]
    if occupied:
        raise ValueError(f"Route intersects displayed building interiors {occupied}")
    lon,lat = area['center']
    xscale = 111320*math.cos(math.radians(lat))
    hits = []
    for s in area['stops']:
        u,v = s['at']
        off = np.array([(u-lon)*xscale,(lat-v)*111320])
        local = sh.transform(road,lambda coords:coords-off)
        for i in [0,1]:
            layers = read_mesh(base/s['id']/f'lod{i}.glb')
            for name,mesh in layers.items():
                edges = slice_edges(mesh)
                if len(edges) and sh.intersects(local,edges).any():
                    hits.append((s['id'],name,i))
    if hits:
        raise ValueError(f"Model surfaces on route at nominal 1.7 m: {hits}")
    print(area['id'],round(road.length,3),'m, no interior crossing of',len(polygons),
          'base outlines or nominal eye-plane collision with either LOD')


if __name__=='__main__':
    for spec in sorted((ROOT/'places').glob('*.json')):
        area = json.loads(spec.read_text())
        if area.get('streetTour'):
            check(area)
