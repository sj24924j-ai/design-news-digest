"""11本目 大阪中之島美術館：63m角の黒い箱（609枚のコンクリート板）と、その中を通る吹きぬけの小道「パッサージュ」。写真を見て似せた形で、図面どおりではない。
座標：箱の中心が原点、東が +x、北が +y、地面 z=0、2階 z=F2。単位 m。"""
import math,random,os,sys
import numpy as np
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
sp=_load("shinpuhkan"); eb=sp.eb; P_,E_,area=eb.P_,eb.E_,eb.area
S=31.5; B0,B1=10.6,37.0; F2,F4,F5=5.5,19.4,28.2; CW,RH=2.25,4.4; NIGHT=False
# 窓: 面 → [(s0,s1,z0,z1)]  s は面の左はしからの長さ（外から見て）
WIN=dict(N=[(27.0,38.25,28.2,35.4)],S=[(24.75,36.0,28.2,35.4)],E=[(36.0,47.25,19.4,26.2)],W=[(18.0,22.5,19.4,32.6),(13.5,22.5,19.4,23.8)])
FACE=dict(S=((-S,-S),(1,0)),E=((S,-S),(0,1)),N=((S,S),(-1,0)),W=((-S,S),(0,-1)))
def begin(): sp.begin()
def W_(f,s,k,z): (a,b),(u,v)=FACE[f]; return (a+u*s+v*k,b+v*s-u*k,z)
def ang(f): return math.atan2(FACE[f][1][1],FACE[f][1][0])
def panels():
    """609枚（窓のぶんを抜いて、ほぼ同じ数）の板。(面,中心s,中心z,幅,高さ)"""
    L=[]
    for f in "SENW":
        for c in range(28):
            off=0 if c%2==0 else -RH/2; z=B0
            cuts=sorted({B0,B1,*[B0+off+RH*k for k in range(1,7) if B0<B0+off+RH*k<B1]})
            for a,b in zip(cuts,cuts[1:]):
                P=[(a,b)]
                for s0,s1,z0,z1 in WIN[f]:
                    if s0-.01<=c*CW and (c+1)*CW<=s1+.01: P=[q for p0,p1 in P for q in((p0,min(p1,z0)),(max(p0,z1),p1)) if q[1]-q[0]>.02]
                L+=[(f,(c+.5)*CW,(p0+p1)/2,CW,p1-p0) for p0,p1 in P]
    return L
def black(k="pc"):
    """黒い石と顔料をまぜたコンクリート：つぶつぶと、ざらざら。"""
    if k in eb._M: return eb._M[k]
    n=NT(k); p=n.n("TexCoord").outputs["Object"] if k=="pcm" else n.n("NewGeometry").outputs["Position"]; r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; v=n.n("TexVoronoi",{"Vector":p,"Scale":22.0}); f=n.n("TexNoise",{"Vector":p,"Scale":9.0,"Detail":9.0,"Roughness":.78}).outputs[0]; t=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(.5,.5,.06)}).outputs[0],"Scale":1.0,"Detail":6.0,"Roughness":.7}).outputs[0]; g=n.n("SeparateColor",{"Color":v.outputs["Color"]}).outputs[0]
    c=n.ramp(g,[(0,(.010,.011,.013)),(.7,(.024,.025,.028)),(1,(.042,.043,.046))]); c=n.mix(1.0,c,n.ramp(t,[(.3,(.75,.75,.76)),(.7,(1.35,1.34,1.32))]),"MULTIPLY"); c=n.mix(1.0,c,n.ramp(r,[(0,(.78,.78,.80)),(1,(1.3,1.3,1.3))]),"MULTIPLY"); n.bsdf(color=c,rough=.72,spec=.38,normal=n.n("Bump",{"Height":n.math("ADD",n.math("MULTIPLY",v.outputs["Distance"],-.8),f),"Strength":.7,"Distance":.014}).outputs[0]); eb._M[k]=n.m; return n.m
