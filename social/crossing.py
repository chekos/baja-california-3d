"""A paired diorama placed directly from the Atlas's two Mexicali anchors and OSM lines."""
import gzip
import hashlib
import json
import math

import bpy
from mathutils import Matrix


def clipped(polygon, rect):
    for axis, sign in ((0,1), (0,-1), (1,1), (1,-1)):
        edge = rect[axis + (2 if sign == 1 else 0)]
        result = []
        for a,b in zip(polygon,polygon[1:]+polygon[:1]):
            fa, fb = sign*(a[axis]-edge), sign*(b[axis]-edge)
            if fa <= 0:
                result.append(a)
            if (fa <= 0) != (fb <= 0):
                t = fa/(fa-fb)
                result.append([x+t*(y-x) for x,y in zip(a,b)])
        polygon = result
    return polygon


def crossing(job, root, models, mesh, base, material):
    other = job['neighbor']
    payload = (root/job['map']).read_bytes()
    assert hashlib.sha256(payload).hexdigest() == job['mapDigest']
    assert hashlib.sha256((root/other['source']).read_bytes()).hexdigest() == other['digest']
    data = json.loads(gzip.decompress(payload))
    lon,lat = data['center']
    def xy(at):
        return ((at[0]-lon)*111320*math.cos(math.radians(lat)), (at[1]-lat)*111320)
    x0,y0 = xy(job['at'])
    x1,y1 = xy(other['at'])
    assert 17.4 < y0-y1 < 17.7 and .9 < x0-x1 < 1.2
    # Preserve the two geographic anchors. The floating symbol is intentionally unscaled.
    bpy.ops.import_scene.gltf(filepath=str(root/other['source']),import_shading='NORMALS')
    gate = [ob for ob in bpy.context.selected_objects if ob.type=='MESH']
    assert gate and not set(gate).intersection(models)
    xlo,ylo,xhi,yhi = (-8.4,-28.3,11.7,9.25)
    scale = 10/(yhi-ylo)
    height = .48
    def pos(x,y,z):
        return ((x-(xlo+xhi)/2)*scale,(y-(ylo+yhi)/2)*scale,z)
    base((xhi-xlo)*scale, (yhi-ylo)*scale, height)
    for group,x,y in ((models,0,0),(gate,x1-x0,y1-y0)):
        mat = Matrix.Translation(pos(x,y,.015)) @ Matrix.Scale(scale,4)
        for ob in group:
            ob.matrix_world = mat @ ob.matrix_world
    # Widths are the street-class symbols used in app/map.mjs, not curb surveys.
    ways = {'w17503308':9,'w757329770':9,'w757329771':9,'w771889420':11,'w17503306':10}
    found = set()
    trim = .32
    rect = (xlo+trim,ylo+trim,xhi-trim,yhi-trim)
    edge = material('Orilla','eed4a3',.88,.3)
    road = material('Pavimento','94816e',.85,.33)
    layer = 0
    for key,_,_,path,_ in data['roads']:
        if key not in ways:
            continue
        found.add(key)
        pts = [(x/2-x0,y/2-y0) for x,y in zip(path[::2],path[1::2])]
        for (x,y),(u,v) in zip(pts,pts[1:]):
            length = math.hypot(u-x,v-y)
            if not length:
                continue
            nx,ny = (y-v)/length,(u-x)/length
            for mat,d,z in ((edge,.67,.004),(road,0,.009)):
                w = ways[key]/2+d
                strip = clipped([[a+s*nx*w,b+s*ny*w] for a,b,s in
                    [(x,y,-1),(u,v,-1),(u,v,1),(x,y,1)]],rect)
                if len(strip)>2:
                    layer += 1
                    mesh('Calle', [pos(a,b,z+layer*.00018) for a,b in strip], [tuple(range(len(strip)))], [mat])
    assert found == set(ways)
    return math.radians(job['bearing']), height
