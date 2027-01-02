"""15本目 AOAO SAPPORO：ビルの4〜6階にある水族館。写真を見て似せた形で、図面どおりではない。水そうの数・大きさ・まわりの街は、ふんいきを合わせた作り物。
どの場面も、部屋ごとに別の座標でつくる。単位 m、床は z=0。"""
import math,random,os,sys
import numpy as np
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
nk=_load("nakanoshima"); sp=nk.sp; eb=sp.eb; P_,E_,area=eb.P_,eb.E_,eb.area
NIGHT=False; PI=math.pi; KPS=12
def begin(): sp.begin(); nk.NIGHT=sp.NIGHT=NIGHT; _MM.clear()
_MM={}
def memo(f):
    def g(*a):
        k=(f.__name__,a)
        if k not in _MM: _MM[k]=f(*a)
        return _MM[k]
    return g
def sm(x): x=min(1,max(0,x)); return x*x*(3-2*x)
# ---- 生き物の体：輪切りの表から、なめらかな面をつくる
def spline(S,n):
    S=np.array(S,float); x=S[:,0]; q=(1-np.cos(np.linspace(0,PI,n)))/2; q=x[0]+(x[-1]-x[0])*(q*.5+np.linspace(0,1,n)*.5); from scipy.interpolate import PchipInterpolator as Pc; return np.column_stack([q]+[Pc(x,S[:,i])(q) for i in range(1,S.shape[1])])
def body(name,S,col,mat,n=56,k=40,coll=None):
    """S の行 = (軸の位置 s, 前後のずれ, 横の半径, 前後の半径)。軸は z、前は -y。col(s,a,x,y,z)->(r,g,b)"""
    Q=spline(S,n); a=np.linspace(0,2*PI,k,endpoint=False); P=np.stack([np.stack([q[2]*np.sin(a),q[1]-q[3]*np.cos(a),np.full(k,q[0])],-1) for q in Q]); C=np.ones((n,k,4)); 
    for i in range(n):
        for j in range(k): C[i,j,:3]=col(Q[i,0],abs((a[j]+PI)%(2*PI)-PI),*P[i,j])
    o=grid(name,P,mat,wrap=True,attr=C)
    if coll: bpy.context.scene.collection.objects.unlink(o); coll.objects.link(o)
    return o
def wing(name,out,th,col,mat,coll=None):
    """ひれ・つばさ。out=[(長さ方向 t, 前のふち, 後ろのふち)] を xz 面にのばす。厚みは y。"""
    n=len(out); k=9; u=np.linspace(0,1,k); P=[]; C=[]
    for i,(t,f,b) in enumerate(out):
        h=th*(1-.75*i/(n-1))*np.sqrt(np.maximum(0,1-(2*u-1)**2))/2; s=f+(b-f)*u; top=np.stack([np.full(k,t),h,s],-1); bot=np.stack([np.full(k,t),-h,s],-1)[::-1]; P.append(np.concatenate([top,bot[1:-1]])); C.append([(*col(i/(n-1),y),1) for y in P[-1][:,1]])
    P=np.array(P); o=grid(name,P,mat,wrap=True,attr=np.array(C)); m=bpy.data.objects.new; V=[tuple(p) for p in P[-1]]; mesh_obj(name+"e",V,[tuple(range(len(V)))],mat).parent=o; return o
@memo
def tint(nm="crt",rough=.42,spec=.4):
    n=NT(nm); c=n.n("Attribute",attribute_name="tint").outputs["Color"]
    if nm!="crt": n.bsdf(color=c,rough=rough,spec=spec); return n.m
    p=n.n("TexCoord").outputs["Object"]; z=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(1,1,.28)}).outputs[0],"Scale":150.0,"Detail":3.0}).outputs[0]; c=n.mix(1.0,c,n.ramp(z,[(.3,(.72,.72,.74)),(.7,(1.1,1.1,1.1))]),"MULTIPLY"); n.bsdf(color=c,rough=.50,spec=.35,normal=n.n("Bump",{"Height":z,"Strength":.35,"Distance":.004}).outputs[0]); return n.m
def mixc(a,b,k): k=min(1,max(0,k)); return tuple(x*(1-k)+y*k for x,y in zip(a,b))
BK=(.012,.014,.020); WH=(.80,.80,.77)
@memo
def pengparts():
    """イワトビペンギンの部品（高さ 約55cm）。"""
    S=[(0,.030,.012,.012),(.03,.022,.062,.056),(.08,.008,.100,.092),(.15,0,.122,.116),(.23,-.004,.126,.120),(.31,0,.112,.104),(.37,.004,.088,.080),(.41,.004,.071,.068),(.445,-.002,.068,.071),(.48,-.006,.069,.074),(.512,-.004,.060,.064),(.535,.000,.040,.044),(.547,.004,.006,.006)]
    def c(s,a,x,y,z):
        lim=1.12-.30*sm((s-.28)/.10)-.35*sm((.08-s)/.06); w=sm((lim-a)/.10)*sm((.392-.02*math.cos(a*2)-s)/.014)*sm((s-.015)/.02); return mixc(BK,WH,w)
    return dict(S=S,c=c)
def bendneck(o):
    """泳ぐときの形：首をすくめ、頭だけを前へ向ける。"""
    bpy.context.view_layer.update(); M=o.matrix_world.copy(); I=M.inverted(); d=o.data
    for v in d.vertices:
        q=M@v.co; u=sm((q.z-.385)/.075)*math.radians(-68); k=sm((q.z-.30)/.16); y,z=q.y,q.z-.472; c_,s_=math.cos(u),math.sin(u); v.co=I@Vector((q.x,c_*y-s_*z+.012*k,(.472+c_*z+s_*y*1)-.030*k))
    d.update()
PMAT=[None]
def penguin(loc,az=0,pose="stand",scale=1.0,lean=0.0,wing_a=None,crest=True,seed=0,head=0.0):
    """pose: stand / out（つばさを広げる）/ swim。az は向き（度、0 で -y を向く）。入れ物の empty を返す。"""
    r=random.Random(seed); m=PMAT[0] or tint(); p=pengparts(); e=link(bpy.data.objects.new("pg",None)); B=link(bpy.data.objects.new("pgb",None)); B.parent=e
    key=("pgme",); L=_MM.setdefault(key,{})
    def inst(k,make):
        if pose=="swim" and k in("pgbody","pgbeak","pgeye","pgcrest"): k+="S"
        if k not in L:
            o=make(); [bendneck(q) for q in ([o]+list(o.children)) if k.endswith("S")]; L[k]=[(q.data,q.matrix_basis.copy()) for q in ([o]+list(o.children))]; [bpy.data.objects.remove(q) for q in list(o.children)+[o]]
        g=link(bpy.data.objects.new(k,None))
        for d,mx in L[k]: q=link(bpy.data.objects.new(k,d)); q.matrix_basis=mx; q.parent=g
        g.parent=B; return g
    inst("pgbody",lambda: body("pgb",p["S"],p["c"],m))
    def beak():
        t=np.linspace(0,1,9); P=[]; C=[]
        for u in t: rr=.021*(1-u)**.75+.0008; cy=-.066-.062*u; cz=.474+.002-.016*u*u; a=np.linspace(0,2*PI,12,endpoint=False); P.append(np.stack([rr*.75*np.cos(a),np.full(12,cy),cz+rr*np.sin(a)],-1)); C.append([(*mixc((.42,.075,.018),(.55,.14,.045),u),1)]*12)
        return grid("bk",np.array(P),tint("bkm",.3,.5),wrap=True,attr=np.array(C))
    inst("pgbeak",beak)
    def eyes():
        B2=link(bpy.data.objects.new("ey",None))
        o=None
        for s in(-1,1):
            for rr,mm,d in((.0105,P_("eyr",(.50,.02,.012),.2),0),(.0062,P_("eyk",(.004,.004,.004),.1),.006)):
                bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=9,radius=rr,location=(s*(.0555+d),-.046,.489)); q=bpy.context.object; q.data.materials.append(mm); q.data.polygons.foreach_set("use_smooth",[True]*len(q.data.polygons)); q.parent=B2
        bpy.ops.mesh.primitive_uv_sphere_add(segments=4,ring_count=3,radius=.0001,location=(0,0,0)); o=bpy.context.object; o.data.materials.append(m); [setattr(q,"parent",o) for q in list(B2.children)]; bpy.data.objects.remove(B2); return o
    inst("pgeye",eyes)
    if crest:
        def cr():
            V=[];F=[];C=[]; q=random.Random(3)
            for s in(-1,1):
                for i in range(26):   # 黄色いかざり羽：目の上から後ろへ
                    u=i/25; a=np.array([s*(.046+.010*u),-.058+.050*u,.512+.004*u]); L0=.045+.065*u*q.uniform(.7,1.15); d=np.array([s*(.45+.45*u),.55+.25*u,.30-.55*u]); d/=np.linalg.norm(d); w=np.array([0,.0030,.0030]); mid=a+d*L0*.55; tip=a+d*L0+np.array([s*.006,0,-.030*u]); b=len(V); V+=[a-w,a+w,mid+w*.8,tip,mid-w*.8]; F.append((b,b+1,b+2,b+3,b+4)); C+=[(.72,.50,.045,1)]
            for i in range(60):   # 頭の黒い立ち毛
                a0=q.uniform(-1.2,1.2); a=np.array([.036*math.sin(a0),.010+.022*q.random(),.530]); d=np.array([.5*math.sin(a0),.5+.2*q.random(),.75]); d/=np.linalg.norm(d); w=np.array([.0035,0,0]); b=len(V); V+=[a-w,a+w,a+d*q.uniform(.020,.042)]; F.append((b,b+1,b+2)); C+=[(.010,.011,.015,1)]
            n=NT("crm"); n.bsdf(color=n.n("Attribute",attribute_name="rnd").outputs["Color"],rough=.6); return mesh_obj("cr",V,F,n.m,col=C)
        inst("pgcrest",cr)
    def tail(): B3=Boxes(); [B3.add((x,.060,.018),(.006,.085,.004),rot=Matrix.Rotation(-.35,3,'X')@Matrix.Rotation(x*4,3,'Z'),taper=1) for x in np.linspace(-.03,.03,9)]; return B3.obj("tl",P_("tlm",BK,.6))
    inst("pgtail",tail)
    if pose!="swim":
        def feet():
            B3=Boxes()
            for s in(-1,1): [B3.add((s*.050+dx*.9,-.055-.012*(1-abs(dx)*30),.007),(.016,.085,.014),rot=-dx*9,taper=.7) for dx in(-.02,0,.02)]; B3.add((s*.050,-.020,.012),(.045,.060,.022),taper=.7)
            return B3.obj("ft",P_("ftm",(.52,.26,.22),.6))
        inst("pgfeet",feet)
    W=[]
    fl=lambda: wing("fl",[(0,.020,-.016),(.03,.028,-.028),(.07,.030,-.036),(.12,.024,-.040),(.17,.008,-.040),(.205,-.012,-.034),(.215,-.022,-.030)],.018,lambda u,y: BK if y>0 else mixc((.45,.45,.44),BK,u*.8),m)
    wa={"stand":(74,10),"out":(18,8),"swim":(8,30)}[pose] if wing_a is None else wing_a
    for s in(-1,1):
        h=link(bpy.data.objects.new("fh",None)); h.parent=B; h.location=(s*.098,0,.315); g=inst("pgfl",fl); g.parent=h; g.scale=(1,1,1)
        h.rotation_mode="XYZ"; h.scale=(s,1,1)
        h.rotation_euler=(0,s*math.radians(wa[0]),s*math.radians(wa[1])) ; W.append(h)
    if pose=="swim": B.rotation_euler=(math.radians(90),0,0); B.location=(0,.27,0)   # 頭を -y へ
    else: B.rotation_euler=(math.radians(lean),0,0)
    e.location=loc; e.rotation_euler=(0,0,math.radians(az)); e.scale=(scale,)*3; return e,B,W
# ---- 海の映像（自分で光る絵の具）
DEEP=(.004,.045,.22); MIDW=(.010,.20,.52); TOPW=(.10,.62,.85)
def fogcol(n,c,d0,d1,far=MIDW):
    d=n.n("CameraData").outputs["View Distance"]; f=n.math("MINIMUM",n.math("MAXIMUM",n.math("DIVIDE",n.math("SUBTRACT",d,d0),d1),0),.93); return n.mix(f,c,far)
@memo
def seaskin(nm="sea",d0=13.0,d1=27.0,gain=1.0,far=MIDW):
    """水の中の生き物。上からの光と、遠くほど青くなるかすみ。"""
    n=NT(nm); c=n.n("Attribute",attribute_name="tint").outputs["Color"]; g=n.n("NewGeometry"); z=n.n("SeparateXYZ",{0:g.outputs["Normal"]}).outputs[2]; p=g.outputs["Position"]
    v=n.n("TexVoronoi",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(1,1,.3)}).outputs[0],"Scale":1.6},feature="SMOOTH_F1"); cau=n.math("MULTIPLY",n.math("POWER",v.outputs["Distance"],2.5),1.1)
    l=n.math("ADD",n.math("ADD",.66,n.math("MULTIPLY",z,.24)),n.math("MULTIPLY",cau,n.math("MAXIMUM",z,0))); c=n.mix(1.0,c,n.n("CombineColor",{0:n.math("MULTIPLY",l,.55),1:n.math("MULTIPLY",l,.95),2:n.math("MULTIPLY",l,1.18)}).outputs[0],"MULTIPLY"); c=n.mix(1.0,c,(.012,.050,.085),"ADD")
    e=n.n("Emission",{"Color":fogcol(n,c,d0,d1,far),"Strength":gain}); n.t.links.new(e.outputs[0],n.out.inputs[0]); n.m.cycles.emission_sampling="NONE"; return n.m