def dk(): return P_("dk",(.020,.021,.023),.5,.2)
def steel(): return P_("stw",(.55,.56,.57),.35,.6)
def paver(): return P_("pav",(.15,.145,.138),.75,noise=.14,scale=1.4)
def window(f,rect,inn=True):
    """大きな窓：ガラスと、そのうしろのななめの鉄骨。"""
    s0,s1,z0,z1=rect; a=ang(f); B=Boxes(); G=Boxes(); w=s1-s0; h=z1-z0; R=Boxes()
    for s in(s0,s1): R.add(W_(f,s,-.55,(z0+z1)/2),(.12,1.1,h),rot=a)
    for z in(z0,z1): R.add(W_(f,(s0+s1)/2,-.55,z),(w,1.1,.12),rot=a)
    G.add(W_(f,(s0+s1)/2,-.45,(z0+z1)/2),(w,.03,h),rot=a); nx=max(1,round(w/2.25)); nz=max(1,round(h/3.5))
    for i in range(nx+1): B.add(W_(f,s0+w*i/nx,-.55,(z0+z1)/2),(.07,.14,h),rot=a)
    for i in range(nz+1): B.add(W_(f,(s0+s1)/2,-.55,z0+h*i/nz),(w,.14,.09),rot=a)
    for i in range(nx):
        for j in range(nz): x0,x1=s0+w*i/nx,s0+w*(i+1)/nx; y0,y1=z0+h*j/nz,z0+h*(j+1)/nz; (x0,x1)=(x0,x1) if (i+j)%2 else (x1,x0); rod(B,W_(f,x0,-.95,y0),W_(f,x1,-.95,y1),.17,.17)
    B.obj("wf",dk()); R.obj("wr",dk()); G.obj("wg",glass_mat("wgl",(.86,.93,.93),.85,.06) if "wgl" not in bpy.data.materials else bpy.data.materials["wgl"])
    if not inn: return
    C=Boxes(); d=9.0                        # 窓の中：通路の奥ゆき
    C.add(W_(f,(s0+s1)/2,-d,(z0+z1)/2),(w+.2,.1,h),rot=a); [C.add(W_(f,s,-d/2-.6,(z0+z1)/2),(.1,d,h),rot=a) for s in(s0-.05,s1+.05)]; [C.add(W_(f,(s0+s1)/2,-d/2-.6,z),(w,d,.1),rot=a) for z in(z0-.05,z1+.05)]; C.obj("wi",E_("wi",(1,.56,.26),2.2) if NIGHT else P_("wi",(.42,.33,.25),.6)); Q=Boxes(); [Q.add(W_(f,s0+w*q,-4.6,z1-.14),(.25,7,.06),rot=a) for q in(.2,.5,.8)]; Q.obj("wq",E_("wq",(1,.80,.55),14 if NIGHT else 3)); area(W_(f,(s0+s1)/2,-4.5,z1-.3),(0,0,a),w*.8,6,(3200 if NIGHT else 260)*w*h/80,(1,.78,.52))
def box(pan=True):
    B=Boxes(); r=random.Random(4)
    if pan: [B.add(W_(f,s,-.09+r.uniform(-.018,.018),z),(w-.028,.26,h-.028),rot=ang(f)+r.uniform(-.0035,.0035),col=(r.random(),0,0,1)) for f,s,z,w,h in panels()]; B.obj("pc",black())
    C=Boxes()                               # うしろの下地（窓を抜く）
    for f in "SENW":
        ss=sorted({0,63.0,*[q for w in WIN[f] for q in w[:2]]}); zs=sorted({B0,B1,*[q for w in WIN[f] for q in w[2:]]})
        for a,b in zip(ss,ss[1:]):
            for c,d in zip(zs,zs[1:]):
                if any(w[0]<=a+.01 and b<=w[1]+.01 and w[2]<=c+.01 and d<=w[3]+.01 for w in WIN[f]): continue
                C.add(W_(f,(a+b)/2,-.45,(c+d)/2),(b-a,.3,d-c),rot=ang(f))
    C.add((0,0,B0+.12),(62.6,62.6,.24)); C.add((0,0,B1-.25),(62.6,62.6,.3)); C.obj("bk",dk()); R=Boxes(); rr=random.Random(3); R.add((0,0,B1-.05),(61,61,.06)); [R.add((x,y,B1+.9),(rr.uniform(3,9),rr.uniform(3,7),rr.uniform(1.5,2.6))) for x in(-20,-9,3,15,24) for y in(-20,-8,5,18)]; R.obj("rf",P_("rfg",(.16,.16,.155),.85,noise=.15,scale=.4))
    for f in "SENW": [window(f,w) for w in WIN[f]]
