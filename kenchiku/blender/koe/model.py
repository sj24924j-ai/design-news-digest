"""17本目 koé donuts kyoto：竹かご572個の、ドーナツの店。写真を見て似せた形で、図面どおりではない。広さ・家具・外の街は、ふんいきを合わせた作り物。店の印やネオンの絵は入れない。
座標：通り（ガラスの面）が y=-5.5、奥へ +y、床 z=0、単位 m。"""
import math,random,os
import numpy as np
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
ao=_load("aoao"); nk=ao.nk; eb=ao.eb; P_,E_,area=eb.P_,eb.E_,eb.area; kid,sit,lathe,body,sm,mixc=ao.kid,ao.sit,ao.lathe,ao.body,ao.sm,ao.mixc
NIGHT=False; PI=math.pi; X0,X1,Y0,Y1,YK,CH=-8.0,8.0,-5.5,5.6,2.9,4.35
def begin(): ao.NIGHT=NIGHT; ao.begin(); nk.NIGHT=eb.NIGHT=NIGHT
def oak(nm="ok",c=(.43,.27,.145)):
    """木目：細長いすじ。"""
    n=NT(nm); p=n.n("NewGeometry").outputs["Position"]; a=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(1.6,26,26)}).outputs[0],"Scale":1.0,"Detail":5.0}).outputs[0]; b=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(.7,5,5)}).outputs[0],"Scale":1.0,"Detail":3.0}).outputs[0]; k=n.mix(1.0,c,n.ramp(a,[(.3,(.84,.82,.78)),(.7,(1.10,1.10,1.10))]),"MULTIPLY"); k=n.mix(1.0,k,n.ramp(b,[(.3,(.90,.89,.87)),(.7,(1.07,1.07,1.06))]),"MULTIPLY"); n.bsdf(color=k,rough=.45,spec=.4,normal=n.n("Bump",{"Height":a,"Strength":.10,"Distance":.003}).outputs[0]); return n.m
def clay(nm="cly",c=(.43,.335,.235)):
    """土かべ：わらが混じった、あたたかい色。"""
    n=NT(nm); p=n.n("NewGeometry").outputs["Position"]; a=n.n("TexNoise",{"Vector":p,"Scale":1.3,"Detail":6.0}).outputs[0]; b=n.n("TexNoise",{"Vector":p,"Scale":42.0,"Detail":4.0}).outputs[0]; k=n.mix(1.0,c,n.ramp(a,[(.3,(.84,.84,.84)),(.7,(1.12,1.11,1.09))]),"MULTIPLY"); k=n.mix(1.0,k,n.ramp(b,[(.3,(.86,.85,.83)),(.72,(1.12,1.12,1.10))]),"MULTIPLY"); n.bsdf(color=k,rough=.92,normal=n.n("Bump",{"Height":b,"Strength":.35,"Distance":.012}).outputs[0]); return n.m
def bamboo(nm="bmb",c=(.62,.40,.17)):
    """かごの竹：1本ずつ、少し色がちがう。"""
    n=NT(nm); r=n.n("ObjectInfo").outputs["Random"]; g=n.n("NewGeometry"); q=n.n("TexNoise",{"Vector":g.outputs["Position"],"Scale":22.0,"Detail":3.0}).outputs[0]; i=g.outputs["Random Per Island"]; k=n.mix(1.0,c,n.ramp(r,[(0,(.78,.72,.62)),(1,(1.16,1.16,1.14))]),"MULTIPLY"); k=n.mix(1.0,k,n.ramp(i,[(0,(.76,.72,.66)),(1,(1.20,1.20,1.18))]),"MULTIPLY"); k=n.mix(1.0,k,n.ramp(q,[(.3,(.86,.85,.83)),(.7,(1.1,1.1,1.08))]),"MULTIPLY"); n.bsdf(color=k,rough=.42,spec=.45); return n.m
# ---- 六つ目編み：三方向の竹を、下・上・下・上とくぐらせる
DIR=[(math.cos(a),math.sin(a)) for a in(PI/2,PI/2+2*PI/3,PI/2+4*PI/3)]
def strips(R,d,w,step,amp,f=lambda x,y:0.0,clip=None,thick=0.0):
    """三方向の帯。f は、ふくらみの高さ。返すのは帯ごとの (点, 面, 向き, 番号)。"""
    L=[]; cr=d/math.cos(PI/6)   # 帯と帯が交わる間かく
    for i,(nx,ny) in enumerate(DIR):
        tx,ty=-ny,nx
        for k in range(-int(R/d)-2,int(R/d)+2):
            o=(k+.5)*d; 
            if abs(o)>=R*.985: continue
            h=math.sqrt(R*R-o*o); m=max(3,int(2*h/step)); s=np.linspace(-h,h,m+1)
            # 交わる所：s = (となりの向きの線)。上下を交互にする
            ph=.75+k/2
            V=[]
            for q in s:
                a=q*math.sin(2*PI/3)/d; z=amp*math.cos(2*PI*(a-ph))
                for e in((-w/2,0),(w/2,0)) if not thick else((-w/2,0),(w/2,0),(w/2,thick),(-w/2,thick)):
                    x,y=nx*(o+e[0])+tx*q,ny*(o+e[0])+ty*q; V.append((x,y,f(x,y)+z+e[1]))
            c=2 if not thick else 4; F=[(c*j+a,c*j+(a+1)%c,c*(j+1)+(a+1)%c,c*(j+1)+a) for j in range(m) for a in(range(c) if thick else (0,))]
            if thick: F+=[(0,3,2,1),(c*m,c*m+1,c*m+2,c*m+3)]
            L.append((V,F,i,k))
    return L
