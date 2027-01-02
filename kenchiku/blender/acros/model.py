"""14本目 アクロス福岡：南がわが14段の山、北がわがガラスのビル。写真を見て似せた形で、図面どおりではない。まわりの街・川・海・室内は、ふんいきを合わせた作り物。
座標：東が +x、北が +y、地面 z=0。公園は南（-y）。単位 m。"""
import math,random,os,sys
import numpy as np
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
nk=_load("nakanoshima"); sp=nk.sp; eb=sp.eb; P_,E_,area=eb.P_,eb.E_,eb.area
N=14; FH=4.2; X=50.0; Y0=-34.0; DP=4.6; YB=40.0; NIGHT=False
DX,DY,DR=3.0,9.0,10.5; EX,EW,EH=2.0,9.6,14.2; SX=(31.0,-31.0); SL=9.0; NS=29
def ty(k): return Y0+DP*k
def begin(): sp.begin(); nk.NIGHT=NIGHT
def flight(s,t):
    """t段目の階段（s: 0=東, 1=西）。下の点と上の点。"""
    x=SX[s]; d=(1 if t%2==0 else -1)*(1 if s==0 else -1); y=ty(t)-.85; a=x-d*SL/2; return np.array([a,y,t*FH]),np.array([a+d*SL,y,(t+1)*FH])
def climb(s=0,t0=0,t1=14):
    """登り道の点（画面の線につかう）。"""
    P=[]
    for t in range(t0,t1): a,b=flight(s,t); P+=[a,b]
    return np.array(P)
# ---- 材料
def conc(): return P_("cnc",(.40,.39,.37),.8,noise=.25,scale=.8)
def stone():
    n=NT("ston"); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(.50,.49,.47,1),"Color2":(.56,.55,.53,1),"Mortar":(.20,.20,.20,1),"Scale":1.0,"Mortar Size":.016,"Mortar Smooth":.2,"Brick Width":1.5,"Row Height":1.0},offset=0.0); n.bsdf(color=b.outputs["Color"],rough=.55); return n.m
def winglass(nm="wgl",w=3.2,lit=.52):
    """ビルの窓。1枚ごとに、少しずつ色がちがう。"""
    n=NT(nm); p=n.n("NewGeometry").outputs["Position"]; q=n.n("SeparateXYZ",{0:p}); u=n.math("FLOOR",n.math("DIVIDE",n.math("ADD",n.math("ADD",q.outputs[0],q.outputs[1]),500.0),w)); v=n.math("FLOOR",n.math("DIVIDE",n.math("ADD",q.outputs[2],.01),FH)); r=n.n("TexWhiteNoise",{"Vector":n.n("CombineXYZ",{0:u,1:v}).outputs[0]}).outputs[0]
    c=n.ramp(r,[(0,(.030,.062,.085)),(.7,(.050,.100,.130)),(1,(.10,.16,.19))]); e=n.math("MULTIPLY",n.math("GREATER_THAN",r,lit),n.math("ADD",.35,n.math("MULTIPLY",r,.6))); n.bsdf(color=c,rough=.16,spec=.9,emit=(1,.80,.55),estr=n.math("MULTIPLY",e,.75 if NIGHT else 0.0)); n.m.cycles.emission_sampling="NONE"; return n.m
def silver(): return P_("slv",(.50,.53,.55),.4,.35)
def white(): return P_("wht",(.74,.74,.72),.6)
def soilm(): return P_("soil",(.115,.080,.050),.95,noise=.4,scale=3)
# ---- 木
def leafset(seed,pal,h,n,ls,k0="lv"):
    r=random.Random(seed); bk=P_("tbk",(.11,.09,.07),.9); O=[]
    for i,(a,b) in enumerate(pal): c=bpy.data.collections.new(f"{k0}{i}"); env.tree_mesh(r,env.leaf_mat(a,b),bk,h,c,n,ls=ls); O.append(c)
    return O
G0=[((.050,.110,.025),(.150,.240,.055)),((.066,.126,.025),(.205,.280,.060)),((.036,.086,.030),(.105,.185,.060)),((.085,.140,.024),(.225,.260,.060)),((.045,.085,.030),(.130,.175,.065)),((.100,.085,.026),(.240,.170,.050))]
FL=[((.50,.10,.20),(.75,.28,.38)),((.62,.60,.56),(.80,.78,.72)),((.60,.38,.04),(.78,.55,.10)),((.30,.13,.42),(.48,.28,.62))]
def free(x,y,z):
    """木を植えてよい所（ガラスのつつ・入り口・階段の上り口をよける）。"""
    ok=np.hypot(x-DX,y-DY)>DR+1.2; ok&=~((np.abs(x-EX)<EW+.8)&(z<EH-.5)); return ok
def gaps(t):
    """t段目の植えこみが切れる所（階段の上り口）。"""
    return [float(flight(s,t-1)[1][0]) for s in(0,1)] if t>0 else []
def planting(age=1.0,near=False,seed=5,thin=False):
    """段ごとの木。age 1=今、0=できたとき。"""
    g=np.random.default_rng(seed); T=[];S=[];U=[];V=[];F=[]
    for t in range(1,N):
        z=t*FH+.72; y0=ty(t-1); gp=gaps(t)
        def put(n,a,b,lo,hi,out,ss):
            x=g.uniform(-X+1,X-1,n); y=y0+g.uniform(a,b,n); ok=free(x,y,np.full(n,t*FH))
            for q in gp: ok&=np.abs(x-q)>1.3+.5*(hi>.3)
            if thin and hi>.5 and t in(4,5,6): ok&=(np.abs(x-28)>12)|((g.random(n)<.35)&(y<y0+1.0))
            s=g.uniform(lo,hi,n); out.append(np.stack([x,y,np.full(n,z-.1)],-1)[ok]); ss.append(s[ok])
        if age>.5: put(84 if near else 104,.4,1.9 if near else 2.5,.50,.98,T,S); put(300,.0,2.9,.15,.36,U,V)
        else: put(48,.6,2.3,.10,.21,T,S); put(90,.3,2.7,.04,.09,U,V)
    T,S,U,V=map(np.concatenate,(T,S,U,V)); B=leafset(3,G0+G0[:5],8.0,8500 if near else 2600,.62 if near else 1.25); scatter("tt",T,S,B,1); scatter("tu",U,V,B,2)
    if near: W=np.concatenate([U[::2]]); scatter("tf",W,g.uniform(.20,.38,len(W)),leafset(8,FL,8.0,4200,.5,"fl"),4)
    if age>.5:                                                                          # ふちから垂れるつる
        P=[];C=[]
        for t in range(1,N):
            n=26000 if near else 6500; x=g.uniform(-X,X,n); d=g.random(n)**1.5*(1.1+.7*np.sin(x*.9+t)+.5*np.sin(x*2.3+t*2)).clip(.25,2.3); y=ty(t-1)-.16-g.random(n)*.28; z=t*FH+.95-d; ok=free(x,y,z)
            for q in gp if False else gaps(t): ok&=np.abs(x-q)>.95
            P.append(np.stack([x,y,z],-1)[ok])
        P=np.concatenate(P); leafcloud("vine",P,g,.095 if near else .17,G0[2])
        P=[]                                                                            # 窓の横の壁をのぼるつた
        for t in range(1,N):
            n=14000 if near else 2600; x=g.uniform(-X,X,n); z=t*FH+g.random(n)**1.3*2.9; k=np.sin(x*.55+t*1.7)+.6*np.sin(x*1.9+t); ok=(k>.25)&free(x,np.full(n,ty(t)),z); P.append(np.stack([x,np.full(n,ty(t)-.10)-g.random(n)*.10,z],-1)[ok])
        leafcloud("ivy",np.concatenate(P),g,.065 if near else .16,G0[0])