def base():
    """下の「地形」：2階までの段々と植えこみ、ガラスの2階。"""
    B=Boxes(); B.add((0,2,F2/2-.1),(86,76,F2-.2)); B.obj("bs",P_("bsr",(.36,.345,.32),.8,noise=.07,scale=.8)); D=Boxes(); D.add((0,2,F2-.05),(86.4,76.4,.12)); D.obj("dk",paver()); G=Boxes(); M=Boxes(); X,Y=25.0,24.0
    for a,(x,y,w,d) in enumerate(((0,-Y,2*X,.05),(0,Y,2*X,.05),(-X,0,.05,2*Y),(X,0,.05,2*Y))): G.add((x,y,(F2+B0)/2),(w,d,B0-F2))
    for s in np.arange(-X,X+.1,2.5): [M.add((s,y,(F2+B0)/2),(.09,.16,B0-F2)) for y in(-Y,Y)]
    for s in np.arange(-Y,Y+.1,2.4): [M.add((x,s,(F2+B0)/2),(.16,.09,B0-F2)) for x in(-X,X)]
    M.obj("m2",dk()); G.obj("g2",glass_mat("g2",(.80,.88,.87),.9,.06)); I=Boxes(); [I.add((x,y,(F2+B0)/2),s) for x,y,s in((-13,0,(.3,30,B0-F2)),(13,0,(.3,30,B0-F2)),(0,15,(14,.3,B0-F2)))]; I.obj("i2",P_("i2",(.40,.32,.25),.6)); C=Boxes(); [C.add((x,y,B0-.35),(1.1,8,.08)) for x in np.arange(-22,23,5.5) for y in(-19,-8,8,19)]; C.obj("c2",E_("c2",(1,.80,.56),7 if NIGHT else 4)); [area((x,y,B0-.5),(0,0,0),12,12,(900 if NIGHT else 420),(1,.80,.58)) for x in(-18,0,18) for y in(-18,18)]
    [area((x,y,B0-.2),(0,0,0),q,w,(380 if NIGHT else 0.1),(1,.80,.58)) for x,y,q,w in((0,-28,50,4),(0,28,50,4),(-28,0,4,50),(28,0,4,50))]
    R=Boxes(); [R.add((x,y,F2+1.05),s) for x,y,s in((0,-35.8,(86,.06,.06)),(0,39.8,(86,.06,.06)),(-42.8,2,(.06,76,.06)),(42.8,2,(.06,76,.06)))]; [R.add((x,y,F2+.55),(.03,.03,1.0)) for x in np.arange(-42.8,43,.16) for y in(-35.8,39.8) if not(y<0 and -31<x<-17)]; [R.add((x,y,F2+.55),(.03,.03,1.0)) for y in np.arange(-35.8,39.9,.16) for x in(-42.8,42.8)]; R.obj("rl",steel())
    # 大階段（南）と、段々の植えこみ（北・南）
    T=Boxes(); n=34; [T.add((-24,-36-.34*(n-k)+.17,F2*(k+.5)/n/1-F2*(k+.5)/n/2),(13,.34,F2*(k+.5)/n)) for k in range(n)]; T.obj("st",P_("stg",(.24,.235,.225),.8,noise=.08,scale=2)); H=Boxes()
    for x in(-30.6,-24,-17.4): rod(H,(x,-47.6,1.0),(x,-36,F2+1.0),.05,.05); [H.add((x,-47.4+q*11.4,.5+q*F2),(.04,.04,1.0)) for q in np.linspace(0,1,12)]
    H.obj("hr",steel()); K=Boxes(); sh=[]; r=random.Random(5)
    for y0,sg,xs in((40.0,1,((-42,42),)),(-36.0,-1,((-16,42),))):
        for k in range(3):
            z=F2*(3-k)/4; y=y0+sg*(1.7+3.4*k)
            for a,b in xs: K.add(((a+b)/2,y,z/2),(b-a,3.4,z)); sh+=[(r.uniform(a+.5,b-.5),y+r.uniform(-1.2,1.2),z-.05) for _ in range(95)]
    K.obj("tr",P_("trc",(.33,.32,.30),.8,noise=.08,scale=1.2)); sp.trees(sh,21,(.5,1.25),420,2.6,((.045,.070,.022),(.16,.17,.055))); sp.trees([p for i,p in enumerate(sh) if i%23==0],22,(3.0,5.0),2200,.9); sp.trees([(x,y,z) for x,y,z in sh[::9]],23,(.7,1.2),420,2.6,((.16,.07,.03),(.28,.15,.05)))
def ground():
    env.poly("gd",[(-4000,-4000),(4000,-4000),(4000,4000),(-4000,4000)],-3.2,env.water_mat(1.2)); g=P_("isl",(.10,.10,.098),.9,noise=.2,scale=.06); rd=eb.M("asphalt")
    for nm,y0,y1 in(("isl",-118,92),("nor",150,4000),("sou",-4000,-176)): env.poly(nm,[(-4000,y0),(4000,y0),(4000,y1),(-4000,y1)],-.12,g,thick=4.0)
    for x0,x1,y0,y1 in((-4000,4000,-66,-52),(-4000,4000,58,70),(-66,-54,-118,92),(54,68,-118,92),(54,68,-4000,-176),(54,68,150,4000)): env.poly("rd",[(x0,y0),(x1,y0),(x1,y1),(x0,y1)],-.06 if x1-x0>100 else -.075,rd)
    env.poly("pv",[(-52,-50),(52,-50),(52,56),(-52,56)],-.03,paver()); L=Boxes(); [L.add((x,-59,-.05),(4,.15,.01)) for x in range(-300,300,9)]; [L.add((61,y,-.05),(.15,4,.01)) for y in range(-116,90,9)]; L.obj("ln",P_("lnw",(.6,.6,.58),.7)); B=Boxes()
    for x in(-60,61):
        for y,l in((-147,62),(121,62)): B.add((x,y,.2),(15,l,1.0)); [B.add((x+s*7.3,y,1.2),(.25,l,1.0)) for s in(-1,1)]; [B.add((x,y+q,-1.8),(13,2.2,3.0)) for q in(-15,15)]
    B.obj("br",P_("brg",(.42,.40,.37),.8)); B=Boxes()   # 高速道路
    B.add((0,-134,11.5),(1600,17,1.6)); [B.add((0,-134+s*8.4,12.8),(1600,.25,1.3)) for s in(-1,1)]; [B.add((x,-134,4),(3.2,5,14)) for x in range(-780,800,46)]; B.obj("hw",P_("hwy",(.44,.44,.43),.8)); sp.trees([(x,-113+random.uniform(-1,1)) for x in range(-300,300,9)]+[(x,88) for x in range(-300,300,9)],25,(7,10),2400,1.0)
    sp.trees([(-46,y) for y in(-44,-30,48)]+[(47,y) for y in(-44,-22,0,22,46)],26,(6,8.5),3800,.8); eb.cars([(20,-56,math.pi/2),(-36,-62,-math.pi/2),(62.5,-20,0),(64,30,0),(-58,10,math.pi)])