def basket(nm,R=.33,dep=.5,d=.062,w=.0135,step=.03,thick=0.0,m=None):
    """まるい竹かご。底が下へふくらみ、ふちに輪がある。"""
    f=lambda x,y:-dep*R*math.sqrt(max(0,1-(x*x+y*y)/(R*R))**1.0)*1.0; V=[];F=[]
    for v,q,i,k in strips(R,d,w,step,.0030,f,thick=thick): b=len(V); V+=v; F+=[tuple(b+a for a in p) for p in q]
    for rr,z,s in((R,0,.011),(R*1.012,.016,.008),(R*.985,.016,.008)):
        N=48; b=len(V); V+=[(rr*math.cos(2*PI*j/N)+s*math.cos(2*PI*j/N)*math.cos(a),rr*math.sin(2*PI*j/N)+s*math.sin(2*PI*j/N)*math.cos(a),z+s*math.sin(a)) for j in range(N) for a in(0,PI/2,PI,3*PI/2)]; F+=[(b+4*j+a,b+4*j+(a+1)%4,b+4*((j+1)%N)+(a+1)%4,b+4*((j+1)%N)+a) for j in range(N) for a in range(4)]
    o=mesh_obj(nm,V,F,m or bamboo()); return o
def dome(x,y):
    """かごの並ぶ高さ：まん中が高く、かべへ向かって下がる。"""
    u=(x-X0)/(X1-X0)*2-1; v=(y-Y0)/(YK+.4-Y0)*2-1; return 3.92-.62*(.55*abs(u)**2.4+.45*abs(v)**2.2)
def places(seed=7,N=572):
    """572個の置き場所：天井 → 奥の垂れかべ → 左右のかべ。"""
    r=random.Random(seed); a=.545; P=[]
    for j in range(-12,13):
        for i in range(-18,19):
            x=(i+.5*(j%2))*a; y=-1.1+j*a*.866
            if X0+.12<x<X1-.12 and Y0+.25<y<YK-.05: P.append((x+r.uniform(-.10,.10),y+r.uniform(-.10,.10)))
    W=[]
    for sx in(-1,1):
        for z in np.arange(3.35,1.9,-.50):
            for y in np.arange(Y0+1.0,YK-.3,.62): W.append(((X1-.17)*sx,y+r.uniform(-.12,.12),z+r.uniform(-.12,.12),sx))
    nc=min(len(P),N-60); r.shuffle(P); P=P[:nc] if len(P)>nc else P; W=sorted(W,key=lambda q:-q[2]+r.uniform(0,.55))[:N-len(P)]; L=[]
    for x,y in P:
        s=r.choice((.72,.85,.95,1.0,1.1,1.25)); z=dome(x,y)+r.uniform(-.16,.12); t=r.uniform(0,.50); L.append((x,y,z,(t*math.cos(q:=r.random()*6.28),t*math.sin(q),r.random()*6.28),s,r.randrange(5)))
    for x,y,z,sx in W: L.append((x,y,z,(r.uniform(-.25,.25),PI/2*(1 if sx<0 else -1)+PI+r.uniform(-.25,.25),0),r.choice((.7,.85,1.0,1.15)),r.randrange(5)))
    return L
def baskets(fine=False,fly=None):
    """かごを、全部ならべる。fly=(1秒のコマ数, コマ数, なめらか関数) なら、飛んできて並ぶ。"""
    st=.022 if fine else .032; M=[basket(f"bk{i}",R,dep,d,w,st,.0016 if fine else 0) for i,(R,dep,d,w) in enumerate(((.33,.55,.060,.0130),(.31,.80,.055,.0120),(.35,.40,.066,.0140),(.29,.95,.052,.0115),(.34,.62,.074,.0160)))]
    for o in M: o.location=(0,0,-60)
    L=places(); O=[]; r=random.Random(4); cd=Boxes()
    for n_,(x,y,z,e,s,k) in enumerate(L):
        o=link(bpy.data.objects.new("bsk",M[k].data)); o.location=(x,y,z); o.rotation_euler=e; o.scale=(s,)*3; O.append(o)
        if not fly and abs(x)<X1-.4: cd.add((x,y,(z+CH)/2+.03),(.004,.004,max(.05,CH-z)))
    if not fly: cd.obj("cord",P_("crd",(.30,.24,.17),.8))
    if fly:
        kps,n,smooth=fly; T=sorted(range(len(L)),key=lambda i:math.hypot(L[i][0],L[i][1]+1)+r.uniform(0,1.6)); rk={q:j for j,q in enumerate(T)}; K=[]
        for i,(x,y,z,e,s,k) in enumerate(L): K.append((O[i],x,y,z,e,.35+2.35*rk[i]/len(L),r.uniform(-2.6,2.6),r.uniform(-3.5,1.5),r.uniform(-1.2,1.2)))
        for f in range(-1,n+2):
            t=f/kps
            for o,x,y,z,e,t0,a,b,c in K: q=1-smooth((t-t0)/.85); o.location=(x*(1-.55*q)+a*.25*q,y*(1-.35*q)+b*.25*q,z-(z+.7)*q+.9*math.sin(PI*q)*.5); o.rotation_euler=(e[0]+c*3*q,e[1]+a*q,e[2]+b*q); o.keyframe_insert("location",frame=f+1); o.keyframe_insert("rotation_euler",frame=f+1)
    return O