def leafcloud(nm,P,g,s,col):
    n=len(P); u=g.normal(size=(n,3)); u/=np.linalg.norm(u,axis=1,keepdims=True); w=np.cross(u,g.normal(size=(n,3))); w/=np.linalg.norm(w,axis=1,keepdims=True); k=s*g.uniform(.7,1.3,(n,1)); V=np.stack([P-u*k,P+w*k*.6,P+u*k,P-w*k*.6],1).reshape(-1,3); F=np.arange(4*n).reshape(-1,4); r=g.random(n); mesh_obj(nm,V.tolist(),F.tolist(),env.leaf_mat(*col),None,col=[(float(a),0,0,1) for a in r])
# ---- 建物
def planter(t,C,So,x0=-X,x1=X):
    """t段目の植えこみ：ふちのコンクリートと土。"""
    z=t*FH; y=ty(t-1); cut=sorted([(q-.9,q+.9) for q in gaps(t)]); c=(EX-EW,EX+EW) if z<EH-.5 else ((DX-math.sqrt(max(0,DR**2-min(0,y+1.5-DY)**2)),DX+math.sqrt(max(0,DR**2-min(0,y+1.5-DY)**2))) if (y+3>DY-DR) else None)
    if c: cut.append(c)
    cut.sort(); a=x0; seg=[]
    for p,q in cut:
        if p>a: seg.append((a,min(p,x1)))
        a=max(a,q)
    if a<x1: seg.append((a,x1))
    for p,q in seg:
        if q-p<.3: continue
        m,w=(p+q)/2,q-p; C.add((m,y+.0,z+.30),(w,.28,1.30)); C.add((m,y+3.05,z+.38),(w,.18,.76)); So.add((m,y+1.55,z+.34),(w,2.9,.68))
def building(rail=True,stairs=True):
    G=Boxes(); SB=Boxes(); M=Boxes(); C=Boxes(); So=Boxes(); W=Boxes()
    for k in range(N):
        z=k*FH; y=ty(k); yb=YB-(5.5 if k<2 else 0); G.add((0,(y+yb)/2,z+FH/2),(2*X-.6,yb-y,FH-.02)); zt=z+FH
        C.add((0,(y+.1+YB)/2,zt-.16),(2*X-.1,YB-y-.2,.32))                                 # 床の板
        for s in(-1,1):
            SB.add((s*(X-.22),(y+YB)/2,zt-.62),(.34,YB-y,1.24)); M_=np.arange(y+.8,YB,1.6); [M.add((s*(X-.20),q,z+1.5),(.16,.07,3.0)) for q in M_]; SB.add((s*(X-.16),(y+YB)/2,z+1.55),(.22,YB-y,.06))
        C.add((0,y+.06,z+.35),(2*X-.7,.16,.70)); C.add((0,y+.06,zt-.55),(2*X-.7,.18,.55)); [C.add((q,y+.05,z+1.9),(.14,.20,3.2)) for q in np.arange(-X+2.4,X,3.2)]   # 段の窓わく
        if k>1:
            SB.add((0,YB+.10,zt-.55),(2*X,.34,1.10)); SB.add((0,YB+.06,z+1.5),(2*X,.24,.06)); [M.add((q,YB+.10,z+1.55),(.07,.20,3.1)) for q in np.arange(-X+.8,X,1.6)]
    for q in np.linspace(-X+1,X-1,13): W.add((q,YB-.7,FH),(1.1,1.1,2*FH)); 
    W.add((0,YB-.1,2*FH-.35),(2*X,.8,.9)); [M.add((q,YB-5.4,FH),(.08,.14,2*FH)) for q in np.arange(-X+2,X,2.0)]; M.add((0,YB-5.4,3.2),(2*X,.16,.18))
    for t in range(1,N): planter(t,C,So)
    zr=N*FH; w=white()                                                                 # 屋上
    for s in(-1,1): W.add((s*34,34.5,zr+2.1),(31,9.5,4.2)); W.add((s*(X-.3),33,zr+.5),(.3,14,1.0)); SB.add((s*34,34.5,zr+4.3),(31.6,10.1,.2))
    W.add((0,ty(N-1)+.2,zr+.3),(2*X,.3,.9)) if False else None
    D=Boxes(); [D.add((0,q,zr+.06),(36.6,.135,.05),col=(random.Random(int(q*99)).random(),0,0,1)) for q in np.arange(26.0,40,.15)]; n=NT("deck"); r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; n.bsdf(color=n.mix(r,(.20,.145,.10),(.34,.26,.19)),rough=.75); D.obj("deck",n.m)
    G.obj("wing",winglass()); SB.obj("spd",silver()); M.obj("mul",P_("mul",(.36,.39,.41),.4,.4)); C.obj("cnc",conc()); So.obj("soil",soilm()); W.obj("whb",w)
    roofrail(); drum(); entrance()
    if stairs: stair()
def roofrail():
    zr=N*FH+.08; B=Boxes(); G=Boxes()
    for a,b in(((-18.3,39.7),(18.3,39.7)),((-18.3,26.1),(-3,26.1)),((3,26.1),(18.3,26.1)),((-18.3,26.1),(-18.3,29.7)),((18.3,26.1),(18.3,29.7))):
        a3,b3=(*a,zr),(*b,zr); eb.rail(B,a3,b3,1.15)
    B.obj("rrl",P_("rrl",(.30,.32,.33),.4,.5))