def tower(nm,x,y,w,d,h,c,bw,rh,ms=.55,gl=(.05,.075,.095),pod=True):
    n=NT(nm); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(.5,.5,.5,1),"Scale":1.0,"Mortar Size":ms,"Mortar Smooth":0.0,"Brick Width":bw,"Row Height":rh,"Bias":0.0},offset=0.0); g=n.math("LESS_THAN",b.outputs["Fac"],.5); lit=n.math("MULTIPLY",g,n.math("GREATER_THAN",b.outputs["Color"],.66)); n.bsdf(color=n.mix(g,c,gl),rough=n.math("SUBTRACT",.55,n.math("MULTIPLY",g,.42)),emit=(1,.78,.50),estr=n.math("MULTIPLY",lit,.42 if NIGHT else 0.0)); n.m.cycles.emission_sampling="NONE"; B=Boxes(); B.add((x,y,h/2),(w,d,h)); B.obj(nm,n.m); T=Boxes(); T.add((x,y,h+.6),(w*1.01,d*1.01,1.2)); T.add((x,y,h+3),(w*.5,d*.5,4)); T.obj(nm+"t",P_("blt",(.14,.14,.135),.85))
def city():
    tower("tw1",88,-18,26,40,98,(.60,.60,.58),1.6,40.0,.45); tower("tw2",92,40,34,30,64,(.10,.12,.15),3.0,3.6,.16,(.08,.14,.20)); tower("tw3",-92,24,32,26,86,(.42,.36,.29),3.4,3.1,.7); tower("tw4",-88,-32,28,30,48,(.34,.33,.31),2.6,3.4,.7); tower("tw5",-24,-94,44,26,17,(.11,.13,.16),2.2,3.8,.14,(.07,.13,.19)); tower("tw6",32,-94,34,24,24,(.40,.36,.31),2.8,3.4,.8)
    r=random.Random(12); B=[Boxes() for _ in range(3)]; T=Boxes()
    for x in np.arange(-900,920,31.0):
        for y in list(np.arange(-1100,-180,30.0))+[-94,-30,22]+list(np.arange(168,1100,30.0)):
            if abs(x)<118 and -118<y<92: continue
            if abs(x-61)<20 or r.random()<.06: continue
            d=math.hypot(x,y); h=r.choice((22,28,34,40,46,60)) if d<520 else r.choice((12,18,24,30,42)); h=r.uniform(85,150) if r.random()<.07 else h; w,q=r.uniform(20,27),r.uniform(19,26); B[r.randrange(3)].add((x+r.uniform(-1,1),y+r.uniform(-1,1),h/2),(w,q,h),col=(r.random(),0,0,1)); T.add((x,y,h+.3),(w*.99,q*.99,.8)); T.add((x+2,y,h+2),(w*.35,q*.4,3.4))
    for i,(c,bw,rh) in enumerate((((.27,.245,.215),2.6,3.3),((.36,.35,.33),3.4,3.5),((.12,.14,.165),2.2,3.7))):
        n=NT(f"bl{i}"); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(.5,.5,.5,1),"Scale":1.0,"Mortar Size":(.7,.9,.18)[i],"Mortar Smooth":0.0,"Brick Width":bw,"Row Height":rh,"Bias":0.0},offset=0.0); g=n.math("LESS_THAN",b.outputs["Fac"],.5); lit=n.math("MULTIPLY",g,n.math("GREATER_THAN",b.outputs["Color"],.70)); v=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; c=n.mix(1.0,c,n.ramp(v,[(0,(.55,.53,.52)),(1,(1.35,1.3,1.24))]),"MULTIPLY"); n.bsdf(color=n.mix(g,c,(.05,.075,.095)),rough=.5,emit=(1,.76,.46),estr=n.math("MULTIPLY",lit,.42 if NIGHT else 0.0)); n.m.cycles.emission_sampling="NONE"; B[i].obj("bl",n.m)
    T.obj("blt",P_("blt",(.14,.14,.135),.85))