# ---- ドーナツ
KINDS=dict(plain=((.55,.27,.085),None,None),glaze=((.55,.27,.085),(.66,.40,.16),None),matcha=((.50,.25,.085),(.125,.185,.030),(.27,.31,.085)),ichigo=((.55,.28,.095),(.76,.225,.27),(.50,.035,.05)),choco=((.42,.19,.065),(.060,.020,.009),(.52,.33,.16)),kinako=((.55,.30,.11),None,(.66,.44,.20)),white=((.55,.28,.095),(.80,.755,.66),(.17,.075,.030)))
def donut(nm,kind,seed=0,hi=False):
    """ドーナツ1つ（直径 約9.5cm）。白い帯のある生地に、つやのある衣。"""
    r=random.Random(seed); NU,NV=(160,44) if hi else (56,18); R,a=.0300,.0185; ph=[r.random()*6.28 for _ in range(6)]; base,gl,top=KINDS[kind]
    def pt(u,v,e=0.0): w=1+.045*math.sin(2*u+ph[0])+.03*math.sin(3*u+ph[1]); q=(a*w+e); return ((R+q*1.0*math.cos(v))*math.cos(u),(R+q*math.cos(v))*math.sin(u),.0165+.96*q*math.sin(v))
    U=np.linspace(0,2*PI,NU,endpoint=False); G=np.linspace(0,2*PI,NV,endpoint=False); V=[pt(u,v) for v in G for u in U]; F=[(i*NU+j,i*NU+(j+1)%NU,((i+1)%NV)*NU+(j+1)%NU,((i+1)%NV)*NU+j) for i in range(NV) for j in range(NU)]
    n=NT("dgh"+kind); p=n.n("TexCoord").outputs["Object"]; z=n.n("SeparateXYZ",{0:p}).outputs[2]; nz=n.n("TexNoise",{"Vector":p,"Scale":120.0,"Detail":5.0}).outputs[0]; nb=n.n("TexNoise",{"Vector":p,"Scale":32.0,"Detail":2.0}).outputs[0]; h=n.math("ADD",n.math("ABSOLUTE",n.math("SUBTRACT",z,.0165)),n.math("MULTIPLY",n.math("SUBTRACT",nb,.5),.006)); c=n.ramp(n.math("DIVIDE",h,.0185),[(0,(.76,.55,.29)),(.16,(.74,.51,.25)),(.34,base),(1,tuple(v*.78 for v in base))]); c=n.mix(1.0,c,n.ramp(nz,[(.3,(.84,.82,.78)),(.7,(1.10,1.10,1.08))]),"MULTIPLY"); n.bsdf(color=c,rough=.50,spec=.35,normal=n.n("Bump",{"Height":nz,"Strength":.30,"Distance":.002}).outputs[0]); ms=[n.m]; mi=[0]*len(F)
    if gl:
        g=NT("glz"+kind); q=g.n("TexNoise",{"Vector":g.n("TexCoord").outputs["Object"],"Scale":70.0,"Detail":2.0}).outputs[0]; g.bsdf(color=g.mix(1.0,gl,g.ramp(q,[(.3,(.90,.90,.90)),(.7,(1.08,1.08,1.08))]),"MULTIPLY"),rough=.13 if kind!="white" else .30,spec=.7,normal=g.n("Bump",{"Height":q,"Strength":.10,"Distance":.002}).outputs[0]); ms.append(g.m); M=16 if hi else 9; b=len(V)
        for i in range(M+1):
            for u in U:
                lo=-.10+.20*math.sin(5*u+ph[2])+.13*math.sin(9*u+ph[3])+.10*math.sin(14*u+ph[4]); li=PI+.05-.16*math.sin(4*u+ph[5]); s=i/M; v=lo+(li-lo)*s; e=.0016*min(1,12*min(s,1-s))**.5 if 0<s<1 else -.0006; V.append(pt(u,v,e))
        F+=[(b+i*NU+j,b+i*NU+(j+1)%NU,b+(i+1)*NU+(j+1)%NU,b+(i+1)*NU+j) for i in range(M) for j in range(NU)]; mi+=[1]*(M*NU)
    if top:
        ms.append(P_("tp"+kind,top,.75 if kind!="ichigo" else .5,noise=.3,scale=200)); cnt={"kinako":900 if hi else 260,"matcha":150 if hi else 60}.get(kind,70 if hi else 34); nf0=len(F)
        for _ in range(cnt):
            u=r.random()*6.28; v=r.uniform(.35,2.8) if kind!="kinako" else r.uniform(-.2,3.3); s={"kinako":r.uniform(.0005,.0011),"matcha":r.uniform(.0014,.0036)}.get(kind,r.uniform(.0014,.0030)); c=np.array(pt(u,v,.0014 if gl else .0002)); b=len(V); J=[np.array([r.uniform(.6,1.2) for _ in range(3)])*s for _ in range(6)]; A=r.random()*3; D=[(math.cos(A),math.sin(A),0),(-math.sin(A),math.cos(A),0),(-math.cos(A),-math.sin(A),0),(math.sin(A),-math.cos(A),0),(0,0,1),(0,0,-1)]; V+=[tuple(c+np.array(d)*j) for d,j in zip(D,J)]; F+=[(b,b+1,b+4),(b+1,b+2,b+4),(b+2,b+3,b+4),(b+3,b,b+4),(b+1,b,b+5),(b+2,b+1,b+5),(b+3,b+2,b+5),(b,b+3,b+5)]
        mi+=[len(ms)-1]*(len(F)-nf0)
    if kind=="white":   # 細いチョコの線
        ms.append(P_("dzl",(.060,.020,.009),.15,spec=.7)); nf0=len(F); N=260; b=len(V); w=.0011
        for j in range(N): t=j/N; u=2*PI*t*1.0+.0; v=PI/2+.95*math.sin(2*PI*t*17); c=np.array(pt(u,v,.0020)); u2=u+.04; d=np.array([math.cos(u+PI/2),math.sin(u+PI/2),0])*w; V+=[tuple(c-d),tuple(c+d)]
        F+=[(b+2*j,b+2*j+1,b+2*((j+1)%N)+1,b+2*((j+1)%N)) for j in range(N)]; mi+=[len(ms)-1]*(len(F)-nf0)
    o=mesh_obj(nm,V,F,ms[0])
    for m in ms[1:]: o.data.materials.append(m)
    o.data.polygons.foreach_set("material_index",mi); return o
def dstock():
    S={}
    for k in KINDS:
        S[k]=[]
        for i in range(3): o=donut(f"d_{k}{i}",k,i+hash_(k)); o.location=(0,0,-70); S[k].append(o.data)
    return S