def drum():
    """ガラスのつつ。白いほねぐみが外がわにつく。"""
    z0,z1=24.0,57.6; a=np.linspace(0,2*np.pi,73); zz=np.array([z0,z1]); A,Z=np.meshgrid(a,zz); P=np.stack([DX+DR*np.cos(A),DY+DR*np.sin(A),Z],-1); gm=glass_mat("dgl",(.70,.86,.88),.55,.10); grid("dgl",P,gm,smooth=True); F=Boxes()
    for i in range(36): q=i*math.pi/18; F.add((DX+(DR+.22)*math.cos(q),DY+(DR+.22)*math.sin(q),(z0+z1)/2),(.30,.13,z1-z0),rot=q)
    f=P_("drf",(.66,.70,.70),.45)
    for z in np.arange(z0,z1+.1,2.1): tube("drr",[(DX+(DR+.24)*math.cos(t),DY+(DR+.24)*math.sin(t),z) for t in np.linspace(0,2*math.pi,73)],.085 if (z-z0)%4.2>1 else .15,f,8,False)
    for i in range(18):                                                                 # 筋かい
        for k in range(8):
            q0,q1=i*math.pi/9,(i+1)*math.pi/9; zz0=z0+k*4.2; p=lambda q,z:(DX+(DR-.12)*math.cos(q),DY+(DR-.12)*math.sin(q),z); rod(F,p(q0,zz0),p(q1,zz0+4.2),.07) if (i+k)%2 else rod(F,p(q1,zz0),p(q0,zz0+4.2),.07)
    F.obj("drm",f); n=72; k=np.linspace(0,2*np.pi,n,endpoint=False); V=[(DX+(DR+.5)*math.cos(t),DY+(DR+.5)*math.sin(t),z) for z in(z1,z1+.7) for t in k]; mesh_obj("drt",V,[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],white())
    C=Boxes(); m=P_("dri",(.50,.50,.47),.7)
    for z in np.arange(z0,z1,4.2): V=[(DX+(DR-2.6)*math.cos(t),DY+(DR-2.6)*math.sin(t),q) for q in(z-.5,z) for t in k]; mesh_obj("drs",V,[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m); 
    tube("drc",[(DX,DY,z0),(DX,DY,z1)],3.4,E_("drl",(1,.78,.50),2.4) if NIGHT else P_("drk",(.42,.41,.38),.7),48)
    if NIGHT: [area((DX,DY-6.5,z),(math.radians(90),0,0),9,2.5,420,(1,.80,.55)) for z in(36,46,54)]
def entrance():
    """公園がわの入り口：白い石の壁に、三角の大きな穴。"""
    y=Y0-5.0; x0,x1=EX-EW,EX+EW; m=stone(); c=EX; w,h=6.2,11.4; V=[(x0,y,0),(c-w,y,0),(c,y,h),(c,y,EH),(x0,y,EH),(c+w,y,0),(x1,y,0),(x1,y,EH)]; uv=[(a,b) for a,_,b in V]; F=[(0,1,2,3,4),(5,6,7,3,2)]; mesh_obj("enw",V,F,m,uv=[uv[i] for f in F for i in f])
    d=7.5; V=[(c-w,y,0),(c,y,h),(c+w,y,0),(c-w*.72,y+d,0),(c,y+d,h*.72),(c+w*.72,y+d,0)]; mesh_obj("eni",V,[(0,3,4,1),(1,4,5,2)],P_("eni",(.34,.33,.31),.7)); mesh_obj("eng",V[3:],[(0,2,1)],E_("eng",(1,.72,.42),1.6 if NIGHT else .55)); B=Boxes(); [B.add((c+q,y+d-.08,(h*.72)*(1-abs(q)/(w*.72))/2),(.10,.12,(h*.72)*(1-abs(q)/(w*.72)))) for q in np.arange(-3.9,4.0,1.3)]; [B.add((c,y+d-.1,z),(2*w*.72*(1-z/(h*.72)),.12,.12)) for z in(2.6,5.2,7.6)]; B.obj("enm",P_("enm",(.06,.06,.065),.4,.5))
    yb=ty(4)+.3; S=Boxes(); S.add(((x0+x1)/2,(y+.02+yb)/2,EH-.2),(2*EW,yb-y,.4)); [S.add((s,(y+yb)/2,EH/2),(.4,yb-y,EH-.02)) for s in(x0+.2,x1-.2)]; S.obj("enb",m); B=Boxes(); B.add((c,y+3.2,.03),(2*w,8.5,.06)); B.obj("enf",P_("enf",(.30,.29,.28),.6))
    if NIGHT: area((c,y+2.5,8),(math.radians(-25),0,0),4,3,900,(1,.76,.48))
def stair():
    C=Boxes(); R=Boxes()
    for s in(0,1):
        for t in range(0,N):
            a,b=flight(s,t); d=(b-a)/NS; sg=np.sign(b[0]-a[0])
            for i in range(NS): z=a[2]+(i+1)*FH/NS; C.add((a[0]+d[0]*(i+.5),a[1],z-.20),(abs(d[0])+.02,1.35,.40))
            e=b+np.array([sg*.75,.9,0]); C.add((b[0]+sg*.72,a[1]+.75,b[2]-.14),(1.5,2.9,.30))
            off=np.array([0,-.66,0]); eb.rail(R,tuple(a+off),tuple(b+off),1.0); eb.rail(R,tuple(b+off),tuple(b+off+np.array([sg*1.4,0,0])),1.0)
    C.obj("stc",P_("stc",(.36,.35,.33),.85,noise=.3,scale=2)); R.obj("str",P_("strr",(.20,.22,.21),.45,.4))
# ---- まわり
def water(): return P_("rvw",(.030,.065,.075),.10,spec=.6)
def lawn(x,y): return ((x-4)/40)**2+((y+98)/27)**2
def ground():
    env.poly("gr",[(-1500,-1500),(64,-1500),(64,1420),(-1500,1420)],-.02,P_("asp",(.085,.086,.088),.9,noise=.3,scale=.2)); env.poly("gr2",[(88,-1500),(1500,-1500),(1500,1420),(88,1420)],-.02,P_("asp",(.085,.086,.088),.9))
    env.poly("riv",[(63,-1500),(89,-1500),(89,1420),(63,1420)],-2.2,water()); B=Boxes(); B.add((63.9,-40,-1.2),(.6,2600,3.2)); B.add((88.2,-40,-1.2),(.6,2600,3.2)); B.add((63.9,-40,.75),(.25,2600,.9)); B.obj("bank",conc()); env.poly("brg",[(60,48),(92,48),(92,70),(60,70)],.03,P_("asp",(.085,.086,.088),.9)); B=Boxes(); [B.add((76,y,.6),(26,.3,1.1)) for y in(48,70)]; B.obj("brr",white())
    pv=nk.paver(); env.poly("pvn",[(-56,40),(63,40),(63,48),(-56,48)],.10,pv,thick=.15); env.poly("pve",[(50,-160),(63,-160),(63,40),(50,40)],.10,pv,thick=.15); env.poly("pvw",[(-57,-160),(-50,-160),(-50,48),(-57,48)],.10,pv,thick=.15); env.poly("pvs",[(-50,-160),(50,-160),(50,-34),(-50,-34)],.09,P_("pks",(.33,.28,.205),.9,noise=.3,scale=.6))
    a=np.linspace(0,2*np.pi,120,endpoint=False); env.poly("lwn",[(4+40*math.cos(t)*(1+.04*math.sin(3*t)),-98+27*math.sin(t)) for t in a],.13,env.grass_mat()); env.poly("lw2",[(-49,-62),(-14,-60),(-14,-41),(-49,-41)],.13,env.grass_mat()); env.poly("lw3",[(18,-60),(49,-62),(49,-41),(18,-41)],.13,env.grass_mat()); env.poly("wlk",[(-4,-72),(9,-72),(11,-38),(-6,-38)],.14,pv)
    L=Boxes(); Z=Boxes()                                                                 # 明治通りの白線
    for x in range(-600,600,12): [L.add((x,y,.05 if 60<x<92 else .0),(5,.16,.03)) for y in(53,56.2,62.6,66)]
    L.add((0,59.4,.05),(1200,.2,.03)); [L.add((-54+i*.95-3,60,.0),(.5,0,.0)) for i in range(0)]; [L.add((-60,y,.0),(3.6,.45,.03)) for y in np.arange(49.5,69.5,.95)]; [L.add((-66,y,.0),(.16,5,.03)) for y in range(-700,48,12)]; [L.add((-66,y,.0),(.16,5,.03)) for y in range(74,900,12)]; L.obj("wl",P_("wl",(.62,.62,.60),.8))
    sea=NT("sea"); p=sea.n("NewGeometry").outputs["Position"]; sea.bsdf(color=(.040,.125,.180),rough=.9,spec=0.0); env.poly("sea",[(-16000,1400),(16000,1400),(16000,22000),(-16000,22000)],-.6,sea.m); hm=P_("isl",(.060,.085,.045),.95,noise=.4,scale=.004)
    for cx,cy,rx,ry,h in((-3600,5200,900,600,190),(-700,7600,1900,700,165),(2600,9200,1500,500,120),(-6500,8800,2600,900,420),(6200,7600,2400,900,330)):      # 湾の島
        t=np.linspace(0,2*np.pi,90); r=np.linspace(0,1,22); R,A=np.meshgrid(r,t,indexing="ij"); q=1+.14*np.sin(A*3+cx)+.08*np.sin(A*7+cy); grid("isl",np.stack([cx+rx*R*np.cos(A)*q,cy+ry*R*np.sin(A)*q,h*(np.cos(R*np.pi/2)**1.3)*(1+.18*np.sin(A*5+R*9)*R+.1*np.sin(A*11+R*17)*R)-1],-1),hm)
    a=set(bpy.data.objects); sp.hills(); [setattr(o,"rotation_euler",(0,0,math.pi)) for o in bpy.data.objects if o not in a]
def towers():
    nk.tower("tw1",-94,18,46,54,58,(.62,.62,.60),2.4,3.7,.9); nk.tower("tw2",-96,92,48,34,60,(.25,.060,.050),2.6,3.6,.8); nk.tower("tw3",-34,94,44,36,30,(.34,.33,.31),3.0,3.6,.6); nk.tower("tw4",22,96,46,38,33,(.12,.14,.16),2.4,3.7,.2,(.07,.13,.18)); nk.tower("tw5",112,24,36,44,23,(.55,.55,.53),2.8,3.5,1.0); nk.tower("tw6",114,-44,36,54,18,(.40,.36,.31),3.2,3.3,.9); nk.tower("tw7",-96,-50,46,58,46,(.50,.49,.46),2.0,3.5,.8); nk.tower("tw8",-96,-128,46,60,38,(.16,.17,.19),2.6,3.7,.2,(.07,.12,.17)); nk.tower("tw9",112,96,36,40,34,(.30,.31,.33),2.2,3.6,.5)
def city():
    towers(); r=random.Random(21); B=[Boxes() for _ in range(3)]; T=Boxes(); sh=[(x,y) for x in np.arange(-1180,1240,31.0) for y in np.arange(-1300,1390,30.0)]
    for x,y in sh:
        if abs(x)<132 and -196<y<128: continue
        if abs(x-76)<30 or abs(y-59)<24 or abs(x+66)<22 or r.random()<.05: continue
        d=math.hypot(x,y); h=r.choice((24,30,34,40,44,48)) if d<520 else r.choice((12,18,24,30,38)); h=r.uniform(52,72) if r.random()<.05 else h; h=min(h,r.uniform(18,36)) if (y>110 and abs(x)<750) or (100<x<330 and abs(y)<160) else h; w,q=r.uniform(20,27),r.uniform(19,26); B[r.randrange(3)].add((x+r.uniform(-1,1),y+r.uniform(-1,1),h/2),(w,q,h),col=(r.random(),0,0,1)); T.add((x,y,h+.3),(w*.99,q*.99,.8)); T.add((x+2,y,h+2),(w*.35,q*.4,3.4))
        for _ in range(3 if d<700 else 0): T.add((x+r.uniform(-.4,.4)*w,y+r.uniform(-.4,.4)*q,h+1.3),(r.uniform(1,3.4),r.uniform(1,2.6),r.uniform(1,2)))
    for x,y,w,q,h in((-34,94,44,36,30),(22,96,46,38,33),(112,24,36,44,23),(114,-44,36,54,18),(112,96,36,40,34),(-94,18,46,54,58),(-96,92,48,34,60)):
        for _ in range(26): T.add((x+r.uniform(-.44,.44)*w,y+r.uniform(-.44,.44)*q,h+1.9),(r.uniform(1,4),r.uniform(1,3),r.uniform(1,2.2)))
        for s in(-1,1): T.add((x+s*w*.495,y,h+1.6),(.3,q,1.3)); T.add((x,y+s*q*.495,h+1.6),(w,.3,1.3))
    for i,(c,bw,rh) in enumerate((((.34,.32,.29),2.6,3.3),((.46,.45,.43),3.4,3.5),((.15,.17,.20),2.2,3.7))):
        n=NT(f"bl{i}"); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(.5,.5,.5,1),"Scale":1.0,"Mortar Size":(.7,.9,.18)[i],"Mortar Smooth":0.0,"Brick Width":bw,"Row Height":rh,"Bias":0.0},offset=0.0); g=n.math("LESS_THAN",b.outputs["Fac"],.5); lit=n.math("MULTIPLY",g,n.math("GREATER_THAN",b.outputs["Color"],.66)); v=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; c=n.mix(1.0,c,n.ramp(v,[(0,(.62,.56,.52)),(.18,(1.25,1.02,.80)),(.34,(1.35,1.32,1.28)),(.5,(1.05,.72,.55)),(.64,(1.15,1.16,1.18)),(.8,(1.30,1.16,.95)),(1,(.80,.86,.95))]),"MULTIPLY"); n.bsdf(color=n.mix(g,c,(.06,.085,.105)),rough=.5,emit=(1,.76,.46),estr=n.math("MULTIPLY",lit,.42 if NIGHT else 0.0)); n.m.cycles.emission_sampling="NONE"; B[i].obj("bl",n.m)
    T.obj("blt",P_("blt",(.20,.20,.195),.85)); R=Boxes(); W=Boxes()                         # 港の赤白の塔
    for i in range(10):
        z=i*10; w0,w1=9*(1-i/11),9*(1-(i+1)/11); Q=R if i%2==0 else W
        for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1)): rod(Q,(-330+sx*w0,1210+sy*w0,z),(-330+sx*w1,1210+sy*w1,z+10),.9); rod(Q,(-330+sx*w0,1210+sy*w0,z),(-330+(-sx if sy<0 else sx)*w1,1210+(sy if sy<0 else -sy)*w1,z+10),.5)
    W.add((-330,1210,72),(14,14,6)); R.obj("ptr",P_("ptr",(.62,.07,.04),.5)); W.obj("ptw",white())