# ---- 中：吹きぬけの小道
AX=9.0; Y4=(5.0,14.0); X5=(-9.0,-3.0)
def louver(): return P_("lvs",(.43,.37,.31),.42,.45)
def lwall(p0,p1,z0,z1,op=(),step=.30,back=True):
    """たての細い金属の板がならぶ壁。op=[(s0,s1,z0,z1)] をあける。左が部屋の側。"""
    p0,p1=np.array(p0,float),np.array(p1,float); L=np.linalg.norm(p1-p0); u=(p1-p0)/L; nr=np.array([-u[1],u[0]]); a=math.atan2(u[1],u[0]); B=Boxes(); C=Boxes(); s=step/2
    while s<L:
        seg=[(z0,z1)]
        for o in op:
            if o[0]<s<o[1]: seg=[q for a0,a1 in seg for q in((a0,min(a1,o[2])),(max(a0,o[3]),a1)) if q[1]-q[0]>.03]
        for a0,a1 in seg: c=p0+u*s+nr*.05; B.add((c[0],c[1],(a0+a1)/2),(step*.50,.14,a1-a0),rot=a)
        s+=step
    ss=sorted({0,L,*[q for o in op for q in o[:2]]}); zs=sorted({z0,z1,*[q for o in op for q in o[2:]]})
    for a0,a1 in zip(ss,ss[1:]):
        for c,d in zip(zs,zs[1:]):
            m=((a0+a1)/2,(c+d)/2)
            if any(o[0]<m[0]<o[1] and o[2]<m[1]<o[3] for o in op): continue
            k=p0+u*m[0]-nr*.10; C.add((k[0],k[1],m[1]),(a1-a0,.2,d-c),rot=a)
    B.obj("lv",louver()); C.obj("lvb",P_("lvb",(.16,.13,.105),.6,.4))
def tile():
    if "tl" in eb._M: return eb._M["tl"]
    n=NT("tl"); p=n.n("NewGeometry").outputs["Position"]; b=n.n("TexBrick",{"Vector":p,"Color1":(.300,.235,.180,1),"Color2":(.250,.195,.150,1),"Mortar":(.13,.105,.085,1),"Scale":1.0,"Mortar Size":.006,"Brick Width":1.2,"Row Height":.6}); t=n.n("TexNoise",{"Vector":p,"Scale":.7,"Detail":7.0}).outputs[0]; n.bsdf(color=n.mix(1.0,b.outputs["Color"],n.ramp(t,[(.3,(.85,.85,.85)),(.7,(1.1,1.1,1.1))]),"MULTIPLY"),rough=.36,spec=.45); eb._M["tl"]=n.m; return n.m
def gl(): 
    if "gi" not in eb._M: eb._M["gi"]=glass_mat("gi",(.86,.95,.93),.8,.04)
    return eb._M["gi"]
def esc(x,y0,z0,y1,z1,w=1.5):
    """長いエスカレーター。"""
    B=Boxes(); T=Boxes(); G=Boxes(); H=Boxes(); E=Boxes(); d=Vector((0,y1-y0,z1-z0)); n=int(abs(z1-z0)/.2); sg=1 if y1>y0 else -1; th=math.atan2(z1-z0,abs(y1-y0))
    for i in range(n): u=(i+.5)/n; T.add((x,y0+(y1-y0)*u,z0+(z1-z0)*u+.02),(w-.34,abs(y1-y0)/n+.01,.20))
    for i in range(0,n): u=(i+.0)/n; E.add((x,y0+(y1-y0)*u,z0+(z1-z0)*u+.125),(w-.36,.03,.02))
    rod(B,(x,y0-.9*sg,z0-.75),(x,y1+.4*sg,z1-.55),w+.5,.85)
    for s in(-1,1):
        rod(B,(x+s*(w/2+.05),y0-.6*sg,z0+.05),(x+s*(w/2+.05),y1,z1+.12),.34,.34); a=Vector((x+s*(w/2+.05),y0,z0+.62)); rod(G,a,a+d,.02,.82); rod(H,a+Vector((0,-1.2*sg,.42)),a+d+Vector((0,1.2*sg,.42)),.085,.06); rod(E,a+Vector((-.16*s,0,-.35)),a+d+Vector((-.16*s,0,-.35)),.02,.03)
    B.obj("eb",dk()); T.obj("et",P_("est",(.20,.20,.205),.4,.6)); G.obj("eg",glass_mat("ge",(.80,.90,.88),.04,.0)); H.obj("eh",P_("ehr",(.012,.012,.013),.35)); E.obj("el",E_("esl",(1,.72,.40),3.0))
def rail(a,b,z):
    G=Boxes(); H=Boxes(); a,b=Vector((*a,z)),Vector((*b,z)); rod(G,a+Vector((0,0,.55)),b+Vector((0,0,.55)),.02,1.0); rod(H,a+Vector((0,0,1.08)),b+Vector((0,0,1.08)),.05,.05); rod(H,a+Vector((0,0,.03)),b+Vector((0,0,.03)),.08,.10); G.obj("rg",gl()); H.obj("rh",steel())