def hash_(k): return sum(map(ord,k))
def puts(S,kind,P,r,sc=1.0):
    for x,y,z,rx in P: o=link(bpy.data.objects.new("dn",r.choice(S[kind]))); o.location=(x,y,z); o.rotation_euler=(rx,0,r.random()*6.28); o.scale=(sc*r.uniform(.95,1.06),)*3
def display(x,y,S,n=5,tiers=3,seed=2):
    """木の箱がならぶ、ひな段のショーケース。手前（-y）へかたむく。"""
    r=random.Random(seed); B=Boxes(); T=Boxes(); w=.50; L=n*w+.1; wt=oak(); K=["glaze","ichigo","matcha","choco","white","kinako","plain"]; g=Boxes(); tl=.16
    B.add((x,y+.45,.33),(L,1.55,.66)); 
    for t in range(tiers):
        yc=y-.10+t*.50; zc=.80+t*.235; B.add((x,yc+.02,zc-.10),(L,.50,.05),rot=Matrix.Rotation(tl,3,'X'))
        for i in range(n):
            cx=x+(i-(n-1)/2)*w; R=Matrix.Rotation(tl,3,'X'); f=lambda a,b,c:tuple(Vector((cx,yc,zc))+R@Vector((a,b,c)))
            for a,b,sx,sy in((0,-.215,.46,.016),(0,.215,.46,.016),(-.222,0,.016,.43),(.222,0,.016,.43)): B.add(f(a,b,.005),(sx,sy,.07),rot=R)
            T.add(f(0,0,-.022),(.44,.42,.010),rot=R); k=K[(i+t*3+seed)%len(K)]; puts(S,k,[(*f((u-1.5)*.104,(v-1.5)*.101,-.014),tl) for u in range(4) for v in range(4)],r); g.add(f(.12,-.236,.02),(.10,.004,.055),rot=Matrix.Rotation(-.25,3,'X'))
    B.add((x,y+.45+.78,.9),(L,.03,1.2)); B.obj("dsp",wt); T.obj("dspt",P_("dspt",(.66,.60,.50),.8,noise=.1,scale=60)); g.obj("tag",P_("tag",(.72,.70,.66),.7)); area((x,y+.1,2.6),(math.radians(8),0,0),L,.3,42,(1,.86,.66))
def room(light=True,ceil=True,komo=False):
    """床・かべ・天井・ガラスの面。"""
    fl=P_("flr",(.36,.335,.30),.42,noise=.16,scale=2.2,spec=.4); env.poly("fl",[(X0,Y0),(X1,Y0),(X1,Y1),(X0,Y1)],0,fl); c=clay(); q=lambda nm,a,b,z0,z1:mesh_obj(nm,[(*a,z0),(*b,z0),(*b,z1),(*a,z1)],[(0,1,2,3)],c); q("wl",(X0,Y1),(X0,Y0),0,CH); q("wr",(X1,Y0),(X1,Y1),0,CH); q("wb",(X1,Y1),(X0,Y1),0,CH)
    if ceil: mesh_obj("cl",[(X0,Y0,CH),(X0,Y1,CH),(X1,Y1,CH),(X1,Y0,CH)],[(0,1,2,3)],clay("clc",(.36,.27,.18)))
    M=Boxes(); bk=P_("mll",(.030,.028,.026),.4,.4)
    for x in np.linspace(X0,X1,9): M.add((x,Y0,CH/2),(.05,.10,CH))
    [M.add((0,Y0,z),(X1-X0,.10,.06)) for z in(.03,2.55,CH-.03)]; M.obj("mll",bk); G=Boxes(); G.add((0,Y0,CH/2),(X1-X0,.012,CH)); G.obj("gls",glass_mat("gfr",(.96,.98,.97),.45,.02))
    if light:   # かごの上の小さなあかり。かごの目の影が、床とかべに落ちる
        r=random.Random(3)
        for x in(-6.2,-3.7,-1.2,1.3,3.8,6.3):
            for y in(-4.1,-1.5,1.2):
                if komo and (x,y) not in((3.8,-1.5),(6.3,-4.1),(1.3,-4.1),(-3.7,-1.5)): continue
                L=bpy.data.lights.new("sp","POINT"); L.energy=300 if komo else 82; L.color=(1,.87,.68); L.shadow_soft_size=.006 if komo else .018; o=link(bpy.data.objects.new("sp",L)); o.location=(x+r.uniform(-.2,.2),y,CH-.06)
        komo or [area((x,-1.3,3.0),(0,0,0),2.6,5.0,20,(1,.84,.64)) for x in(-5,0,5)]; [area((x,-1.3,1.6),(PI,0,0),3.0,5.0,4 if komo else 14,(1,.84,.64)) for x in(-5,0,5)]
def stool(x,y,az,z=0): ao_chair(x,y,az,z)
def ao_chair(x,y,az,z):
    B=Boxes(); R=Matrix.Rotation(math.radians(az),3,'Z'); [B.add(tuple(Vector((x,y,z))+R@Vector(c)),s,rot=R) for c,s in[((sx,sy,.21),(.030,.030,.42)) for sx in(-.18,.18) for sy in(-.18,.18)]+[((0,0,.435),(.42,.42,.035)),((0,.19,.62),(.42,.025,.16)),((-.18,.19,.55),(.03,.03,.28)),((.18,.19,.55),(.03,.03,.28))]]; B.obj("st",oak("stw",(.34,.20,.10)))