def park(k=1.0,nn=2600):
    """公園の木（クスノキ）と、街路の木。"""
    g=np.random.default_rng(11); x=g.uniform(-48,61,900); y=g.uniform(-158,-46,900); ok=(lawn(x,y)>1.28)&~((np.abs(x-2.5)<9)&(y>-76))&~((x>50)&(x<54)); P=[]
    for a,b in zip(x[ok],y[ok]):
        if all((a-p)**2+(b-q)**2>6.6**2 for p,q in P): P.append((a,b))
    P=[p for p in P if not(-132<p[1]<-118 and -14<p[0]<20)]; P+=[(a,44.5) for a in range(-46,60,13) if abs(a+38)>6]+[(-53.5,b) for b in range(-30,44,11)]+[(-74,b) for b in range(-150,44,12)]+[(a,73.5) for a in range(-50,60,12)]; Q=np.array([(a,b,.05) for a,b in P]); scatter("pk",Q,g.uniform(.95,1.35,len(Q))*k*np.where(Q[:,1]>-40,.72,1.0),leafset(14,[G0[0],G0[1],G0[4],G0[3]],8.0,nn,1.35,"pk"),6)
    B=Boxes(); M=Boxes()
    for a,b,r in((-20,-66,0),(24,-67,0),(-37,-88,1.3),(44,-106,1.5),(12,-69.5,0)): R=Matrix.Rotation(r,3,'Z'); M.add(Vector((a,b,.50)),(1.9,.48,.07),rot=R); [M.add(Vector((a,b,0))+R@Vector((s*.7,0,.32)),(.09,.42,.40),rot=R) for s in(-1,1)]
    M.obj("bnc",P_("bnc",(.26,.155,.085),.7))