def interior():
    Y=26.0; top=35.2; X=AX
    F=Boxes(); K=Boxes(); F.add((0,0,F2-.25),(56,62,.5)); F.obj("f2",tile()); wd=[(Y-14,Y+2,F2,F2+4.6)]
    lwall((X,-Y),(X,Y),F2,top,[(Y-21,Y-7,F2,F2+4.4),(Y+Y4[0],Y+Y4[1],F4,F4+6.4)]); lwall((-X,Y),(-X,-Y),F2,top,[(Y-4,Y+14,F2,F2+4.4),(Y-Y4[1],Y-Y4[0],F4,F4+6.4)]); lwall((-X,-Y),(X,-Y),F2,top,[(0,18,F2,F2+5.0),(0,6.0,F5,top)]); lwall((X,Y),(-X,Y),F2,top,[(0,18,F2,F2+5.0),(3,15,F5,top)])
    C=Boxes(); C.add((0,0,top+.2),(2*X,2*Y,.4)); C.obj("cl",P_("clb",(.34,.285,.235),.5,.3)); Lb=Boxes(); [Lb.add((x,y,top-.08),(.10,1.0,.05)) for x in np.arange(-8,8.1,.42) for y in np.arange(-25,25,1.0)]; Lb.obj("clv",louver())
    G=Boxes(); S4=Boxes()
    for z,x0,x1,y0,y1 in((F4,-S,S,*Y4),(F5,X5[0],X5[1],-S,-2.5),(F5,-6,6,16,S)): S4.add(((x0+x1)/2,(y0+y1)/2,z-.03),(x1-x0,y1-y0,.06)); K.add(((x0+x1)/2,(y0+y1)/2,z-.42),(x1-x0-.02,y1-y0-.02,.72))
    S4.obj("sl",tile()); K.obj("slk",dk()); [rail(a,b,z) for a,b,z in(((-X,Y4[0]),(2.0,Y4[0]),F4),((5.6,Y4[0]),(X,Y4[0]),F4),((-4.8,Y4[1]),(X,Y4[1]),F4),((X5[1],-26),(X5[1],-2.5),F5),((X5[0],-2.5),(-7.2,-2.5),F5),((-4.6,-2.5),(X5[1],-2.5),F5),((-6,16),(6,16),F5))]
    esc(3.8,-19.1,F2,Y4[0],F4); esc(-5.9,12.8,F4,-2.5,F5)
    # 4階の小道（東西）と5階の小道（南北）の壁・天井・窓
    for s in(-1,1):
        x0,x1=(X,S-1.0) if s>0 else (-S+1.0,-X); lwall((x1,Y4[0]),(x0,Y4[0]),F4,F4+6.4,()) if 0 else lwall((x0,Y4[0]),(x1,Y4[0]),F4,F4+6.4,[(5,11,F4,F4+3.2)] if s>0 else ()); lwall((x1,Y4[1]),(x0,Y4[1]),F4,F4+6.4,()); q=Boxes(); q.add(((x0+x1)/2,9.5,F4+6.5),(x1-x0,9.2,.2)); q.obj("c4",P_("clb",(.34,.285,.235),.5,.3))
    lwall((-9.0,-26),(-9.0,-S+1),F5,top,()); lwall((-3,-S+1),(-3,-26),F5,top,()); q=Boxes(); q.add((-6,-28.5,top+.1),(6.4,6,.2)); q.add((0,28.5,top+.1),(12.4,6,.2)); q.obj("c5",P_("clb",(.34,.285,.235),.5,.3)); lwall((6,26),(6,S-1),F5,top,()); lwall((-6,S-1),(-6,26),F5,top,())
    for f,w in(("E",(36.5,45.5,F4,F4+6.4)),("W",(17.5,26.5,F4,F4+6.4)),("S",(22.5,28.5,F5,top)),("N",(25.5,37.5,F5,top))): window(f,w,False)
    # 2階のまわり：奥の明るい面と、ベンチ
    M=Boxes(); G2=Boxes()
    for y in(-31,31): [M.add((x,y,F2+2.5),(.10,.18,5.0)) for x in np.arange(-27.5,28,2.5)]; G2.add((0,y,F2+2.5),(55,.04,5.0))
    M.obj("m2",dk()); G2.obj("g2",gl()); W=Boxes(); [W.add((s*27.9,0,F2+2.5),(.2,62,5)) for s in(-1,1)]; W.add((0,0,F2+5.25),(.1,.1,.1)); W.obj("w2",P_("w2",(.34,.27,.21),.6)); q=Boxes()
    for x0,x1,y0,y1 in((-28,-X,-31,31),(X,28,-31,31),(-X,X,-31,-Y),(-X,X,Y,31)): q.add(((x0+x1)/2,(y0+y1)/2,F2+5.15),(x1-x0,y1-y0,.3))
    q.obj("c2",P_("clb",(.34,.285,.235),.5,.3)); bn=sp.WB(); [bn.add((-2.0,y,F2+.42),(.62,2.3,.08)) for y in(-13,-9.4,-5.8,-2.2)]; [bn.add((-2.0,y+k,F2+.20),(.5,.07,.40)) for y in(-13,-9.4,-5.8,-2.2) for k in(-.9,.9)]; bn.obj("bn",sp.wood(.85))
    # あかり
    for y in np.arange(-22,23,7.3): area((-X+.5,y,top-.6),(0,math.radians(-28),0),1.0,6,950,(1,.84,.66)); area((X-.5,y,top-.6),(0,math.radians(28),0),1.0,6,950,(1,.84,.66))
    for x in(-18,18): [area((x,y,F2+4.8),(0,0,0),14,10,620,(1,.84,.66)) for y in(-22,-8,8,22)]
    [area((0,y,F2+4.7),(0,0,0),14,4,600,(1,.84,.64)) for y in(-28.6,28.6)]; [area((x,9.5,F4+6.1),(0,0,0),12,5,620,(1,.80,.56)) for x in(-21,21)]; area((-6,-28.6,top-.4),(0,0,0),4,4,110,(1,.82,.6)); area((0,28.6,top-.4),(0,0,0),9,4,170,(1,.82,.6))
    for (x,y,z,r,sx,sy) in((S+.6,9.5,F4+3.2,(math.radians(90),0,math.radians(90)),9,6),(-S-.6,9.5,F4+3.2,(math.radians(90),0,math.radians(-90)),9,6),(0,S+.6,F5+3.4,(math.radians(-90),0,0),12,6.6),(-6,-S-.6,F5+3.4,(math.radians(90),0,0),6,6.6),(0,31.8,F2+2.5,(math.radians(-90),0,0),50,4.6),(0,-31.8,F2+2.5,(math.radians(90),0,0),50,4.6)): area((x,y,z),r,sx,sy,4200*sx*sy/54,(.88,.95,1))
