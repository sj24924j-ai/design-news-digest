"""大仏をメッシュにして、石の材質をつける。"""
import os,math
import numpy as np
from lib import *
HERE=os.path.dirname(os.path.abspath(__file__))
def stone(name="stone",dirt=1.0):
    n=NT(name); p=n.n("NewGeometry").outputs["Position"]; o=n.n("TexCoord").outputs["Object"]
    a=n.n("TexNoise",{"Vector":o,"Scale":0.55,"Detail":9.0,"Roughness":0.68}).outputs[0]; f=n.n("TexNoise",{"Vector":o,"Scale":38.0,"Detail":3.0}).outputs[0]
    st=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":o,"Scale":(1.6,1.6,0.16)}).outputs[0],"Scale":1.3,"Detail":7.0,"Roughness":0.62}).outputs[0]
    c=n.ramp(a,[(0.30,(0.36,0.355,0.34)),(0.70,(0.50,0.495,0.475))]); c=n.mix(1.0,c,n.ramp(st,[(0.36,(0.70,0.69,0.66)),(0.58,(1.04,1.04,1.04))]),"MULTIPLY"); c=n.mix(1.0,c,n.ramp(f,[(0.3,(0.88,0.88,0.88)),(0.7,(1.08,1.08,1.08))]),"MULTIPLY")
    ao=n.n("AmbientOcclusion",{"Distance":0.55},samples=4).outputs[1]; c=n.mix(1.0,c,n.ramp(ao,[(0.25,(0.52,0.50,0.46)),(0.85,(1,1,1))]),"MULTIPLY")
    n.bsdf(color=c,rough=0.82,spec=0.25,normal=n.n("Bump",{"Height":f,"Strength":0.25,"Distance":0.01}).outputs[0]); return n.m
def load(name,mat,z0,coll=None):
    d=np.load(f"{HERE}/{name}.npz"); V=d["V"]+np.array([0,0,z0],np.float32); F=d["F"]; me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set("co",V.ravel()); me.loops.add(F.size); me.loops.foreach_set("vertex_index",F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start",np.arange(0,F.size,3,dtype=np.int32)); me.polygons.foreach_set("use_smooth",np.ones(len(F),dtype=bool)); me.materials.append(mat); me.update(calc_edges=True); return link(bpy.data.objects.new(name,me),coll)
def buddha(z0=0.0,mat=None):
    m=mat or stone(); O=[load("body",m,z0),load("head",m,z0)]; C=np.load(f"{HERE}/curls.npy")
    # 髪のつぶ：うず巻きの段がある、低い円すい
    k=14; prof=[(0.098,-0.03),(0.101,0.02),(0.088,0.058),(0.068,0.068),(0.060,0.092),(0.040,0.100),(0.030,0.120),(0.0,0.126)]; V=[];F=[]
    for x,y,z,a,b,c,s in C:
        R=Vector((a,b,c)).to_track_quat('Z','X').to_matrix(); q=len(V)
        for r,h in prof:
            for i in range(k): t=2*math.pi*i/k; w=R@Vector((r*s*math.cos(t),r*s*math.sin(t),h*s)); V.append((w.x+x,w.y+y,w.z+z+z0))
        for j in range(len(prof)-1):
            for i in range(k): F.append((q+j*k+i,q+j*k+(i+1)%k,q+(j+1)*k+(i+1)%k,q+(j+1)*k+i))
    O.append(mesh_obj("curls",V,F,m,smooth=True)); return O