def orca(loc=(0,0,0),L=7.0,mat=None,rock=0.0,pitch=0.0):
    """シャチ。頭は -x … 体の軸は x。"""
    m=mat or seaskin(); S=[(0,0,.02,.02),(.02,0,.16,.14),(.07,.01,.33,.33),(.14,.01,.50,.52),(.24,0,.66,.68),(.36,-.01,.74,.78),(.48,-.02,.68,.72),(.60,-.03,.52,.57),(.72,-.05,.34,.40),(.83,-.07,.19,.26),(.91,-.08,.10,.17),(.97,-.08,.05,.08)]
    k=L/7.0; S=[(s*7.0*k,b*7*k*.4,rx*k*.97,rz*k) for s,b,rx,rz in S]
    def c(s,a,x,y,z):
        u=s/(7.0*k); v=a/PI   # a=0 が腹（-y）
        lim=.30-.10*sm((u-.16)/.10)+.0*u; lim=lim-.14*sm((u-.45)/.08)+.26*math.exp(-((u-.64)/.065)**2); w=sm((lim-v)/.03)*sm((.80-u)/.04)*sm((u-.01)/.02)
        eye=sm((1-((u-.165)/.062)**2-((v-.565-(u-.165)*.5)/.060)**2)/.25); sad=.55*sm((1-((u-.50)/.075)**2-((v-.90)/.10)**2)/.5)
        return mixc(mixc((.010,.012,.017),(.30,.31,.32),sad),(.95,.95,.92),max(w,eye))
    e=link(bpy.data.objects.new("orca",None)); I=link(bpy.data.objects.new("oi",None)); I.parent=e; b=body("ob",S,c,m,n=90,k=72); b.parent=I
    BL=lambda u,y:(.011,.013,.018)
    d=wing("df",[(0,-.55*k,.52*k),(.35*k,-.30*k,.46*k),(.8*k,-.02*k,.42*k),(1.15*k,.20*k,.42*k),(1.35*k,.36*k,.43*k)],.14*k,BL,m); d.parent=I; d.rotation_euler=(0,0,PI/2); d.location=(0,.70*k,2.95*k)
    for s in(-1,1):
        f=wing("pf",[(0,-.28*k,.26*k),(.3*k,-.36*k,.36*k),(.75*k,-.34*k,.44*k),(1.1*k,-.16*k,.40*k),(1.3*k,.06*k,.26*k)],.13*k,BL,m); f.parent=I; f.location=(s*.46*k,-.40*k,1.45*k); f.rotation_euler=(0,0,math.radians(-38 if s>0 else 180+38)); 
        if s<0: f.scale=(1,-1,1)
    FL=link(bpy.data.objects.new("fk",None)); FL.parent=I; FL.location=(0,-.22*k,6.62*k)
    for s in(-1,1): t=wing("fk",[(0,-.34*k,.30*k),(.35*k,-.18*k,.36*k),(.75*k,.10*k,.40*k),(1.02*k,.36*k,.48*k)],.11*k,BL,m); t.parent=FL; t.scale=(s,1,1)
    I.rotation_euler=(PI/2,0,PI/2); I.location=(-3.3*k,0,0)   # 頭が -x、背が +z
    e.location=loc; return e,I,FL
def sperm(loc,L=14.0,mat=None):
    """マッコウクジラ。頭は -x。"""
    m=mat or seaskin(); k=L/14; S=[(0,.22,.10,.16),(.006,.22,.42,.60),(.025,.20,.72,.95),(.07,.16,.92,1.16),(.16,.10,1.04,1.30),(.28,.02,1.12,1.36),(.40,-.05,1.10,1.28),(.55,-.12,.95,1.08),(.70,-.18,.62,.76),(.82,-.20,.36,.50),(.92,-.20,.17,.28),(.985,-.20,.08,.12)]; S=[(s*14*k,b*k,rx*k,rz*k) for s,b,rx,rz in S]; r=np.random.default_rng(2)
    def c(s,a,x,y,z): u=s/(14*k); q=.5+.25*math.sin(s*1.9+a*2.1)*math.sin(s*.8-a*3.3)+.2*math.sin(s*6.3+2*math.sin(a*3+s))*sm((u-.36)/.1)*sm((a/PI-.35)/.2); eye=sm((1-((u-.262)/.010)**2-((a/PI-.34)/.022)**2)/.4); g=.5+.5*math.sin(u*61+a*3+math.sin(a*5)); c0=mixc(mixc((.085,.095,.108),(.16,.175,.19),q),(.26,.28,.29),.35*g*sm((.35-u)/.1)); c0=mixc(c0,(.055,.06,.07),sm((a/PI-.55)/.3)*.6); return mixc(mixc(c0,(.50,.50,.47),sm((.17-a/PI)/.05)*sm((.25-u)/.03)*.9),(.005,.005,.006),eye)
    e=link(bpy.data.objects.new("sperm",None)); I=link(bpy.data.objects.new("si",None)); I.parent=e; body("sb",S,c,m,n=220,k=90).parent=I; B=lambda u,y:(.10,.11,.12); J=body("sj",[(0,0,.04,.04),(.12*k,0,.12*k,.12*k),(1.2*k,0,.20*k,.17*k),(2.6*k,0,.34*k,.24*k),(3.1*k,0,.20*k,.12*k)],lambda *a_:(.34,.35,.35),m,n=40,k=24); J.parent=I; J.location=(0,-1.30*k,.75*k); J.rotation_euler=(math.radians(5),0,0)
    for s in(-1,1): f=wing("sf",[(0,-.4*k,.4*k),(.6*k,-.35*k,.55*k),(1.2*k,-.1*k,.55*k),(1.5*k,.15*k,.4*k)],.2*k,B,m); f.parent=I; f.location=(s*.85*k,-.75*k,4.6*k); f.rotation_euler=(0,0,math.radians(-35 if s>0 else 215)); f.scale=(1,s,1)
    d=wing("sd",[(0,-.9*k,.7*k),(.25*k,-.3*k,.55*k),(.42*k,.1*k,.4*k)],.3*k,B,m); d.parent=I; d.rotation_euler=(0,0,PI/2); d.location=(0,.72*k,8.9*k)
    for s in(-1,1): t=wing("st",[(0,-.6*k,.55*k),(.8*k,-.3*k,.65*k),(1.6*k,.15*k,.7*k),(2.0*k,.55*k,.75*k)],.2*k,B,m); t.parent=I; t.location=(0,-.20*k,13.4*k); t.scale=(s,1,1)
    I.rotation_euler=(PI/2,0,PI/2); I.location=(-6*k,0,0); e.location=loc; return e
def fishproto(nm,c1,c2,mat,L=1.0,hh=.20,ww=.085):
    S=[(0,0,.006,.006),(.06,0,ww*.45,hh*.45),(.2,0,ww*.9,hh*.9),(.38,0,ww,hh),(.58,0,ww*.72,hh*.72),(.76,0,ww*.32,hh*.30),(.84,0,ww*.16,hh*.22)]; co=bpy.data.collections.new(nm); o=body(nm,S,lambda s,a,x,y,z: mixc(c2,c1,sm((a/PI-.35)/.3)),mat,n=22,k=16,coll=co)
    V=[(0,0,.82),(0,hh*1.0,1.06),(0,hh*.35,.97),(0,-hh*.35,.97),(0,-hh*1.0,1.06),(0,hh*.95,.36),(0,hh*1.45,.52),(0,hh*.62,.66)]; me=mesh_obj(nm+"t",V,[(0,1,2),(0,2,3),(0,3,4),(5,6,7)],mat,coll=co); t=me.data.attributes.new("tint","FLOAT_COLOR","POINT"); t.data.foreach_set("color",np.array([(*mixc(c1,c2,.3),1)]*8,np.float32).ravel()); return co
def school(co,P,s,D=None,seed=1,name="fs"):
    """魚の群れ。P=[(x,y,z)]、D=向き（度、0 で -x へ）。empty の表を返す。"""
    r=random.Random(seed); E=[]
    for i,p in enumerate(P):
        e=link(bpy.data.objects.new(name,None)); e.instance_type="COLLECTION"; e.instance_collection=co; e.rotation_mode="XYZ"; e.rotation_euler=(PI/2,r.uniform(-.1,.1),PI/2+math.radians((D[i] if D is not None else 0)+r.uniform(-9,9))); k=s*r.uniform(.75,1.2); e.scale=(k,k,k); e.location=p; E.append(e)
    return E
# ---- 映像の部屋（幅20mのまるい画面）
R=9.0; SH=4.3; ARC=math.radians(64)
def seafloor_mat(nm="sfl",floor=False,ring=(0,3.2)):
    n=NT(nm); p=n.n("NewGeometry").outputs["Position"]; w=n.n("TexNoise",{"Vector":p,"Scale":.55,"Detail":2.0}).outputs["Color"]; q=n.n("VectorMath",{0:p,1:n.n("VectorMath",{0:w,1:(.9,.9,.9)},operation="MULTIPLY").outputs[0]},operation="ADD").outputs[0]
    L=[]
    for sc,sp_ in(((1.7,.35),(3.1,.55)) if floor else ((.85,.35),(1.9,.55))):
        v=n.n("TexVoronoi",{"Vector":q,"Scale":sc},feature="DISTANCE_TO_EDGE",voronoi_dimensions="4D"); d=v.inputs["W"].driver_add("default_value"); d.driver.expression=f"frame*{sp_}/{KPS}"; L.append(n.math("POWER",n.math("SUBTRACT",1.0,n.math("MINIMUM",n.math("MULTIPLY",v.outputs["Distance"],2.4),1.0)),9.0))
    c=n.math("ADD",n.math("MULTIPLY",L[0],.9),n.math("MULTIPLY",L[1],.45)); t=n.n("TexNoise",{"Vector":p,"Scale":1.3,"Detail":6.0}).outputs[0]
    base=n.ramp(t,[(.3,(.002,.022,.10)),(.7,(.005,.065,.21))]) if floor else n.ramp(t,[(.3,(.06,.17,.25)),(.7,(.16,.34,.42))]); col=n.mix(1.0,base,n.mix(n.math("MULTIPLY",c,.62 if floor else 1.0),(0,0,0),(.07,.46,.70)),"ADD")
    if floor:   # 足もとに広がる波もん
        g=n.n("SeparateXYZ",{0:p})
        for x,y,ph in(ring if isinstance(ring[0],tuple) else ()):
            d=n.math("SQRT",n.math("ADD",n.math("POWER",n.math("SUBTRACT",g.outputs[0],x),2.0),n.math("POWER",n.math("SUBTRACT",g.outputs[1],y),2.0))); s=n.n("Math",{1:1.0},operation="SINE"); a=n.n("Math",{1:0.0},operation="ADD"); dv=a.inputs[1].driver_add("default_value"); dv.driver.expression=f"-frame*6.6/{KPS}+{ph}"; n.t.links.new(n.math("MULTIPLY",d,13.0),a.inputs[0]); n.t.links.new(a.outputs[0],s.inputs[0]); k=n.math("MULTIPLY",n.math("POWER",n.math("MAXIMUM",s.outputs[0],0),4.0),n.math("MAXIMUM",n.math("SUBTRACT",1.0,n.math("DIVIDE",d,1.9)),0)); col=n.mix(n.math("MINIMUM",k,1.0),col,(.45,.95,1.0))
        b=n.bsdf(color=(.02,.03,.04),rough=.35,emit=col,estr=.85)
    else:
        e=n.n("Emission",{"Color":fogcol(n,col,10,20,(.014,.22,.50)),"Strength":1.0}); n.t.links.new(e.outputs[0],n.out.inputs[0])
    n.m.cycles.emission_sampling="NONE"; return n.m