CARS=[(-30,54.4,1.57),(-12,54.4,1.57),(21,57.6,1.57),(38,61.2,-1.57),(4,61.2,-1.57),(-22,64.6,-1.57),(52,64.6,-1.57),(-63.5,10,0),(-63.5,-26,0),(-68.5,-8,3.14),(-68.5,26,3.14),(-63.5,-60,0)]
PARK=[(-6,-84,.15),(-5,-84.6,.15),(14,-92,.15),(15.3,-91,.15),(-18,-104,.15),(30,-98,.15),(3,-60,.15),(4,-61,.15),(1,-52,.15),(6.4,-48,.15),(-1.5,-45,.15),(20,-77,.15),(-28,-90,.15),(-27,-90.8,.15),(8,-70,.15),(36,-84,.15)]
NORTH=[(-20,44,.1),(-19,44.5,.1),(6,45,.1),(13,43.6,.1),(30,46,.1),(31,46.4,.1),(-33,43,.1),(-46,46,.1),(44,44,.1),(-5,46.6,.1),(-59,52,0),(-60,57,0),(-60.5,63,0)]
# ---- 階をずらす図
def stepping(kps,n,smooth):
    """まっすぐな箱が、1階ずつ後ろへずれて階段になる。"""
    env.poly("fl",[(-900,-900),(900,-900),(900,900),(-900,900)],0,P_("stg",(.56,.57,.56),.85)); gl=winglass("wg2"); wh=white(); D=YB-Y0
    for k in range(N):
        e=link(bpy.data.objects.new("e",None)); e.location=(0,YB,k*FH); O=[]; B=Boxes(); B.add((0,-D/2,1.6),(2*X-1.2,D-.8,3.2)); O.append(B.obj("g",gl)); B=Boxes(); B.add((0,-D/2,3.7),(2*X,D,.98)); O.append(B.obj("w",wh)); B=Boxes(); [B.add((x,-D+.35,1.6),(.18,.3,3.2)) for x in np.arange(-X+2,X,4.0)]; [B.add((s*(X-.5),-D*(i+.5)/16,1.6),(.3,.18,3.2)) for s in(-1,1) for i in range(16)]; O.append(B.obj("m",wh))
        if k<N-1: B=Boxes(); B.add((0,-D+1.55,4.42),(2*X-.6,2.9,.5)); o=B.obj("gr",P_("grn",(.085,.165,.045),.9,noise=.4,scale=1.2)); O.append(o)
        for o in O: o.parent=e
        t0=.28+.155*k; f=(YB-ty(k))/D
        for i in range(0,n+2):
            q=smooth((i/kps-t0)/.62); e.scale=(1,1+(f-1)*q,1); e.keyframe_insert("scale",frame=i+1)
            if k<N-1: pass