def cup(p,c=(.58,.56,.52)): lathe("cu",[(.001,0),(.027,0),(.039,.022),(.0415,.062),(.0425,.066),(.0395,.066),(.037,.024),(.001,.008)],P_("cup",c,.35),p,56); lathe("cf",[(.001,.056),(.0385,.056)],P_("cff",(.14,.060,.022),.18,spec=.7),p,40); x,y,z=p; tube("ch",[(x+.040,y,z+.052),(x+.060,y,z+.050),(x+.064,y,z+.035),(x+.054,y,z+.022),(x+.036,y,z+.020)],.0042,P_("cup",c,.35),10)
def dish(p,r=.10,c=(.55,.53,.49)): return lathe("ds",[(.001,.008),(r*.7,.008),(r*.9,.013),(r,.019),(r*1.01,.017),(r*.8,.004),(r*.55,0),(.001,0)],P_("dsh",c,.45,noise=.06,scale=40),p,72)
def furn(S,people=True,near=True):
    """カウンター、いす、レジ、ひな段、ガラスの向こうの工房。"""
    wt=oak(); B=Boxes()
    display(-.2,.55,S,7); B.add((3.75,1.25,.52),(2.0,.75,1.04)); B.add((3.75,1.25,1.06),(2.1,.85,.05))
    B.add((5.6,-2.3,.72),(1.0,5.2,.06)); [B.add((5.6,y,.35),(.70,.08,.70)) for y in(-4.4,-.3)]; B.add((-5.9,-1.7,.72),(.95,6.0,.06)); [B.add((-5.9,y,.35),(.70,.08,.70)) for y in(-4.2,.8)]; B.add((0,Y0+.45,.98),(9.0,.45,.05)); [B.add((x,Y0+.45,.48),(.06,.36,.96)) for x in(-4.4,-1.5,1.5,4.4)]; B.obj("cnt",wt)
    for y in(-4.0,-3.0,-2.0,-1.0): ao_chair(4.72,y,90,0); ao_chair(6.48,y,-90,0)
    for y in(-3.9,-2.8,-1.7,-.6): ao_chair(-6.78,y,90,0); ao_chair(-5.02,y,-90,0)
    r=random.Random(6)
    for x,y in((5.42,-3.0),(5.78,-2.0),(-5.72,-2.8),(-6.1,-1.7)): dish((x,y,.75)); puts(S,r.choice(("matcha","ichigo","choco","glaze")),[(x,y,.759,0)],r); cup((x+.02,y+.22,.75))
    kitchen(S,people)
    if people:
        C=((.36,.33,.29),(.10,.14,.20),(.50,.47,.42),(.30,.16,.12),(.16,.20,.15))
        for i,(x,y,a) in enumerate(((6.42,-3.0,-90),(4.78,-2.0,90),(-5.08,-2.8,-90),(-6.72,-.6,90))): sit((x,y,0),a,C[i],50+i,1.63)
        for i,(x,y,a) in enumerate(((-3.2,-.2,150),(3.5,.35,0),(1.9,-.45,12))): kid((x,y,0),a,1.62+.05*i,C[(i+2)%5],seed=60+i)
        kid((3.9,2.05,0),0,1.66,(.60,.57,.52),seed=66)
def kitchen(S,people=True):
    """ドーナツをつくる工房。ガラスごしに見える。"""
    st=P_("stl",(.56,.56,.55),.28,.9); B=Boxes(); G=Boxes(); wh=P_("ktw",(.58,.57,.54),.6); K=Boxes()
    for x in(-6.3,-3.4,-.5,2.4): B.add((x,YK+.62,.88),(2.6,.80,.05)); B.add((x,YK+.62,.30),(2.5,.70,.03)); [B.add((x+sx,YK+.62+sy,.44),(.04,.04,.88)) for sx in(-1.2,1.2) for sy in(-.33,.33)]
    for x in(-6.5,-4.9,1.5,4.9,6.6):   # 高い棚
        [B.add((x+sx,Y1-.40+sy,.95),(.03,.03,1.9)) for sx in(-.33,.33) for sy in(-.28,.28)]
        for z in np.arange(.30,1.85,.24): B.add((x,Y1-.40,z),(.66,.58,.015)); r=random.Random(int(z*99+x)); puts(S,r.choice(list(KINDS)),[(x+(u-2)*.125,Y1-.40+(v-1.5)*.125,z+.01,0) for u in range(5) for v in range(4)],r)
    B.add((-1.8,Y1-.45,.55),(3.2,.80,1.1)); B.add((-1.8,Y1-.50,2.55),(3.4,1.0,.45),taper=.9); B.obj("ktb",st); K.add((0,Y1-.03,1.2),(X1-X0,.03,2.4)); K.obj("ktl",wh); r=random.Random(12)
    for x in(-6.9,-5.9,-3.9,-2.9,-1.0,.1,1.9,2.9): kd=r.choice(list(KINDS)); G.add((x,YK+.60,.915),(.62,.44,.012)); puts(S,kd,[(x+(u-2)*.118,YK+.60+(v-1.5)*.104,.922,0) for u in range(5) for v in range(4)],r)
    G.obj("ktr",P_("ktr",(.36,.35,.33),.35,.8)); oil=P_("oil",(.52,.27,.045),.06,spec=.9); env.poly("oil",[(-3.1,Y1-.75),(-.5,Y1-.75),(-.5,Y1-.15),(-3.1,Y1-.15)],1.105,oil); puts(S,"plain",[(-2.9+(u)*.16,Y1-.62+v*.15,1.098,0) for u in range(15) for v in range(3) if r.random()<.8],r)
    g=Boxes(); g.add((-1.0,YK,1.5),(13.9,.012,3.0)); g.obj("ktg",glass_mat("gfk",(.97,.99,.98),.45,.02)); F=Boxes(); [F.add((x,YK,1.5),(.035,.05,3.0)) for x in np.linspace(-7.95,5.95,8)]; F.add((0,YK,3.02),(X1-X0,.06,.06)); F.obj("ktf",P_("mll",(.030,.028,.026),.4,.4)); mesh_obj("kth",[(X0,YK,3.0),(X1,YK,3.0),(X1,YK,CH),(X0,YK,CH)],[(0,1,2,3)],clay())
    [area((x,(YK+Y1)/2,2.9),(0,0,0),2.2,1.4,55,(1,.95,.88)) for x in(-5.6,-1.6,2.4,6.2)]
    if people:
        for i,(x,a) in enumerate(((-5.4,0),(-2.4,8),(.6,-10))): kid((x,YK+1.22,0),a,1.64+.04*i,(.72,.71,.69),seed=70+i)
