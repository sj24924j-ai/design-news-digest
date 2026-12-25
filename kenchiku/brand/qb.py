"""チャンネル用の画像：共通部品（?の形の建物、夕ぐれの空、カメラ）。"""
import sys,os,math,random
B=os.environ.get("KBL",os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","kenchiku","blender"))
sys.path[:0]=[B,os.path.join(B,"atama")]
import importlib.util as iu
import numpy as np
def load(name,path,subs=()):
    """動画用のコードを、ファイルは変えずに一部だけ差しかえて読みこむ。"""
    f=os.path.join(B,path); t=open(f,encoding="utf-8").read()
    for a,b in subs:
        if a not in t: raise RuntimeError(f"{path} に「{a[:40]}」が見つかりません")
        t=t.replace(a,b)
    m=iu.module_from_spec(iu.spec_from_file_location(name,f)); sys.modules[name]=m; exec(compile(t,f,"exec"),m.__dict__); return m
env=load("env","env.py",[("while len(e)<4: e.new(0.5)","while len(e)<len(day): e.new(0.5)")])   # 空の色を5段にする
from common import *
def qpath():
    """? の背骨 (x,z) と向き。"""
    R=10.2; cz=31.0; a=np.radians(np.linspace(188,-38,120)); P=np.c_[R*np.cos(a),cz+R*np.sin(a)]
    p0=P[-1]; t0=np.array([math.sin(a[-1]),-math.cos(a[-1])]); p3=np.array([0,12.6]); u=np.linspace(0,1,60)[1:,None]
    p1=p0+t0*7.2; p2=p3+np.array([0,7.4]); C=(1-u)**3*p0+3*(1-u)**2*u*p1+3*(1-u)*u*u*p2+u**3*p3
    P=np.r_[P,C]; s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; q=np.linspace(0,s[-1],220); P=np.c_[np.interp(q,s,P[:,0]),np.interp(q,s,P[:,1])]
    T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=np.c_[-T[:,1],T[:,0]]; return P,N
def glowmat(name,st,fl=3.6,cw=2.4):
    """部屋の明かり：階と部屋ごとに、少しずつちがう明るさ。"""
    n=NT(name); p=n.n("TexCoord").outputs["Object"]; s=n.n("SeparateXYZ",{0:p}); f=lambda v,k:n.math("FLOOR",n.math("DIVIDE",v,k))
    r=n.n("TexWhiteNoise",{"Vector":n.n("CombineXYZ",{0:f(s.outputs[0],cw),1:f(s.outputs[2],fl)}).outputs[0]},noise_dimensions="2D").outputs[0]; h=n.math("FRACT",n.math("DIVIDE",s.outputs[2],fl))
    c=n.ramp(r,[(0,(1.0,0.27,0.025)),(0.5,(1.0,0.36,0.05)),(1,(1.0,0.50,0.14))]); g=n.math("MULTIPLY",n.math("ADD",0.70,n.math("MULTIPLY",r,0.5)),n.math("ADD",0.72,n.math("MULTIPLY",h,0.5)))
    e=n.n("Emission",{"Color":c,"Strength":n.math("MULTIPLY",g,st)}); n.t.links.new(e.outputs[0],n.out.inputs[0]); return n.m
def qbuilding(st=1.0,W=10.4,D=9.0,th=0.85):
    P,N=qpath(); m=plain("qshell",(0.70,0.69,0.67),0.55,noise=0.05,scale=0.4); hw=W/2; rows=[(hw,-D/2),(hw,D/2),(-hw,D/2),(-hw,-D/2),(-hw+th,-D/2),(-hw+th,D/2-th),(hw-th,D/2-th),(hw-th,-D/2)]
    def ex(rows,i0,i1): return np.stack([np.stack([P[i0:i1,0]+N[i0:i1,0]*a,np.full(i1-i0,y),P[i0:i1,1]+N[i0:i1,1]*a],-1) for a,y in rows],1)
    n=len(P); o=grid("qsh",ex(rows,0,n),m,wrap=True,smooth=False)
    for k,q in((0,3),(n-1,n-4)):
        for a_,b_ in((k,q),): V=[tuple(v) for j in(a_,b_) for v in ex([(hw+.03,-D/2-.03),(hw+.03,D/2+.03),(-hw-.03,D/2+.03),(-hw-.03,-D/2-.03)],j,j+1)[0]]; mesh_obj("qc",V,[(0,1,2,3),(4,5,6,7),(0,4,7,3),(1,5,6,2),(0,4,5,1),(3,7,6,2)],m)
    g=glowmat("qglow",st); grid("qin",ex([(hw-th-.02,-D/2+2.0),(-hw+th+.02,-D/2+2.0)],3,n-3),g)
    # 床と縦の桟
    fr=plain("qframe",(0.05,0.045,0.04),0.4,0.3); sl=plain("qslab",(0.62,0.60,0.57),0.6); F=Boxes(); M=Boxes()
    def inside(x,z): d=np.hypot(P[:,0]-x,P[:,1]-z); k=d.argmin(); return abs((np.array([x,z])-P[k])@N[k])<hw-th*.9 and 4<k<n-5 and d[k]<hw
    def runs(v,ok):
        out=[];s=None
        for a,b in zip(v,ok):
            if b and s is None: s=a
            if not b and s is not None: out.append((s,a)); s=None
        return out
    xs=np.arange(-16,16.01,0.05); zs=np.arange(8,48,0.05)
    for z in np.arange(3.6*3,47,3.6):
        for a,b in runs(xs,[inside(x,z) for x in xs]): F.add(((a+b)/2,-D/2+1.25,z),(b-a,1.7,0.42))
    for x in np.arange(-15.6,15.7,1.2):
        for a,b in runs(zs,[inside(x,z) for z in zs]): M.add((x,-D/2+0.5,(a+b)/2),(0.13,0.16,b-a))
    F.obj("qfl",sl); M.obj("qmu",fr)
    # 点：まるい入口の建物
    a=np.linspace(0,2*math.pi,96,endpoint=False); C=lambda r,z:np.stack([r*np.cos(a),r*np.sin(a),np.full(96,z)],-1); grid("qd",np.stack([C(5.9,0),C(5.9,.5),C(5.2,.5),C(5.2,8.2),C(5.9,8.2),C(5.9,9.3),C(.01,9.3)]),m,wrap=True,smooth=False,flip=False); grid("qdg",np.stack([C(5.25,.5),C(5.25,8.2)]),glowmat("qglow2",st,3.6,1.8),wrap=True); K=Boxes()
    for t in np.arange(0,2*math.pi,2*math.pi/28): K.add((5.42*math.cos(t),5.42*math.sin(t),4.35),(0.16,0.13,7.7),rot=t)
    K.add((0,0,3.85),(9.25,9.25,0.01)) if False else None; K.obj("qdm",fr); grid("qdr",np.stack([C(5.6,4.2),C(5.6,4.5)]),sl,wrap=True)
    S=Boxes(); [S.add((x,y,11),(0.45,0.45,4)) for x in(-2.6,2.6) for y in(-2,2)]; S.add((0,0,11),(2.6,2.6,4)); S.obj("qleg",fr)
def hills():
    a=np.linspace(0,math.pi,500); rs=np.random.default_rng(4)
    for d,hh,c in((1500,75,(0.012,0.022,0.018)),(3000,260,(0.034,0.048,0.085)),(5200,620,(0.065,0.070,0.130))):
        h=np.zeros(500)
        for f,w in((4,1.0),(9,.5),(23,.22),(60,.09),(140,.05)): T=rs.random(f+2); q=a/math.pi*f; i=q.astype(int); u=q-i; u=u*u*(3-2*u); h+=w*(T[i]*(1-u)+T[i+1]*u)
        h=(h-h.min())/(h.max()-h.min()); h=hh*(.15+.85*h**1.5); grid("hl",np.stack([np.stack([d*k*np.cos(a),d*k*np.sin(a),h*u-3],-1) for k,u in((1,0),(1.1,1))]),plain("hl",c,0.95))
DUSK=dict(sun_el=7,sun_az=250,sun=1.6,sun_col=(1,0.62,0.42),strength=0.075,day=[(0.0,(1.0,0.50,0.26)),(0.06,(0.70,0.40,0.42)),(0.17,(0.13,0.20,0.48)),(0.45,(0.025,0.075,0.27)),(1.0,(0.010,0.035,0.15))],cloud=(0.34,0.27,0.44))
def setup(w,h,pos,look,lens,samples=48,expo=0.6,pct=100,shift=0.0):
    sc=bpy.context.scene; cm=camera(lens); cm.data.sensor_fit="HORIZONTAL"; cm.data.sensor_width=36; cm.data.clip_end=20000; aim(cm,pos,look); cm.data.shift_y=shift
    c=sc.cycles; r=sc.render; r.engine="CYCLES"; c.samples=samples; c.use_denoising=True; c.denoiser="OPENIMAGEDENOISE"; c.use_adaptive_sampling=True; c.adaptive_threshold=0.02; c.max_bounces=8; c.diffuse_bounces=3; c.glossy_bounces=3; c.transparent_max_bounces=10; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=4
    r.resolution_x,r.resolution_y=w,h; r.resolution_percentage=pct; vs=sc.view_settings; vs.view_transform="AgX"; vs.look="AgX - Medium High Contrast"; vs.exposure=expo; r.image_settings.file_format="PNG"; return sc