def blue(rings=((0,3.0,0),),rocks=True):
    """まるい暗い部屋。画面の向こうに、海が広がる。中心が (0,0)、画面は +y 側。"""
    K=P_("bkw",(.010,.011,.014),.7); a=np.linspace(-ARC,ARC,65); rim=np.stack([R*np.sin(a),R*np.cos(a)],-1)
    # 画面の上の黒い壁・左右の黒い壁
    hi=7.2; grid("lint",np.stack([np.c_[rim,np.full(65,z)] for z in(SH,SH+.01,hi)]),K,smooth=False); b=np.linspace(ARC,2*PI-ARC,50); grid("side",np.stack([np.c_[R*np.sin(b),R*np.cos(b),np.full(50,z)] for z in(0,hi)]),K)
    env.poly("ceil",[(-12,-12),(12,-12),(12,12),(-12,12)],5.6,P_("cel",(.014,.015,.019),.8)); B=Boxes()
    for y in(-1.5,2.0,5.4): B.add((0,y,5.15),(15,.10,.10)); [B.add((x,y,4.95),(.16,.34,.16),rot=Matrix.Rotation(.5,3,'X')) for x in np.arange(-6,7,2.0)]
    for x in(-5,5): B.add((x,2,5.3),(.5,16,.34))
    B.obj("rig",P_("rig",(.022,.023,.026),.5,.3))
    for x,y in((-3.4,4.9),(3.6,4.9),(0.2,1.5)): C=Boxes(); C.add((x,y,4.86),(.05,.05,.02)); C.obj("led",E_("led",(.3,.6,1),6))
    grid("fl",np.stack([np.stack([[x,y,0.0] for x in np.linspace(-9.5,9.5,30)]) for y in np.linspace(-9.5,9.2,30)]),seafloor_mat("sff",True,rings),smooth=False)
    # 画面の縁（うすい光）
    grid("edge",np.stack([np.c_[rim*.999,np.full(65,z)] for z in(SH-.02,SH+.03)]),E_("edg",(.10,.35,.6),.8))
    # ---- 画面の向こうの海
    n=NT("ocean"); g=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}); z=n.math("DIVIDE",n.math("ADD",g.outputs[2],12.0),40.0); xx=n.math("ABSOLUTE",n.math("DIVIDE",n.math("SUBTRACT",g.outputs[0],2.0),34.0)); c=n.ramp(z,[(0,(.002,.018,.10)),(.30,(.004,.075,.28)),(.42,(.010,.20,.50)),(.56,(.05,.48,.76)),(.75,(.20,.78,.92)),(1,(.4,.9,1))]); c=n.mix(n.math("MINIMUM",n.math("MULTIPLY",xx,.62),.8),c,(.004,.050,.20)); e=n.n("Emission",{"Color":c,"Strength":1.15}); n.t.links.new(e.outputs[0],n.out.inputs[0]); n.m.cycles.emission_sampling="NONE"
    aa=np.linspace(-1.9,1.9,40); grid("oc",np.stack([np.stack([46*np.sin(aa),46*np.cos(aa),np.full(40,z)],-1) for z in np.linspace(-12,34,12)]),n.m)
    rr=random.Random(4); X=np.linspace(-46,46,90); Y=np.linspace(R*.42,48,60); P=np.array([[[x,y,-.45-.035*(y-9)+.25*math.sin(x*.31+y*.2)+.12*math.sin(x*.9-y*.7)] for x in X] for y in Y]); 
    for i in range(60):
        for j in range(90):
            q=math.hypot(P[i,j,0],P[i,j,1]); 
            if q<R+.05: P[i,j,2]=-.9
    grid("bed",P,seafloor_mat("sfb"))
    if rocks:
        m=seaskin("srk",8,22); 
        for i in range(34):
            a0=rr.uniform(-1.15,1.15); q=rr.uniform(11.5,30); s=rr.uniform(.25,1.0)*(1+.04*q); o=rockmesh(s,i,m,(.16,.19,.20)); o.location=(q*math.sin(a0),q*math.cos(a0),-.55-.035*(q-9)+s*.15)
    # 上からさす光の帯
    n=NT("ray"); uv=n.n("SeparateXYZ",{0:n.n("UVMap",uv_map="uv").outputs[0]}); k=n.math("MULTIPLY",n.math("MULTIPLY",n.math("SINE",n.math("MULTIPLY",uv.outputs[0],PI)),n.math("POWER",uv.outputs[1],1.3)),.16); t=n.n("BsdfTransparent"); e=n.n("Emission",{"Color":(.35,.85,1,1),"Strength":k}); q=n.n("AddShader",{0:t.outputs[0],1:e.outputs[0]}); n.t.links.new(q.outputs[0],n.out.inputs[0]); n.m.cycles.emission_sampling="NONE"
    for i in range(7):
        x=-19+i*6.0+rr.uniform(-1,1); y=rr.uniform(17,32); w=rr.uniform(.8,2.3); d=rr.uniform(-.5,-.2)+.02*x; mesh_obj("ray",[(x+d*14,y,-3),(x+d*14+w*2.2,y,-3),(x+w,y,20),(x,y,20)],[(0,1,2,3)],n.m,uv=[(0,0),(1,0),(1,1),(0,1)])
def rockmesh(s,seed,mat,c,flat=.7,n=26,name="rk"):
    r=np.random.default_rng(seed); K=r.normal(size=(9,3))*1.9; ph=r.random(9)*6.3; am=.16/(1+np.arange(9)*.35); th=np.linspace(0,PI,n); a=np.linspace(0,2*PI,n*2,endpoint=False); D=np.stack([np.sin(th)[:,None]*np.cos(a),np.sin(th)[:,None]*np.sin(a),np.cos(th)[:,None]*np.ones(n*2)],-1); q=1+sum(am[i]*np.sin(D@K[i]+ph[i]) for i in range(9)); q=q+.05*np.sin(D@K[0]*5)*np.sin(D@K[1]*5); P=D*q[...,None]*s*np.array([1,.85,flat]); C=np.ones((n,n*2,4)); v=.7+.5*r.random((n,n*2)); C[...,:3]=np.array(c)*v[...,None]; return grid(name,P,mat,wrap=True,attr=C)
def silh(P,seed=3): env.people(P,seed)
def kid(loc,az,h=1.12,c=(.30,.06,.05),arm=False,seed=1):
    """後ろ姿の人（子どもも大人も）。h は身長。az 0 で +y を見ている。"""
    k=h/1.7; e=link(bpy.data.objects.new("kd",None)); r=random.Random(seed); cl=P_(f"kc{seed}",c,.85); pn=P_(f"kp{seed}",(.03,.035,.055),.85); hr=P_("khr",(.014,.011,.010),.6); sk=P_("ksk",(.45,.29,.21),.6); sh=P_("ksh",(.35,.35,.35),.6)
    def lathe(nm,S,m,off=(0,0,0)): o=body(nm,S,lambda *a:(1,1,1),m,n=30,k=22); o.parent=e; o.location=off; return o
    big=h<1.35; H=1.56; lathe("hd",[(0,0,.02,.02),(.02,0,.065,.07),(.08,0,.085,.095),(.15,.0,.088,.102),(.21,0,.070,.085),(.245,0,.02,.02)],sk,(0,0,H-.10)).scale=(1.18 if big else 1,)*3
    lathe("hr",[(0,0,.03,.03),(.03,-.012,.088,.082),(.10,-.012,.102,.108),(.17,-.006,.100,.110),(.235,0,.072,.085),(.262,0,.01,.01)],hr,(0,0,H-.095)).scale=(1.18 if big else 1,)*3
    lathe("bd",[(0,0,.155,.11),(.05,0,.175,.125),(.25,0,.165,.115),(.42,0,.185,.118),(.55,0,.19,.105),(.62,0,.12,.08),(.66,0,.052,.052),(.74,0,.048,.048)],cl,(0,0,.80))
    for s in(-1,1):
        lathe("lg",[(0,0,.050,.055),(.35,0,.062,.068),(.5,0,.072,.078),(.82,0,.095,.105)],pn,(s*.085,0,.06)); lathe("sh",[(0,-.0,.05,.10),(.05,0,.050,.095),(.09,0,.045,.06)],sh,(s*.09,.03,0))
        A=np.array([[s*.150,0,1.385],[s*.215,.0,1.10],[s*.235,.05,.86]]) if not(arm and s>0) else np.array([[s*.150,0,1.385],[s*.235,.16,1.27],[s*.20,.42,1.42]]); tube("am",[A[0],(A[0]+A[1])/2,A[1],(A[1]+A[2])/2,A[2]],[.052,.050,.044,.040,.034],cl,k=12).parent=e; [setattr(o,"parent",e) for o in bpy.context.scene.objects if o.name.startswith("amc") and not o.parent]; bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=8,radius=.042,location=tuple(A[2]+np.array([0,.02,-.03 if not arm else .02]))); q=bpy.context.object; q.data.materials.append(sk); q.parent=e
    e.location=loc; e.rotation_euler[2]=math.radians(az); e.scale=(k,k,k); return e

# ---- クラゲの部屋
@memo
def jellymat(nm="jm",c=(.35,.72,1.0),a0=.30,g=1.0):
    n=NT(nm); lw=n.n("LayerWeight",{"Blend":.38}).outputs["Facing"]; k=n.math("ADD",a0,n.math("MULTIPLY",n.math("POWER",lw,1.6),.70)); t=n.n("BsdfTransparent"); e=n.n("Emission",{"Color":(*c,1),"Strength":n.math("MULTIPLY",n.math("ADD",.25,n.math("MULTIPLY",n.math("POWER",lw,1.5),1.25)),g)}); m=n.n("MixShader",{0:k,1:t.outputs[0],2:e.outputs[0]}); n.t.links.new(m.outputs[0],n.out.inputs[0]); n.m.cycles.emission_sampling="NONE"; return n.m
def jellyproto(nm,seed,flat=.62,c=(.35,.72,1.0),arms=.9):
    """ミズクラゲ。かさの半径1。頭は +z。"""
    r=random.Random(seed); co=bpy.data.collections.new(nm); M=jellymat("jm"+nm,c); W2=jellymat("jw"+nm,tuple(min(1,q*1.25+.12) for q in c),.55,1.2); th=np.linspace(0,1,18); a=np.linspace(0,2*PI,48,endpoint=False); P=[]
    for u in th: q=u*PI*.60; w=1+.045*sm((u-.75)/.25)*np.cos(a*16); rr=np.sin(q)/np.sin(PI*.5)*w; P.append(np.stack([rr*np.cos(a),rr*np.sin(a),np.full(48,flat*(np.cos(q)))+.03*sm((u-.8)/.2)*np.cos(a*16)],-1))
    O=[grid("jb",np.array(P),M,wrap=True)]
    for i in range(4):   # まるい もよう
        b=i*PI/2+.4; t=np.linspace(-2.5,2.5,16); O.append(tube("jg",[(.36*math.cos(b)+.19*math.cos(b+q),.36*math.sin(b)+.19*math.sin(b+q),flat*.60) for q in t],.045,W2,k=7,cap=False))
    V=[];F=[]
    for i in range(4):   # 中央の うで
        b=i*PI/2+r.random(); n=14; w0=.10
        for j in range(n): u=j/(n-1); s=.16+.10*u+.07*math.sin(u*7+i); q=w0*(1-.7*u)*(1+.5*math.sin(u*19+i)); ca,sa=math.cos(b+.25*math.sin(u*4)),math.sin(b+.25*math.sin(u*4)); z=.12-arms*u; V+=[(s*ca-q*sa,s*sa+q*ca,z),(s*ca+q*sa,s*sa-q*ca,z+.02)]
        k=len(V)-2*n; F+=[(k+2*j,k+2*j+1,k+2*j+3,k+2*j+2) for j in range(n-1)]
    for i in range(64):   # ふちの糸
        b=i/64*2*PI; l=r.uniform(.18,.42); x,y=.94*math.cos(b),.94*math.sin(b); w=.007; k=len(V); d=r.uniform(-.06,.06); V+=[(x-w*math.sin(b),y+w*math.cos(b),-.18),(x+w*math.sin(b),y-w*math.cos(b),-.18),(x*(1+d),y*(1+d),-.18-l)]; F.append((k,k+1,k+2))
    O.append(mesh_obj("ja",V,F,W2,smooth=True))
    for o in O: bpy.context.scene.collection.objects.unlink(o); co.objects.link(o)
    return co
JA=[]
def jellies(P,S,protos,seed=5,tilt=.9):
    r=random.Random(seed)
    for p,s in zip(P,S):
        e=link(bpy.data.objects.new("jl",None)); e.instance_type="COLLECTION"; e.instance_collection=r.choice(protos); e.location=p; e.scale=(s,)*3; e.rotation_euler=(r.gauss(0,tilt),r.gauss(0,tilt*.8),r.random()*6.28); JA.append((e,Vector(p),s,r.random()*6.28,r.uniform(.8,1.3)))
def jellymove(t):
    """ふわふわ：かさをすぼめると、頭のほうへ少し進む。"""
    for e,p,s,ph,sp_ in JA:
        q=t*2.6*sp_+ph; k=.5+.5*math.sin(q); e.scale=(s*(1-.13*k),s*(1-.13*k),s*(1+.16*k)); up=e.rotation_euler.to_matrix()@Vector((0,0,1)); e.location=p+up*(s*.16*math.sin(q-1.1)+s*.18*(t-2))+Vector((.03*math.sin(t*.7+ph),0,.02*math.cos(t*.9+ph)))
