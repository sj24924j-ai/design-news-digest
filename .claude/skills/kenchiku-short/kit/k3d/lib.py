"""Blender(bpy) の小さな道具箱。メッシュ・材質・カメラをコードだけで作る。"""
import math, random
import bpy
import numpy as np
from mathutils import Vector, Matrix

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene

def link(ob, coll=None):
    (coll or bpy.context.scene.collection).objects.link(ob); return ob

def mesh_obj(name, V, F, mat=None, coll=None, uv=None, col=None, smooth=False, mats=None, midx=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F])
    if uv is not None:
        l = me.uv_layers.new(name="uv"); l.data.foreach_set("uv", np.asarray(uv, dtype=np.float32).ravel())
    if col is not None:  # 面ごとの色（乱数の入れ物）
        a = me.attributes.new("rnd", "FLOAT_COLOR", "FACE"); a.data.foreach_set("color", np.asarray(col, dtype=np.float32).ravel())
    for m in (mats or ([mat] if mat else [])): me.materials.append(m)
    if midx is not None: me.polygons.foreach_set("material_index", np.asarray(midx, dtype=np.int32))
    if smooth: me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), dtype=bool))
    me.update()
    return link(bpy.data.objects.new(name, me), coll)

class Boxes:
    """たくさんの箱を1つのメッシュにまとめる。"""
    Q = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    def __init__(s): s.V=[]; s.F=[]; s.C=[]; s.UV=[]
    def add(s, c, size, rot=None, col=(0.5,0.5,0.5,1), taper=1.0):
        hx,hy,hz=[k/2 for k in size]; b=len(s.V)
        P=[(-hx,-hy,-hz),(hx,-hy,-hz),(hx,hy,-hz),(-hx,hy,-hz),(-hx*taper,-hy*taper,hz),(hx*taper,-hy*taper,hz),(hx*taper,hy*taper,hz),(-hx*taper,hy*taper,hz)]
        R = rot if isinstance(rot, Matrix) else (Matrix.Rotation(rot,3,'Z') if rot else None)
        for p in P:
            v=Vector(p); v = R@v if R else v
            s.V.append((v.x+c[0],v.y+c[1],v.z+c[2]))
        dims=[(size[0],size[1]),(size[0],size[1]),(size[0],size[2]),(size[1],size[2]),(size[0],size[2]),(size[1],size[2])]
        for q,(a,d) in zip(s.Q,dims):
            s.F.append(tuple(b+i for i in q)); s.C.append(col); s.UV += [(0,0),(a,0),(a,d),(0,d)]
    def obj(s,name,mat,coll=None): return mesh_obj(name,s.V,s.F,mat,coll,uv=s.UV,col=s.C)

# ---- 材質
class NT:
    def __init__(s, name):
        s.m=bpy.data.materials.new(name)
        if not s.m.use_nodes: s.m.use_nodes=True
        s.t=s.m.node_tree; s.t.nodes.clear()
        s.out=s.t.nodes.new("ShaderNodeOutputMaterial")
    def n(s, typ, _in=None, **kw):
        x=s.t.nodes.new("ShaderNode"+typ)
        for k,v in kw.items(): setattr(x,k,v)
        for k,v in (_in or {}).items():
            i=x.inputs[k]
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,i)
            else: i.default_value=v
        return x
    def ramp(s, fac, stops):
        r=s.n("ValToRGB",{"Fac":fac}); e=r.color_ramp.elements
        while len(e)<len(stops): e.new(0.5)
        for el,(p,c) in zip(e,stops): el.position=p; el.color=(*c,1) if len(c)==3 else c
        return r.outputs["Color"]
    def math(s,op,a,b=0.0,c=None):
        x=s.n("Math",operation=op)
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,x.inputs[i])
            else: x.inputs[i].default_value=v
        return x.outputs[0]
    def mix(s,f,a,b,blend="MIX"):
        x=s.n("Mix",data_type="RGBA",blend_type=blend)
        for i,v in ((0,f),(6,a),(7,b)):
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,x.inputs[i])
            else: x.inputs[i].default_value=v if i==0 else ((*v,1) if len(v)==3 else v)
        return x.outputs[2]
    def bsdf(s,**kw):
        ren={"color":"Base Color","rough":"Roughness","metal":"Metallic","normal":"Normal","trans":"Transmission Weight","spec":"Specular IOR Level","emit":"Emission Color","estr":"Emission Strength","alpha":"Alpha","ior":"IOR"}
        kw={ren[k]:((*v,1) if isinstance(v,tuple) and len(v)==3 else v) for k,v in kw.items()}
        b=s.n("BsdfPrincipled",kw); s.t.links.new(b.outputs[0],s.out.inputs[0]); return b

def plain(name,color,rough=0.6,metal=0.0,noise=0.0,scale=1.0,bump=0.0,spec=0.5):
    n=NT(name); c=color; kw={}
    if noise or bump:
        tc=n.n("TexCoord").outputs["Object"]
        t=n.n("TexNoise",{"Vector":tc,"Scale":scale,"Detail":6.0,"Roughness":0.6}).outputs[0]
        if noise: c=n.mix(n.ramp(t,[(0.3,(0,0,0)),(0.7,(1,1,1))]),tuple(k*(1-noise) for k in color),tuple(min(1,k*(1+noise)) for k in color))
        if bump: kw["normal"]=n.n("Bump",{"Height":t,"Strength":bump,"Distance":0.02}).outputs[0]
    n.bsdf(color=c,rough=rough,metal=metal,spec=spec,**kw); return n.m

def emit(name,color,strength):
    n=NT(name); e=n.n("Emission",{"Color":(*color,1),"Strength":strength}); n.t.links.new(e.outputs[0],n.out.inputs[0]); return n.m

def camera(lens=28):
    cd=bpy.data.cameras.new("cam"); cd.sensor_fit="VERTICAL"; cd.sensor_height=36; cd.lens=lens; cd.clip_end=5000
    cam=link(bpy.data.objects.new("cam",cd)); bpy.context.scene.camera=cam; return cam

def aim(cam,pos,look,roll=0.0):
    pos=Vector(pos); q=(Vector(look)-pos).to_track_quat('-Z','Y')
    cam.matrix_world=Matrix.Translation(pos)@q.to_matrix().to_4x4()@Matrix.Rotation(roll,4,'Z')