# ---- 段の切り口
def cutaway(kps,n,smooth,tsoil=.45,ttree=2.0):
    """段を切った断面。土が入り、木が植わる。"""
    L=26.0; C=Boxes(); G=Boxes(); I=Boxes(); w=P_("ctc",(.52,.51,.49),.8,noise=.2,scale=1.5); cut=P_("cut",(.63,.62,.59),.85,noise=.10,scale=3)
    for k in range(0,7):
        z=k*FH; y=ty(k); K=Boxes(); K.add((L/2+.02,(y+YB)/2+.05,z+FH-.20),(L,YB-y,.40)); K.obj("sl",cut); G.add((L/2+.6,(y+.2+y+14)/2,z+1.9),(L-.3,.06,3.3)) if False else None
        C.add((L/2+.05,y+.06,z+.35),(L,.16,.70)); C.add((L/2+.05,y+.06,z+FH-.6),(L,.16,.5)); [C.add((q,y+.05,z+1.9),(.14,.18,3.2)) for q in np.arange(.15,L,3.2)]; G.add((L/2+.1,y+.10,z+1.9),(L,.03,3.2)); I.add((L/2+.05,y+9,z+.05),(L,17,.06)); I.add((L/2,y+12,z+2),(L,.2,3.6)); [I.add((q,y+6,z+2),(.5,.5,3.6)) for q in(3.5,11,18)]
        if k>0:
            yy=ty(k-1); P=Boxes(); P.add((L/2,yy,z+.36),(L,.28,1.44)); P.add((L/2,yy+3.05,z+.48),(L,.18,.96)); P.obj("pl",cut); R=Boxes(); R.add((L/2+.03,yy+1.55,z+.08),(L,2.9,.16)); R.obj("gv",P_("gv",(.34,.35,.36),.95,noise=.3,scale=10))
    C.obj("cc",w); G.obj("cg",glass_mat("cgl",(.72,.84,.86),.25,.03)); I.obj("ci",P_("ci",(.60,.55,.47),.8)); [area((8,ty(k)+6,k*FH+3.6),(0,0,0),14,8,420,(1,.82,.60)) for k in range(0,7)]
    env.poly("cgd",[(-400,-400),(400,-400),(400,Y0),(-400,Y0)],0,env.grass_mat()); r=random.Random(5); nm=NT("lsoil"); p=nm.n("NewGeometry").outputs["Position"]; v=nm.n("TexVoronoi",{"Vector":p,"Scale":9.0}); q=nm.n("SeparateColor",{"Color":v.outputs["Color"]}).outputs[0]; up=nm.math("GREATER_THAN",nm.n("SeparateXYZ",{0:nm.n("NewGeometry").outputs["Normal"]}).outputs[2],.5); nm.bsdf(color=nm.mix(up,nm.ramp(q,[(0,(.20,.125,.070)),(.80,(.33,.215,.125)),(.90,(.55,.50,.42)),(1,(.60,.56,.48))]),nm.ramp(q,[(0,(.060,.040,.026)),(1,(.125,.082,.050))])),rough=.95,normal=nm.n("Bump",{"Height":v.outputs["Distance"],"Strength":.5,"Distance":.04}).outputs[0]); TR=leafset(3,G0[:5],8.0,5000,.85)
    for k in range(1,7):
        yy=ty(k-1); B=Boxes(); B.add((L/2+.01,0,.34),(L,2.88,.68)); o=B.obj("so",nm.m); o.location=(0,yy+1.55,k*FH+.16); t0=tsoil+.10*k
        for i in range(0,n+2): o.scale=(1,1,max(.01,smooth((i/kps-t0)/.8))); o.keyframe_insert("scale",frame=i+1)
        for j in range(30):
            x=r.uniform(.15,1.0) if j<2 else r.uniform(.5,L-.5); y=yy+r.uniform(.6,2.4); s=r.uniform(.34,.60) if j%2==0 else r.uniform(.10,.2); e=link(bpy.data.objects.new("t",None)); e.instance_type="COLLECTION"; e.instance_collection=r.choice(TR); e.location=(x,y,k*FH+.80); e.rotation_euler[2]=r.random()*6.28; t1=ttree+.10*k+r.uniform(0,.45)
            for i in range(0,n+2): g=max(.001,smooth((i/kps-t1)/.75)); e.scale=(s*g,)*3; e.keyframe_insert("scale",frame=i+1)