def jelly():
    JA.clear(); K=P_("jk",(.012,.013,.017),.6); gl=glass_mat("jgl",(.94,.97,1),.55,.02); r=random.Random(8)
    PR=[jellyproto("j0",1),jellyproto("j1",2,.5,(.30,.66,1.0),1.1),jellyproto("j2",3,.72,(.45,.78,1.0),.8)]
    # 角のまるい、横長の大きな窓
    Z,HX,HZ,Y=1.72,3.3,1.12,4.0; a=np.linspace(0,2*PI,96,endpoint=False); ca,sa=np.cos(a),np.sin(a); cap=np.stack([np.sign(ca)*(HX-HZ)*(np.abs(ca)>1e-9)+HZ*ca,HZ*sa],-1)
    out=[]; 
    for x,z in cap:
        k=min((9-0)/max(abs(x),1e-6),((4.4-Z) if z>0 else Z+.05)/max(abs(z),1e-6)); out.append((x*k,z*k))
    out=np.array(out); mk=lambda Q,y:[(x,y,Z+z) for x,z in Q]; grid("jw",np.array([mk(cap,Y),mk(out,Y)]),K,wrap=True,smooth=False); grid("jr",np.array([mk(cap,Y),mk(cap,Y+.35)]),P_("jrm",(.03,.05,.08),.35),wrap=True); grid("jr2",np.array([mk(cap*1.0,Y-.015),mk(cap*1.02,Y-.015)]),E_("jre",(.08,.30,.75),.9),wrap=True,smooth=False)
    n=NT("jbk"); g=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}); c=n.ramp(n.math("DIVIDE",g.outputs[2],3.4),[(0,(.002,.012,.07)),(.5,(.004,.045,.20)),(1,(.015,.15,.46))]); e=n.n("Emission",{"Color":c,"Strength":1.1}); n.t.links.new(e.outputs[0],n.out.inputs[0]); mesh_obj("jb",[(-5,Y+1.5,0),(5,Y+1.5,0),(5,Y+1.5,4),(-5,Y+1.5,4)],[(0,1,2,3)],n.m)
    P=[];S=[]
    while len(P)<135:
        x,z=r.uniform(-3.3,3.3),r.uniform(-1.15,1.15); y=Y+r.uniform(.25,1.3)
        if max(abs(x)-(HX-HZ),0)**2+z*z>(HZ+.05)**2: continue
        P.append((x,y,Z+z)); S.append(r.choice((.07,.10,.13,.17,.21))*r.uniform(.85,1.1))
    jellies(P,S,PR,3)
    # 光る円柱の水そう
    for i,(x,y,rr) in enumerate(((-1.75,1.75,.40),(1.95,.95,.44),(-2.6,-.9,.40),(3.1,2.5,.36))):
        b=np.linspace(0,2*PI,48,endpoint=False); cy=lambda q,z0,z1:np.stack([np.stack([x+q*np.cos(b),y+q*np.sin(b),np.full(48,z)],-1) for z in(z0,z1)]); grid("jc",cy(rr,.55,2.75),gl,wrap=True); grid("jc0",cy(rr+.03,0,.55),K,wrap=True,smooth=True); grid("jc1",cy(rr+.03,2.75,4.4),K,wrap=True); L=Boxes(); 
        for z,w in((.56,2.2),(2.74,1.3)): mesh_obj("jd",[(x+rr*.98*math.cos(q),y+rr*.98*math.sin(q),z) for q in b],[tuple(range(48))],E_(f"jd{w}",(.10,.42,1.0),w))
        q=bpy.data.lights.new("jl","POINT"); q.energy=14; q.color=(.2,.5,1); q.shadow_soft_size=.3; o=link(bpy.data.objects.new("jl",q)); o.location=(x,y,2.5)
        n=NT("jin"); t=n.n("BsdfTransparent",{"Color":(.55,.78,1,1)}); e=n.n("Emission",{"Color":(.006,.05,.20,1),"Strength":1.0}); q=n.n("AddShader",{0:t.outputs[0],1:e.outputs[0]}); n.t.links.new(q.outputs[0],n.out.inputs[0]); n.m.cycles.emission_sampling="NONE"; mesh_obj("jin",[(x-rr*.9,y+.1,.56),(x+rr*.9,y+.1,.56),(x+rr*.9,y+.1,2.74),(x-rr*.9,y+.1,2.74)],[(0,1,2,3)],n.m)
        m=9; jellies([(x+r.uniform(-.2,.2),y+r.uniform(-.2,.05),.9+1.65*(j+.5)/m) for j in range(m)],[r.uniform(.07,.13) for _ in range(m)],PR,20+i,.5)
    env.poly("jf",[(-9,-9),(9,-9),(9,Y),(-9,Y)],0,P_("jfl",(.020,.022,.028),.16,spec=.6)); env.poly("jce",[(-9,-9),(9,-9),(9,Y+2),(-9,Y+2)],4.4,K); [env.poly("x",[(0,0)]*3,0,K) for _ in range(0)]
    for x in(-9,9): mesh_obj("js",[(x,-9,0),(x,Y,0),(x,Y,4.4),(x,-9,4.4)],[(0,1,2,3)],K)
    area((0,3.2,3.9),(0,0,0),6,.5,60,(.2,.5,1)); area((0,-3,4.2),(0,0,0),6,4,10,(.3,.5,1))
# ---- 水草の森
def grassclump(nm,seed,h,n,c1,c2,mat,w=.006,sp_=.07,bend=.45):
    r=random.Random(seed); co=bpy.data.collections.new(nm); V=[];F=[];C=[]
    for _ in range(n):
        x,y=r.gauss(0,sp_),r.gauss(0,sp_*.8); a=r.gauss(0,.9); b=bend*r.uniform(.3,1.3); H=h*r.uniform(.55,1.1); k=7; j0=len(V); q=r.random(); pa=r.random()*3.1; dx,dy=w*math.cos(pa),w*math.sin(pa)
        for j in range(k): u=j/(k-1); p=(x+math.cos(a)*b*H*u*u,y+math.sin(a)*b*H*u*u*.6,H*(u-.18*b*u*u)); ww=(1-u)**.6; V+=[(p[0]-dx*ww,p[1]-dy*ww,p[2]),(p[0]+dx*ww,p[1]+dy*ww,p[2])]; C+=[(*mixc(c1,c2,u*.7+q*.3),1)]*2
        F+=[(j0+2*j,j0+2*j+1,j0+2*j+3,j0+2*j+2) for j in range(k-1)]
    me=mesh_obj(nm,V,F,mat,co); t=me.data.attributes.new("tint","FLOAT_COLOR","POINT"); t.data.foreach_set("color",np.array(C,np.float32).ravel()); return co
def bushclump(nm,seed,h,n,c1,c2,mat,ls=.022,wid=.6):
    r=random.Random(seed); co=bpy.data.collections.new(nm); V=[];F=[];C=[]
    for _ in range(n):
        u=r.random()**.8; a=r.random()*6.28; q=wid*h*(.25+.75*math.sin(u*2.6+.3))*math.sqrt(r.random()); p=Vector((q*math.cos(a),q*math.sin(a),h*u)); d=Vector((math.cos(a)+r.gauss(0,.4),math.sin(a)+r.gauss(0,.4),r.uniform(.1,1.0))).normalized(); e=d.cross(Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1)))).normalized(); s=ls*r.uniform(.7,1.3); b=len(V); V+=[p,p+d*s+e*s*.42,p+d*s*2.1,p+d*s-e*s*.42]; F.append((b,b+1,b+2,b+3)); k=(*mixc(c1,c2,u*.75+r.random()*.35),1); C+=[k]*4
    me=mesh_obj(nm,V,F,mat,co); t=me.data.attributes.new("tint","FLOAT_COLOR","POINT"); t.data.foreach_set("color",np.array(C,np.float32).ravel()); return co
@memo
def plantmat(nm="plm"):
    n=NT(nm); c=n.n("Attribute",attribute_name="tint").outputs["Color"]; d=n.n("BsdfDiffuse",{"Color":c}); t=n.n("BsdfTranslucent",{"Color":c}); m=n.n("MixShader",{0:.5,1:d.outputs[0],2:t.outputs[0]}); n.t.links.new(m.outputs[0],n.out.inputs[0]); return n.m
FS=[]
def nature(L=3.6,z0=.62,z1=2.30,D=1.25):
    """長い水そうの中の、水草の森。手前のガラスは y=0。"""
    FS.clear(); r=random.Random(5); pm=plantmat(); K=P_("nk",(.030,.032,.034),.55); G=lambda x:z0+.16+.09*math.sin(x*1.3+.6)+.05*math.sin(x*3.1)
    n=NT("nbk"); g=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}); c=n.ramp(n.math("DIVIDE",n.math("SUBTRACT",g.outputs[2],z0),z1-z0),[(0,(.05,.22,.13)),(.35,(.16,.52,.42)),(.75,(.42,.86,.80)),(1,(.72,1.0,.95))]); e=n.n("Emission",{"Color":c,"Strength":1.15}); n.t.links.new(e.outputs[0],n.out.inputs[0]); mesh_obj("nb",[(-L,D,z0),(L,D,z0),(L,D,z1),(-L,D,z1)],[(0,1,2,3)],n.m)
    B=Boxes(); B.add((0,D/2,z0/2),(2*L+.1,D+.1,z0)); B.add((0,D/2,(z1+4)/2+.03),(2*L+.1,D+.1,4-z1)); [B.add((s*(L+1.5),D/2,2),(3,D+.1,4)) for s in(-1,1)]; B.add((0,D+.3,2),(2*L,.3,4)); B.obj("ncab",K)
    X=np.linspace(-L,L,120); Y=np.linspace(0,D,20); P=np.array([[[x,y,G(x)+.16*(y/D)**1.5-.10*math.exp(-((x-.25*math.sin(y*3))/.28)**2)+.006*r.random()] for x in X] for y in Y]); C=np.ones((20,120,4)); 
    for i in range(20):
        for j in range(120): C[i,j,:3]=mixc((.50,.44,.32),(.055,.14,.018),sm((abs(X[j]-.25*math.sin(Y[i]*3))-.20)/.16))
    grid("nsand",P,tint("nsd",.9,.1),attr=C); grid("nsk",np.stack([P[0]+[0,-.002,0],np.stack([X,0*X-.002,0*X+z0],-1)]),P_("nsk",(.30,.25,.17),.95,noise=.3,scale=40)); H=lambda x,y:G(x)+.16*(y/D)**1.5
    m=tint("nrk",.85,.15)
    for i,(x,y,s) in enumerate(((-1.25,.62,.34),(-.78,.40,.20),(-1.75,.35,.22),(1.05,.68,.40),(1.62,.42,.24),(.66,.34,.15),(2.5,.6,.33),(-2.7,.6,.30),(3.1,.35,.2),(-3.2,.4,.22))): o=rockmesh(s,40+i,m,(.045,.050,.050),.85); o.location=(x,y,H(x,y)+s*.22); o.rotation_euler=(r.uniform(-.3,.3),r.uniform(-.4,.4),r.random()*6)
    w=P_("nwd",(.075,.045,.028),.8,noise=.4,scale=9)
    BR=[]
    def branch(p,d,l,rr,k):
        Q=[np.array(p,float)]; d=np.array(d,float)
        for j in range(7): d=d+np.array([r.gauss(0,.16),r.gauss(0,.10),r.gauss(0,.10)]); d/=np.linalg.norm(d); Q.append(Q[-1]+d*l/7)
        tube("nbr",Q,np.linspace(rr,rr*.35,8),w,k=9); BR.extend([(q,rr) for q in Q[1:]])
        if k: [branch(Q[j],d+np.array([r.gauss(0,.8),r.gauss(0,.4),r.gauss(.2,.5)]),l*.55,rr*.5,k-1) for j in(3,5,6)]
    for p,d in(((-1.3,.6,H(-1.3,.6)+.1),(.75,-.15,.62)),((1.15,.65,H(1.15,.65)+.1),(-.72,-.1,.68)),((1.2,.7,H(1.2,.7)+.1),(.55,-.2,.75)),((-1.4,.6,H(-1.4,.6)),(-.6,-.1,.7)),((2.6,.6,H(2.6,.6)),(-.3,-.1,.9))): branch(p,d,1.05,.045,2)
    def put(cols,N,f,s0,s1,nm):
        Q=[];S=[]
        while len(Q)<N:
            x,y=r.uniform(-L+.05,L-.05),r.uniform(.05,D-.06); q=f(x,y)
            if r.random()<q and abs(x-.25*math.sin(y*3))>.22: Q.append((x,y,H(x,y)-.01)); S.append(r.uniform(s0,s1))
        scatter(nm,np.array(Q),np.array(S),cols,len(Q))
    tall=[grassclump(f"gt{i}",i,1.15,26,(.05,.15,.015),(.20,.42,.05),pm,.0055,.05,.55) for i in range(4)]; mid=[grassclump(f"gm{i}",9+i,.42,46,(.045,.15,.012),(.19,.40,.035),pm,.0045,.045,.5) for i in range(3)]; low=[grassclump(f"gl{i}",20+i,.085,70,(.06,.17,.012),(.20,.42,.03),pm,.0035,.035,.5) for i in range(3)]
    bush=[bushclump("b0",1,.34,900,(.03,.11,.012),(.15,.36,.04),pm,.014),bushclump("b1",2,.28,700,(.045,.14,.015),(.26,.46,.05),pm,.020),bushclump("b2",3,.42,800,(.02,.075,.015),(.09,.24,.045),pm,.026)]; red=[bushclump("r0",4,.40,760,(.14,.030,.014),(.52,.12,.045),pm,.018,.45),bushclump("r1",5,.34,700,(.20,.055,.016),(.62,.25,.06),pm,.015,.45)]
    put(tall,64,lambda x,y:(y>.75)*(.25+.75*(abs(abs(x)-1.7)<.9)),.7,1.25,"nt"); put(mid,120,lambda x,y:(.3<y<.95)*.8,.6,1.25,"nm"); put(low,900,lambda x,y:1.0,.7,1.3,"nl"); put(bush,150,lambda x,y:(.12<y<1.0)*(.25+.75*(abs(x)>.55)),.55,1.15,"nbs"); put(red,20,lambda x,y:(y>.45)*(abs(abs(x)-.95)<.30 or abs(abs(x)-2.4)<.3),.7,1.1,"nrd")
    moss=[bushclump("m0",6,.05,260,(.03,.10,.01),(.12,.30,.03),pm,.007,1.4)]
    BR=[(q+np.array([r.gauss(0,.018),r.gauss(0,.018),r.gauss(.004,.012)]),rr) for q,rr in BR for _ in range(3) if r.random()<.8]; scatter("nms",np.array([q for q,_ in BR]),np.array([r.uniform(.9,2.0)*(.7+8*rr) for _,rr in BR]),moss+[bushclump("m1",8,.06,240,(.045,.14,.012),(.20,.42,.04),pm,.010,1.2)],len(BR))
    fm=tint("fshm",.25,.6); f1=fishproto("ff1",(.62,.13,.05),(.75,.68,.60),fm); f2=fishproto("ff2",(.10,.30,.50),(.80,.80,.78),fm,hh=.16)
    def sch(co,n0,cx,cz,sx,sz,s,d,seed):
        q=random.Random(seed); Q=[(cx+q.gauss(0,sx),q.uniform(.18,.85),min(z1-.12,max(z0+.55,cz+q.gauss(0,sz)))) for _ in range(n0)]
        for e,p in zip(school(co,Q,s,[d]*n0,seed),Q): FS.append((e,Vector(p),d,q.uniform(.8,1.2),q.random()*6.28))
    sch(f1,60,.05,1.62,.45,.15,.075,0,1); sch(f2,46,.7,1.92,.7,.10,.060,180,2); sch(f1,26,-1.9,1.9,.5,.14,.07,180,3); sch(f2,30,2.1,1.6,.6,.2,.06,0,4)
    mesh_obj("ng",[(-L,-.005,z0),(L,-.005,z0),(L,-.005,z1),(-L,-.005,z1)],[(0,1,2,3)],glass_mat("ngl",(.97,1,.98),.35,.01))
    n=NT("nsf"); e=n.n("Emission",{"Color":(.42,.86,.80,1),"Strength":1.15}); n.t.links.new(e.outputs[0],n.out.inputs[0]); mesh_obj("ntop",[(-L,0,z1-.01),(L,0,z1-.01),(L,D,z1-.01),(-L,D,z1-.01)],[(3,2,1,0)],n.m)
    for x in(-2.4,-.8,.8,2.4): area((x,.55,z1-.03),(0,0,0),1.4,.9,42,(.95,1,.92))
    area((0,-.02,z1-.15),(math.radians(-55),0,0),6.5,.2,16,(.9,1,.95))
    env.poly("nf",[(-9,-9),(9,-9),(9,0),(-9,0)],0,P_("nfl",(.10,.10,.10),.30)); env.poly("nce",[(-9,-9),(9,-9),(9,2),(-9,2)],4,K)
