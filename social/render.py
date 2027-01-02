"""Render the Atlas's own LOD1 meshes as physical studies on a small tabletop.
Run from the repo root with Blender 4.3.2 using the commands in README.md.
No photographs, external textures or network access.
"""
import argparse
import hashlib
import json
import math
import random
import sys
from math import cos, sin, pi, radians
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector, Matrix

ROOT = Path(__file__).resolve().parents[1]
HERE = ROOT / 'work/cards'
JOBS = {r['key']:r for r in json.loads((HERE / 'plan.json').read_text())}
args = argparse.ArgumentParser()
args.add_argument('--only', nargs='+')
args.add_argument('--draft', action='store_true')
args.add_argument('--samples', type=int, default=36)
args.add_argument('--skip', action='store_true')
a = args.parse_args(sys.argv[sys.argv.index('--')+1:])
OUT = HERE / ('draft' if a.draft else 'frames')
OUT.mkdir(exist_ok=True)
cache = {}


def linear(hexcode):
    return tuple(((c/255+.055)/1.055)**2.4 if c>10 else c/3294.6
                 for c in bytes.fromhex(hexcode)) + (1.,)


def material(name, color, rough=.78, grain=0, scale=35, bump=.03):
    if name in cache:
        return cache[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    cache[name] = mat
    group = mat.node_tree
    shader = group.nodes.get('Principled BSDF')
    c = linear(color) if isinstance(color,str) else color
    shader.inputs['Base Color'].default_value = c
    shader.inputs['Roughness'].default_value = rough
    if grain:
        tex = group.nodes.new('ShaderNodeTexCoord')
        noise = group.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = scale
        noise.inputs['Detail'].default_value = 3.
        group.links.new(tex.outputs['Object'],noise.inputs['Vector'])
        ramp = group.nodes.new('ShaderNodeValToRGB')
        for e, m, p in zip(ramp.color_ramp.elements,(1-grain,1+grain),(.23,.77)):
            e.position=p
            e.color=tuple(min(x*m,1.) for x in c[:3])+(1.,)
        group.links.new(noise.outputs['Fac'],ramp.inputs[0])
        group.links.new(ramp.outputs[0],shader.inputs['Base Color'])
        if bump:
            b=group.nodes.new('ShaderNodeBump')
            b.inputs['Strength'].default_value=.52
            b.inputs['Distance'].default_value=bump
            group.links.new(noise.outputs['Fac'],b.inputs['Height'])
            group.links.new(b.outputs[0],shader.inputs['Normal'])
    return mat


def mesh(name, vertices, faces, materials, ids=None):
    m=bpy.data.meshes.new(name)
    m.from_pydata(vertices,[],faces)
    m.update()
    ob=bpy.data.objects.new(name,m)
    bpy.context.scene.collection.objects.link(ob)
    for mat in materials:
        m.materials.append(mat)
    if ids is not None:
        m.polygons.foreach_set("material_index",np.array(ids,dtype=np.int32))
    return ob


def box(name,center,size,mat,r=0):
    x,y,z=(v/2 for v in size)
    vs=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),
        (-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    fs=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    ob=mesh(name,vs,fs,[mat])
    ob.location=center
    if r:
        bevel=ob.modifiers.new('Soft corners','BEVEL')
        bevel.width=r
        bevel.segments=4
        bevel.harden_normals=True
    return ob


def trim(v):
    return round(float(v),4)


def grove(points, seed):
    """Tiny decorative foliage on the rim of the plinth, outside the mapped model."""
    if not points:
        return
    rng=random.Random(seed)
    palette=[material('stem','71442b')]+[material('olive'+str(i),col,.92,.32,39,.012)
        for i,col in enumerate(['495727','657325','748434','8b912d','9a9e43','545f21'])]
    vs,fs,ids=[],[],[]
    def blob(x,y,z,rx,ry,rz,mid,detail=5):
        off=len(vs)
        rings=detail
        for j in range(rings+1):
            lat=(j/rings-.5)*pi
            for i in range(rings*2):
                t=2*pi*(i+(j%2)*.5)/(rings*2)
                r=cos(lat)*(rng.uniform(.78,1.18) if mid else 1)
                vs.append((x+rx*r*cos(t), y+ry*r*sin(t), z+rz*sin(lat)))
                if j:
                    start=off+(j-1)*rings*2
                    aa=start+i
                    bb=start+(i+1)%(rings*2)
                    fs.append((aa,bb,bb+rings*2,aa+rings*2))
                    ids.append(mid)
    for x,y,z,r in points:
        blob(x,y,z+r*1.20,.14*r,.14*r,1.5*r,0,3)
        pick=rng.choice([1,1,2,3])
        blob(x,y,z+r*2.5,.88*r,.84*r,r,pick)
        for j in range(18):
            t=rng.uniform(0,2*pi)
            u=rng.uniform(-.52,1)
            f=math.sqrt(1-u*u)*r*.72
            b=rng.uniform(.3,.54)*r
            blob(x+f*cos(t),y+f*sin(t),z+r*(2.52+u*.89),
                 b,b,b*1.13,rng.choice([pick,pick+1,pick+2,6]),3)
    mesh('Miniature foliage',vs,fs,palette,ids)


def base(w,d,depth,top=0,coast=False):
    stone=material('Cork','a66b42',.83,.72,17,.045)
    cream=material('Edging','e5b683',.72,.23,31,.011)
    plaster=material('Paving','dbbc92',.77,.16,23,.012)
    box('Cork',(0,0,top-depth/2-.015),(w,d,depth-.03),stone,.085)
    box('Edge',(0,0,top-.035),(w-.018,d-.018,.065),cream,.024)
    if not coast:
        box('Limestone',(0,0,top-.012),(w-.08,d-.08,.023),plaster,.009)
        # Finely scored presentation surface. No invented street alignments.
        seam=material('Recess','b08c67')
        vs,fs=[],[]
        for axis,length in enumerate((w,d)):
            n=round(length/.49)
            for i in range(1,n):
                p=(i/n-.5)*length
                off=len(vs)
                if axis==0:
                    vs.extend([(p+dx*(.003),s*(d/2-.05),top) for dx,s in [(-1,-1),(1,-1),(1,1),(-1,1)]])
                else:
                    vs.extend([(s*(w/2-.05),p+dy*.003,top) for s,dy in [(-1,-1),(1,-1),(1,1),(-1,1)]])
                fs.append((off,off+1,off+2,off+3))
        mesh('Paving joints',vs,fs,[seam])


def points(ob):
    m=ob.data
    p=np.empty(3*len(m.vertices),dtype=np.float32)
    m.vertices.foreach_get('co',p)
    mat=np.asarray(ob.matrix_world)
    return p.reshape(-1,3) @ mat[:3,:3].T + mat[:3,3]


def model(job):
    source=ROOT/job['source']
    assert hashlib.sha256(source.read_bytes()).hexdigest()==job['digest']
    bpy.ops.import_scene.gltf(filepath=str(source),import_shading='NORMALS')
    models=[ob for ob in bpy.context.selected_objects if ob.type=='MESH']
    assert models
    bpy.context.view_layer.update()
    if job.get('neighbor'):
        from crossing import crossing
        return crossing(job,ROOT,models,mesh,base,material)
    if job['style'].get('window'):
        from avenue import avenue
        return avenue(job,ROOT,models,mesh,box,base,material,grove)
    raw=np.vstack([points(ob) for ob in models])
    # Orient the board, never the model's geography relative to its camera.
    bearing=radians(job['bearing'])
    def score(angle):
        c,s=cos(angle),sin(angle)
        xy=raw[:,:2] @ np.array([[c,-s],[s,c]])
        low,high=xy.min(0),xy.max(0)
        width,depth=high-low
        face=abs(sin((bearing+angle)*2))
        return width*depth*(1+.13*abs(.85-face)),low,high,angle
    _,low,high,angle=min((score(radians(i)) for i in range(0,90,2)),key=lambda t:t[0])
    lengths=high-low
    scale=10/max(*lengths,raw[:,2].max()*.87)
    center=(low+high)/2
    width,depth=np.maximum(lengths*scale+1.92,[5.25,5.25])
    height=.72
    transform=Matrix.Translation((-center[0]*scale,-center[1]*scale,-raw[:,2].min()*scale+.004)) @ Matrix.Scale(scale,4) @ Matrix.Rotation(-angle,4,'Z')
    for ob in models:
        ob.matrix_world=transform @ ob.matrix_world
        for m in ob.data.materials:
            if m and m.use_nodes:
                shader=m.node_tree.nodes.get('Principled BSDF')
                if shader:
                    shader.inputs['Metallic'].default_value*=.5
                    shader.inputs['Roughness'].default_value=max(.36,shader.inputs['Roughness'].default_value)
    base(width,depth,height)
    # Rim-only foliage is a model-making convention. Keep the actual site readable.
    clear=[]
    for sx in [-1,1]:
        for sy in [-1,1]:
            x,y=sx*(width/2-.48),sy*(depth/2-.48)
            if sin(bearing+angle)*x + cos(bearing+angle)*y < .28*max(width,depth):
                clear.extend([(x,y,0,.34),(x-sx*.93,y,0,.255),(x,y-sy*.86,0,.28)])
            else:
                clear.append((x,y,0,.19))
    if job['id'] in ('museo','cetto','liceaga'):
        # A fine vineyard motif on the base, outside the measured envelope.
        vineyard=material('Leaves','7e8520',.9,.45,33,.021)
        for k in (-1,1):
            for j in range(3):
                x=k*(width/2-.23-j*.265)
                box('Vines',(x,0,.071),(.125,depth-3.1,.14),vineyard,.045)
    grove(clear,job['key'])
    return bearing+angle, height


def orient_tile(job):
    previous=set(bpy.context.scene.objects)
    if not job['style'].get('coast'):
        angle,depth=model(job)
    else:
        from shore import shore
        angle,depth=shore(job,HERE,mesh,base,material,grove)
    bpy.context.view_layer.update()
    objs=[ob for ob in bpy.context.scene.objects if ob not in previous and ob.type=='MESH']
    m=Matrix.Rotation(angle-pi,4,'Z')
    # The source camera looks from (sin(a),cos(a),0). Rotate the entire scene so that
    # the equivalent studio camera is on negative Y. Screen right is geographic east at 180°.
    for ob in objs:
        ob.matrix_world=Matrix.Translation((0,0,depth)) @ m @ ob.matrix_world
    bpy.context.view_layer.update()
    return objs


def separate(groups):
    """Leave physical clearance between rotated cork bases on the tabletop."""
    boards=[]
    for obs in groups:
        ob=next(ob for ob in obs if ob.name.split('.')[0]=='Cork')
        v=points(ob)[:4,:2]
        center=v.mean(axis=0)
        edge=v[[1,3]]-v[0]
        boards.append((center,v-center,edge/np.linalg.norm(edge,axis=1)[:,None]))
    spacing=1.
    for i,(c,v,axes) in enumerate(boards):
        for d,w,other in boards[:i]:
            # Separating axes of both plinths. The first clear axis is sufficient.
            required=min(((v@n).max()+(w@n).max()+.13)/max(abs((d-c)@n),1e-8)
                         for n in np.vstack([axes,other]))
            spacing=max(spacing,required)
    print('SPACING',round(spacing,4),flush=True)
    if spacing>1:
        for (center,_,_),obs in zip(boards,groups):
            shift=Matrix.Translation((*(center*(spacing-1)),0.))
            for ob in obs:ob.matrix_world=shift @ ob.matrix_world


def compose(job):
    if job.get('members'):
        groups=[]
        for key in job['members']:
            group=orient_tile(JOBS[key])
            groups.append(group)
        layout=job.get('layout',[(-4.25,2.5,8.65),(-.35,-3.94,9.85),(4.5,2.65,8.58)])
        assert len(layout)==len(groups)==3
        for obs,(cx,cy,width) in zip(groups,layout):
            p=np.vstack([points(o) for o in obs])
            scale=width/np.ptp(p[:,0])
            m=Matrix.Translation((cx,cy,0)) @ Matrix.Scale(scale,4)
            for ob in obs: ob.matrix_world=m @ ob.matrix_world
        separate(groups)
        pitch=radians(33)
    elif job['style'].get('detail'):
        # A second, larger-scale cut of the same anchor reveals the decking.
        style=job['style']['detail']
        detail=dict(job,key=job['key']+'.detail',inset=True,style=style,bearing=style['bearing'])
        groups=[]
        for board,cx,cy,width in [(job,-2.35,2.45,11.1),(detail,1.75,-6.1,12.9)]:
            obs=orient_tile(board)
            groups.append(obs)
            pts=np.vstack([points(o) for o in obs])
            factor=width/np.ptp(pts[:,0])
            m=Matrix.Translation((cx,cy,0)) @ Matrix.Scale(factor,4)
            for ob in obs:ob.matrix_world=m @ ob.matrix_world
        separate(groups)
        pitch=radians(job['pitch'])
    else:
        orient_tile(job)
        pitch=radians(job['pitch'])
    bpy.context.view_layer.update()
    pts=np.vstack([points(o) for o in bpy.context.scene.objects if o.type=='MESH'])
    u=pts[:,0]
    v=pts[:,1]*sin(pitch)+pts[:,2]*cos(pitch)
    # Find the maximum orthographic scale that preserves the title window, edge,
    # contact shadows and visible license. No camera parameters come from a visitor.
    umax,umin,vmax,vmin=map(float,[u.max(),u.min(),v.max(),v.min()])
    w,h=umax-umin,vmax-vmin
    left=41
    right=1162
    margin=48
    limit=min((right-left)/w, (589-margin)/h)
    title_left=700 if len(job['caption'][0])>16 else 755
    found=None
    for f in np.linspace(1,.54,47):
        scale=limit*f
        ybottom=min(586,323+h*scale*.5+14+(1-f)*215)
        yy=ybottom-(v-vmin)*scale
        xleft=min(424-w*scale/2,right-w*scale)
        xleft=max(left,xleft)
        high=yy<(220 if len(job['caption'][0])>16 else 172)
        xright=(u[high].max()-umin)*scale if np.any(high) else 0
        if xright+left<title_left:
            found=(scale,min(xleft,title_left-xright),ybottom)
            break
    assert found
    scale,xleft,ybottom=found
    center_x=umin+(600-xleft)/scale
    center_v=vmin+(ybottom-315)/scale
    target=Vector((center_x,center_v*sin(pitch),center_v*cos(pitch)))
    data=bpy.data.cameras.new('Tabletop')
    camera=bpy.data.objects.new('Tabletop',data)
    bpy.context.scene.collection.objects.link(camera)
    data.type='ORTHO'
    data.ortho_scale=1200/scale
    data.clip_end=350
    camera.location=target+Vector((0,-100*cos(pitch),100*sin(pitch)))
    camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.camera=camera
    return [trim(k) for k in [xleft,ybottom-h*scale,xleft+w*scale,ybottom]]


def light(name, position, power, diameter, color):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=power
    data.color=color
    data.shape='DISK'
    data.size=diameter
    ob=bpy.data.objects.new(name,data)
    bpy.context.scene.collection.objects.link(ob)
    ob.location=position
    ob.rotation_euler=(-Vector(position)).to_track_quat('-Z','Y').to_euler()


def render(job):
    output=OUT/(job['key']+'.png')
    if a.skip and output.exists():return
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cache.clear()
    random.seed(job['key'])
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=5 if a.draft else a.samples
    scene.cycles.max_bounces=3
    scene.cycles.diffuse_bounces=2
    scene.cycles.glossy_bounces=2
    scene.cycles.use_denoising=False
    scene.cycles.use_adaptive_sampling=False
    scene.cycles.seed=81
    scene.render.resolution_x=1200
    scene.render.resolution_y=630
    scene.render.resolution_percentage=60 if a.draft else 100
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGB'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=-.03
    world=bpy.data.worlds.new('Atelier')
    scene.world=world
    world.use_nodes=True
    ambient=world.node_tree.nodes['Background']
    ambient.inputs[0].default_value=(.76,.79,.94,1.)
    ambient.inputs[1].default_value=.39
    bounds=compose(job)
    light('Key',(-6,-9,14),2300,3.85,(1.,.83,.64))
    light('Fill',(10,-5,9),870,9,(.80,.88,1.))
    light('Amber',(3.8,9,12),1800,4,(1.,.72,.41))
    mat=material('Backdrop','18171d',.92,.11,3,0)
    mat.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.11
    mat.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=linear('13131c')
    mat.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=.9
    box('Table',(0.,0.,-.17),(120.,120.,.32),mat)
    scene.render.filepath=str(output)
    bpy.ops.render.render(write_still=True)
    print('CARD',job['key'],bounds,flush=True)
    output.with_suffix('.json').write_text(json.dumps({'key':job['key'],'bounds':bounds,
        'samples':scene.cycles.samples,'renderer':bpy.app.version_string,
        **({'glbSha256':job['digest'],'mapSha256':job['mapDigest']} if 'mapDigest' in job else {}),
        **({'neighborSha256':job['neighbor']['digest']} if 'neighbor' in job else {}),
        'sha256':hashlib.sha256(output.read_bytes()).hexdigest()}))


if __name__=='__main__':
    sys.path.insert(0,str(ROOT/'social'))
    for key in a.only or [k for k,v in JOBS.items() if not v.get('image')]:
        render(JOBS[key])