# ---- 板が集まる動き・透かして見る箱・壁の拡大
def fly(kps,n,smooth):
    env.poly("fl",[(-900,-900),(900,-900),(900,900),(-900,900)],0,P_("stg",(.60,.59,.57),.8)); F=Boxes()
    for z in(B0,F4,F5,B1-.3): [F.add((0,y,z),(62,.5,.6)) for y in np.linspace(-30.6,30.6,8)]; [F.add((x,0,z),(.5,62,.6)) for x in np.linspace(-30.6,30.6,8)]
    for p in {(round(float(x),2),round(float(y),2)) for a in np.linspace(-30.6,30.6,8) for x,y in((a,-30.6),(a,30.6),(-30.6,a),(30.6,a))}: F.add((*p,(B0+B1)/2),(.6,.6,B1-B0))
    F.add((0,0,B0/2),(40,40,B0)); F.obj("fr",P_("frm",(.30,.30,.31),.5,.3)); r=random.Random(6); me={}
    for f,s,z,w,h in panels():
        k=(round(w,2),round(h,2))
        if k not in me: B=Boxes(); B.add((0,0,0),(w-.05,.26,h-.05),col=(.5,0,0,1)); o=B.obj("p",black("pcm")); me[k]=o.data
        else: o=link(bpy.data.objects.new("p",me[k]))
        o.rotation_mode="XYZ"; c=Vector(W_(f,s,-.09,z)); nr=Vector(W_(f,s,1,z))-Vector(W_(f,s,0,z)); t0=.05+1.15*(s/63)*.6+1.1*((z-B0)/(B1-B0))*.6+r.uniform(0,.25); d=r.uniform(36,70); a=ang(f); q=(r.uniform(-1.2,1.2),r.uniform(-.5,.5),r.uniform(-1.2,1.2)); i0=max(0,int(t0*kps)); i1=min(n,int((t0+.95)*kps)+1)
        for i in range(i0,i1+1): e=smooth((i/kps-t0)/.9); o.location=c+nr*d*(1-e)+Vector((0,0,1))*18*(1-e)*r.uniform(.999,1.001); o.rotation_euler=(q[0]*(1-e),q[1]*(1-e),a+q[2]*(1-e)); o.keyframe_insert("location",frame=i+1); o.keyframe_insert("rotation_euler",frame=i+1)
def ghost(nm,c,t):
    n=NT(nm); a=n.n("BsdfTransparent",{"Color":(1,1,1,1)}); d=n.n("BsdfPrincipled",{"Base Color":(*c,1),"Roughness":.3}); m=n.n("MixShader",{0:t,1:a.outputs[0],2:d.outputs[0]}); n.t.links.new(m.outputs[0],n.out.inputs[0]); return n.m