def fishmove(t):
    for e,p,d,sp_,ph in FS:
        a=math.radians(d); e.location=p+Vector((-math.cos(a)*(.11*sp_*t),0,.018*math.sin(t*1.7+ph)));
# ---- 本だなのような水そう
def library(hero=False):
    """白っぽい棚。水そうと本が、ますの中にならぶ。棚の前の面は y=0。"""
    FS.clear(); r=random.Random(21); WQ=P_("lw",(.46,.46,.45),.7,noise=.06,scale=3); BW,BH,Z0,N0,M0,DP=.94,.62,.16,11,5,.52; X0=-BW*N0/2; B=Boxes()
    for i in range(N0+1): B.add((X0+i*BW,DP/2-.006,Z0+M0*BH/2),(.055,DP,M0*BH+.055))
    for j in range(M0+1): B.add((0,DP/2,Z0+j*BH),(N0*BW,DP,.055))
    B.add((0,DP+.03,Z0+M0*BH/2),(N0*BW,.05,M0*BH)); B.add((0,DP/2,Z0/2),(N0*BW,DP-.06,Z0)); B.obj("lsh",WQ)
    bk=Boxes(); pal=[(.34,.30,.24),(.13,.20,.25),(.40,.38,.34),(.30,.11,.07),(.10,.16,.12),(.46,.34,.15),(.07,.08,.10),(.50,.48,.44),(.16,.26,.33)]
    fm=tint("lfm",.3,.5); FX=[fishproto("l0",(.85,.25,.03),(.90,.62,.45),fm,hh=.26),fishproto("l1",(.85,.62,.05),(.90,.78,.30),fm,hh=.36,ww=.07),fishproto("l2",(.04,.14,.62),(.08,.30,.75),fm,hh=.34,ww=.07),fishproto("l3",(.55,.56,.60),(.85,.85,.85),fm,hh=.17)]; rk=tint("lrk",.9,.1); pm=plantmat()
    PL=[bushclump("lb0",3,.20,420,(.03,.12,.012),(.16,.36,.04),pm,.013),grassclump("lb1",4,.32,40,(.05,.16,.015),(.20,.42,.05),pm,.004,.03,.3),bushclump("lb2",7,.16,380,(.35,.05,.16),(.70,.20,.36),pm,.011),bushclump("lb3",8,.16,380,(.50,.20,.04),(.80,.45,.12),pm,.011)]
    BG=[(.55,.90,1.0),(.30,.70,.95),(.75,1.0,.95),(.20,.50,.95),(.95,.95,.85)]
    for i in range(N0):
        for j in range(M0):
            cx=X0+(i+.5)*BW; z=Z0+j*BH+.03; w=BW-.055; h=BH-.055; tank=(i+j*2)%3!=1 if j in(1,2,3) else (i*3+j)%4==0
            if hero and(i,j)==(5,2): tank=True
            if tank:
                k=r.randrange(5); n=E_(f"lt{k}",BG[k],.95); mesh_obj("lbk",[(cx-w/2,DP-.01,z),(cx+w/2,DP-.01,z),(cx+w/2,DP-.01,z+h),(cx-w/2,DP-.01,z+h)],[(0,1,2,3)],n); S=Boxes(); S.add((cx,DP/2,z+.03),(w,DP-.04,.06)); S.obj("lsd",P_("lsd",(.62,.56,.44),.95,noise=.15,scale=30)); mesh_obj("lgl",[(cx-w/2,.02,z),(cx+w/2,.02,z),(cx+w/2,.02,z+h),(cx-w/2,.02,z+h)],[(0,1,2,3)],glass_mat("lgl",(.96,.99,1),.30,.01)); area((cx,.25,z+h-.01),(0,0,0),w*.9,.4,5.0,(.95,.98,1))
                for q in range(r.choice((2,3,3))): s=r.uniform(.07,.14); o=rockmesh(s,r.randrange(999),rk,r.choice(((.20,.17,.15),(.28,.16,.20),(.16,.16,.17),(.32,.25,.17))),.9,16); o.location=(cx+r.uniform(-.3,.3),r.uniform(.16,.38),z+.06+s*.4)
                for q in range(r.choice((4,5,6))): e=link(bpy.data.objects.new("lp",None)); e.instance_type="COLLECTION"; e.instance_collection=PL[r.randrange(4) if k!=2 else r.randrange(2)]; e.location=(cx+r.uniform(-.36,.36),r.uniform(.15,.42),z+.05); v=r.uniform(.7,1.3); e.scale=(v,v,v); e.rotation_euler[2]=r.random()*6
                f=r.randrange(4); m=(5,3,4,9)[f]; Q=[(cx+r.uniform(-.34,.34),r.uniform(.10,.36),z+r.uniform(.20,h-.10)) for _ in range(m)]; D=[r.choice((0,180)) for _ in Q]
                for e,p,d in zip(school(FX[f],Q,(.12,.13,.13,.085)[f],D,r.randrange(99)),Q,D): FS.append((e,Vector(p),d,r.uniform(.3,.7),r.random()*6.28))
            else:
                x=cx-w/2+.01; 
                while x<cx+w/2-.05:
                    if r.random()<.06: x+=.05; continue
                    a=r.uniform(.016,.042); q=r.uniform(.20,min(.36,h-.06)); bk.add((x+a/2,.18,z+q/2),(a*.94,r.uniform(.16,.22),q),col=(*r.choice(pal),1)); x+=a
                    if r.random()<.05: x+=r.uniform(.05,.2)
    n=NT("lbm"); n.bsdf(color=n.n("Attribute",attribute_name="rnd").outputs["Color"],rough=.65); bk.obj("lbook",n.m)
    env.poly("lf",[(-9,-9),(9,-9),(9,0),(-9,0)],0,P_("lfl",(.27,.27,.265),.35,noise=.06,scale=2)); W2=Boxes(); H=4.2; W2.add((0,DP+.2,2.1),(20,.3,H)); W2.obj("lwl",P_("lwl",(.34,.34,.335),.8)); env.poly("lc",[(-9,-9),(9,-9),(9,1),(-9,1)],H,P_("lce",(.05,.05,.052),.8))
    R=Boxes(); R.add((0,-1.6,H-.3),(18,.05,.05)); [R.add((x,-1.6,H-.42),(.09,.16,.09),rot=Matrix.Rotation(-.6,3,'X')) for x in np.arange(-6,7,1.5)]; R.obj("lrl",P_("lrl",(.02,.02,.022),.5))
    area((0,-2.4,H-.1),(math.radians(35),0,0),11,1.2,210,(1,.93,.84)); area((0,-5,H-.1),(0,0,0),9,3,90,(1,.95,.9))

# ---- 動きを、1コマずつ覚えさせる
def bake(fn,E,kps,n):
    for i in range(-1,n+2):
        fn(i/kps)
        for e in E: [e.keyframe_insert(k,frame=i+1) for k in("location","rotation_euler","scale")]
def jellyE(): return [q[0] for q in JA]
def fishE(): return [q[0] for q in FS]
# ---- ペンギンの部屋：水そうの上に、六角形の岩がならぶ。客の床 z=0、水面 z=WZ
WZ=1.32; HX_=[]
def hexa(B,x,y,z,r,c,zb=None,tilt=0):
    """六角形の台。ふちを少し落とす。"""
    a=np.arange(6)*PI/3; zb=WZ-.5 if zb is None else zb; lo=[(x+r*1.03*math.cos(q),y+r*1.03*math.sin(q),zb) for q in a]; m1=[(x+r*math.cos(q),y+r*math.sin(q),z-.035+tilt*r*math.cos(q)) for q in a]; t1=[(x+(r-.035)*math.cos(q),y+(r-.035)*math.sin(q),z+tilt*r*math.cos(q)) for q in a]; t2=[(x+(r-.10)*math.cos(q),y+(r-.10)*math.sin(q),z+tilt*r*math.cos(q)) for q in a]; t3=[(x+(r-.11)*math.cos(q),y+(r-.11)*math.sin(q),z-.012+tilt*r*math.cos(q)) for q in a]
    grid("hx",np.array([lo,m1,t1,t2,t3]),c,wrap=True,smooth=False); mesh_obj("hxt",t3,[tuple(range(6))],P_("hxt",(.30,.30,.31),.95,noise=.35,scale=45,bump=.25)); HX_.append((x,y,z,r))
def hz(x,y):
    b=WZ+.10
    for X,Y,Z,r in HX_:
        d=max(abs((x-X)*math.cos(q)+(y-Y)*math.sin(q)) for q in(PI/6,PI/2,5*PI/6))
        if d<r*.866-.02: b=max(b,Z)
    return b
