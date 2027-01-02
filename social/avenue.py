"""Build an archival model of Calle Primera around the atlas arch GLB.
Coordinates stay in the atlas projection. Edges clip to the wooden presentation
tile. Unknown heights are printed as plan shapes. No aerial imagery or photos.
"""
import bmesh
import gzip
import hashlib
import json
from math import atan2, cos, sin, radians
from mathutils import Matrix


def avenue(job, root, models, mesh, box, base, material, grove):
    src = root / job['map']
    assert hashlib.sha256(src.read_bytes()).hexdigest() == job['mapDigest']
    data = json.loads(gzip.decompress(src.read_bytes()))
    center = data['center']
    ox = (job['at'][0]-center[0])*111320*cos(radians(center[1]))
    oy = (job['at'][1]-center[1])*111320
    line = data['revu']['path']
    angle = atan2(line[1][0]-line[0][0], line[0][1]-line[1][1])
    c, s = cos(angle), sin(angle)
    sc, margin = .12, 2.25
    width, depth, shift = job['style']['window']
    w, d = width/2, depth/2
    base(sc*width+.22,sc*depth+.22,.64)
    # Blender's vertical axis is Z. The imported mesh's +Y points north.
    transform = (Matrix.Translation((0,shift*sc,.014)) @ Matrix.Scale(sc,4) @ Matrix.Rotation(-angle,4,'Z'))
    for ob in models:
        ob.matrix_world = transform @ ob.matrix_world
        for index, mat in enumerate(ob.data.materials):
            if mat and mat.use_nodes:
                shader = mat.node_tree.nodes.get('Principled BSDF')
                if shader:
                    shader.inputs['Metallic'].default_value *= .55
                    # A light metallic finish keeps the slender stays visible
                    # against the dark tabletop. Omit miniature lettering.
                    if mat.name.startswith('Tirantes'):
                        shader.inputs['Base Color'].default_value = (.38,.44,.46,1.)
                    if mat.name.startswith('Rotulación'):
                        bm = bmesh.new()
                        bm.from_mesh(ob.data)
                        lettering = [f for f in bm.faces if f.material_index == index]
                        assert 0 < len(lettering) < len(bm.faces)/5
                        bmesh.ops.delete(bm, geom=lettering, context='FACES')
                        bm.to_mesh(ob.data)
                        bm.free()
                        ob.data.update()

    def local(x, n):
        x -= ox
        n -= oy
        return c*x+s*n, -s*x+c*n+shift

    def cut(points):
        for j,limit in ((0,w),(1,d)):
            for sign in (-1,1):
                if not points:
                    return []
                out = []
                a = points[-1]
                for b in points:
                    ia, ib = a[j]*sign<=limit, b[j]*sign<=limit
                    if ia != ib:
                        t = (sign*limit-a[j])/(b[j]-a[j])
                        out.append(tuple(a[q]+t*(b[q]-a[q]) for q in (0,1)))
                    if ib:
                        out.append(b)
                    a = b
                points = out
        return points

    def shape(name, pts, mat, z, high=0):
        pts = cut(pts)
        n = len(pts)
        if n < 3:
            return
        area=sum(x0*y1-x1*y0 for (x0,y0),(x1,y1) in zip(pts,pts[1:]+pts[:1]))/2
        if abs(area)<.01:
            return
        if area<0:
            pts.reverse()
        v = [(sc*x,sc*y,z) for x,y in pts]
        if high:
            v += [(x,y,z+high) for x,y,_ in v]
            faces = [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
            faces.append(tuple(range(n,2*n)))
        else:
            faces=[tuple(range(n))]
        mesh(name,v,faces,[mat])
    enamel = material('Avenida','665953',.85,.34,43,.022)
    paving = material('Loseta','c28656',.9,.41,61,.01)
    accent = material('Marfil','f9e7be')
    relief = [material('Stucco '+k,k,.86,.42,27,.008) for k in
              ('dd995f','b57252','e3b584','eed9ad','9b735c')]
    terra = material('Teja','91533e',.83,.21,31,.03)
    # Conventional widths distinguish the road from the pavements, without
    # asserting lane dimensions, current closures or pedestrian priority.
    def ribbon(segment, half, mat, z):
        for p,q in zip(segment,segment[1:]):
            x,y=p
            dx,dy=q[0]-x,q[1]-y
            length=(dx*dx+dy*dy)**.5
            if length<.01:
                continue
            nx,ny=dy*half/length,-dx*half/length
            shape('Trazo',[(a+k*nx,b+k*ny) for (a,b),k in [(p,1),(q,1),(q,-1),(p,-1)]],mat,z)
    road=[local(*p) for p in line[:6]]
    crossings=[]
    for fid,kind,name,coords,_ in data['roads']:
        if fid in ['w1233426019','w25932784','w787799218','w781862207']:
            pts = [local(x/2,y/2) for x,y in zip(coords[::2],coords[1::2])]
            if fid=='w781862207':
                # Include only the real northward continuation to the tile edge.
                north=[pt for pt in pts if pt[1]>road[0][1]+.5]
                road=north+road
            else:
                crossings.append((kind,pts))
    assert len(road)>=6
    for kind,pts in crossings:
        ribbon(pts,4.8,paving,.004)
    ribbon(road,11.9,paving,.005)
    ribbon(road,8.04,accent,.007)
    ribbon(road,7.36,enamel,.009)
    ribbon(road,.17,accent,.011)
    # Architectural context is cut from the exact same runtime OSM layer.
    count=0
    for fid,height,method,_,xy in data['buildings']:
        if not min(xy[::2])/2<ox+180 or not max(xy[::2])/2>ox-180:
            continue
        if not min(xy[1::2])/2<oy+180 or not max(xy[1::2])/2>oy-180:
            continue
        ring=cut([local(x/2,y/2) for x,y in zip(xy[:-2:2],xy[1:-1:2])])
        if len(ring)<3:
            continue
        count+=1
        mat=relief[count%len(relief)]
        if height:
            h=height*.1*sc
            shape(fid,ring,mat,.012,h)
            shape(fid+' cornisa',ring,accent,.012+h,.022)
            mx,my=(sum(p[j] for p in ring)/len(ring) for j in (0,1))
            roof=[(mx+(x-mx)*.93,my+(y-my)*.93) for x,y in ring]
            shape(fid+' cubierta',roof,terra,.035+h,.012)
        else:
            shape(fid,ring,paving,.013)
    trees=[]
    for _,x,y,*rest in data['trees']:
        x,y=local(x/2,y/2)
        if abs(x)<w-margin and abs(y)<d-margin:
            trees.append((x*sc,y*sc,.013,.232))
    grove(trees,job['key'])
    assert trees and count>4
    print('Revolución miniature',count,'footprints and',len(trees),'mapped trees',flush=True)
    return radians(job['bearing'])+angle,.64
