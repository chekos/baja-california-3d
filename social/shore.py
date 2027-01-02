"""A section through the atlas shoreline. See coast.mjs for the source geometry."""
import json
from math import radians, sin
import random
import bpy
import hashlib
from mathutils import Matrix
import numpy as np


def shore(job, here, mesh, base, material, grove):
    data=json.loads((here/(job['key']+'.json')).read_text())
    info=data['info']
    assert info['source']==job['digest'] and info['window']==job['style']['coast']
    cx,cy,w,d=info['window']
    scale=12/max(w,d)
    width,height=w*scale,d*scale
    depth=.69
    base(width+.07,height+.07,depth,coast=True)
    nx,ny=data['nx'],data['ny']
    field=np.array(data['zvals']).reshape(ny+1,nx+1)
    datum=float(field.min()) if job.get('inset') else 0
    field-=datum
    kinds=np.array(data['types']).reshape(ny,nx)
    rng=random.Random(job['key'])
    def point(x,y,z):
        return ((x-cx)*scale,(y-cy)*scale,.019+(z-datum)*scale)
    def grid(i,j):
        x=(i/nx-.5)*width
        y=(j/ny-.5)*height
        z=field[j,i]*scale
        if not kinds[max(0,j-1):j+1,max(0,i-1):i+1].all():
            z=.006*sin(y*11+x*13)+rng.uniform(-.006,.006)
        return (x,y,z+.019)
    v=[grid(i,j) for j in range(ny+1) for i in range(nx+1)]
    f,ids,leaves=[],[],[]
    # A decorative surf line is confined to the mapped water mask.
    for j in range(ny):
        wet=np.nonzero(kinds[j,:]==0)[0]
        edge=wet[-1] if len(wet) else -1
        for i in range(nx):
            k=i+j*(nx+1)
            idx=int(kinds[j,i])
            if idx==0:
                delta=edge-i
                if job['area']!='ensenada' and (delta<2 or abs(delta-6-2*sin(j*.19))<.85 and rng.random()<.83):
                    idx=6
                elif delta<10:idx=7
            if idx==3 and rng.random()<.014:
                leaves.append((*v[k],rng.uniform(.045,.115)))
            f.append((k,k+1,k+nx+2,k+nx+1))
            ids.append(idx)
    walk=job['area']=='tijuana-playas'
    mats=[material('Pacific','0e7184',.32,.22,15,.009),
          material('Shore','edcb8b' if walk else 'e6c18a',.9,.16,78,.012),
          material('Parcel','c09467' if walk else 'd6ad78',.8,.14,25,.007),
          material('Park','84954e',.9,.24,36,.012),
          material('Dune','91a35c',.85,.15,36,.008),
          material('Car park','c29f7c'),material('Foam','dff9ef',.5,.16,65,.011),
          material('Breakers','3dabb2',.45,.19,18,.009),
          material('Cut earth','c18a56',.93,.41,25,.014),
          material('Pool','2ca9bc',.48)]
    for edge in [list(range(nx+1)),[j*(nx+1)+nx for j in range(ny+1)],
                 [ny*(nx+1)+i for i in range(nx,-1,-1)],
                 [j*(nx+1) for j in range(ny,-1,-1)]]:
        for i,k in zip(edge,edge[1:]):
            n=len(v)
            v.extend([(*v[i][:2],-.009),(*v[k][:2],-.009)])
            f.append((i,n,n+1,k))
            ids.append(8)
    mesh('Pacific coast',v,f,mats,ids)
    if leaves:grove(leaves,job['key'])
    # Darker pigments distinguish the mapped deck and stairs from the sand at feed size.
    pigment={'cdb28b':'b87847','bda27d':'995a34','795036':'543323',
             'e1c495':'e7e1c8','986747':'7e4023','b68551':'792d17'}
    for color,layer in data['layers'].items():
        if walk:color=pigment.get(color,color)
        vs=[point(*v) for v in layer['v']]
        mesh('Walk and context',vs,layer['f'],[material('Shore '+color,color)])
    if job['lod']:
        source=here.parents[1]/job['source']
        assert hashlib.sha256(source.read_bytes()).hexdigest()==job['digest']
        bpy.ops.import_scene.gltf(filepath=str(source),import_shading='NORMALS')
        hx,hy,hz=point(*info['anchor'])
        transform=Matrix.Translation((hx,hy,hz+.003)) @ Matrix.Scale(scale,4)
        bpy.context.view_layer.update()
        for obj in bpy.context.selected_objects:
            if obj.type=='MESH':obj.matrix_world=transform @ obj.matrix_world
    return radians(job['bearing']),depth