def peng(mode="day",cafe=False,visitors=True,N=None):
    """mode day = 紫、moon = 深い青。"""
    HX_.clear(); moon=mode=="moon"; G=P_("hxg",(.34,.34,.35),.75,noise=.12,scale=6); K=P_("pkw",(.020,.021,.025),.6); r=random.Random(3); L=6.5
    env.poly("deck",[(-L,0),(L,0),(L,8),(-L,8)],WZ+.10,G); S=Boxes(); S.add((0,.04,WZ-.45),(2*L,.08,1.1)); S.obj("dk",G)
    R=.78; 
    for i in range(-5,6):
        for j in range(0,5):
            x=i*R*1.5*1.03; y=.95+(j+(i%2)*.5)*R*1.732*1.03; q=r.random()
            if (i,j) in((-1,2),(0,2),(0,3)): h=.78
            elif (i,j) in((1,2),(-1,1),(3,2)): h=.48
            elif q<.13: continue
            else: h=r.choice((.14,.22,.22,.34))
            hexa(None,x,y,WZ+.10+h,R,G,tilt=r.choice((0,0,0,.05)))
    # 水：手前のガラスと、明るい水の色
    n=NT("pwb"); g=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}); z=n.math("DIVIDE",g.outputs[2],WZ); pp=n.n("NewGeometry").outputs["Position"]; ww=n.n("TexNoise",{"Vector":pp,"Scale":1.6,"Detail":2.0}).outputs["Color"]; v=n.n("TexVoronoi",{"Vector":n.n("VectorMath",{0:pp,1:n.n("VectorMath",{0:ww,1:(.8,.8,.8)},operation="MULTIPLY").outputs[0]},operation="ADD").outputs[0],"Scale":2.0},feature="DISTANCE_TO_EDGE",voronoi_dimensions="4D"); d=v.inputs["W"].driver_add("default_value"); d.driver.expression=f"frame*.8/{KPS}"; ca=n.math("MULTIPLY",n.math("POWER",n.math("SUBTRACT",1.0,n.math("MINIMUM",n.math("MULTIPLY",v.outputs["Distance"],1.7),1.0)),5.0),.20)
    c=n.ramp(z,[(0,(.001,.018,.085)),(.5,(.003,.055,.20)),(1,(.010,.13,.38))] if moon else [(0,(.004,.10,.15)),(.5,(.014,.26,.34)),(1,(.05,.52,.60))]); c=n.mix(1.0,c,n.mix(ca,(0,0,0),(.10,.34,.60) if moon else (.25,.75,.75)),"ADD"); e=n.n("Emission",{"Color":c,"Strength":.95}); n.t.links.new(e.outputs[0],n.out.inputs[0]); n.m.cycles.emission_sampling="NONE"
    mesh_obj("pwb",[(-L,-.02,.25),(L,-.02,.25),(L,-.02,WZ+.02),(-L,-.02,WZ+.02)],[(0,1,2,3)],n.m); mesh_obj("pwf",[(-L,-1.7,.25),(L,-1.7,.25),(L,0,.25),(-L,0,.25)],[(0,1,2,3)],n.m)
    X=np.linspace(-L,L,160); Y=np.linspace(-1.7,0,26); w=NT("pws"); b1=w.n("BsdfGlossy",{"Roughness":.04}); t=w.n("BsdfTransparent",{"Color":(.55,.75,1,1) if moon else (.72,.97,.97,1)}); f=w.n("LayerWeight",{"Blend":.25}).outputs["Fresnel"]; nz=w.n("TexNoise",{"Vector":w.n("NewGeometry").outputs["Position"],"Scale":5.5,"Detail":2.0}); bp=w.n("Bump",{"Height":nz.outputs[0],"Strength":.35,"Distance":.08}); w.t.links.new(bp.outputs[0],b1.inputs["Normal"]); m=w.n("MixShader",{0:w.math("MINIMUM",w.math("ADD",.08,f),.75),1:t.outputs[0],2:b1.outputs[0]}); w.t.links.new(m.outputs[0],w.out.inputs[0])
    grid("pws",np.array([[[x,y,WZ+.012*math.sin(x*5+y*3)+.010*math.sin(x*2.3-y*7)+.006*math.sin(x*11+y*9)] for x in X] for y in Y]),w.m)
    mesh_obj("pgls",[(-L,-1.7,.25),(L,-1.7,.25),(L,-1.7,1.78),(-L,-1.7,1.78)],[(0,1,2,3)],glass_mat("pgls",(.90,.98,1),.45,.02)); E=Boxes(); E.add((0,-1.7,1.785),(2*L,.035,.012)); E.obj("pge",E_("pge",(.20,.45,.60) if not moon else (.08,.20,.5),.7)); B=Boxes(); B.add((0,-.85,.12),(2*L,1.76,.25)); [B.add((x,-1.7,1.0),(.012,.03,1.55)) for x in(-4.5,4.5)]; B.obj("pbs",K)
    env.poly("pfl",[(-12,-12),(12,-12),(12,-1.7),(-12,-1.7)],0,P_("pfl",(.055,.056,.062),.22,spec=.6))
    # 天井と、あかり
    env.poly("pce",[(-14,-14),(14,-14),(14,16),(-14,16)],4.9,P_("pce",(.016,.017,.020),.9)); T=Boxes(); 
    for y in(-.5,2.2,5.0): T.add((0,y,4.45),(13,.05,.05)); [T.add((x,y,4.30),(.10,.20,.12),rot=Matrix.Rotation(.5,3,'X')) for x in np.arange(-6,6.5,1.2)]
    for x in(-3,2.5): T.add((x,3,4.65),(.45,18,.3))
    T.obj("ptr",P_("ptr",(.028,.029,.034),.5)); Q=Boxes()
    for y in(-.5,2.2): [Q.add((x+.0,y-.07,4.235),(.05,.05,.02)) for x in np.arange(-6,6.5,2.4)]
    Q.obj("pld",E_("pld",(.35,.5,1) if moon else (.95,.55,1),8))
    W2=Boxes(); W2.add((0,8.1,2.5),(2*L+8,.2,5)); W2.add((0,8.0,2.0),(2*L,.08,1.0)); [W2.add((s*(L+.5),4,2.5),(.2,9,5)) for s in(-1,1)]; W2.obj("pwl",K)
    bm=E_("pnd",(1,.62,.28),2.2 if moon else 4.0); [lathe("pnd",[(.001,-.085),(.06,-.06),(.085,0),(.06,.06),(.001,.085)],bm,(-5.2+i*1.15,7.3+.35*(i%2),2.72+.18*(i%3)),20) for i in range(10)]; H=Boxes(); H.add((0,7.95,2.16),(11,.05,.025)); H.obj("pln",E_("pln",(1,.55,.24),1.6)); H=Boxes(); [H.add((x,7.9,2.36),(r.uniform(.05,.12),.06,r.uniform(.16,.32)),col=(r.uniform(.1,.4),r.uniform(.1,.25),r.uniform(.05,.2),1)) for x in np.arange(-5,5,.22)]; H.obj("btl",P_("btl",(.30,.15,.07),.3))
    if moon:
        area((-2.5,2.8,4.5),(0,math.radians(-12),0),4,4,150,(.030,.12,1)); area((3.4,1.5,4.4),(0,math.radians(18),0),1.2,1.2,60,(.12,.30,1)); area((0,-.4,4.2),(0,0,0),10,.7,40,(.08,.28,1)); area((0,-3.2,3.4),(math.radians(58),0,0),5,.5,12,(.5,.7,1))
        ld=bpy.data.lights.new("mo","SPOT"); ld.energy=260; ld.color=(.62,.78,1); ld.spot_size=math.radians(26); ld.spot_blend=.7; o=link(bpy.data.objects.new("mo",ld)); o.location=(.2,-.4,4.7); o.rotation_euler=(math.radians(28),0,0)
    else:
        area((-3.0,3.2,4.5),(0,math.radians(-10),0),5,5,150,(.34,.045,1)); area((3.0,3.0,4.5),(0,math.radians(12),0),4,5,120,(1,.05,.50)); area((0,.2,4.3),(0,0,0),9,1.5,80,(.62,.14,1)); area((0,-.8,4.2),(0,0,0),10,.9,40,(.4,.9,1)); area((0,-3.2,3.4),(math.radians(58),0,0),5,.5,42,(1,.80,.92))
PGH=[]; PGS=[]
def hopper(path,t0,az,seed=0,dt=.34,rest=.20,scale=1.0):
    """台から台へ、両足そろえてとぶ。path=[(x,y)]"""
    e,B,W_=penguin((0,0,0),az,"stand",scale,seed=seed); PGH.append((e,B,W_,[(x,y,hz(x,y)) for x,y in path],t0,dt,rest,az)); return e
def hopmove(t):
    for e,B,Wg,P,t0,dt,rest,az in PGH:
        u=(t-t0)/(dt+rest); k=int(math.floor(u)); f=(u-k)*(dt+rest); k0=max(0,min(len(P)-1,k)); k1=max(0,min(len(P)-1,k+1)); a,b=np.array(P[k0]),np.array(P[k1])
        if k<0 or k0==k1: q,f=0,9
        else: q=min(1,f/dt)
        p=a+(b-a)*q; h=.15*4*q*(1-q)+max(0,b[2]-a[2])*math.sin(q*PI)*.35; e.location=(p[0],p[1],p[2]+h)
        if k0!=k1: e.rotation_euler[2]=math.atan2(b[1]-a[1],b[0]-a[0])+PI/2
        sq=math.exp(-((f-dt)/.05)**2)*.10 if f<5 else 0; br=.006*math.sin(t*3+az); s0=e.get("s",1.0); e.scale=(s0*(1+sq*.5),s0*(1+sq*.5),s0*(1-sq+br)); B.rotation_euler[0]=math.radians(13*math.sin(q*PI) if f<5 else 2*math.sin(t*1.3+az))
        for s,h_ in zip((-1,1),Wg): o=math.sin(q*PI) if f<5 else 0; h_.rotation_euler=(0,s*math.radians(74-52*o),s*math.radians(10+14*o))
def hopE(): return [x for q in PGH for x in(q[0],q[1],*q[2])]
def swimmer(P,t0,t1,seed=0,scale=1.0,amp=.0):
    """P の点をなめらかにつなぐ道を、t0〜t1 で泳ぐ。"""
    from scipy.interpolate import CubicSpline as Cs
    e,B,Wg=penguin((0,0,0),0,"swim",scale,seed=seed); e.scale=(scale*.92,scale*1.16,scale*.92); P=np.array(P,float); u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; PGS.append((e,B,Wg,Cs(u/u[-1],P),t0,t1,seed))
def swimmove(t):
    for e,B,Wg,C,t0,t1,sd in PGS:
        u=(t-t0)/(t1-t0); p=C(u); d=C(u+.01)-C(u-.01); d=d/np.linalg.norm(d); d2=C(u+.03)-C(u+.01); turn=(d[0]*d2[1]-d[1]*d2[0])/max(1e-6,np.linalg.norm(d2)); e.rotation_mode="XYZ"; yaw=math.atan2(d[1],d[0])+PI/2; pit=math.asin(max(-1,min(1,d[2]))); e.location=p; e.rotation_euler=(-pit,max(-.9,min(.9,-turn*6)),yaw)
        w=math.sin(t*9+sd*1.7)
        for s,h_ in zip((-1,1),Wg): h_.rotation_euler=(math.radians(14)*math.cos(t*9+sd*1.7),s*math.radians(2+34*w),s*math.radians(-58)) if 0 else (0,s*math.radians(22+10*math.cos(t*9+sd*1.7)),s*math.radians(-42*w))
def swimE(): return [x for q in PGS for x in(q[0],q[1],*q[2])]
def bubbles(P,seed=1,n=60,m=None):
    r=random.Random(seed); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1); o=bpy.context.object; me=o.data; me.polygons.foreach_set("use_smooth",[True]*len(me.polygons)); bpy.data.objects.remove(o); n_=NT("bub"); lw=n_.n("LayerWeight",{"Blend":.3}).outputs["Facing"]; t=n_.n("BsdfTransparent"); e=n_.n("Emission",{"Color":(.8,1,1,1),"Strength":1.0}); mx=n_.n("MixShader",{0:n_.math("MULTIPLY",n_.math("POWER",lw,2.0),.8),1:t.outputs[0],2:e.outputs[0]}); n_.t.links.new(mx.outputs[0],n_.out.inputs[0]); me.materials.append(n_.m); E=[]
    for p in P:
        for _ in range(n): o=link(bpy.data.objects.new("bb",me)); s=r.uniform(.002,.009); o.scale=(s,s,s*.8); o.location=(p[0]+r.gauss(0,p[3]),p[1]+r.gauss(0,p[3]*.5),p[2]+r.gauss(0,p[3])); E.append((o,Vector(o.location),r.uniform(.12,.3)))
    return E
def under():
    """水の中から見上げる。青緑の水と、明るい水面。"""
    far=(.03,.34,.44); n=NT("uw"); g=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}); z=n.math("DIVIDE",n.math("ADD",g.outputs[2],2.0),7.0); c=n.ramp(z,[(0,(.004,.07,.13)),(.35,(.015,.22,.32)),(.7,(.07,.54,.64)),(1,(.07,.54,.64))]); e=n.n("Emission",{"Color":c,"Strength":1.0}); n.t.links.new(e.outputs[0],n.out.inputs[0]); n.m.cycles.emission_sampling="NONE"
    a=np.linspace(0,2*PI,48,endpoint=False); grid("uwc",np.stack([np.stack([11*np.cos(a),11*np.sin(a),np.full(48,z)],-1) for z in np.linspace(-3,6,10)]),n.m,wrap=True)
    n=NT("uws"); p=n.n("NewGeometry").outputs["Position"]; w=n.n("TexNoise",{"Vector":p,"Scale":.9,"Detail":3.0}).outputs["Color"]; q=n.n("VectorMath",{0:p,1:n.n("VectorMath",{0:w,1:(1.2,1.2,1.2)},operation="MULTIPLY").outputs[0]},operation="ADD").outputs[0]; v=n.n("TexVoronoi",{"Vector":q,"Scale":1.5},feature="DISTANCE_TO_EDGE",voronoi_dimensions="4D"); d=v.inputs["W"].driver_add("default_value"); d.driver.expression=f"frame*.9/{KPS}"; l=n.math("POWER",n.math("SUBTRACT",1.0,n.math("MINIMUM",n.math("MULTIPLY",v.outputs["Distance"],1.9),1.0)),4.0); c=n.mix(l,(.05,.46,.58),(.85,1,1)); dd=n.math("MINIMUM",n.math("DIVIDE",n.n("VectorMath",{0:p},operation="LENGTH").outputs["Value"],11.0),1.0); c=n.mix(n.math("POWER",dd,.8),c,(.07,.54,.64)); e=n.n("Emission",{"Color":c,"Strength":1.1}); n.t.links.new(e.outputs[0],n.out.inputs[0]); n.m.cycles.emission_sampling="NONE"; lathe("uwb",[(.001,-2.9),(11.2,-2.9)],E_("uwb",(.004,.06,.12),1.0),(0,0,0),48); env.poly("uwsf",[(-11,-11),(11,-11),(11,11),(-11,11)],3.0,n.m)
    PMAT[0]=None; area((0,0,2.9),(0,0,0),7,7,420,(.72,1,1)); area((0,0,-2.5),(PI,0,0),9,9,110,(.15,.65,.8))
    n=NT("uray"); uv=n.n("SeparateXYZ",{0:n.n("UVMap",uv_map="uv").outputs[0]}); k=n.math("MULTIPLY",n.math("MULTIPLY",n.math("SINE",n.math("MULTIPLY",uv.outputs[0],PI)),n.math("POWER",uv.outputs[1],1.5)),.13); t=n.n("BsdfTransparent"); e=n.n("Emission",{"Color":(.6,1,1,1),"Strength":k}); q=n.n("AddShader",{0:t.outputs[0],1:e.outputs[0]}); n.t.links.new(q.outputs[0],n.out.inputs[0]); n.m.cycles.emission_sampling="NONE"; r=random.Random(5)
    for i in range(10): x=-5+i*1.1+r.uniform(-.3,.3); y=r.uniform(2.2,6); w=r.uniform(.2,.8); d=r.uniform(-.25,.1); mesh_obj("ray",[(x+d*4,y,-2.5),(x+d*4+w*2,y,-2.5),(x+w,y,3),(x,y,3)],[(0,1,2,3)],n.m,uv=[(0,0),(1,0),(1,1),(0,1)])
