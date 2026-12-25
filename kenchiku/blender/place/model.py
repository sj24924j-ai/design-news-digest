"""7本目 武蔵野プレイス：角のない白い建物と、まるい部屋「ルーム」のつながり。写真を見て似せた形で、図面どおりではない。
座標：正面（公園がわ）が y=0、奥が +y。部屋は 9m 角、階高 4.6m。1階の床が z=0。"""
import math,random,os,sys
import numpy as np
from common import *
import env
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
import importlib.util as _iu
_s=_iu.spec_from_file_location("ebm",os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","ebetsu","model.py")); eb=_iu.module_from_spec(_s); _s.loader.exec_module(eb)
P_,E_,area=eb.P_,eb.E_,eb.area
CS=9.0; FH=4.6; HF=18.9; RC=2.0; TOP=14.7
CX=lambda i: (i-1.5)*CS
CY=lambda j: .9+CS*(j+.5)   # 外の壁の厚みぶん奥から始まる
_C={}; UP=.45
def begin(): eb.begin(); eb._S.clear(); _C.clear(); eb._M["wood"]=P_("shw",(0.62,0.62,0.60),0.5)
def white(): return P_("wh",(0.70,0.685,0.655),0.75,noise=.03,scale=.6)
def carpet():
    if "carpet" in eb._M: return eb._M["carpet"]
    n=NT("carpet"); p=n.n("NewGeometry").outputs["Position"]; f=n.n("TexNoise",{"Vector":p,"Scale":130.0,"Detail":3.0}).outputs[0]; t=n.n("TexNoise",{"Vector":p,"Scale":0.7,"Detail":6.0}).outputs[0]; n.bsdf(color=n.mix(1.0,n.ramp(f,[(.3,(0.150,0.080,0.042)),(.7,(0.250,0.145,0.082))]),n.ramp(t,[(.3,(.86,.86,.86)),(.7,(1.1,1.1,1.1))]),"MULTIPLY"),rough=.95,spec=.1,normal=n.n("Bump",{"Height":f,"Strength":.5,"Distance":.006}).outputs[0]); eb._M["carpet"]=n.m; return n.m
def oak():
    if "oak" in eb._M: return eb._M["oak"]
    n=NT("oak"); g=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":n.n("TexCoord").outputs["Object"],"Scale":(1.2,14,14)}).outputs[0],"Scale":1.6,"Detail":7.0,"Distortion":0.6}).outputs[0]; n.bsdf(color=n.ramp(g,[(0.3,(0.42,0.25,0.115)),(0.7,(0.60,0.40,0.21))]),rough=.42); eb._M["oak"]=n.m; return n.m
# ---- まるい部屋の型（中の空間を引き算で彫る）
def rbox(q,h,r): q=[np.abs(a)-b+r for a,b in zip(q,h)]; return np.sqrt(sum(np.maximum(a,0)**2 for a in q))+np.minimum(np.maximum.reduce(q) if len(q)>1 else q[0],0)-r
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def cellmesh(key,res=.075,cut=None):
    """key=(南,東,北,西の開口, 天井の穴)。A=床までのアーチ W=窓 a=せまいアーチ -=壁。"""
    from skimage.measure import marching_cubes
    o,top=key; n=int(CS/res)+1; ax=np.linspace(-4.5,4.5,n); az=np.arange(-.15,(cut+.2 if cut else FH)+.001,res); X,Y,Z=np.meshgrid(ax,ax,az,indexing="ij"); d=rbox((X,Y,Z+0.2),(4.22,4.22,3.75),1.05)
    for k,(u,v) in zip(o,((X,-Y),(Y,X),(X,Y),(Y,-X))):
        if k=="-": continue
        w,zc,hz,r={"A":(3.45,0,2.92,1.35),"a":(1.7,0,2.65,1.1),"W":(3.55,2.02,1.80,1.62),"D":(3.45,0,3.0,1.5)}[k]; q=rbox((u,Z-zc),(w,hz),r); d=smin(d,np.maximum(q,-v+2.0),.42)
    if top: d=smin(d,np.maximum(rbox((X,Y),top,1.5),-(Z-2.4)),.5)
    if cut: d=np.minimum(d,cut-Z)
    V,F,N,_=marching_cubes(d,0.0,spacing=(ax[1]-ax[0],)*2+(res,)); V+=np.array([-4.5,-4.5,-.15]); F=F[:,::-1]; me=bpy.data.meshes.new("cell"); me.vertices.add(len(V)); me.vertices.foreach_set("co",V.astype(np.float32).ravel()); me.loops.add(len(F)*3); me.loops.foreach_set("vertex_index",F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start",np.arange(0,len(F)*3,3,dtype=np.int32)); me.polygons.foreach_set("use_smooth",np.ones(len(F),bool)); me.materials.append(white()); me.update(calc_edges=True); return me
def cell(o,top,p,rot=0,parent=None,cut=None):
    k=(o,top,cut)
    if k not in _C: _C[k]=cellmesh(k[:2],cut=cut)
    ob=link(bpy.data.objects.new("cell",_C[k])); ob.location=p; ob.rotation_euler[2]=rot; ob.parent=parent; return ob
def carp(p,m=None,parent=None,hole=None):
    if hole is None: ob=mesh_obj("fl",[(-4.5,-4.5,0),(4.5,-4.5,0),(4.5,4.5,0),(-4.5,4.5,0)],[(0,1,2,3)],m or carpet())
    else:
        a=np.linspace(0,2*math.pi,96,endpoint=False); H=curve(a,hole[0],hole[1],1.5); s=4.5/np.maximum(np.abs(np.cos(a)),np.abs(np.sin(a))); O=np.stack([s*np.cos(a),s*np.sin(a)],-1); ob=grid("fl",np.stack([np.c_[O,a*0],np.c_[H,a*0]]),m or carpet(),wrap=True,smooth=False)
    ob.location=(p[0],p[1],p[2]+.004); ob.parent=parent; return ob
def curve(a,w,h,r):
    """角丸長方形の、角度 a の方向の点。"""
    c,s=np.cos(a),np.sin(a); lo=np.zeros_like(a); hi=np.full_like(a,w+h)
    for _ in range(40): m=(lo+hi)/2; d=rbox((m*c,m*s),(w,h),r); lo=np.where(d<0,m,lo); hi=np.where(d<0,hi,m)
    return np.stack([lo*c,lo*s],-1)
# ---- 外の白い壁
def per(u):
    """正面の左はしから反時計回りの長さ u → 位置と外向き。1周 = 4*(36+角)。"""
    u=np.asarray(u,float); q=math.pi*RC/2; S=2*(HF-RC); T=S+q; k=np.floor(u/T).astype(int)%4; v=u-np.floor(u/T)*T; st=v<S; a=np.where(st,0,(v-S)/RC); x=np.where(st,-(HF-RC)+v,(HF-RC)+RC*np.sin(a)); y=np.where(st,-HF,-(HF-RC)-RC*np.cos(a)); nx=np.where(st,0,np.sin(a)); ny=np.where(st,-1,-np.cos(a)); c=np.cos(k*math.pi/2); s=np.sin(k*math.pi/2); return np.stack([c*x-s*y,s*x+c*y+HF],-1),np.stack([c*nx-s*ny,s*nx+c*ny],-1)
def facade(night=False):
    m=NT("skin"); uv=m.n("UVMap",uv_map="uv").outputs[0]; b=m.n("TexBrick",{"Vector":uv,"Color1":(0.80,0.80,0.79,1),"Color2":(0.775,0.775,0.77,1),"Mortar":(0.60,0.60,0.60,1),"Scale":1.0,"Mortar Size":0.004,"Brick Width":0.9,"Row Height":0.45},offset=0.0); t=m.n("TexNoise",{"Vector":m.n("Mapping",{"Vector":uv,"Scale":(1.2,.15,1)}).outputs[0],"Scale":1.5,"Detail":7.0}).outputs[0]; m.bsdf(color=m.mix(1.0,b.outputs["Color"],m.ramp(t,[(.3,(.93,.93,.92)),(.65,(1,1,1))]),"MULTIPLY"),rough=.42,spec=.4); sk=m.m
    gl=glass_mat("gg",(0.74,0.90,0.90),1.0,.08) if not night else glass_mat("gg",(0.93,0.96,0.95),.6,.03); K=128; a=np.linspace(0,2*math.pi,K,endpoint=False)+.001; T=2*(HF-RC)+math.pi*RC/2; bars=Boxes(); GV=[];GF=[]; prof=[(0,-1.0),(0,-.45)]+[(.40*(1-math.cos(f)),-.45+.45*math.sin(f)) for f in np.linspace(.15,math.pi/2,8)]
    for side in range(4):
        for i in range(4):
            for L in range(3):
                uc=side*T+(HF-RC)+CX(i); w,h,zc,r=(3.35,1.66,2.17,1.55); z0=L*FH
                if L==0: w,h,zc,r=(3.35,3.05,0.0,1.55)
                if side==1 and L==0 and i in(0,3): w=1.9
                lo,hi=-zc,FH-zc+(TOP-3*FH-.35 if L==2 else 0); a=np.sort(np.r_[np.linspace(0,2*math.pi,K,endpoint=False)+.001,[math.atan2(q,p_)%(2*math.pi) for p_ in(-4.5,4.5) for q in(lo if L else -.001,hi)]]); H=curve(a,w,h,r); nn=np.stack([np.gradient(H[:,1]),-np.gradient(H[:,0])],-1); nn/=np.linalg.norm(nn,axis=1,keepdims=True); c,s=np.cos(a),np.sin(a); t=np.minimum(4.5/np.maximum(np.abs(c),1e-9),np.where(s>0,hi,lo)/np.where(np.abs(s)<1e-9,1e-9,s)); O=np.stack([t*c,t*s],-1); R=[]; UV=[]
                for o,d in prof: Q=H+nn*o; R.append((Q,d))
                R+=[(R[-1][0]*(1-k)+O*k,0.0) for k in(.04,.33,.66,1.0)]; P=[]
                for Q,d in R: p,n=per(uc+Q[:,0]); P.append(np.c_[p+n*d,np.maximum(z0+zc+Q[:,1],-.05 if L==0 else -9)]); UV.append(np.c_[Q[:,0],zc+Q[:,1]+z0])
                P=np.stack(P); UV=np.stack(UV); P=np.concatenate([P,P[:,:1]],1); UV=np.concatenate([UV,UV[:,:1]],1); grid("sk",P,sk,uv=UV)
                b_=len(GV); p,n=per(uc+H[:,0]); [GV.append((*(q-m_*.86),max(z,.0))) for q,m_,z in zip(p,n,z0+zc+H[:,1])]; GF.append(tuple(range(b_,b_+len(a))))
                for xx in((-1.15,1.15) if L else(-1.7,0,1.7)):
                    if abs(xx)<w: p,n=per(uc+xx); f=curve(np.array([math.atan2(1,0)]),w,h,r); lo_=z0+(zc-h if L else 0); bars.add((*(p-n*.84),(lo_+z0+zc+h)/2),(.05,.09,z0+zc+h-lo_-.02),rot=math.atan2(n[1],n[0])+math.pi/2)
        u=np.linspace(side*T+HF-RC+18,(side+1)*T+HF-RC-18,9); p,n=per(u); z=np.array([-.05,TOP-.35]); grid("ck",np.stack([np.c_[p,p[:,0]*0+q] for q in z]),sk,uv=np.stack([np.c_[u*0+.45,u*0+q] for q in z]))
    mesh_obj("gls",GV,GF,gl); bars.obj("bars",P_("alu",(0.55,0.56,0.56),.35,.6))
    u=np.linspace(0,4*T,401); p,n=per(u); f=np.linspace(0,math.pi/2,6); R=[(-.35*(1-math.cos(k)),TOP-.35+.35*math.sin(k)) for k in f]+[(-.75,TOP),(-.75,TOP-.7)]; grid("top",np.stack([np.c_[p+n*d,p[:,0]*0+z] for d,z in R]),sk,uv=np.stack([np.c_[u*0+.4,u*0+.2] for _ in R]))
    env.poly("rf",[tuple(q) for q in per(np.linspace(0,4*T,160,endpoint=False))[0]*.965+np.array([0,.7])],TOP-.6,P_("rfg",(0.09,0.13,0.045),.95,noise=.4,scale=1.5,bump=.5))
    B=Boxes(); x0,x1,y0,y1=-14,14,6,32; B.add((0,19,18.35),(x1-x0+1.2,y1-y0+1.2,.45)); B.obj("ph",P_("phw",(0.72,0.72,0.70),.6)); env.poly("phg",[(x0,y0),(x1,y0),(x1,y1),(x0,y1)],18.62,P_("rfg",(0.09,0.13,0.045),.95)); G=Boxes(); G.add((0,19,16.2),(x1-x0,y1-y0,4.0)); G.obj("phgl",P_("phgl",(0.05,0.13,0.15),.06,spec=.8) if not night else E_("phn",(1,.72,.42),.42)); Q=Boxes(); [Q.add((x,y,16.2),(.08,.08,4.0)) for x in np.arange(x0,x1+.1,1.5) for y in(y0-.05,y1+.05)]; [Q.add((x,y,16.2),(.08,.08,4.0)) for y in np.arange(y0,y1+.1,1.5) for x in(x0-.05,x1+.05)]; Q.obj("phb",P_("alu",(0.55,0.56,0.56),.35,.6))
# ---- 家具
def shelf(p,rot,n,r,ends=True,wood=False,parent=None):
    """両面の本棚。端は黄緑のくもった板。"""
    e=bpy.data.objects.new("sg",None); link(e); e.location=p; e.rotation_euler[2]=rot; e.parent=parent
    for i in range(n):
        for s in(0,1):
            k=("pl",r.randrange(3)); 
            if k not in eb._S: eb._S[k]=eb.shelfmesh("pl",1.8,2.0,40+k[1],led=99)
            q=bpy.data.objects.new("sh",None); q.instance_type="COLLECTION"; q.instance_collection=eb._S[k]; q.parent=e; q.location=((i-n/2)*1.8+(0 if s==0 else 1.8),(-.30 if s==0 else .30),0); q.rotation_euler[2]=0 if s==0 else math.pi; link(q)
    B=Boxes(); B.add((0,0,2.02),(n*1.8,.64,.03)); o=B.obj("cap",eb._M["wood"]); o.parent=e
    if ends:
        g=NT("gy") if "gy" not in eb._M else None
        if g: uv=g.n("TexCoord").outputs["Object"]; b=g.n("TexBrick",{"Vector":g.n("Mapping",{"Vector":uv,"Rotation":(0,math.pi/2,math.pi/2)}).outputs[0],"Color1":(0.55,0.62,0.12,1),"Color2":(0.62,0.70,0.45,1),"Mortar":(0.70,0.74,0.62,1),"Scale":1.0,"Mortar Size":.03,"Brick Width":.42,"Row Height":.33}); g.bsdf(color=b.outputs["Color"],rough=.25,emit=b.outputs["Color"],estr=.10); eb._M["gy"]=g.m
        B=Boxes(); [B.add((s*(n*.9+.03),0,1.16),(.03,.70,2.32)) for s in(-1,1)]; o=B.obj("end",eb._M["gy"]); o.parent=e; B=Boxes(); [B.add((s*(n*.9+.30),0,.22),(.40,.44,.44)) for s in(-1,1)]; o=B.obj("stl",P_("rw",(0.26,0.10,0.045),.45)); o.parent=e
    return e
def desk(x,y,z,rot,w=2.6,lamp=True,chairs=3,parent=None,r=None):
    M_=Matrix.Rotation(rot,3,'Z'); f=lambda a,b,c: tuple(M_@Vector((a,b,c))+Vector((x,y,z))); B=Boxes(); B.add(f(0,0,.71),(w,1.15,.045),rot=rot); [B.add(f(s*(w/2-.12),t*.45,.35),(.07,.07,.70),rot=rot) for s in(-1,1) for t in(-1,1)]
    for t in(-1,1):
        for i in range(chairs):
            cx=(i-(chairs-1)/2)*.84; q=lambda a,b,c: f(cx+a,t*(.82+b),c); B.add(q(0,0,.43),(.43,.42,.035),rot=rot); B.add(q(0,.20,.70),(.42,.03,.17),rot=rot); [B.add(q(a*.18,b*.18,.21 if b<0 else .38),(.032,.032,.42 if b<0 else .76),rot=rot) for a in(-1,1) for b in(-1,1)]
    o=B.obj("desk",oak()); o.parent=parent
    if lamp: P=f(0,0,0); drum(P[0],P[1],z+.73,parent)
    if r:
        K=Boxes(); [K.add(f(r.uniform(-w*.4,w*.4),r.uniform(-.4,.4),.745+.012*(k%2)),(.19,.26,.022),rot=rot+r.uniform(-.6,.6),col=(r.random(),r.random(),r.random(),1)) for k in range(4)]; o=K.obj("bk",eb.M("book")); o.parent=parent
def drum(x,y,z,parent=None):
    s=E_("shd",(1,.86,.66),4.2); tube("dl",[(x,y,z+.30),(x,y,z+.42),(x,y,z+.54)],.24,s,32); B=Boxes(); B.add((x,y,z+.16),(.02,.02,.32)); B.add((x,y,z+.01),(.2,.2,.02)); B.obj("dls",P_("alu",(0.55,0.56,0.56),.35,.6))
def low(p,rot,n,r):
    """窓ぎわの、木の低い本棚。"""
    B=Boxes(); K=Boxes(); R=Matrix.Rotation(rot,3,'Z'); f=lambda a,b,c: tuple(R@Vector((a,b,c))+Vector(p))
    for i in range(n+1): B.add(f((i-n/2)*1.0,0,.58),(.03,.34,1.16),rot=rot)
    for z in(.04,.42,.80,1.16): B.add(f(0,0,z),(n*1.0+.03,.36,.03),rot=rot)
    for i in range(n):
        for z in(.06,.44,.82):
            q=.03
            while q<.93: w=r.uniform(.012,.03); h=r.uniform(.19,.29); K.add(f((i-n/2)+q+w/2,-.06,z+h/2),(w*.95,.2,h),rot=rot,col=(r.random(),r.random(),r.random(),1)); q+=w
    B.obj("low",oak()); K.obj("lowb",eb.M("book"))
def rlight(x,y,z,e=95,parent=None):
    area((x,y,z+2.35),(math.pi,0,0),7,7,e*UP,(1,.90,.78))
    area((x,y,z+3.42),(0,0,0),5,5,e,(1,.84,.66)); B=Boxes(); [B.add((x+a*2.2,y+b*2.2,z+3.545),(.12,.12,.02)) for a in(-1,0,1) for b in(-1,0,1)]; o=B.obj("dl",E_("dls_",(1,.86,.66),28))
def layout(i,j,z,r,kind):
    """部屋ごとの家具。"""
    x,y=CX(i),CY(j)
    if kind=="stacks": [shelf((x,y+d,z),0,3,r) for d in(-2.6,0,2.6)]
    elif kind=="stacksy": [shelf((x+d,y,z),math.pi/2,3,r) for d in(-2.6,0,2.6)]
    elif kind=="side": [shelf((x+s*2.9,y,z),math.pi/2,3,r) for s in(-1,1)]
    elif kind=="sidex": [shelf((x,y+s*2.9,z),0,3,r) for s in(-1,1)]
    elif kind=="read": desk(x-1.9,y+2.1,z,0,r=r); desk(x+1.9,y-2.1,z,0,r=r); desk(x-1.9,y-2.1,z,0,r=r)
    elif kind=="readx": [desk(x+q,y+s*2.5,z,0,r=r) for s in(-1,1) for q in(-1.7,1.7)]
    elif kind=="mag": [low((x+q,y+s*3.0,z),0 if s>0 else math.pi,3,r) for s in(-1,1) for q in(-1.6,1.6)]
def cafe(x,y,r):
    st=P_("steel",(0.42,0.41,0.40),.30,.85); B=Boxes(); B.add((x,y+2.0,.52),(6.4,.9,1.04)); B.add((x,y+2.0,1.06),(6.6,1.0,.05)); B.obj("ctr",st); W=Boxes(); W.add((x,y+3.7,1.25),(5.6,.45,2.5)); [W.add((x,y+3.45,z),(5.4,.35,.04)) for z in(1.15,1.6,2.05)]; W.obj("bkw",oak()); K=Boxes(); [K.add((x-2.6+i*.235,y+3.42,z+.13),(.09,.09,r.uniform(.16,.26)),col=(r.random(),r.random(),r.random(),1)) for i in range(23) for z in(1.17,1.62,2.07)]; K.obj("btl",eb.M("book"))
    for a,b in((-2.8,-1.2),(-.7,-2.4),(1.6,-1.1),(3.0,-2.9),(-2.6,-3.4)): rtable(x+a,y+b,r)
def rtable(x,y,r,z=0):
    t=np.linspace(0,2*math.pi,49)[:-1]; tube("rt",[(x,y,z+.70),(x,y,z+.715),(x,y,z+.73)],.42,P_("tw",(0.66,0.65,0.63),.4),48); B=Boxes(); B.add((x,y,z+.36),(.05,.05,.70)); B.add((x,y,z+.012),(.44,.44,.02)); B.obj("rtl",P_("alu",(0.55,0.56,0.56),.35,.6)); a0=r.random()*3
    C=Boxes()
    for k in range(3):
        a=a0+k*2.1; cx,cy=x+.80*math.cos(a),y+.80*math.sin(a); R=Matrix.Rotation(a,3,'Z'); q=lambda u,v,w: tuple(R@Vector((u,v,w))+Vector((cx,cy,z))); C.add(q(0,0,.43),(.42,.42,.035),rot=a); C.add(q(.2,0,.70),(.03,.42,.2),rot=a); [C.add(q(u*.18,v*.18,.21 if u<0 else .38),(.03,.03,.42 if u<0 else .76),rot=a) for u in(-1,1) for v in(-1,1)]
    C.obj("rtc",oak())
def cup(x,y,z):
    w=P_("china",(0.78,0.77,0.74),.12,spec=.6); a=np.linspace(0,2*math.pi,65)[:-1]
    def lathe(n,pr,m): grid(n,np.stack([np.stack([x+q*np.cos(a),y+q*np.sin(a),np.full(64,z+h)],-1) for q,h in pr]),m,wrap=True)
    lathe("sau",[(.001,.010),(.035,.008),(.045,.010),(.075,.020),(.078,.023),(.074,.021),(.04,.013),(.001,.012)],w); lathe("cup",[(.022,.014),(.026,.016),(.040,.034),(.047,.060),(.049,.074),(.0475,.0745),(.0455,.060),(.038,.036),(.001,.022)],w); t=np.linspace(-1.35,1.35,14); tube("hd",[(x+.044+.020*math.cos(q),y,z+.047+.020*math.sin(q)) for q in t],.0038,w,14,cap=False)
    n=NT("latte"); p=n.n("Mapping",{"Vector":n.n("NewGeometry").outputs["Position"],"Location":(-x,-y,0)},vector_type="TEXTURE") if False else n.n("VectorMath",{0:n.n("NewGeometry").outputs["Position"],1:(x,y,z)},operation="SUBTRACT"); s=n.n("SeparateXYZ",{0:p.outputs[0]}); X=n.math("DIVIDE",n.math("ABSOLUTE",s.outputs[0]),.030); Y=n.math("DIVIDE",n.math("ADD",s.outputs[1],.004),.030); H=n.math("SUBTRACT",n.math("SQRT",n.math("ADD",n.math("MULTIPLY",X,X),n.math("POWER",n.math("ABSOLUTE",n.math("SUBTRACT",Y,n.math("MULTIPLY",n.math("SQRT",n.math("ABSOLUTE",X)),.72))),2.0))),.95)
    rg=n.math("SINE",n.math("MULTIPLY",H,13.0)); k=n.math("MULTIPLY",n.math("LESS_THAN",H,0.0),n.math("GREATER_THAN",rg,-.35)); n.bsdf(color=n.mix(k,(0.25,0.105,0.035),(0.80,0.70,0.55)),rough=.25); env.poly("lat",[(x+.0462*math.cos(q),y+.0462*math.sin(q)) for q in a],z+.0655,n.m)
# ---- 1つの階
WIN=lambda i,j,L: "".join(("D" if L==0 else "W") if e else "A" for e in(j==0,i==3,j==3,i==0))
def panel(x,y,z,e,parent=None):
    k=f"pn{e}"; B=Boxes(); [B.add((x+a*1.7,y+b*1.7,z+3.50),(1.5,1.5,.02)) for a in(-.6,.6) for b in(-.6,.6)]; o=B.obj("pn",E_(k,(1,.80,.55),e)); o.parent=parent; return o
def floor(z,L,plan,seed=1,light=95,atr=(),holes=(),only=None,glow=None,cut=None,rug=True):
    r=random.Random(seed)
    for j in range(4):
        for i in range(4):
            if only and (i,j) not in only: continue
            top=(2.9,2.4) if (i,j) in atr else None; o=WIN(i,j,L)
            if L<0: o="".join("-" if e else "A" for e in(j==0,i==3,j==3,i==0))
            p=(CX(i),CY(j),z); cell(o,top,p,cut=cut); carp(p,P_("tile",(0.36,0.31,0.26),.35,noise=.08,scale=2) if L==0 and j<2 else None,hole=(2.9,2.4) if (i,j) in holes else None)
            if not cut:
                if glow: panel(*p,glow) if not top else None
                elif not top: rlight(*p,light)
                else: area((CX(i)+3.5,CY(j),z+3.2),(0,0,0),1.2,5,light*.4); area((CX(i)-3.5,CY(j),z+3.2),(0,0,0),1.2,5,light*.4)
            k=plan.get((i,j)); k and layout(i,j,z,r,k)
def ring(cut):
    """上を切った平面の、外がわの壁。"""
    T=2*(HF-RC)+math.pi*RC/2; w=white()
    for side in range(4):
        C=[side*T+(HF-RC)+CX(i) for i in range(4)]+[(side+1)*T+(HF-RC)+CX(0)]
        for a,b in zip(C,C[1:]): u=np.linspace(a+3.5,b-3.5,24); p,n=per(u); f=lambda d,z: np.c_[p+n*d,u*0+z]; grid("rg",np.stack([f(0,-.1),f(0,cut),f(-1.0,cut),f(-1.0,-.1)]),w,smooth=False); q=[f(0,0),f(-1.0,0)]; [mesh_obj("rge",[(*q[0][k][:2],-.1),(*q[1][k][:2],-.1),(*q[1][k][:2],cut),(*q[0][k][:2],cut)],[(0,1,2,3)],w) for k in(0,-1)]
    u=np.linspace(0,4*T,240); p,n=per(u); f=lambda d,z: np.c_[p+n*d,u*0+z]; grid("rl",np.stack([f(0,-.5),f(0,.3),f(-1.0,.3)]),w,smooth=False)
def rooms(kps,n0,smooth):
    """部屋がひとつずつ集まって、つながる。"""
    r=random.Random(5); pl={0:["read","mag","side"],1:["stacks","read","side","stacksy"],2:["readx","sidex","read"]}
    for L in range(3):
        for j in range(4):
            for i in range(4):
                e=link(bpy.data.objects.new("rm",None)); e.location=(CX(i),CY(j),L*FH); a=(0,0,0); cell("AAAA",None,a,parent=e); carp(a,parent=e); panel(0,0,0,5.0,e); q=r.choice(pl[L])
                if j==0 or i==3 or i==0: small(e,q,r)
                far=Vector((CX(i)*1.05,(CY(j)-CY(1.5))*.95,(L)*7.5+3)); t0=.25+.10*(i+j)+.35*L*.6+r.random()*.15
                for k in range(-1,n0+1): u=smooth((k/kps-t0)/1.5); e.location=Vector((CX(i),CY(j),L*FH))+far*(1-u); e.keyframe_insert("location",frame=k+1)
def small(e,kind,r):
    if kind in("read","readx"): desk(0,-1.6,0,0,lamp=False,parent=e,r=r); desk(0,1.8,0,0,lamp=False,parent=e)
    else: [shelf((s*2.2,0,0),math.pi/2,2,r,parent=e) for s in(-1,1)]
def teen(x,y,r):
    """地下2階：サッカーゲーム台、色のついたソファと丸い机。"""
    wd=P_("fw",(0.30,0.15,0.07),.4); B=Boxes(); [B.add((x+a*.36,y+b*.62,.36),(.07,.07,.72)) for a in(-1,1) for b in(-1,1)]; B.add((x-.40,y,.80),(.04,1.40,.26)); B.add((x+.40,y,.80),(.04,1.40,.26)); B.add((x,y-.68,.80),(.80,.04,.26)); B.add((x,y+.68,.80),(.80,.04,.26)); B.obj("fb",wd); F=Boxes(); F.add((x,y,.74),(.76,1.32,.02)); F.obj("fbf",P_("fgr",(0.03,0.22,0.06),.6)); W=Boxes(); [W.add((x,y+q,.745+.008),(.76,.012,.004)) for q in(0,)]; W.obj("fbw",P_("wht",(0.8,0.8,0.8),.5)); st=P_("chr",(0.6,0.6,0.62),.18,1.0); A=Boxes(); Bc=Boxes(); H=Boxes()
    for k,(q,n) in enumerate(((-.56,1),(-.40,2),(-.24,3),(-.08,5),(.08,5),(.24,3),(.40,2),(.56,1))):
        c=k in(0,1,3,5); s=1 if c else -1; tube("fr",[(x-.62,y+q,.88),(x,y+q,.88),(x+.62,y+q,.88)],.008,st,10); H.add((x+s*.70,y+q,.88),(.12,.032,.032)); 
        for m_ in range(n): px=x+(m_-(n-1)/2)*(.68/max(n,3)); (A if c else Bc).add((px,y+q,.845),(.034,.024,.12)); (A if c else Bc).add((px,y+q,.915),(.024,.024,.03))
    A.obj("fa",P_("red_",(0.55,0.03,0.03),.35)); Bc.obj("fc",P_("blu_",(0.03,0.09,0.45),.35)); H.obj("fh",P_("blk",(0.03,0.03,0.03),.5))
def puff(x,y,col,k): a=np.linspace(0,2*math.pi,41)[:-1]; grid("pf",np.stack([np.stack([x+q*np.cos(a),y+q*np.sin(a),a*0+z],-1) for q,z in((.36,.02),(.40,.08),(.41,.34),(.38,.41),(.30,.435),(.01,.44))]),P_(k,col,.85,noise=.05,scale=30),wrap=True)
def sofa(x,y,rot,col,k,w=2.2):
    R=Matrix.Rotation(rot,3,'Z'); B=Boxes(); [B.add(tuple(R@Vector(q)+Vector((x,y,0))),s,rot=rot) for q,s in(((0,0,.24),(w,.80,.36)),((0,.36,.55),(w,.16,.52)))]; o=B.obj("so",P_(k,col,.9,noise=.05,scale=40)); b=o.modifiers.new("b","BEVEL"); b.width=.05; b.segments=4
def spiral():
    """らせん階段：白い手すり壁と、灰色の段。"""
    tr=P_("trd",(0.36,0.345,0.32),.6,noise=.12,scale=20,bump=.2); w=P_("spw",(0.74,0.72,0.68),.55); ri,ro,n,H=.62,2.35,22,4.4; N=int(n*2.6); V=[];F=[]
    for k in range(N):
        a0,a1=k*2*math.pi/n,(k+1)*2*math.pi/n; z=-k*H/n; b=len(V); m=5; aa=np.linspace(a0,a1+.03,m)
        for q in(z,z-.16):
            for a in aa: V+=[(ri*math.cos(a),ri*math.sin(a),q),(ro*math.cos(a),ro*math.sin(a),q)]
        for i in range(m-1): F+=[(b+2*i,b+2*i+1,b+2*i+3,b+2*i+2),(b+2*m+2*i+2,b+2*m+2*i+3,b+2*m+2*i+1,b+2*m+2*i)]
        F+=[(b,b+2*m,b+2*m+1,b+1),(b+2*m-2,b+2*m-1,b+4*m-1,b+4*m-2)]
    mesh_obj("trd",V,F,tr); t=np.linspace(-.12,N/n*2*math.pi,460); z=-t/(2*math.pi)*H
    NB=Boxes()
    for k in range(N): a=k*2*math.pi/n+.018; NB.add(((ri+ro)/2*math.cos(a),(ri+ro)/2*math.sin(a),-k*H/n+.003),(ro-ri-.1,.028,.006),rot=a)
    NB.obj("nos",P_("nos",(0.12,0.115,0.11),.7))
    for r0,r1 in((ri-.07,ri+.01),(ro-.01,ro+.09)):
        pr=[(r0,-.34),(r0,.88),(r0+.012,.905),(r1-.012,.905),(r1,.88),(r1,-.34),(r0,-.34)]; grid("bal",np.stack([np.stack([q*np.cos(t),q*np.sin(t),z+h],-1) for q,h in pr]),w); mesh_obj("bcap",[(q*math.cos(t[0]),q*math.sin(t[0]),z[0]+h) for q,h in pr[:-1]],[tuple(range(6))],w)
    q=np.linspace(-.95,.0,14); grid('land',np.stack([np.stack([r_*np.cos(q),r_*np.sin(q),q*0-.002],-1) for r_ in(.70,3.98)]),tr,smooth=False); grid('land2',np.stack([np.stack([.70*np.cos(q),.70*np.sin(q),q*0+h],-1) for h in(-.002,-.30)]),w)
    a=np.linspace(0,2*math.pi,120); zz=np.linspace(-13,4.2,24); c=np.stack([np.stack([4.0*np.cos(a),4.0*np.sin(a),a*0+q],-1) for q in zz]); grid("cyl",c,w); env.poly("sf",[(4*math.cos(q),4*math.sin(q)) for q in a[:-1]],-11.45,oak()); L=NT("glow"); 
    [area((3.1*math.cos(q),3.1*math.sin(q),h),(0,0,0),1.2,1.2,46,(1,.74,.46)) for h in(-9.6,-5.2,-.8) for q in(0.4,2.5,4.6)]; area((0,0,3.9),(0,0,0),4.5,4.5,115,(1,.95,.88)); area((0,0,-10.9),(math.pi,0,0),2.4,2.4,85,(1,.62,.28))
# ---- 公園とまち
def stool(x,y,rot,m,lg):
    a=np.linspace(0,2*math.pi,49)[:-1]; rr=.50+.10*np.cos(2*a)+.05*np.cos(3*a); P=[]
    for k,h in((.02,.445),(.55,.43),(.85,.44),(1.0,.40),(.97,.34),(.80,.27),(.02,.24)): P.append(np.stack([x+k*rr*np.cos(a+rot),y+k*rr*np.sin(a+rot),a*0+h],-1))
    grid("st",np.stack(P),m,wrap=True); [lg.add((x+.24*math.cos(q+rot),y+.24*math.sin(q+rot),.13),(.025,.025,.27)) for q in(.6,2.5,4.0,5.6)]
def park(night=False,full=True):
    env.poly("gr",[(-900,-900),(900,-900),(900,900),(-900,900)],-.10,P_("asp",(0.12,0.12,0.12),.9,noise=.15,scale=.3)); g=env.grass_mat(); env.poly("pk",[(-46,-66),(46,-66),(46,-1.5),(-46,-1.5)],-.05,P_("soil",(0.25,0.185,0.125),.95,noise=.22,scale=.8,bump=.3)); a=np.linspace(0,2*math.pi,72,endpoint=False); env.poly("lw",[(17*math.cos(q),-32+10*math.sin(q)) for q in a],-.02,g); env.poly("pv",[(-24,-3.2),(24,-3.2),(24,46),(-24,46)],-.012,P_("pvl",(0.40,0.385,0.36),.7,noise=.08,scale=1.2)); env.poly("rd",[(27,-70),(36,-70),(36,120),(27,120)],-.04,P_("road",(0.075,0.076,0.08),.85,noise=.15,scale=.5))
    Q=Boxes(); [Q.add((31.5,y,-.035),(.14,3,.01)) for y in range(-68,118,6)]; [Q.add((x,-8.5,-.035),(.45,3.4,.01)) for x in np.arange(27.6,35.8,.95)]; [Q.add((x,25,-.035),(.14,190,.01)) for x in(27.4,35.6)]; Q.obj('ln',P_('ln',(0.62,0.62,0.60),.7))
    r=random.Random(6); m=P_("stl_",(0.62,0.62,0.61),.38,.15); L=Boxes(); S=[]
    for _ in range(400):
        q=r.random()*6.28; d=r.uniform(1.10,1.45); x,y=17*d*math.cos(q),-32+10*d*math.sin(q)
        if y<-8.5 and all((x-u)**2+(y-v)**2>3.2 for u,v in S): S.append((x,y))
        if len(S)>=34: break
    S=[q for q in S if not(-13<q[0]<4 and q[1]>-23)]+[(-8.6,-22.2),(-5.4,-21.0),(-6.6,-18.6),(-2.6,-20.0),(-10.6,-19.4),(-1.0,-17.4),(-3.9,-23.3),(1.6,-19.0),(-8.8,-16.6)]
    [stool(x,y,r.random()*6,m,L) for x,y in S]; L.obj("lgs",P_("alu",(0.55,0.56,0.56),.35,.6)); big=[(-26,-16),(-30,-30),(-25,-45),(24,-44),(30,-46),(-38,-20),(-40,-40),(44,-30),(-12,-52),(9,-55),(22,-58),(-26,-60),(39,-55),(-25,8),(-27,20),(-26,32),(24.4,17),(24.4,28),(25.2,38),(-36,2),(-38,14)]
    leaf(big,3,(10,15),9000 if full else 4000,.62); leaf([(-17.8,-2.6),(-12.8,-3.0),(-9.0,-2.5),(0,-2.8),(4.6,-3.2),(9.0,-2.6),(13.2,-3.0),(18,-2.6)],4,(3.4,4.8),2600,.55); hed=[(x,-1.6-.3*(i%2)) for i,x in enumerate(np.arange(-19,19.1,.85)) if not(-9<x<-.5)]; leaf(hed,5,(.9,1.3),700,2.2)
def leaf(P,seed,h,n,ls):
    r=random.Random(seed); bark=plain("bark",(0.10,0.078,0.058),.9,noise=.3,scale=6); lf=env.leaf_mat((0.045,0.095,0.022),(0.14,0.22,0.05)); pr=[]
    for k in range(3): c=bpy.data.collections.new(f"lv{seed}{k}"); env.tree_mesh(r,lf,bark,8.0,c,n,ls=ls); pr.append(c)
    for x,y in P: e=bpy.data.objects.new("t",None); e.instance_type="COLLECTION"; e.instance_collection=r.choice(pr); s=r.uniform(*h)/8; e.location=(x,y,-.05); e.rotation_euler[2]=r.random()*6.28; e.scale=(s,s,s); link(e)
def city(night=False):
    """まわりのビルと家（架空）。"""
    r=random.Random(9); B=[Boxes() for _ in range(3)]; T=Boxes()
    for gx in range(-13,14):
        for gy in range(-13,16):
            x,y=gx*27+r.uniform(-3,3),gy*27+r.uniform(-3,3)
            if -62<x<58 and -88<y<64: continue
            d=math.hypot(x,y-20); h=r.choice((7,10,13,16,22)) if d<190 else r.choice((6,7,9,12)); w,dd=r.uniform(12,20),r.uniform(12,19); B[r.randrange(3)].add((x,y,h/2-.1),(w,dd,h),col=(r.random(),r.random(),0,1)); T.add((x,y,h+.2),(w*1.01,dd*1.01,.5)); T.add((x+w*.1,y,h+1.4),(w*.3,dd*.4,2.4))
    for i,(c,bw,rh) in enumerate((((0.42,0.40,0.37),2.4,3.1),((0.55,0.54,0.52),3.2,3.2),((0.32,0.27,0.23),1.8,3.0))):
        n=NT(f"bl{i}"); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(.5,.5,.5,1),"Scale":1.0,"Mortar Size":.62,"Mortar Smooth":0.0,"Brick Width":bw,"Row Height":rh,"Bias":0.0},offset=0.0); gl=n.math("LESS_THAN",b.outputs["Fac"],.5); lit=n.math("MULTIPLY",gl,n.math("GREATER_THAN",b.outputs["Color"],.62)); n.bsdf(color=n.mix(gl,c,(0.05,0.07,0.085)),rough=.55,emit=(1,.72,.42),estr=n.math("MULTIPLY",lit,1.3 if night else 0.0)); n.m.cycles.emission_sampling="NONE"; B[i].obj("bl",n.m)
    T.obj("blt",P_("blt",(0.34,0.34,0.33),.85)); leaf([(r.uniform(-300,300),r.uniform(-300,330)) for _ in range(150)] and [p for p in eb.spots(150,-300,300,-300,340,12,12) if not(-60<p[0]<56 and -86<p[1]<62)],8,(7,11),1400,1.1)