# ---- 外：ガラスの正面と、大きな軒
def front(people=True,trees=True):
    pv=P_("pvk",(.33,.32,.305),.7,noise=.14,scale=1.4); env.poly("gr",[(-200,-200),(200,-200),(200,200),(-200,200)],-.16,P_("grd",(.17,.17,.165),.9,noise=.15,scale=.05)); J=Boxes(); r=random.Random(5)
    for i,x in enumerate(np.arange(-24,24,.9)):
        for y in np.arange(-15,Y0-.06,.6): J.add((x+.45*(int(round(y/.6))%2),y,-.05),(.888,.588,.10),col=(r.random(),0,0,1))
    n=NT("pvj"); v=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; z=n.n("TexNoise",{"Vector":n.n("NewGeometry").outputs["Position"],"Scale":14.0,"Detail":5.0}).outputs[0]; n.bsdf(color=n.mix(1.0,n.ramp(v,[(0,(.255,.25,.24)),(1,(.36,.35,.335))]),n.ramp(z,[(.3,(.86,.86,.86)),(.7,(1.1,1.1,1.1))]),"MULTIPLY"),rough=.55); J.obj("pv",n.m)
    dk=P_("fac",(.050,.047,.043),.5,.2,noise=.1,scale=2); B=Boxes(); B.add((0,Y0-1.35,CH+.42),(18.6,3.3,.34)); B.add((0,Y0+.3,11),(19,.5,13)); [B.add((s*8.65,Y0-.3,CH/2),(1.2,1.6,CH+.6)) for s in(-1,1)]; B.obj("fac",dk); S=Boxes(); [S.add((x,Y0-1.35,CH+.17),(.045,3.2,.16)) for x in np.arange(-9.1,9.15,.15)]; S.obj("lou",oak("lou",(.30,.175,.085)))
    W=Boxes(); [W.add((x,Y0+.02,z),(1.5,.04,1.7)) for x in np.arange(-7.6,8,1.9) for z in(10.4,13.4,16.4) if not NIGHT]; n=NT("win2"); n.bsdf(color=(.05,.065,.08),rough=.08,spec=.8,emit=(1,.74,.44),estr=.012 if NIGHT else 0.0); NIGHT or W.obj("win",n.m)
    for i,(x,a) in enumerate(((-17,15),(17.4,15))): nk.tower(f"nb{i}",x,Y0+6.5,a,12,18,((.34,.32,.29),(.30,.29,.28))[i],2.4,3.2,.8)
    [nk.tower(f"op{i}",x,-28,11,12,h,c,2.4,3.1,.7) for i,(x,h,c) in enumerate(((-24,15,(.34,.32,.29)),(-12,19,(.40,.37,.33)),(0,13,(.30,.28,.26)),(12,17,(.38,.37,.35)),(24,14,(.33,.30,.27))))]
    if trees:
        PL=Boxes(); [PL.add((s*6.9,Y0-1.3,.06),(2.6,1.5,.26)) for s in(-1,1)]; [PL.add((s*2.75,Y0-2.4,.10),(.75,.75,.34)) for s in(-1,1)]; PL.obj("plb",P_("plb",(.13,.125,.12),.7)); lf=env.leaf_mat((.07,.13,.025),(.25,.36,.09)); bk=P_("mbk",(.17,.13,.10),.9); CO=[]
        for i in range(3): co=bpy.data.collections.new(f"mp{i}"); env.tree_mesh(random.Random(30+i),lf,bk,4.0,co,n=2600,ls=.42); CO.append(co)
        for i,(x,y,h) in enumerate(((-7.4,-6.8,3.7),(-2.75,-7.9,3.3),(7.5,-6.7,3.6),(2.75,-7.9,3.1))): e=link(bpy.data.objects.new("mp",None)); e.instance_type="COLLECTION"; e.instance_collection=CO[i%3]; e.scale=(h/4,)*3; e.location=(x,y,.15); e.rotation_euler[2]=i*1.7
        pm=ao.plantmat("fpm"); b=ao.bushclump("fb",2,.30,420,(.05,.10,.03),(.20,.30,.09),pm,.022); scatter("fbs",np.array([(s*6.9+r.uniform(-1.2,1.2),Y0-1.3+r.uniform(-.6,.6),.18) for s in(-1,1) for _ in range(26)]),np.array([r.uniform(.6,1.1) for _ in range(52)]),[b],3)
    if NIGHT: [area((x,Y0-1.4,CH+.05),(0,0,0),.25,1.8,14,(1,.80,.54)) for x in(-6,-2,2,6)]
    if people: env.people([(-5.6,-9.6,0),(6.3,-8.6,0),(5.2,-10.4,0),(-9.5,-11,0)])
# ---- 竹をあむ場面
def weaving(kps,n,smooth):
    """三方向の竹が、すべりこんで六角形になる。"""
    r=random.Random(2); d=.115; A=[bamboo("bw0",(.66,.44,.19)),bamboo("bw1",(.60,.38,.15)),bamboo("bw2",(.70,.48,.22))]; K=[]
    for V,F,i,k in strips(1.75,d,.030,.019,.0052,thick=.0026):
        o=mesh_obj("ws",V,F,A[i]); nx,ny=DIR[i]; s=1 if (k+i)%2 else -1; K.append((o,-ny*s,nx*s,.15+i*.72+abs(k+.5)*.030+r.uniform(0,.10)))
    for f in range(-1,n+2):
        t=f/kps
        for o,x,y,t0 in K: q=1-smooth((t-t0)/.80); o.location=(x*3.9*q,y*3.9*q,.02*q); o.keyframe_insert("location",frame=f+1)
    env.poly("wt",[(-5,-5),(5,-5),(5,5),(-5,5)],-.030,P_("wtb",(.060,.040,.028),.55,noise=.25,scale=3)); area((-1.3,1.6,1.7),(math.radians(-38),math.radians(-32),0),1.0,1.0,58,(1,.90,.74)); area((1.8,-1.2,1.5),(math.radians(35),math.radians(45),0),1.4,1.4,16,(.85,.92,1))