# ---- カフェのテーブル
def croissant(p,az=0,s=1.0,seed=1):
    """三日月の形。生地のまき目が段になる。"""
    r=random.Random(seed); n=150; k=40; a=np.linspace(0,2*PI,k,endpoint=False); P=[]; C=[]; b=7
    for i in range(n):
        u=i/(n-1)*2-1; th=u*1.35; c=np.array([.062*math.sin(th),.050*(1-math.cos(th))-.02,0]); tg=np.array([math.cos(th),math.sin(th),0]); nn=np.array([-tg[1],tg[0],0]); g=(abs(u)*b*.5+.5)%1; R=.033*(1-abs(u)**2.2*.82)*(1+.13*(1-g)**1.0-.05)+.002; q=[]
        for x in a: f=1+.018*math.sin(x*9+i*.5)+.012*math.sin(x*17+i*1.1); w=math.cos(x)*nn*R*f*1.10; zz=math.sin(x)*R*f*.92; q.append(c+w+np.array([0,0,max(zz,-R*.55)]))
        P.append(q); t=.5+.5*np.sin(a); C.append([(*mixc((.62,.30,.085),(.30,.095,.018),min(1,max(0,tt*.75+.35*(1-g)**2+.10*math.sin(x*13+i)))),1) if g<.93 else (.66,.38,.14,1) for tt,x in zip(t,a)])
    P=np.array(P); P[...,2]-=P[...,2].min(); o=grid("cro",P,tint("crom",.32,.45),wrap=True,attr=np.array(C)); o.location=p; o.rotation_euler[2]=math.radians(az); o.scale=(s,)*3; return o
def lathe(nm,pr,m,at,k=64): a=np.linspace(0,2*PI,k,endpoint=False); o=grid(nm,np.stack([np.stack([q*np.cos(a),q*np.sin(a),np.full(k,z)],-1) for q,z in pr]),m,wrap=True); o.location=at; return o
def table(x,y,z=.74):
    wd=P_("tbw",(.16,.085,.040),.38,noise=.35,scale=5); lathe("tb",[(0.001,z),(.44,z),(.455,z-.008),(.455,z-.03),(.44,z-.038),(.001,z-.038)],wd,(x,y,0),96); lathe("tl",[(.03,z-.04),(.03,.03),(.22,.02),(.23,.0)],P_("tbk",(.02,.02,.022),.4),(x,y,0))
    cer=P_("cer",(.62,.62,.60),.25,spec=.6); lathe("pl",[(.001,.010),(.075,.010),(.088,.012),(.118,.022),(.121,.021),(.090,.004),(.07,0),(.001,0)],cer,(x-.13,y-.10,z)); croissant((x-.13,y-.085,z+.011),18,1.28,1)
    # 青いソーダ
    gx,gy=x+.16,y-.05; n=NT("soda"); g=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}); c=n.ramp(n.math("DIVIDE",n.math("SUBTRACT",g.outputs[2],z),.145),[(0,(.010,.06,.55)),(.45,(.02,.30,.85)),(1,(.45,.90,1.0))]); t=n.n("BsdfTransparent",{"Color":c}); e=n.n("Emission",{"Color":c,"Strength":1.5}); gl=n.n("BsdfGlossy",{"Roughness":.05}); q=n.n("MixShader",{0:.72,1:t.outputs[0],2:e.outputs[0]}); q=n.n("MixShader",{0:.06,1:q.outputs[0],2:gl.outputs[0]}); n.t.links.new(q.outputs[0],n.out.inputs[0]); n.m.cycles.emission_sampling="NONE"
    lathe("sd",[(.001,.010),(.029,.010),(.034,.125),(.001,.125)],n.m,(gx,gy,z)); lathe("sg",[(.001,.0),(.031,.0),(.0385,.155),(.0365,.155),(.0295,.008),(.001,.008)],glass_mat("sgl",(.93,.97,1),.9,.03),(gx,gy,z)); I=Boxes(); r=random.Random(2); [I.add((gx+r.uniform(-.015,.015),gy+r.uniform(-.015,.015),z+h),(.019,.019,.019),rot=Matrix.Rotation(r.random()*3,3,'X')@Matrix.Rotation(r.random()*3,3,'Z')) for h in(.116,.122,.102,.110,.09)]; I.obj("ice",glass_mat("ice",(.95,.99,1),1.0,.10)); tube("st",[(gx+.012,gy,z+.02),(gx-.03,gy+.01,z+.215)],.0032,P_("stm",(.75,.75,.74),.4),10)
    nap=Boxes(); nap.add((x-.02,y-.26,z+.003),(.19,.10,.005)); nap.obj("nap",P_("nap",(.50,.49,.46),.95)); f=Boxes(); f.add((x-.02,y-.26,z+.009),(.15,.011,.003)); f.obj("frk",P_("frk",(.6,.6,.62),.25,.9))
def chair(x,y,az): B=Boxes(); R=Matrix.Rotation(math.radians(az),3,'Z'); [B.add(tuple(Vector((x,y,0))+R@Vector(c)),sz,rot=R) for c,sz in(((0,0,.45),(.42,.42,.04)),((0,.20,.72),(.42,.03,.34)),((-.18,-.18,.22),(.03,.03,.44)),((.18,-.18,.22),(.03,.03,.44)),((-.18,.2,.44),(.03,.03,.88)),((.18,.2,.44),(.03,.03,.88)))]; B.obj("ch",P_("chw",(.20,.11,.055),.5,noise=.3,scale=5))
# ---- ビルの外：下はガラスのひだ、上は塔
BX,BY=(-28.0,28.0),(0.0,46.0); PH=33.6; FHT=4.8; TRI=((-24.5,0),(-9.0,0),(-20.5,30.5))
def triz(x):
    (a,_),(b,_),(c,h)=TRI; return 0 if x<=a or x>=b else (h*(x-a)/(c-a) if x<c else h*(b-x)/(b-c))
def podglass(nm="pdg"):
    n=NT(nm); g=n.n("NewGeometry"); p=n.n("SeparateXYZ",{0:g.outputs["Position"]}); s=n.math("ADD",p.outputs[0],p.outputs[1]); u=n.math("FLOOR",n.math("DIVIDE",s,2.4)); fl=n.math("FLOOR",n.math("DIVIDE",p.outputs[2],FHT)); r=n.n("TexWhiteNoise",{"Vector":n.n("CombineXYZ",{0:u,1:fl}).outputs[0]}).outputs[0]; aq=n.math("MULTIPLY",n.math("GREATER_THAN",fl,2.5),n.math("LESS_THAN",fl,5.5)); z01=n.math("SUBTRACT",n.math("DIVIDE",p.outputs[2],FHT),fl); nz=n.n("TexNoise",{"Vector":g.outputs["Position"],"Scale":.5,"Detail":3.0}).outputs[0]
    warm=n.ramp(r,[(0,(.50,.28,.12)),(.5,(1,.66,.34)),(1,(1,.86,.62))]); aqua=n.ramp(nz,[(.3,(.02,.22,.52)),(.5,(.05,.52,.78)),(.7,(.22,.90,1))]); col=n.mix(aq,warm,aqua); st=n.math("MULTIPLY",n.math("ADD",.35,n.math("MULTIPLY",r,.65)),n.math("SUBTRACT",1.0,n.math("MULTIPLY",n.math("GREATER_THAN",z01,.86),.9))); st=n.math("MULTIPLY",st,n.math("ADD",.55,n.math("MULTIPLY",aq,.75))); day=n.mix(n.math("GREATER_THAN",z01,.86),n.ramp(r,[(0,(.05,.085,.10)),(1,(.10,.15,.17))]),(.20,.21,.215)); n.bsdf(color=day,rough=.12,spec=.9,emit=col,estr=n.math("MULTIPLY",st,1.15 if NIGHT else .10)); n.m.cycles.emission_sampling="NONE"; return n.m
def moyuk():
    gl=podglass(); fin=P_("fin",(.50,.52,.53),.45,.25); dk_=P_("mdk",(.05,.055,.06),.5,.2); wl=P_("mwl",(.42,.43,.435),.6); (x0,x1),(y0,y1)=BX,BY; C=Boxes(); C.add((0,(y0+y1)/2+.4,PH/2),(x1-x0-.5,y1-y0-.8,PH-.2)); C.obj("pod",gl); F=Boxes(); 
    for x in np.arange(x0,x1+.01,.80):
        z=triz(x); d=.45 if int(round((x-x0)/.8))%2==0 else .28
        if x<TRI[0][0] or x>TRI[1][0] or z<PH-.5: a=max(z+.2,4.6); F.add((x,y0-d/2,(a+PH)/2),(.10,d,PH-a)) 
    for y in np.arange(y0,y1+.01,.80): d=.45 if int(round(y/.8))%2==0 else .28; F.add((x0-d/2,y,(4.6+PH)/2),(d,.10,PH-4.6)); F.add((x1+d/2,y,(4.6+PH)/2),(d,.10,PH-4.6))
    F.obj("fin",fin); T=Boxes(); T.add((0,(y0+y1)/2,PH+.5),(x1-x0+.9,y1-y0+.9,1.3)); [T.add((0,y0-.15,z*FHT+4.6-.0),(x1-x0,.16,.22)) for z in range(0,0)]; T.add((0,y0-.9,4.35),(x1-x0,1.9,.45)); T.add((x0-.9,(y0+y1)/2,4.35),(1.9,y1-y0,.45)); T.obj("ptop",wl)
    # 大きな三角の口：ふちと、奥の階段状のあかり
    (a,_),(b,_),(c,h)=TRI; E=Boxes(); rod(E,(a,y0-.55,0),(c,y0-.55,h),.55,1.3); rod(E,(b,y0-.55,0),(c,y0-.55,h),.55,1.3); E.obj("tri",dk_); n=E_("trg",(1,.72,.42),1.0 if NIGHT else .16); mesh_obj("trg",[(a,y0-.05,0),(b,y0-.05,0),(c,y0-.05,h)],[(0,1,2)],n); M=Boxes()
    for z in np.arange(FHT,h,FHT): w0=a+(c-a)*z/h; w1=b+(c-b)*z/h; M.add(((w0+w1)/2,y0-.25,z),(w1-w0,.4,.35))
    for x in np.arange(a+1.5,b,1.9): z=triz(x); M.add((x,y0-.20,z/2),(.10,.2,z))
    M.obj("trm",dk_); S=Boxes(); [S.add((x,y0-.3,2.1),(.12,.3,4.2)) for x in np.arange(b+2,x1,4)]; S.obj("shp",dk_)
    nk.tower("tw0",8,28,34,30,112,(.42,.43,.44),2.2,3.55,.55); 
    U=Boxes(); U.add((-17,24,PH+2.6),(14,26,3)); U.obj("rf",wl)