def xray():
    """箱を透かして、中の小道だけを見せる。"""
    env.poly("fl",[(-900,-900),(900,-900),(900,900),(-900,900)],0,P_("stg",(.60,.59,.57),.8)); G=Boxes(); E=Boxes(); z0,z1=B0,B1
    for f in "SENW": G.add(W_(f,31.5,0,(z0+z1)/2),(63,.1,z1-z0),rot=ang(f))
    G.obj("gh",ghost("gh",(.10,.13,.17),.13))
    for z in(z0,z1): [rod(E,a,b,.30) for a,b in(((-S,-S,z),(S,-S,z)),((S,-S,z),(S,S,z)),((S,S,z),(-S,S,z)),((-S,S,z),(-S,-S,z)))]
    [E.add((x,y,(z0+z1)/2),(.30,.30,z1-z0)) for x in(-S,S) for y in(-S,S)]; E.obj("ed",dk()); D=Boxes(); D.add((0,0,F2-2.6),(86,76,5.2)); D.obj("bs",P_("bsr2",(.42,.41,.39),.8)); H=Boxes(); H.add((0,0,F4-.2),(62.6,62.6,.25)); H.add((0,0,F5-.2),(62.6,62.6,.25)); H.obj("fls",ghost("fls",(.25,.28,.32),.16))
    wh=P_("pas4",(.80,.30,.05),.5); bl=P_("pas5",(.05,.30,.55),.5); V=P_("pasv",(.74,.72,.68),.5); B=Boxes(); B.add((0,9.5,F4+3.2),(63.6,9,6.4)); B.obj("p4",wh); B=Boxes(); B.add((0,0,F5+3.4),(9,63.6,6.8)); B.obj("p5",bl); B=Boxes(); B.add((0,0,(F2+F4)/2),(18,44,F4-F2)); B.add((0,-1,(F4+6.4+F5)/2),(9,36,F5-F4-6.4)); B.obj("pv",V)
def macro():
    """壁の拡大：黒い石のつぶが見える、ざらざらの面。"""
    n=1100; x=np.linspace(-.62,.62,n); z=np.linspace(-.95,.95,int(n*1.5)); X,Z=np.meshgrid(x,z,indexing="ij"); g=np.random.default_rng(4); H=np.zeros_like(X); A=np.zeros(X.shape+(4,)); A[...,0]=.12; A[...,3]=1
    from scipy.ndimage import gaussian_filter as G
    for s,k in((40,.022),(14,.012),(5,.006),(1.6,.0022)): q=G(g.standard_normal(X.shape).astype(np.float32),s*n/420,truncate=3); H+=k*q/q.std()*.55
    for _ in range(1500):
        a,b,r=g.uniform(-.62,.62),g.uniform(-.95,.95),g.choice((.006,.010,.016,.026),p=(.4,.35,.18,.07)); i0,i1=np.searchsorted(x,(a-r*1.5,a+r*1.5)); j0,j1=np.searchsorted(z,(b-r*1.5,b+r*1.5))
        if i1<=i0 or j1<=j0: continue
        u,v=X[i0:i1,j0:j1]-a,Z[i0:i1,j0:j1]-b; ks=int(g.integers(5,8)); th=(np.arange(ks)+g.uniform(-.32,.32,ks))*2*math.pi/ks+g.uniform(0,6.28); d=np.max([(u*math.cos(q)+v*math.sin(q))/(r*o) for q,o in zip(th,g.uniform(.62,1.12,ks))],0); m=d<1; tilt=(u*g.uniform(-.5,.5)+v*g.uniform(-.5,.5)); h=H[i0:i1,j0:j1]; c=h.mean()+r*.25; w=np.clip((1-d)/.24,0,1); w=w*w*(3-2*w); h[:]=h*(1-w)+(c+tilt)*w; H[i0:i1,j0:j1]=h; q=A[i0:i1,j0:j1,0]; m=d<.93; q[m]=g.uniform(.25,1.0); A[i0:i1,j0:j1,0]=q
    M=NT("mac"); t=M.n("SeparateColor",{"Color":M.n("Attribute",attribute_name="tint").outputs["Color"]}).outputs[0]; p=M.n("NewGeometry").outputs["Position"]; f=M.n("TexNoise",{"Vector":p,"Scale":120.0,"Detail":6.0,"Roughness":.75}).outputs[0]; M.bsdf(color=M.mix(1.0,M.ramp(t,[(0,(.014,.015,.017)),(.13,(.016,.017,.019)),(.3,(.030,.032,.037)),(.7,(.060,.063,.070)),(1,(.11,.115,.125))]),M.ramp(f,[(.3,(.6,.6,.6)),(.7,(1.4,1.4,1.4))]),"MULTIPLY"),rough=M.math("SUBTRACT",.78,M.math("MULTIPLY",t,.36)),spec=.5,normal=M.n("Bump",{"Height":f,"Strength":.5,"Distance":.002}).outputs[0]); grid("mac",np.stack([X,-H,Z],-1),M.m,attr=A,smooth=False)