# ---- 中：吹きぬけ
CX,CY=7.0,-2.0; RI=12.5
def atrium():
    """まるくカーブした廊下がかさなる、大きな吹きぬけ。"""
    w=P_("aw",(.72,.70,.66),.6); a0,a1=math.radians(78),math.radians(262); th=np.linspace(a0,a1,90); ro=RI+10; LV=[5.2,10.4,15.6,20.8]; G=Boxes(); H=Boxes(); D=Boxes(); dl=E_("adl",(1,.86,.66),9.0)
    for lv,z in enumerate(LV):
        ri=RI+(.0,.9,1.8,2.7)[lv]; c=lambda r,zz: np.stack([CX+r*np.cos(th),CY+r*np.sin(th),np.full_like(th,zz)],-1)
        grid("af",np.stack([c(ri,z-.95),c(ri-.12,z-.9),c(ri-.12,z+.28),c(ri+.1,z+.30),c(ri+.1,z),c(ro,z)]),w,smooth=False); grid("ac",np.stack([c(ri,z-.95),c(ro,z-.95)]),w,flip=True,smooth=False)
        for i in range(len(th)-1): p,q=c(ri-.0,z+.3)[i],c(ri-.0,z+.3)[i+1]; rod(H,p+[0,0,.86],q+[0,0,.86],.07,.05); G.add(Vector(((p+q)/2+[0,0,.42]).tolist()),(float(np.linalg.norm(q-p))*.97,.02,.80),rot=Matrix.Rotation(float(th[i]+math.pi/2),3,'Z'))
        for r in(ri+1.2,ri+3.6):
            for t in np.arange(a0+.06,a1,.17 if r<ri+2 else .15): D.add((CX+r*math.cos(t),CY+r*math.sin(t),z-.965),(.26,.26,.03),rot=float(t))
        for t in np.arange(a0+.10,a1,.42): area((CX+(ri+3)*math.cos(t),CY+(ri+3)*math.sin(t),z-1.02),(0,0,0),1.4,1.4,62,(1,.84,.62))
    for z in(0,*LV):                                                                        # 店の正面
        S=Boxes(); E=Boxes()
        for i,t in enumerate(np.arange(a0+.03,a1,.185)):
            r=ro-2.6; p=(CX+r*math.cos(t),CY+r*math.sin(t)); S.add((*p,z+2.15),(.35,.7,4.3),rot=float(t)); 
            if i%4!=3: t2=t+.0925; E.add((CX+(r+.3)*math.cos(t2),CY+(r+.3)*math.sin(t2),z+1.55),(.05,3.15,3.1),rot=float(t2),col=(random.Random(i+int(z*9)).random(),0,0,1)); S.add((CX+(r+.1)*math.cos(t2),CY+(r+.1)*math.sin(t2),z+3.7),(.3,3.5,1.2),rot=float(t2))
            else: t2=t+.0925; S.add((CX+(r+.1)*math.cos(t2),CY+(r+.1)*math.sin(t2),z+2.15),(.3,3.5,4.3),rot=float(t2))
        S.obj("shp",w); n=NT("shw"); uv=n.n("UVMap",uv_map="uv").outputs[0]; v=n.n("TexVoronoi",{"Vector":uv,"Scale":2.1}); g=n.n("TexNoise",{"Vector":uv,"Scale":1.4,"Detail":4.0}).outputs[0]; c=n.mix(n.n("SeparateColor",{"Color":v.outputs["Color"]}).outputs[0],(.55,.30,.14),(1,.78,.50)); n.bsdf(color=(.1,.08,.06),rough=.3,emit=n.mix(1.0,c,n.ramp(g,[(.3,(.35,.3,.28)),(.7,(1.1,1.0,.95))]),"MULTIPLY"),estr=.95); n.m.cycles.emission_sampling="NONE"; E.obj("shg",n.m)
    G.obj("agl",glass_mat("agl",(.84,.92,.91),.04,.0)); H.obj("ahr",P_("ahr",(.52,.53,.54),.35,.7)); D.obj("adl",dl)
    n=NT("afl"); p=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}); u=n.math("ADD",p.outputs[0],n.math("MULTIPLY",p.outputs[1],.55)); k=n.math("LESS_THAN",n.math("FRACT",n.math("DIVIDE",n.math("ADD",u,100.0),2.0)),.42); n.bsdf(color=n.mix(k,(.50,.47,.42),(.165,.155,.145)),rough=.22,spec=.5); env.poly("afl",[(-40,-45),(40,-45),(40,40),(-40,40)],0,n.m)
    W=Boxes(); S=Boxes(); xw=CX+9.5                                                          # しま模様の石の壁
    W.add((xw+.4,-3,13.2),(.8,56,26.4)); [S.add((xw-.01,-3,z),(.06,56,.22)) for z in np.arange(1.9,26,1.9)]; W.obj("awl",P_("awl",(.56,.53,.49),.7,noise=.12,scale=1.2)); S.obj("aws",P_("aws",(.20,.17,.15),.7))
    F=Boxes(); yy=22.0                                                                        # 公園がわの大きな窓
    for x in np.arange(-6,xw,1.9): F.add((x,yy,13),(.10,.22,26))
    for z in np.arange(3.2,26,3.2): F.add((5,yy,z),(24,.22,.12))
    F.obj("afm",P_("afm",(.60,.61,.60),.45,.3)); Q=Boxes(); Q.add((-14.4,yy,13),(17,.6,26)); Q.obj("aws2",w)
    R=Boxes(); [R.add((q,0,26.3),(.5,60,1.1)) for q in np.arange(-14,CX+10,2.6)]; [R.add((0,q,26.5),(60,.3,.7)) for q in np.arange(-28,30,4.0)]; R.obj("arf",w); nk.esc(CX+5.2,-9.5,0,1.6,5.2,1.25); B=Boxes(); B.add((CX+5.6,8.5,4.72),(7.0,13.5,.95)); B.add((CX+2.15,8.5,5.35),(.12,13.5,.30)); B.obj("abr",w); G=Boxes(); G.add((CX+2.15,8.5,5.95),(.02,13.5,.85)); G.obj("agl2",glass_mat("agl",(.84,.92,.91),.04,.0))
    g=np.random.default_rng(4); O=leafset(31,[G0[1],G0[2]],8.0,2600,1.0,"at"); pt=P_("pot",(.30,.27,.24),.7)
    for (x,y),c,s in zip(((-2.2,6.0),(-3.6,-3.5),(-1.0,13.0)),(O[0],O[1],O[0]),(.62,.50,.56)): e=link(bpy.data.objects.new("t",None)); e.instance_type="COLLECTION"; e.instance_collection=c; e.location=(x,y,.6); e.scale=(s,)*3; tube("pt",[(x,y,0),(x,y,.7)],[.55,.72],pt,28)
    P=[(-60+i*9+g.uniform(-2,2),46+g.uniform(0,40),0) for i in range(16)]; scatter("aot",np.array(P),g.uniform(.9,1.5,len(P)),O,2); env.poly("aog",[(-200,22.4),(200,22.4),(200,300),(-200,300)],-.02,env.grass_mat())
    area((2,-2,25.4),(0,0,0),18,34,5200,(.93,.96,1.0)); area((4,30,13),(math.radians(90),0,0),22,24,2600,(.95,.98,1.0))