def extcity():
    """まわりの街：広い通り、路面電車、アーケード。"""
    env.poly("gr",[(-1200,-1200),(1200,-1200),(1200,1200),(-1200,1200)],-.12,P_("grd",(.16,.16,.16),.9,noise=.15,scale=.05)); env.poly("rd",[(-400,-31),(400,-31),(400,-6),(-400,-6)],-.10,P_("asp",(.050,.051,.054),.75,noise=.25,scale=1.0)); env.poly("sw",[(-28-.5,-6),(70,-6),(70,0),(-28.5,0)],-.02,P_("pvx",(.24,.235,.225),.7,noise=.14,scale=1.4)); env.poly("sw2",[(-400,-6),(-46,-6),(-46,0),(-400,0)],-.02,P_("pvx",(.24,.235,.225),.7,noise=.14,scale=1.4)); env.poly("sw3",[(-400,-37),(400,-37),(400,-31),(-400,-31)],-.02,P_("pvx",(.24,.235,.225),.7,noise=.14,scale=1.4)); M=Boxes(); w=P_("rdw",(.55,.55,.54),.7); ra=Boxes()
    for x in np.arange(-200,200,10): [M.add((x,y,-.09),(4,.15,.012)) for y in(-10.5,-26.5)]
    for x in(-37.5,): [M.add((x+q,-18.5,-.088),(.45,24,.012)) for q in np.arange(-4,4.2,.95)]
    M.obj("mk",w); [ra.add((0,y,-.085),(700,.07,.03)) for y in(-16.2,-17.7,-19.5,-21.0)]; ra.obj("rail",P_("rlm",(.35,.35,.36),.3,.8)); env.poly("trk",[(-400,-22),(400,-22),(400,-15.2),(-400,-15.2)],-.093,P_("trk",(.13,.125,.12),.8,noise=.2,scale=2))
    r=random.Random(6); pal=((.36,.34,.31),(.28,.26,.24),(.44,.43,.41),(.20,.21,.22),(.38,.30,.24)); i=0
    for X,Y,W3,D in [(-58,22,22,40),(-84,22,26,40),(-116,22,30,40),(50,22,26,44),(82,22,30,44),(118,22,34,44)]+[(x,-52,w_,28) for x,w_ in((-112,30),(-78,30),(-46,26),(-14,32),(20,30),(54,30),(90,34))]+[(x,80,30,30) for x in(-110,-72,-34,34,72,110)]+[(x,-98,34,40) for x in(10,50,90)]: i+=1; nk.tower(f"c{i}",X,Y,W3,D,r.choice((28,32,38,44,52,60)) if Y!=-52 else (r.choice((26,30,34)) if X>30 or X<-100 else 8),r.choice(pal),r.choice((1.8,2.4,3.0)),3.5,r.choice((.5,.7,.9)))
    B=[Boxes() for _ in range(2)]
    for x in np.arange(-900,920,34.):
        for y in np.arange(-900,1000,34.):
            if abs(x)<140 and -125<y<105 or (-170<x<-20 and -190<y<-60): continue
            if r.random()<.05: continue
            h=r.choice((18,24,30,38,46)) if math.hypot(x,y)<480 else r.choice((9,14,20,28)); B[r.randrange(2)].add((x,y,h/2),(r.uniform(20,28),r.uniform(20,28),h),col=(r.random(),0,0,1))
    for i in range(2):
        n=NT(f"fb{i}"); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(.5,.5,.5,1),"Scale":1.0,"Mortar Size":.8,"Mortar Smooth":0.0,"Brick Width":2.8+i,"Row Height":3.4,"Bias":0.0},offset=0.0); g=n.math("LESS_THAN",b.outputs["Fac"],.5); lit=n.math("MULTIPLY",g,n.math("GREATER_THAN",b.outputs["Color"],.66)); v=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; c=n.mix(1.0,((.30,.28,.26),(.36,.355,.35))[i],n.ramp(v,[(0,(.55,.53,.52)),(1,(1.3,1.27,1.22))]),"MULTIPLY"); n.bsdf(color=n.mix(g,c,(.05,.075,.095)),rough=.5,emit=(1,.76,.46),estr=n.math("MULTIPLY",lit,.42 if NIGHT else 0.0)); n.m.cycles.emission_sampling="NONE"; B[i].obj("fb",n.m)
    # アーケード（商店街の屋根）。ビルの左どなりの道
    A=Boxes(); th=np.linspace(0,PI,15); xc,ra_,zb=-37.0,7.2,7.5; gl=glass_mat("arg",(.80,.90,.92),.5,.12)
    for y in np.arange(1.0,90,6): pts_=[(xc+ra_*math.cos(t),y,zb+3.6*math.sin(t)) for t in th]; [rod(A,p,q,.18,.25) for p,q in zip(pts_,pts_[1:])]; [A.add((xc+s*ra_,y,zb/2),(.28,.28,zb)) for s in(-1,1)]
    for t in th[::2]: A.add((xc+ra_*math.cos(t),45,zb+3.6*math.sin(t)),(.10,88,.10))
    A.obj("arc",P_("arc",(.52,.53,.54),.4,.3)); grid("arcg",np.stack([np.stack([[xc+ra_*math.cos(t),y,zb+3.62*math.sin(t)] for t in th]) for y in(1,89)]),gl); L2=Boxes(); [L2.add((xc+s*3.5,y,zb+2.2),(.25,2.4,.12)) for y in np.arange(4,88,6) for s in(-1,1)]; L2.obj("arl",E_("arl",(1,.86,.66),6 if NIGHT else 2.0)); fr=Boxes(); fr.add((xc,.7,zb+.2),(2*ra_+.6,.35,1.5)); fr.obj("arf",P_("arf",(.10,.24,.34),.5)); env.poly("arfl",[(xc-ra_-1.5,0),(xc+ra_+1.5,0),(xc+ra_+1.5,90),(xc-ra_-1.5,90)],-.01,P_("afl",(.34,.32,.29),.4,noise=.12,scale=1)); SH_=Boxes(); [SH_.add((xc+s*(ra_+1.6),y,2.1),(.1,4.6,3.6)) for y in np.arange(3.5,88,5.5) for s in(-1,1)]; SH_.obj("ash",E_("ash",(1,.74,.44),1.6 if NIGHT else .6))
    if NIGHT: [area((xc,y,zb),(0,0,0),8,8,900,(1,.80,.55)) for y in(6,26,46)]
    # 路面電車（緑の車体。どの車両でもない）
    def tram(x,y):
        G_=Boxes(); G_.add((x,y,1.15),(12.6,2.3,1.5)); G_.add((x,y,3.15),(12.4,2.24,.45)); G_.obj("tb",P_("trb",(.045,.20,.12),.35,spec=.6)); W3=Boxes(); W3.add((x,y,2.4),(12.3,2.2,1.15)); W3.obj("tw",E_("trw",(1,.82,.55),1.3) if NIGHT else P_("trd",(.03,.04,.05),.1,spec=1)); K_=Boxes(); [K_.add((x+q,y,2.4),(.14,2.28,1.2)) for q in np.arange(-6.1,6.3,1.75)]; K_.add((x,y,3.45),(7,1.5,.25)); K_.add((x,y,.3),(11,2.0,.4)); K_.obj("tk",P_("trk2",(.55,.54,.50),.5)); H_=Boxes(); [H_.add((x+s*6.32,y+q,1.1),(.05,.22,.18)) for s in(-1,) for q in(-.75,.75)]; H_.obj("th",E_("thl",(1,.9,.7),12 if NIGHT else 2))
    tram(13,-20.2); tram(-74,-17)
    eb.cars([(6,-12.3,PI/2),(25,-12.3,PI/2),(-58,-12.3,PI/2),(-20,-28.4,-PI/2),(34,-28.4,-PI/2),(50,-9,PI/2),(-90,-28.4,-PI/2)],4)
    T=[(x,-4.6) for x in np.arange(-22,66,9.5)]+[(x,-32.6) for x in np.arange(-120,120,10.5) if not -56<x<-22]+[(x,-4.6) for x in np.arange(-120,-50,9.5)]; env.forest([(x,y) for x,y in T],seed=4,h=(5.5,7.5),n=1500)
# ---- 4〜6階を、上下にはなして見せる
def floors(kps,n,smooth):
    W2,D=30.0,20.0; E=[]; WH_=P_("fwh",(.50,.50,.49),.7); fl=P_("ffl",(.36,.35,.34),.5,noise=.08,scale=2); K=P_("fk",(.05,.055,.062),.6); gl=glass_mat("fgl",(.80,.95,.98),.45,.05); teal=E_("fte",(.10,.72,.85),1.2); blu=E_("fbl",(.06,.30,1),1.2)
    def holder(z): e=link(bpy.data.objects.new("fh",None)); E.append((e,z)); return e
    def grab(e,before): [setattr(o,"parent",e) for o in list(bpy.context.scene.objects) if o not in before and not o.parent and o is not e]
    for f in range(3):
        e=holder(f); bf=set(bpy.context.scene.objects); B=Boxes(); B.add((0,0,-.2),(W2,D,.4)); B.obj("sl",WH_); F=Boxes(); F.add((0,0,.02),(W2-.5,D-.5,.04)); F.obj("fl",fl if f<2 else P_("ffl2",(.10,.10,.13),.35)); R_=Boxes(); R_.add((0,D/2-.1,1.5),(W2,.2,3.0)); R_.add((W2/2-.1,0,1.5),(.2,D,3.0)); R_.obj("wl",WH_ if f<2 else K); r=random.Random(f)
        if f==0:   # 4階 ラボ：海の水をつくる道具、長い机
            for i in range(6): x=-11+i*3.4; lathe("cy",[(.001,.9),(.62,.9),(.62,2.5),(.001,2.5)],E_(f"lb{i%3}",((.45,.95,.10),(.20,.85,.55),(.10,.65,.95))[i%3],.9),(x,6.8,0),32); lathe("cb",[(.72,0),(.72,.9),(.001,.9)],K,(x,6.8,0),32)
            T=Boxes(); [T.add((x,y,.85),(5.2,1.3,.1)) for x in(-9,-2,5) for y in(1.5,-3.0)]; [T.add((x+s*2.4,y,.4),(.1,1.1,.8)) for x in(-9,-2,5) for y in(1.5,-3) for s in(-1,1)]; T.obj("tb",WH_); A=Boxes(); [A.add((x+r.uniform(-2,2),y,1.1),(.5,.4,.4)) for x in(-9,-2,5) for y in(1.5,-3) for _ in range(3)]; A.obj("tk",teal); P2=Boxes(); [P2.add((12,y,1.2),(3.4,1.2,2.4)) for y in(-6,-3,0,3)]; P2.obj("pm",P_("pmm",(.30,.42,.48),.5))
        if f==1:   # 5階 水草の長い水そうと、本だなの水そう
            T=Boxes(); T.add((-3,7.6,.5),(19,2.2,1.0)); T.add((-3,7.6,2.75),(19,2.2,.5)); T.obj("nc",K); q=Boxes(); q.add((-3,7.2,1.75),(18.6,1.6,1.5)); q.obj("nw",E_("nwg",(.55,1,.85),1.0)); pm=plantmat("plf"); bs=[bushclump("fb",1,.7,500,(.03,.12,.012),(.16,.40,.05),pm,.06)]; P3=np.array([(r.uniform(-12,6),6.35,1.0) for _ in range(46)]); scatter("fbs",P3,np.array([r.uniform(.5,1.5) for _ in range(46)]),bs,46)
            S=Boxes(); G2=Boxes(); G3=Boxes()
            for k,y in enumerate((1.8,-1.8,-5.4)):
                for i in range(9): x=-12+i*2.2; S.add((x,y,1.1),(.1,.9,2.2)); 
                for z in(.08,.78,1.48,2.18): S.add((-12+8.8,y,z),(17.7,.9,.09))
                for i in range(8):
                    for j in range(3): (G2 if (i+j+k)%2 else G3).add((-12+i*2.2+1.1,y,.45+.70*j),(1.9,.55,.50))
            S.obj("sh",WH_); G2.obj("g2",E_("g2",(.35,.80,1),.9)); G3.obj("g3",P_("g3",(.30,.17,.08),.7)); C2=Boxes(); [C2.add((11,y,.75),(2.6,1.4,.1)) for y in(-6,-2,2)]; [C2.add((11,y,.35),(.2,.2,.7)) for y in(-6,-2,2)]; C2.obj("cw",P_("cwd",(.30,.17,.09),.5))
        if f==2:   # 6階 ペンギン・クラゲ・映像の海
            a=np.linspace(-1.05,1.05,40); grid("scr",np.array([[[-8.6+5.4*math.sin(q),2.2+5.4*math.cos(q),z] for q in a] for z in(0.1,3.0)]),E_("scr",(.03,.28,.95),1.1)); lathe("scf",[(.001,.06),(5.2,.06)],E_("scf",(.02,.16,.55),.9),(-8.6,2.2,0),48); [hexS(x,y,r) for x,y in [(2.0+i*1.55,2.0+(j+(i%2)*.5)*1.80) for i in range(6) for j in range(3)]]; Tn=Boxes(); Tn.add((5.9,-.5,.75),(10.4,2.0,1.5)); Tn.obj("pt",E_("ptt",(.06,.62,.72),.9)); [penguin((2.0+i*1.55,2.0+(j+(i%2)*.5)*1.80,r.choice((.5,.8))+.02),r.uniform(-60,60),scale=2.0,seed=i) for i,j in((0,1),(1,0),(2,1),(3,0),(3,2),(4,1),(5,1))]
            J=Boxes(); J.add((-8.5,-7.4,1.5),(9,.5,2.2)); J.obj("jt",blu); J2=Boxes(); J2.add((-8.5,-7.2,1.5),(9.8,.4,3.0)); J2.obj("jk",K); q=random.Random(3); Jp=[jellyproto("jf0",1)]; [jellyput(Jp[0],(-8.5+q.uniform(-4.2,4.2),-7.75,1.5+q.uniform(-.9,.9)),q.uniform(.22,.36),q) for _ in range(26)]; C3=Boxes(); [C3.add((x,-6.5,.75),(1.3,1.3,.08)) for x in(3,6.5,10)]; [C3.add((x,-6.5,.37),(.14,.14,.7)) for x in(3,6.5,10)]; C3.obj("cw",P_("cwd",(.30,.17,.09),.5)); CC=Boxes(); CC.add((12.6,-5.2,.6),(2.2,5,1.2)); CC.obj("cc",E_("cof",(1,.66,.32),.7))
        for x,y in [(r.uniform(-12,12),r.choice((-8.6,-.1,3.9) if f<2 else (-3.4,-4.2))) for _ in range(5)]: env.people([(x,y,.05)],seed=int(abs(x*10)))
        bpy.context.view_layer.update(); grab(e,bf)
    env.poly("fg",[(-400,-400),(400,-400),(400,400),(-400,400)],-1.2,P_("fgr",(.10,.14,.18),.6))
    for i in range(-1,n+2):
        t=i/kps
        for e,f in E: e.location=(0,0,f*(3.3+6.4*smooth((t-.45)/1.1))); e.keyframe_insert("location",frame=i+1)
def hexS(x,y,r):
    a=np.arange(6)*PI/3; h=r.choice((.5,.5,.8)); mesh_obj("hs",[(x+.95*math.cos(q),y+.95*math.sin(q),z) for z in(0,h) for q in a],[tuple(range(6,12))]+[(i,(i+1)%6,6+(i+1)%6,6+i) for i in range(6)],P_("hsm",(.50,.26,.56),.7))
def jellyput(co,p,s,r): e=link(bpy.data.objects.new("jl",None)); e.instance_type="COLLECTION"; e.instance_collection=co; e.location=p; e.scale=(s,)*3; e.rotation_euler=(r.gauss(0,.9),r.gauss(0,.7),r.random()*6.28)

def sit(loc,az,c,seed=1,h=1.66):
    """いすにすわる後ろ姿。"""
    b=set(bpy.context.scene.objects); e=kid((0,0,0),0,h,c,seed=seed); [bpy.data.objects.remove(o) for o in list(bpy.context.scene.objects) if o not in b and o.name.split(".")[0] in("lg","sh")]; pn=P_(f"kp{seed}",(.03,.035,.055),.85); k=h/1.7; L=[]
    for s_ in(-1,1): L+=[tube("lg",[(s_*.09,.0,.84),(s_*.10,.25,.845),(s_*.11,.43,.83)],[.085,.075,.062],pn,16),tube("lg",[(s_*.11,.43,.84),(s_*.11,.45,.60),(s_*.11,.43,.42)],[.062,.055,.045],pn,16)]
    bpy.context.view_layer.update(); [setattr(o,"parent",e) for o in list(bpy.context.scene.objects) if o not in b and o is not e and not o.parent]; e.location=(loc[0],loc[1],loc[2]-.36*k); e.rotation_euler[2]=math.radians(az); return e
