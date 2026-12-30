"""Blender studio shared by the picture scripts: materials, lights, camera, rounded boxes."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.environ.get('ART_WORK', '/tmp/cloudops-art')
import bpy, math
from mathutils import Vector
RED='#e00038'
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
def reset(w,h,samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles
    c.device='CPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.02
    c.use_denoising=True; c.max_bounces=7
    s.render.film_transparent=True; s.render.resolution_x=w; s.render.resolution_y=h
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    try: s.view_settings.view_transform='Khronos PBR Neutral'
    except Exception as e: s.view_settings.view_transform='Standard'
    wd=bpy.data.worlds.new('w'); s.world=wd; wd.use_nodes=True
    nt=wd.node_tree; bg=next((n for n in nt.nodes if n.type=='BACKGROUND'),None) or nt.nodes.new('ShaderNodeBackground')
    out=next((n for n in nt.nodes if n.type=='OUTPUT_WORLD'),None) or nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(bg.outputs[0],out.inputs[0])
    # studio dome: bright above, dark below, with slow soft variation so that flat metal never reflects one plain grey
    tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sx.inputs[0])
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.7; nz.inputs['Detail'].default_value=0; nt.links.new(tc.outputs['Generated'],nz.inputs['Vector'])
    def mth(op,x,y):
        n=nt.nodes.new('ShaderNodeMath'); n.operation=op
        for i,v in enumerate((x,y)):
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: nt.links.new(v,n.inputs[i])
        return n.outputs[0]
    fac=mth('ADD',mth('ADD',mth('MULTIPLY',sx.outputs['Z'],.95),.36),mth('ADD',mth('MULTIPLY',mth('SUBTRACT',nz.outputs[0],.5),1.5),mth('MULTIPLY',sx.outputs['X'],-.42)))
    rp=nt.nodes.new('ShaderNodeValToRGB'); e=rp.color_ramp.elements; e[0].position=0; e[0].color=(.05,.042,.046,1); e[1].position=1; e[1].color=(1.25,1.2,1.22,1)
    m1=e.new(.36); m1.color=(.13,.115,.12,1); m2=e.new(.66); m2.color=(.62,.59,.6,1)
    nt.links.new(fac,rp.inputs[0]); nt.links.new(rp.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1
    M.clear(); return s
M={}
def mat(name,color,metal=0,rough=.4,emit=0,coat=0,tex=None):
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree
    b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    i=b.inputs; i['Base Color'].default_value=lin(color); i['Metallic'].default_value=metal; i['Roughness'].default_value=rough
    if coat: i['Coat Weight'].default_value=coat; i['Coat Roughness'].default_value=.08
    if emit: i['Emission Color'].default_value=lin(color); i['Emission Strength'].default_value=emit
    if tex:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(tex); t.interpolation='Cubic'
        i['Base Color'].default_value=(0,0,0,1); nt.links.new(t.outputs[0],i['Emission Color']); i['Emission Strength'].default_value=1; i['Roughness'].default_value=.12; i['Specular IOR Level'].default_value=.25
    M[name]=m; return m
def steel(): return mat('steel','#e9e6e8',1,.22)
def satin(): return mat('satin','#b9b4b7',1,.34)
def space(): return mat('space','#a39ca0',1,.33)
def dark(): return mat('dark','#2a2528',.9,.32)
def black(): return mat('black','#0b090a',.0,.35)
def red(): return mat('red',RED,.35,.26,coat=1)
def glow(): return mat('glow','#ff1236',0,.4,emit=1.35)
def box(w,d,h,loc=(0,0,0),r=.05,m=None,parent=None,seg=6,vr=None):
    """rounded box; vr = larger radius on the vertical edges"""
    import bmesh
    me=bpy.data.meshes.new('b'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co=Vector((v.co.x*w,v.co.y*d,v.co.z*h))
    if vr:
        e=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)>h*.9]
        bmesh.ops.bevel(bm,geom=e,offset=vr,segments=14,profile=.5,affect='EDGES')
    bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('b',me); bpy.context.collection.objects.link(o); o.location=loc
    if r:
        b=o.modifiers.new('b','BEVEL'); b.width=min(r,h*.49); b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(40)
    for p in me.polygons: p.use_smooth=True
    n=o.modifiers.new('n','WEIGHTED_NORMAL'); n.keep_sharp=False
    if m: me.materials.append(m)
    if parent: o.parent=parent
    return o
def empty(loc=(0,0,0),rot=(0,0,0),parent=None):
    o=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.parent=parent; return o
def plane(w,h,m,parent=None,loc=(0,0,0),rot=(0,0,0)):
    me=bpy.data.meshes.new('p'); me.from_pydata([(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[],[(0,1,2,3)])
    uv=me.uv_layers.new(); 
    for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]): uv.data[i].uv=c
    me.materials.append(m); o=bpy.data.objects.new('p',me); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.parent=parent; return o
def area(loc,size,power,target=(0,0,0),color='#ffffff',sizey=None):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size=size; l.size_y=sizey or size; l.energy=power; l.color=lin(color)[:3]
    o=bpy.data.objects.new('l',l); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; return o
def camera(loc,target,lens=70,ortho=None):
    c=bpy.data.cameras.new('c'); c.lens=lens
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=o; return o
def studio(k=1):
    area((0,-1,7),7,520*k,sizey=4); area((-6,-4,3),3,260*k,sizey=6); area((6,-3,2.5),2,300*k,sizey=6)
    area((0,-8,1),6,90*k,sizey=3); area((4.5,3,-2),3,260*k,color='#ff0a32'); area((-4,5,4),4,220*k)
def render(p):
    bpy.context.scene.render.filepath=p; bpy.ops.render.render(write_still=True)
def tube(pts,r,m,parent=None):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=8; cu.resolution_u=40; cu.use_fill_caps=True
    s=cu.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for b,(p,h1,h2) in zip(s.bezier_points,pts): b.co=p; b.handle_left=h1; b.handle_right=h2
    cu.materials.append(m); o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o); o.parent=parent; return o