def grove():
    """嵐山のような、竹林の小道。"""
    r=random.Random(4); n=NT("clm"); p=n.n("TexCoord").outputs["Object"]; z=n.n("SeparateXYZ",{0:p}).outputs[2]; fr=n.math("FRACT",n.math("DIVIDE",z,.36)); rn=n.n("ObjectInfo").outputs["Random"]; c=n.ramp(rn,[(0,(.17,.27,.055)),(.6,(.28,.37,.085)),(1,(.44,.43,.14))]); c=n.mix(n.math("LESS_THAN",fr,.045),c,(.42,.44,.30)); nz=n.n("TexNoise",{"Vector":n.n("NewGeometry").outputs["Position"],"Scale":5.0,"Detail":4.0}).outputs[0]; n.bsdf(color=n.mix(1.0,c,n.ramp(nz,[(.3,(.80,.82,.78)),(.7,(1.1,1.1,1.08))]),"MULTIPLY"),rough=.35,spec=.45); C=[]
    lf=env.leaf_mat((.10,.20,.025),(.34,.46,.10))
    for i in range(5):
        q=random.Random(40+i); H=q.uniform(13,16); co=bpy.data.collections.new(f"cm{i}"); bx,by=q.uniform(-1.5,1.5),q.uniform(-1.5,1.5); N=40; Z=np.linspace(0,H,N); ax=lambda s:np.array([bx*max(0,s-.45)**2*3,by*max(0,s-.45)**2*3]); V=[];F=[]
        for j,zz in enumerate(Z):
            s=zz/H; R=.058*(1-.80*s**1.6); c0=ax(s); V+=[(c0[0]+R*math.cos(a),c0[1]+R*math.sin(a),zz) for a in np.linspace(0,2*PI,14,endpoint=False)]
        F=[(j*14+a,j*14+(a+1)%14,(j+1)*14+(a+1)%14,(j+1)*14+a) for j in range(N-1) for a in range(14)]; o=mesh_obj(f"cu{i}",V,F,n.m); bpy.context.scene.collection.objects.unlink(o) if o.name in bpy.context.scene.collection.objects else None; co.objects.link(o) if o.name not in co.objects else None; V=[];F=[]
        for _ in range(2600):
            s=1-(q.random()**1.5)*.62; c0=ax(s); a=q.random()*6.28; d=q.random()**.7*1.5*(1.05-s*.5); x,y,z_=c0[0]+d*math.cos(a),c0[1]+d*math.sin(a),s*H-.35*d+q.uniform(-.3,.3); a+=q.uniform(-.9,.9); L=q.uniform(.13,.22); t=np.array([math.cos(a),math.sin(a),-.55])*L; w=np.array([-math.sin(a),math.cos(a),q.uniform(-.4,.4)])*L*.10; b=len(V); c1=np.array([x,y,z_]); V+=[c1,c1+t*.4-w,c1+t,c1+t*.4+w]; F.append((b,b+1,b+2,b+3))
        o=mesh_obj(f"cl{i}",V,F,lf,smooth=False); bpy.context.scene.collection.objects.unlink(o) if o.name in bpy.context.scene.collection.objects else None; co.objects.link(o) if o.name not in co.objects else None; C.append(co)
    px=lambda y:1.9*math.sin(y*.085); k=0
    while k<1000:
        x,y=r.uniform(-13,13),r.uniform(-4,58); 
        if abs(x-px(y))<1.75: continue
        e=link(bpy.data.objects.new("cm",None)); e.instance_type="COLLECTION"; e.instance_collection=r.choice(C); s=r.uniform(.8,1.15); e.scale=(s,s,s); e.location=(x,y,0); e.rotation_euler=(r.gauss(0,.025),-.085*math.copysign(1,x-px(y))*max(0,1-abs(x)/8)+r.gauss(0,.025),r.random()*6.28); k+=1
    env.poly("gg",[(-90,-20),(90,-20),(90,120),(-90,120)],-.01,P_("ggr",(.155,.115,.065),.95,noise=.5,scale=5,bump=.3)); Y=np.linspace(-6,70,90); grid("pth",np.array([[(px(y)+s,y,.012) for y in Y] for s in(-1.25,1.25)]),P_("ptk",(.42,.35,.26),.85,noise=.2,scale=2)); B=Boxes()
    for s in(-1.45,1.45):   # 枝を束ねた低い垣
        for y in np.arange(-5,62,.055): B.add((px(y)+s+r.gauss(0,.025),y,r.uniform(.36,.44)),(.014,.014,r.uniform(.76,.92)),rot=Matrix.Rotation(r.gauss(0,.05),3,'X')@Matrix.Rotation(r.gauss(0,.05),3,'Y'))
        for z in(.25,.66): [rod(B,(px(a)+s,a,z),(px(a+1.0)+s,a+1.0,z),.11,.030) for a in np.arange(-5,61,1.0)]
    B.obj("fnc",P_("fnc",(.27,.185,.105),.85,noise=.35,scale=6))