# ---- 中：コンサートホール
def hall():
    """木につつまれた箱形のホール。"""
    HW,L0,L1,HH=11.0,-26.0,20.0,18.0; n=NT("hwd"); p=n.n("NewGeometry").outputs["Position"]; q=n.n("SeparateXYZ",{0:p}); u=n.math("ADD",q.outputs[0],q.outputs[1]); i=n.math("FLOOR",n.math("DIVIDE",u,.62)); r=n.n("TexWhiteNoise",{"Vector":n.n("CombineXYZ",{0:i,1:n.math("FLOOR",n.math("DIVIDE",q.outputs[2],3.1))}).outputs[0]}).outputs[0]; g=n.n("TexNoise",{"Vector":n.n("VectorMath",{0:p,1:(9,9,.7)},operation="MULTIPLY").outputs[0],"Scale":1.0,"Detail":6.0}).outputs[0]; c=n.mix(r,(.20,.072,.030),(.31,.125,.052)); c=n.mix(1.0,c,n.ramp(g,[(.3,(.75,.72,.70)),(.7,(1.2,1.2,1.2))]),"MULTIPLY"); sl=n.math("LESS_THAN",n.math("FRACT",n.math("DIVIDE",u,.62)),.045); n.bsdf(color=n.mix(sl,c,(.03,.012,.006)),rough=.38); wd=n.m
    dk=P_("hdk",(.085,.035,.018),.5); cr=P_("hcr",(.62,.54,.42),.7); B=Boxes()
    for s in(-1,1): B.add((s*(HW+.25),(L0+L1)/2,HH/2),(.5,L1-L0,HH)); [B.add((s*(HW-.35),y,HH/2+3.2),(.7,.9,HH-6.4)) for y in np.arange(L0+2,L1,4.6)]
    B.add((0,L1+.25,HH/2),(2*HW,.5,HH)); [B.add((x,L1-.25,8.6),(1.3,.5,12)) for x in np.linspace(-8.5,8.5,7)]; B.add((0,L0-.25,HH/2),(2*HW,.5,HH)); B.obj("hw",wd); C=Boxes(); C.add((0,(L0+L1)/2,HH+.2),(2*HW,L1-L0,.4)); [C.add((0,y,HH-.35),(2*HW,.9,.8)) for y in np.arange(L0+2,L1,4.6)]; [C.add((x,(L0+L1)/2,HH-.18),(.5,L1-L0,.5)) for x in(-7.3,-2.5,2.5,7.3)]; C.obj("hc",cr)
    F=Boxes(); F.add((0,(L0+L1)/2,-.1),(2*HW,L1-L0,.2)); F.obj("hf",P_("hf",(.20,.10,.050),.45)); S=Boxes(); S.add((0,14.2,.45),(18.5,11.6,.9)); S.obj("stgb",wd); S=Boxes(); S.add((0,14.2,.93),(18.5,11.6,.06)); S.obj("stgt",P_("stgt",(.50,.33,.18),.35,noise=.15,scale=2))
    Q=Boxes(); R=Boxes()                                                                        # 横のバルコニー
    for s in(-1,1):
        for z in(5.6,9.6): Q.add((s*(HW-1.3),-3,z),(2.6,45.5,.30)); Q.add((s*(HW-2.6),-3,z+.42),(.16,45.5,1.05)); R.add((s*(HW-2.6),-3,z+1.02),(.22,45.5,.07)); R.add((s*(HW-2.72),-3,z-.14),(.05,45.5,.06))
    for z in(5.6,9.6): Q.add((0,L0+3,z),(2*HW-5,6,.3)); Q.add((0,L0+6,z+.42),(2*HW-5,.16,1.05))
    Q.obj("hbl",wd); R.obj("hbr",P_("hbr",(.62,.42,.16),.3,.8)); se=P_("hse",(.52,.30,.055),.85,noise=.15,scale=6); A=Boxes(); D=Boxes()
    for j in range(25):
        y=6.2-j*1.02; z=.0+max(0,j-6)*.085; F=Boxes(); F.add((0,y,z/2),(2*HW-1,1.03,z+.02)); F.obj("rk",P_("hf",(.20,.10,.050),.45))
        for x in np.arange(-9.1,9.2,.56):
            if abs(abs(x)-3.6)<.62: continue
            A.add((x,y+.08,z+.44),(.47,.44,.11)); A.add((x,y-.20,z+.76),(.46,.10,.62),rot=Matrix.Rotation(.16,3,'X')); D.add((x,y-.27,z+.72),(.50,.035,.74),rot=Matrix.Rotation(.16,3,'X')); D.add((x+.28,y+.02,z+.58),(.05,.46,.05)); D.add((x+.28,y+.02,z+.28),(.05,.34,.56))
    for s in(-1,1):
        for z in(5.75,9.75):
            for y in np.arange(-22,8,.62): A.add((s*(HW-1.2),y,z+.44),(.46,.46,.11)); A.add((s*(HW-.95),y,z+.75),(.10,.44,.58))
    A.obj("hsa",se); D.obj("hsd",dk); E=Boxes(); K=Boxes(); g=random.Random(3); ce=E_("hch",(1,.76,.46),15.0)           # シャンデリア
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.085); b=bpy.context.object; b.data.materials.append(ce); M=b.data; bpy.data.objects.remove(b)
    for x in(-4.9,0,4.9):
        for y in(-19,-10.6,-2.2,6.2,13.6):
            z=13.2; K.add((x,y,z+2.4),(.05,.05,4.4))
            for lv,(r,m,h) in enumerate(((1.15,20,0),(.85,15,.42),(.95,16,-.42),(.5,9,.75),(.5,9,-.72))):
                for i in range(m): a=i*6.283/m+lv*.3; o=link(bpy.data.objects.new("b",M)); o.location=(x+r*math.cos(a),y+r*math.sin(a),z+h)
                tube("chr",[(x+r*math.cos(t),y+r*math.sin(t),z+h-.1) for t in np.linspace(0,6.283,26)],.022,P_("hbr",(.62,.42,.16),.3,.8),6,False)
            area((x,y,z-.95),(0,0,0),1.8,1.8,310,(1,.78,.52)); area((x,y,z+1.1),(math.pi,0,0),1.8,1.8,95,(1,.78,.52))
    K.obj("hk",P_("hbr",(.62,.42,.16),.3,.8)); area((0,13.5,14),(0,0,0),12,7,900,(1,.88,.72)); E
    piano(-.6,12.6,.96); H=Boxes(); bl=P_("pbk",(.012,.012,.013),.35)
    for r_,m in((4.2,9),(5.9,13)):
        for i in range(m): a=math.radians(28+124*i/(m-1)); x,y=r_*math.cos(a)*1.25,11.8+r_*math.sin(a); R=Matrix.Rotation(a+math.pi/2,3,'Z'); c=Vector((x,y,.96)); H.add(c+Vector((0,0,.45)),(.44,.42,.05),rot=R); H.add(c+R@Vector((0,-.21,.72)),(.42,.04,.36),rot=R); [H.add(c+R@Vector((u*.19,v*.18,.22)),(.03,.03,.45),rot=R) for u in(-1,1) for v in(-1,1)]; d=R@Vector((0,.72,0)); H.add(c+d+Vector((0,0,1.02)),(.46,.05,.32),rot=R@Matrix.Rotation(.5,3,'X')); H.add(c+d+Vector((0,0,.5)),(.03,.03,1.0))
    H.obj("hst",bl)
def piano(x,y,z):
    m=P_("pbl",(.010,.010,.011),.12,spec=.8); S=[(-.75,0),(.75,0),(.75,1.0),(.62,1.5),(.30,1.75),(.05,2.1),(-.15,2.55),(-.45,2.72),(-.75,2.6)]; rt=lambda p:(x+p[1]*.96+p[0]*.28,y-p[0]*.96+p[1]*.28)
    env.poly("pn",[rt(p) for p in S],z+1.0,m,thick=.34); L=[(*rt(p),z+1.03+(p[0]+.75)*0) for p in S]; a=math.radians(38); hx=-.75; V=[]
    for p in S: d=p[0]-hx; q=(hx+d*math.cos(a),p[1]); V.append((*rt(q),z+1.05+d*math.sin(a)))
    mesh_obj("pl",V,[tuple(range(len(V)))],m); B=Boxes(); [B.add((*rt(p),z+.33),(.10,.10,.68)) for p in((-.6,.25),(.6,.25),(-.45,2.3))]; c=rt((0,-.12)); B.add((*c,z+.76),(.30,1.45,.05),rot=-.28+0); c=rt((0,-.75)); B.add((*c,z+.47),(.38,.75,.10)); [B.add((c[0]+u*.14,c[1]+v*.3,z+.22),(.05,.05,.44)) for u in(-1,1) for v in(-1,1)]; B.obj("pb",m); K=Boxes(); c=rt((0,-.10)); K.add((*c,z+.795),(.15,1.22,.02),rot=-.28); K.obj("pk",P_("pkw",(.75,.74,.70),.3)); R=Boxes(); rod(R,(*rt((.55,1.1)),z+1.0),(*rt((.28,1.1)),z+1.78),.025); R.obj("pr",m)