# ---- つやをかける場面
def glazing(kps,n,smooth):
    """糸のように落ちるつやが、ドーナツをひとまわりして包む。"""
    R,a=.0300,.0185; NU,NV=150,40; r=random.Random(3); b=donut("hero","plain",5,True); g=P_("gzf",(.66,.37,.125),.07,spec=.9,noise=.04,scale=40); W=Boxes()
    for x in np.arange(-.30,.31,.0125): W.add((x,0,-.0035),(.0018,.60,.0018))
    for y in np.arange(-.28,.29,.07): W.add((0,y,-.0055),(.62,.0026,.0026))
    W.obj("rack",P_("rck",(.60,.60,.58),.2,.95)); env.poly("trb",[(-.34,-.32),(.34,-.32),(.34,.32),(-.34,.32)],-.020,P_("trb",(.50,.48,.44),.35,.6)); env.poly("tbl",[(-3,-3),(3,-3),(3,3),(-3,3)],-.03,P_("stl",(.40,.40,.39),.35,.8))
    for i,(x,y,k) in enumerate(((-.125,.01,"glaze"),(.125,.02,"glaze"),(-.06,.135,"glaze"),(.065,.14,"plain"),(-.19,.15,"plain"),(.19,.15,"glaze"),(-.06,-.125,"plain"),(.07,-.12,"glaze"),(0,.26,"glaze"),(.13,.27,"plain"),(-.13,.27,"glaze"))): o=donut(f"o{i}",k,20+i,True); o.location=(x,y,0)
    U=np.linspace(0,2*PI,NU,endpoint=False); ph=[r.random()*6.28 for _ in range(4)]; U0=-2.3; T0,T1=.35,2.6; ang=lambda t:U0+2*PI*min(1.02,max(0,(t-T0)/(T1-T0)))
    def coat(t):
        V=[]; D=[]
        for u in U:
            du=(u-U0)%(2*PI); s=(t-T0-(T1-T0)*du/(2*PI)); c=smooth((s+.10)/.60); D.append(c)
        for i in range(NV+1):
            q=i/NV*2-1
            for u,c in zip(U,D): hw=(1.62+.22*math.sin(5*u+ph[0])+.16*math.sin(9*u+ph[1])+.10*math.sin(13*u+ph[2]))*c; v=PI/2+q*hw; e=(-.0012 if c<.03 else .0021*(1-abs(q)**6)*min(1,c*3)-.0004*(abs(q)>.98)); w=1+.045*math.sin(2*u)+.03*math.sin(3*u); p=a*1.045+e; V.append(((R+p*math.cos(v))*math.cos(u),(R+p*math.cos(v))*math.sin(u),.0165+.96*p*math.sin(v)))
        return V
    F=[(i*NU+j,i*NU+(j+1)%NU,(i+1)*NU+(j+1)%NU,(i+1)*NU+j) for i in range(NV) for j in range(NU)]; o=mesh_obj("coat",coat(-1),F,g); o.shape_key_add(name="b"); fs=list(range(-1,n+2))
    for f in fs:
        k=o.shape_key_add(name=f"k{f}"); k.data.foreach_set("co",np.array(coat(f/kps),dtype=np.float32).ravel())
        for h,v in((f-1,0),(f,1),(f+1,0)): k.value=v; k.keyframe_insert("value",frame=h+1)
    if o.data.shape_keys.animation_data:
        ac=o.data.shape_keys.animation_data.action; cv=ac.fcurves if hasattr(ac,"fcurves") else [c for l in ac.layers for s in l.strips for b_ in s.channelbags for c in b_.fcurves]
        for c in cv:
            for kp in c.keyframe_points: kp.interpolation="LINEAR"
    H=.16; st=tube("str",[(0,0,z) for z in np.linspace(0,H,24)],[.0052+.0012*math.exp(-z*60)+.0035*(z/H)**3 for z in np.linspace(0,H,24)],g,20); sp=lathe("spn",[(.001,.0),(.016,.004),(.026,.014),(.030,.028),(.0285,.028),(.024,.016),(.001,.006)],P_("rck",(.60,.60,.58),.2,.95),(0,0,0),40); hd=tube("sph",[(.029,0,.026),(.10,.02,.060),(.22,.05,.10)],.0042,P_("rck",(.60,.60,.58),.2,.95),12)
    for f in fs:
        t=f/kps; u=ang(t); x,y=R*math.cos(u),R*math.sin(u); up=.25*smooth((t-T1)/.45)
        for ob,dz in((st,.0345),(sp,.0345+H-.012),(hd,.0345+H-.012)): ob.location=(x,y,dz+up); ob.keyframe_insert("location",frame=f+1)
    area((-.35,.45,.55),(math.radians(-38),math.radians(-32),0),.40,.40,6.5,(1,.95,.88)); area((.50,-.20,.45),(math.radians(20),math.radians(50),0),.35,.35,1.9,(1,.82,.62))
def four(S=None):
    """抹茶・いちご・チョコ・きなこ。"""
    wd=oak("ttp",(.40,.235,.125)); env.poly("tp",[(-1.5,-1.2),(1.5,-1.2),(1.5,1.2),(-1.5,1.2)],0,wd); B=Boxes(); B.add((0,0,.008),(.34,.34,.016)); o=B.obj("brd",P_("brd",(.20,.11,.055),.45,noise=.25,scale=8)); o.modifiers.new("b","BEVEL").width=.004
    for i,k in enumerate(("matcha","ichigo","choco","kinako")): o=donut("f"+k,k,i+2,True); o.location=((i%2-.5)*.142,(.5-i//2)*.142,.016); o.rotation_euler=(.0,0,i); o.scale=(1.22,)*3
def tray(x=0,y=0,z=0,kinds=("matcha","ichigo")):
    """木のお盆に、ドーナツとコーヒー。"""
    B=Boxes(); B.add((x,y,z+.006),(.40,.28,.012)); [B.add((x+a,y+b,z+.014),(c,d,.018)) for a,b,c,d in((0,.136,.40,.010),(0,-.136,.40,.010),(.196,0,.010,.28),(-.196,0,.010,.28))]; o=B.obj("try",oak("trw",(.27,.15,.075))); o.modifiers.new("b","BEVEL").width=.003; dish((x-.07,y-.01,z+.012),.088)
    for i,k in enumerate(kinds): o=donut("t"+k,k,i+4,True); o.location=(x-.085+.042*i,y-.02+.030*i,z+.021+.012*i); o.rotation_euler=(.0,-.30*i,i*1.3)
    cup((x+.10,y+.045,z+.012))
