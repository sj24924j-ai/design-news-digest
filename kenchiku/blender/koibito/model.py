"""19本目 白い恋人パーク：時計塔と、イギリス風の街なみの中庭。写真を見て似せた形で、図面どおりではない。建物の数・広さ・人形の形・館内は、ふんいきを合わせた作り物。店の印（ロゴ）や缶の絵がらは入れない。
座標：中庭のまん中が (0,0)。北(+y)に時計塔、東(+x)に木組みの家、奥に赤れんがの工場。単位 m。"""
import math,random,os
import numpy as np
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
ro=_load("royce"); ao=ro.ao; eb=ro.eb; P_,E_,area=eb.P_,eb.E_,eb.area; kid,lathe,body,oak=ao.kid,ao.lathe,ao.body,ro.oak
NIGHT=False; PI=math.pi
def begin(): ro.NIGHT=NIGHT; ro.begin()
def brick(nm,c1,c2,mo=(.50,.45,.38),w=.23,h=.075):
    """れんが：uv（m）で積む。"""
    n=NT(nm); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(*c1,1),"Color2":(*c2,1),"Mortar":(*mo,1),"Scale":1.0,"Mortar Size":.008,"Mortar Smooth":.2,"Brick Width":w,"Row Height":h,"Bias":0.0}); z=n.n("TexNoise",{"Vector":n.n("NewGeometry").outputs["Position"],"Scale":.8,"Detail":6.0}).outputs[0]; k=n.mix(1.0,b.outputs["Color"],n.ramp(z,[(.3,(.80,.80,.80)),(.7,(1.14,1.13,1.11))]),"MULTIPLY"); n.bsdf(color=k,rough=.8,normal=n.n("Bump",{"Height":b.outputs["Fac"],"Strength":.4,"Distance":.01,"Invert":True} if 0 else {"Height":n.math("SUBTRACT",1.0,b.outputs["Fac"]),"Strength":.45,"Distance":.01}).outputs[0]); return n.m
def red(): return brick("bkr",(.33,.125,.075),(.46,.20,.12))
def yel(): return brick("bky",(.47,.355,.215),(.58,.46,.30))
def pink(): return brick("bkp",(.50,.20,.155),(.62,.30,.235))
def cream(): return P_("crm",(.66,.62,.53),.6,noise=.06,scale=2)
def iron(): return P_("irn",(.022,.040,.036),.4,.5)
def pane(): return E_("pnl",(1,.72,.40),1.5) if NIGHT else P_("pnd",(.035,.050,.060),.08,.2,spec=.8)
class Kit:
    """壁の向きにあわせて、同じ部品を置く道具。"""
    def __init__(s): s.B={}
    def box(s,k,M,c,z): s.B.setdefault(k,Boxes()).add(tuple(M@Vector(c)),z,rot=M.to_3x3())
    def win(s,M,x,z,w,h,arch=True,cols=2,rows=3,fr="cream"):
        """窓：わく・さん・ガラス。M は壁の面（x 右、y 奥、z 上）。"""
        s.box("pane",M,(x,-.02,z+h/2),(w,.04,h)); [s.box(fr,M,(x+e*(w/2+.06),-.06,z+h/2),(.14,.16,h+.1)) for e in(-1,1)]; s.box(fr,M,(x,-.09,z-.06),(w+.42,.24,.13)); [s.box("white",M,(x-w/2+w*i/cols,-.06,z+h/2),(.05,.06,h)) for i in range(0,cols+1)]; [s.box("white",M,(x,-.06,z+h*i/rows),(w,.06,.045)) for i in range(0,rows+1)]
        if arch:
            n=9
            for i in range(n): a=PI*(i+.5)/n; r=w/2+.07; c=M@Vector((x+r*math.cos(a),-.06,z+h+r*.62*math.sin(a))); s.B.setdefault(fr,Boxes()).add(tuple(c),(r*PI/n*1.05,.16,.17),rot=M.to_3x3()@Matrix.Rotation(-(a-PI/2)*.8,3,'Y'))
            [s.box("pane",M,(x,-.01,z+h+w*.31*(i+.5)/5),(w*math.sqrt(1-((i+.5)/5)**2),.03,w*.066)) for i in range(5)]
        else: s.box(fr,M,(x,-.07,z+h+.08),(w+.36,.20,.17))
    def done(s,mats):
        for k,b in s.B.items(): b.obj("k_"+k,mats[k])
def face(p,az): return Matrix.Translation(p)@Matrix.Rotation(math.radians(az),4,'Z')
def mats(): return dict(cream=cream(),pane=pane(),white=P_("wht",(.68,.67,.63),.5),red=red(),yel=yel(),pink=pink(),black=P_("bbm",(.026,.022,.019),.6,noise=.3,scale=8),plas=P_("pls",(.66,.625,.54),.85,noise=.08,scale=2),iron=iron(),slate=P_("slt",(.085,.090,.10),.6,noise=.25,scale=3),green=P_("grn",(.018,.060,.045),.4),roof=P_("rof",(.20,.085,.055),.7,noise=.25,scale=3))
TX,TY=0.0,16.0; RB=5.6; ZB=9.0   # 時計塔のまん中、人形の舞台の半径と高さ
def tower(K,ivy=True):
    M0=face((0,0,0),0); K.box("yel",M0,(TX,TY+2.5,4.5),(34,12,9)); K.box("cream",M0,(TX,TY+2.5,9.15),(34.7,12.7,.34)); K.box("slate",M0,(TX,TY+2.5,9.5),(33,11.4,.5)); K.box("cream",M0,(TX,TY+2.5,4.55),(34.25,12.25,.22)); K.box("cream",M0,(TX,TY+2.5,.25),(34.3,12.3,.5)); F=face((0,TY-3.5,0),0)
    for x in(-14.6,-11.2,-7.9,7.9,11.2,14.6): K.win(F,x,1.0,1.25,2.2); K.win(F,x,5.5,1.15,1.9)
    for s,a in((-1,-90),(1,90)): G=face((s*17,TY+2.5,0),a); [K.win(G,x,z,1.2,2.0) for x in(-3.5,0,3.5) for z in(1.0,5.5)]
    K.box("cream",F,(0,-.15,1.9),(3.6,.5,3.8)); K.box("green",F,(0,-.42,1.5),(2.3,.10,3.0)); [K.box("cream",F,(s*1.55,-.6,1.9),(.40,.5,3.8)) for s in(-1,1)]; K.box("cream",F,(0,-.55,3.95),(4.2,.9,.35))
    for a in np.linspace(-62,62,5):
        if abs(a)<5: continue
        G=Matrix.Translation((TX,TY-1.0,0))@Matrix.Rotation(math.radians(a),4,'Z')@Matrix.Translation((0,-4.55,0)); K.win(G,0,5.6,1.0,1.8)
    t=np.linspace(-PI,0,61); cy=TY-1.0; ring=lambda r,z:[(TX+r*math.cos(a),cy+r*math.sin(a),z) for a in t]
    grid("tb",np.array([ring(4.5,0),ring(4.5,ZB-.6)]),yel_cyl(),smooth=True); cr=cream(); grid("tc",np.array([ring(4.5,ZB-1.1),ring(5.0,ZB-.8),ring(5.95,ZB-.35),ring(6.05,ZB),ring(6.05,ZB+.42),ring(5.9,ZB+.46),ring(0.05,ZB+.46)]),cr,smooth=False); grid("td",np.array([ring(.05,ZB+3.1),ring(5.9,ZB+3.1),ring(6.0,ZB+3.15),ring(6.0,ZB+3.55),ring(6.2,ZB+3.7),ring(6.2,ZB+4.05),ring(5.7,ZB+4.15),ring(.05,ZB+4.15)]),cr,smooth=False)
    b=TY-1.2; w=5.2; SH=face((TX,b,0),0); K.box("red",SH,(0,0,ZB+4.1+3.9),(w,w,7.8)); Z1=ZB+11.9; K.box("cream",SH,(0,0,Z1+.2),(w+.7,w+.7,.42)); K.box("red",SH,(0,0,Z1+2.9),(w-.3,w-.3,5.2)); K.box("cream",SH,(0,0,Z1+5.6),(w+.5,w+.5,.40)); K.box("cream",SH,(0,0,Z1+6.0),(w+1.0,w+1.0,.34)); K.box("red",SH,(0,0,Z1+6.8),(w-.9,w-.9,1.3)); K.box("cream",SH,(0,0,Z1+7.55),(w-.4,w-.4,.26))
    for z in np.arange(ZB+4.5,Z1,.9): [K.box("cream",SH,(sx*(w/2-.22),sy*(w/2-.22),z),(.56,.56,.42)) for sx in(-1,1) for sy in(-1,1)]
    for z in np.arange(Z1+.7,Z1+5.3,.8): [K.box("cream",SH,(sx*(w/2-.36),sy*(w/2-.36),z),(.54,.54,.38)) for sx in(-1,1) for sy in(-1,1)]
    for a in(0,90,180,270):
        G=SH@Matrix.Rotation(math.radians(a),4,'Z')@Matrix.Translation((0,-w/2,0)); [K.win(G,x,ZB+5.2,.85,2.1) for x in(-1.0,1.0)]; K.box("cream",G,(0,-.05,ZB+8.6),(w,.16,.24)); [K.win(G,x,ZB+9.0,.80,1.5) for x in(-1.0,1.0)]; clock(SH@Matrix.Rotation(math.radians(a),4,'Z')@Matrix.Translation((0,-w/2+.13,Z1+2.9)))
        [K.box("iron",SH@Matrix.Rotation(math.radians(a),4,'Z'),(x,-2.2,Z1+8.1),(.05,.05,.9)) for x in np.arange(-2.2,2.3,.4)]; K.box("iron",SH@Matrix.Rotation(math.radians(a),4,'Z'),(0,-2.2,Z1+8.55),(4.5,.07,.07))
    if ivy: climb()
def yel_cyl():
    n=NT("byc"); p=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}); a=n.math("MULTIPLY",n.math("ARCTAN2",n.math("SUBTRACT",p.outputs[1],TY-1.0),p.outputs[0]),4.5); b=n.n("TexBrick",{"Vector":n.n("CombineXYZ",{0:a,1:p.outputs[2]}).outputs[0],"Color1":(.47,.355,.215,1),"Color2":(.58,.46,.30,1),"Mortar":(.50,.45,.38,1),"Scale":1.0,"Mortar Size":.008,"Brick Width":.23,"Row Height":.075}); n.bsdf(color=b.outputs["Color"],rough=.8); return n.m
def clock(M):
    """白い文字盤の時計（10時すぎ）。"""
    def L(nm,pr,m): o=lathe(nm,pr,m,(0,0,0),72); o.matrix_world=M@Matrix.Rotation(PI/2,4,'X'); return o
    L("ck",[(.001,.10),(1.42,.10),(1.42,.02)],E_("ckl",(1,.90,.70),1.5) if NIGHT else P_("ckw",(.74,.72,.66),.4)); L("cr",[(1.40,.0),(1.40,.17),(1.60,.20),(1.72,.14),(1.74,.0)],P_("crg",(.05,.05,.05),.4,.4)); B=Boxes(); R=M.to_3x3()
    for i in range(12): a=i*PI/6; B.add(tuple(M@Vector((1.16*math.sin(a),-.12,1.16*math.cos(a)))),(.075 if i%3 else .13,.03,.28),rot=R@Matrix.Rotation(a,3,'Y'))
    for a,l,w in((math.radians(305),.72,.11),(math.radians(48),1.08,.075)): B.add(tuple(M@Vector((l*.42*math.sin(a),-.15,l*.42*math.cos(a)))),(w,.03,l),rot=R@Matrix.Rotation(a,3,'Y'))
    B.obj("ckh",P_("blk",(.015,.015,.015),.5))
def climb():
    """壁をおおう緑のツタ。"""
    r=random.Random(3); V=[];F=[]; from mathutils import noise as nz
    def put(p,nn,s):
        u=Vector((0,0,1)).cross(nn).normalized(); d=(Vector((0,0,-1))+u*r.gauss(0,.5)+nn*r.uniform(.1,.7)).normalized(); w=d.cross(nn).normalized(); q=p+nn*r.uniform(.02,.16); b=len(V); V.extend([tuple(q),tuple(q+d*s*.45-w*s*.42),tuple(q+d*s),tuple(q+d*s*.45+w*s*.42)]); F.append((b,b+1,b+2,b+3))
    n=0
    while n<52000:
        if r.random()<.62: x=r.uniform(-17,17); z=r.uniform(0,9); 
        else: x=None
        if x is not None:
            if abs(x)<4.4: continue
            d=nz.noise(Vector((x*.22,z*.20,3)))*1.3+.75-.085*z+.02*abs(x); 
            if r.random()>d*1.5 or any(abs(x-c)<.66 and (1.0<z<3.5 or 5.5<z<7.6) for c in(-14.6,-11.2,-7.9,7.9,11.2,14.6)): continue
            put(Vector((x,TY-3.5,z)),Vector((0,-1,0)),r.uniform(.14,.25))
        else:
            a=r.uniform(-PI,0); z=r.uniform(0,ZB-.5); d=nz.noise(Vector((a*1.6,z*.28,8)))*1.2+.95-.05*z
            if r.random()>d*1.4: continue
            g=math.degrees(a)+90
            if any(abs(g-c)<7.5 and 5.5<z<7.7 for c in(-62,-31,31,62)) or (abs(g)<26 and z<4.2): continue
            nn=Vector((math.cos(a),math.sin(a),0)); put(Vector((TX,TY-1.0,z))+nn*4.5,nn,r.uniform(.14,.25))
        n+=1
    m=NT("ivy"); q=m.n("NewGeometry").outputs["Random Per Island"]; c=m.ramp(q,[(0,(.022,.060,.014)),(.5,(.050,.125,.025)),(.9,(.10,.20,.04)),(1,(.20,.24,.05))]); c=m.mix(.62,c,(.50,.52,.56)) if NIGHT else c; m.bsdf(color=c,rough=.5,spec=.35); mesh_obj("ivy",V,F,m.m,smooth=False)
# ---- からくり人形
def doll(kind,seed=0):
    """人形：コックさんと、太鼓のクマと、ウサギ。"""
    e=link(bpy.data.objects.new("dl",None)); b=set(bpy.context.scene.objects); w=P_("dlw",(.76,.74,.69),.45); sk=P_("dls",(.72,.43,.30),.5); k=P_("blk",(.015,.015,.015),.5); rd=P_("dlr",(.56,.040,.035),.4); bn=P_("dlb",(.25,.125,.055),.6,noise=.1,scale=8); gd=P_("gld",(.66,.45,.16),.3,.9); nv=P_("dln",(.030,.055,.22),.5); ct=(w,rd,nv,w)[seed%4]
    def ball(c,r,m,s=(1,1,1)): o=lathe("bl",[(r*math.sin(a)+.0005,-r*math.cos(a)) for a in np.linspace(0,PI,16)],m,c,28); o.scale=s; return o
    if kind=="chef":
        lathe("bd",[(.001,.0),(.20,.0),(.23,.06),(.24,.35),(.25,.62),(.22,.86),(.13,1.0),(.001,1.02)],w if seed%2==0 else ct,(0,0,.42),30); [lathe("lg",[(.001,0),(.10,0),(.10,.46),(.001,.46)],(k,nv)[seed%2],(s*.11,0,0),18) for s in(-1,1)]; ball((0,0,1.62),.215,sk); ball((0,-.20,1.60),.040,sk); [ball((s*.082,-.195,1.66),.026,k) for s in(-1,1)]; [ball((s*.135,-.155,1.575),.042,P_("dlc",(.74,.25,.20),.6),(1,.5,.8)) for s in(-1,1)]; lathe("ht",[(.205,1.72),(.21,1.74),(.20,1.96),(.24,2.00),(.285,2.10),(.27,2.22),(.17,2.28),(.001,2.29)],w,(0,0,0),30); [tube("am",[(s*.22,0,1.33),(s*.34,-.10,1.18),(s*.24,-.30,1.22)],[.072,.066,.058],w if seed%2==0 else ct,14) for s in(-1,1)]; [ball((s*.22,-.33,1.23),.060,sk) for s in(-1,1)]; [ball((0,-.245,z),.018,k) for z in(.85,1.05,1.22)]
        if seed%3==0: tube("wh",[(.22,-.34,1.15),(.24,-.36,1.45)],.016,oak("ok1",(.4,.25,.13)),10); [tube("wr",[(.24,-.36,1.44),(.24+.07*math.cos(a),-.36+.07*math.sin(a),1.58),(.24,-.36,1.72)],.006,P_("slv",(.6,.6,.6),.2,.9),8) for a in np.linspace(0,PI*2,7)[:-1]]
        elif seed%3==1: lathe("pl",[(.001,1.30),(.22,1.30),(.26,1.33)],P_("slv",(.6,.6,.6),.2,.9),(0,-.42,0),36); lathe("ck",[(.001,1.52),(.15,1.50),(.17,1.46),(.17,1.33)],P_("ckk",(.76,.70,.56),.4),(0,-.42,0),36); ball((0,-.42,1.555),.040,rd)
        else: lathe("bw",[(.001,1.16),(.09,1.17),(.19,1.30),(.20,1.36),(.185,1.36),(.08,1.20)],nv,(0,-.40,0),36)
    elif kind=="bear":
        lathe("bb",[(.001,.0),(.24,.02),(.33,.25),(.32,.55),(.20,.85),(.001,.92)],bn,(0,0,.28),30); [lathe("bg",[(.001,0),(.13,0),(.12,.38),(.001,.40)],bn,(s*.16,0,0),18) for s in(-1,1)]; ball((0,0,1.38),.27,bn); [ball((s*.19,0,1.60),.085,bn) for s in(-1,1)]; ball((0,-.23,1.31),.115,P_("dlm",(.58,.40,.24),.6),(1,.8,.8)); ball((0,-.325,1.345),.038,k); [ball((s*.095,-.235,1.445),.026,k) for s in(-1,1)]; [tube("am",[(s*.27,0,1.02),(s*.36,-.20,.92),(s*.20,-.42,1.00)],[.085,.078,.072],bn,14) for s in(-1,1)]; o=lathe("dr",[(.001,-.16),(.28,-.16),(.30,-.15),(.30,.15),(.28,.16),(.001,.16)],rd,(0,-.56,.74),40); o.rotation_euler[0]=PI/2; [setattr(lathe("dh",[(.001,0),(.272,0),(.272,.012)],P_("dhw",(.74,.70,.60),.5),(0,-.56-.165*(1 if q else -1)+(0 if q else 0),.74),40),"rotation_euler",(PI/2,0,0)) for q in(1,0)]; [setattr(lathe("dg",[(.298,-.02),(.312,-.02),(.312,.02),(.298,.02)],gd,(0,-.56+y,.74),40),"rotation_euler",(PI/2,0,0)) for y in(-.13,.13)]; [tube("st",[(s*.18,-.48,1.00),(s*.07,-.70,1.10)],.014,w,8) for s in(-1,1)]
    else:
        lathe("rb",[(.001,0),(.19,.02),(.24,.28),(.20,.62),(.11,.78),(.001,.80)],rd,(0,0,.34),30); [lathe("rl",[(.001,0),(.08,0),(.08,.38),(.001,.4)],w,(s*.10,0,0),16) for s in(-1,1)]; ball((0,0,1.32),.20,w); [tube("er",[(s*.075,0,1.48),(s*.10,.02,1.70),(s*.13,.03,1.92)],[.050,.062,.030],w,14) for s in(-1,1)]; [ball((s*.07,-.178,1.36),.022,k) for s in(-1,1)]; ball((0,-.20,1.30),.022,P_("dlp",(.8,.3,.3),.5)); [tube("am",[(s*.19,0,1.04),(s*.28,-.16,.98),(s*.09,-.34,1.10)],[.055,.050,.045],w,12) for s in(-1,1)]; tube("tr",[(0,-.24,1.24),(0,-.62,1.28)],.016,gd,12); lathe("tb",[(.016,0),(.03,.06),(.085,.14),(.080,.14),(.02,.05)],gd,(0,-.60,1.28),24).rotation_euler=(PI/2,0,0)
    bpy.context.view_layer.update(); [setattr(o,"parent",e) for o in list(bpy.context.scene.objects) if o not in b and o is not e and not o.parent]; return e
def stage(kps=None,n=0,smooth=None,gap=False):
    """人形の舞台：曲がったガラスの中で、行列がまわる。"""
    cy=TY-1.0; zf=ZB+.46; bg=P_("stb",(.30,.045,.050),.7); t=np.linspace(-PI,0,61); rg=lambda r,z:[(TX+r*math.cos(a),cy+r*math.sin(a),z) for a in t]; grid("sb",np.array([rg(3.45,zf),rg(3.45,ZB+3.1)]),bg); K=Boxes(); ir=iron()
    for a in np.linspace(-PI,0,13): K.add((TX+5.82*math.cos(a),cy+5.82*math.sin(a),zf+1.3),(.10,.10,2.65),rot=a)
    K.obj("sm",ir); grid("sg",np.array([rg(5.80,zf),rg(5.80,ZB+3.1)]),glass_mat("sgl",(.97,.99,.98),.22,.015)); V=[];F=[]; q=[]   # 豆電球
    for a in np.linspace(-PI,0,10):
        c,s=math.cos(a),math.sin(a); q+=[(TX+3.52*c-s*.55*math.cos(u),cy+3.52*s+c*.55*math.cos(u),zf+1.55+.62*math.sin(u)) for u in np.linspace(0,PI,11)]+[(TX+3.52*c-s*e,cy+3.52*s+c*e,zf+z) for e in(-.55,.55) for z in np.arange(.15,1.55,.155)]
    q+=[(TX+5.55*math.cos(a),cy+5.55*math.sin(a),ZB+3.0) for a in np.linspace(-PI,0,90)]; bulbs("bu",q,.030,(1,.74,.36),14 if NIGHT else 26); D=Boxes(); [D.add((TX+3.47*math.cos(a),cy+3.47*math.sin(a),zf+1.05),(.03,1.02,2.1),rot=a) for a in np.linspace(-PI,0,10)]; D.obj("sd",P_("sdd",(.10,.018,.022),.7))
    [area((TX+4.7*math.cos(a),cy+4.7*math.sin(a),ZB+2.95),(0,0,0),.9,.9,62,(1,.86,.66)) for a in np.linspace(-PI+.25,-.25,7)]; L=[("chef",0),("bear",0),("chef",1),("rabbit",0),("chef",2),("chef",3),("bear",0),("chef",4),("rabbit",0),("chef",5),("chef",6),("bear",0)]; O=[]
    for i,(k,s) in enumerate(L):
        if gap and 4<=i<=6: continue
        e=doll(k,s); e.scale=(.98,)*3; O.append((e,-PI+.02+i*.285))
    w=.17
    for f in(range(-1,n+2) if kps else(0,)):
        tt=f/kps if kps else 0
        for j,(e,a0) in enumerate(O):
            a=a0+w*tt; hop=.055*abs(math.sin(tt*5.2+j*1.3)); e.location=(TX+4.72*math.cos(a),cy+4.72*math.sin(a),zf+hop); e.rotation_euler=(0,.05*math.sin(tt*5.2+j*1.3),a+PI/2+.22*math.sin(tt*2.6+j))
            if kps: e.keyframe_insert("location",frame=f+1); e.keyframe_insert("rotation_euler",frame=f+1)
def pop(kps,n,smooth):
    """まん中の扉が開いて、コックさんが出てくる。"""
    cy=TY-1.0; zf=ZB+.46; e=doll("chef",0); e.scale=(1.06,)*3; H=[]
    for s in(-1,1): h=link(bpy.data.objects.new("dh",None)); h.location=(TX+s*.52,cy-3.50,zf); B=Boxes(); B.add((-s*.255,-.02,1.05),(.50,.05,2.08)); o=B.obj("dv",P_("dvg",(.62,.43,.17),.35,.6)); o.parent=h; H.append((h,s))
    for f in range(-1,n+2):
        t=f/kps; d=smooth((t-.15)/.55); g=smooth((t-.55)/1.0); e.location=(TX,cy-3.2-1.75*g,zf+.05*abs(math.sin(t*7))*g); e.rotation_euler=(0,.07*math.sin(t*6)*g,.30*math.sin(max(0,t-1.5)*3.2)); e.keyframe_insert("location",frame=f+1); e.keyframe_insert("rotation_euler",frame=f+1)
        for h,s in H: h.rotation_euler[2]=-s*1.9*d*-1*-1; h.keyframe_insert("rotation_euler",frame=f+1)
def bulbs(nm,P,d,c,e):
    """小さな電球をたくさん。"""
    V=[];F=[]
    for x,y,z in P: b=len(V); V+=[(x-d,y,z),(x,y-d,z),(x+d,y,z),(x,y+d,z),(x,y,z-d),(x,y,z+d)]; F+=[(b,b+1,b+5),(b+1,b+2,b+5),(b+2,b+3,b+5),(b+3,b,b+5),(b+1,b,b+4),(b+2,b+1,b+4),(b+3,b+2,b+4),(b,b+3,b+4)]
    m=E_(nm+"e",c,e); mesh_obj(nm,V,F,m,smooth=False)
# ---- 木組みの家と、赤れんがの工場
def tudor(K,x,y,az,w=8.5,h=7.2,seed=0,jut=.5):
    """黒い木組みと白いしっくい、とがった屋根。正面は M の -y 側。"""
    M=face((x,y,0),az); D=9.0; r=random.Random(seed); K.box("red",M,(0,D/2,1.7),(w,D,3.4)); K.box("plas",M,(0,D/2-jut/2,3.4+(h-3.4)/2),(w,D+jut,h-3.4)); f=-jut-.05; bl="black"; K.box(bl,M,(0,-jut/2,3.42),(w+.2,jut+.3,.30)); K.box(bl,M,(0,f,h-.10),(w+.1,.16,.26)); K.box(bl,M,(0,f,5.25),(w,.12,.20))
    for i in range(9): K.box(bl,M,(-w/2+.1+(w-.2)*i/8,f,(3.5+h)/2),(.20,.12,h-3.5))
    for i in range(8):
        a,b=-w/2+.1+(w-.2)*i/8,-w/2+.1+(w-.2)*(i+1)/8
        if i in(2,5): continue
        for z0 in(3.6,5.35): c=((a+b)/2,f+.02,z0+.78); L=math.hypot(b-a,1.5); s=1 if (i+int(z0))%2 else -1; K.B.setdefault(bl,Boxes()).add(tuple(M@Vector(c)),(L,.09,.15),rot=M.to_3x3()@Matrix.Rotation(-s*math.atan2(1.5,b-a),3,'Y'))
    for xx in(-w*.187,w*.187): K.win(M@Matrix.Translation((0,f,0)),xx,3.75,w/8*.86,1.3,False,3,3,"black"); K.win(M@Matrix.Translation((0,f,0)),xx,5.45,w/8*.86,1.25,False,3,3,"black")
    H=w*.62; n=14   # 三角の妻
    for i in range(n): zz=h+H*(i+.5)/n; ww=w*(1-(i+.5)/n); K.box("plas",M,(0,D/2-jut/2,zz),(ww,D+jut-.02,H/n))
    for s in(-1,1):
        L=math.hypot(w/2+.5,H*(w/2+.5)/(w/2)); a=math.atan2(H,w/2); c=M@Vector((s*(w/4+.18),D/2-jut/2-.1,h+H/2-.05+.12)); K.B.setdefault("roof",Boxes()).add(tuple(c),(L,D+jut+1.0,.16),rot=M.to_3x3()@Matrix.Rotation(s*a,3,'Y')); c=M@Vector((s*(w/4+.18),-jut-.55,h+H/2-.02)); K.B.setdefault(bl,Boxes()).add(tuple(c),(L,.14,.34),rot=M.to_3x3()@Matrix.Rotation(s*a,3,'Y'))
        for q in(.28,.55): K.B.setdefault(bl,Boxes()).add(tuple(M@Vector((s*w*.20*(1-q*.6),f-.0,h+H*(.16+q*.30)))),(.14,.10,H*.34),rot=M.to_3x3()@Matrix.Rotation(-s*.45,3,'Y'))
    K.box(bl,M,(0,f,h+H*.40),(.18,.11,H*.80)); K.box(bl,M,(0,f,h+H*.30),(w*.68,.11,.16)); K.box(bl,M,(0,f,h+H*.58),(w*.40,.11,.14))
    # 1階の店さき
    K.box("green",M,(0,-.10,3.05),(w-.5,.30,.55)); [K.box("green",M,(xx,-.06,1.45),(.22,.22,2.9)) for xx in(-w/2+.35,-w*.17,w*.17,w/2-.35)]; [K.box("pane",M,(xx,-.03,1.75),(w*.30,.06,1.9)) for xx in(-w*.325,w*.325)]; [K.box("green",M,(xx,-.06,.40),(w*.30,.16,.80)) for xx in(-w*.325,w*.325)]; K.box("green",M,(0,-.04,1.3),(w*.27,.10,2.6)); K.box("pane",M,(0,-.10,1.65),(w*.20,.04,1.5)); [K.box("green",M,(xx+dx,-.08,1.75),(.05,.05,1.9)) for xx in(-w*.325,w*.325) for dx in(-.5,0,.5)]
    if seed%2: K.B.setdefault("awn",Boxes()).add(tuple(M@Vector((0,-.85,2.75))),(w-.6,1.6,.05),rot=M.to_3x3()@Matrix.Rotation(.30,3,'X'))
    G=M@Matrix.Translation((w*.30,D*.5,h+H*.45)); K.box("red",G,(0,0,1.3),(.9,.9,3.6)); K.box("cream",G,(0,0,3.1),(1.1,1.1,.2))
def factory(K):
    M=face((0,38,0),0); K.box("pink",M,(4,8,9),(86,16,18)); K.box("cream",M,(4,-.1,18.2),(86.8,.9,.5)); [K.box("cream",M,(4,-.06,z),(86.1,.16,.26)) for z in(4.6,9.2,13.6)]
    for x in np.arange(-36,46,4.1): [K.win(M,x,z,1.5,2.4,True,2,3) for z in(5.6,10.2)]; K.win(M,x,14.5,1.5,1.9,False,2,2)
    for x in np.arange(-34,47,12.3): K.box("pink",M,(x,-.35,9.6),(1.3,.8,19.2)); K.box("cream",M,(x,-.35,19.4),(1.6,1.1,.3))
    for x,h in((26,24),(-24,22)): lathe("tr",[(3.2,0),(3.2,h),(3.5,h+.1),(3.5,h+.5),(3.3,h+.55)],P_("trb",(.56,.25,.19),.8,noise=.15,scale=3),(x,37,0),40); lathe("tc",[(3.7,h+.5),(1.7,h+3.6),(.08,h+7.6),(.001,h+8.6)],P_("trc",(.10,.20,.17),.5,.3),(x,37,0),40); [K.win(Matrix.Translation((x,37,0))@Matrix.Rotation(math.radians(a),4,'Z')@Matrix.Translation((0,-3.2,0)),0,h-4,.9,2.0) for a in(-60,-20,20,60)]
def paving():
    n=NT("pvb"); p=n.n("NewGeometry").outputs["Position"]; b=n.n("TexBrick",{"Vector":p,"Color1":(.30,.135,.095,1),"Color2":(.43,.22,.15,1),"Mortar":(.27,.23,.20,1),"Scale":1.0,"Mortar Size":.006,"Brick Width":.22,"Row Height":.11}); z=n.n("TexNoise",{"Vector":p,"Scale":.5,"Detail":5.0}).outputs[0]; n.bsdf(color=n.mix(1.0,b.outputs["Color"],n.ramp(z,[(.3,(.82,.82,.82)),(.7,(1.12,1.12,1.1))]),"MULTIPLY"),rough=.75); return n.m
SNOW=(.72,.75,.80)
def snowmat(): return P_("snw",SNOW,.75,noise=.05,scale=3,bump=.15)
def lamp(x,y):
    i=iron(); lathe("lp",[(.16,0),(.18,.25),(.09,.40),(.055,.60),(.045,3.1),(.08,3.2),(.05,3.3)],i,(x,y,0),20); lathe("lg",[(.10,3.32),(.19,3.75),(.10,3.95)],E_("lgl",(1,.76,.42),14 if NIGHT else .8),(x,y,0),6); lathe("lt",[(.24,3.75),(.12,3.98),(.03,4.10),(.02,4.25),(.001,4.27)],i,(x,y,0),12); NIGHT and area((x,y,3.2),(0,0,0),.4,.4,55,(1,.74,.42))
def bus(x,y,az):
    """赤い2階建てバス。"""
    e=link(bpy.data.objects.new("bus",None)); b=set(bpy.context.scene.objects); rd=P_("bsr",(.50,.018,.020),.25,spec=.6); gl=E_("bsl",(1,.76,.42),1.2) if NIGHT else P_("bsg",(.04,.055,.065),.06,.2,spec=.9); cr=cream(); k=P_("blk",(.015,.015,.015),.5); B=Boxes(); B.add((0,0,2.30),(8.3,2.45,3.75)); o=B.obj("bb",rd); o.modifiers.new("b","BEVEL").width=.28; o.modifiers["b"].segments=5; W=Boxes(); S=Boxes()
    for xx in np.arange(-3.3,3.4,1.1): W.add((xx,0,3.45),(.94,2.49,.72)); xx<2.6 and W.add((xx,0,1.95),(.94,2.49,.78))
    for z in(3.45,1.95): [W.add((s*4.12,0,z),(.12,1.95,.76)) for s in(-1,1)]; 
    S.add((0,0,2.72),(8.2,2.48,.12)); S.add((0,0,1.34),(8.2,2.48,.07)); D=Boxes(); D.add((3.1,1.2,1.35),(.9,.12,2.0)); [D.add((s*4.12,0,zz),(.14,.05,.76)) for s in(-1,1) for zz in(3.45,1.95)]; D.add((4.16,0,.95),(.10,1.0,.9)); D.add((0,0,.42),(7.6,2.2,.35)); W.obj("bw",gl); S.obj("bs",cr); D.obj("bd",k); [tube("bt",[(xx,s*.95,.50),(xx,s*1.24,.50)],.50,k,28) for xx in(-2.6,2.7) for s in(-1,1)]; [tube("bh",[(xx,s*1.24,.50),(xx,s*1.26,.50)],.24,cr,20) for xx in(-2.6,2.7) for s in(-1,1)]; [lathe("hl",[(.001,0),(.14,.0),(.16,-.05)],E_("hlb",(1,.9,.7),3),(4.18,s*.85,.95),20) for s in(-1,1)]
    bpy.context.view_layer.update(); [setattr(o,"parent",e) for o in list(bpy.context.scene.objects) if o not in b and o is not e and not o.parent]; e.location=(x,y,0); e.rotation_euler[2]=math.radians(az)
    if NIGHT: q=[]; [q.extend([(xx,s*1.30,z) for xx in np.arange(-4,4.05,.13) for z in(4.0,2.72)]+[(c,s*1.30,z) for c in(-4.1,4.1) for z in np.arange(.8,4.0,.13)]) for s in(-1,1)]; R=Matrix.Translation((x,y,0))@Matrix.Rotation(math.radians(az),4,'Z'); bulbs("bub",[tuple(R@Vector(c)) for c in q],.022,(1,.86,.62),26)
def fountain(x,y):
    st=P_("fst",(.42,.39,.34),.8,noise=.2,scale=6); lathe("f0",[(2.6,0),(2.6,.55),(2.75,.60),(2.75,.72),(2.35,.72),(2.35,.25),(.3,.20)],st,(x,y,0),8 if 0 else 64); lathe("f1",[(.42,.2),(.30,.5),(.22,1.0),(.30,1.35),(.95,1.55),(1.05,1.66),(.98,1.66),(.25,1.55),(.16,1.9),(.14,2.3),(.50,2.45),(.54,2.53),(.46,2.53),(.08,2.47),(.06,2.8),(.001,2.95)],iron(),(x,y,0),48)
    if NIGHT: lathe("fw",[(.001,.80),(1.2,.78),(2.3,.70)],snowmat(),(x,y,0),48); return
    lathe("fw",[(.001,.55),(2.35,.55)],env.water_mat(1.0) if 0 else P_("wat",(.10,.22,.24),.04,.1,spec=.9,bump=.3,scale=8),(x,y,0),64); w=glass_mat("wtg",(.9,.96,1),1.0,.35); r=random.Random(3); V=[]
    for i in range(1500):
        a=r.random()*6.28; k=r.random()
        if r.random()<.6: d=1.05+.55*k; z=1.66+.22*k-1.35*k*k
        else: d=.52+.40*k; z=2.53+.16*k-1.05*k*k
        V.append((x+d*math.cos(a)+r.gauss(0,.01),y+d*math.sin(a)+r.gauss(0,.01),z))
    bulbs("fdr",V,.013,(.80,.90,1.0),.9)
def fence(pts):
    i=iron(); B=Boxes()
    for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
        L=math.hypot(x1-x0,y1-y0); n=int(L/.16); [B.add((x0+(x1-x0)*k/n,y0+(y1-y0)*k/n,.52),(.022,.022,1.0)) for k in range(n)]; [rod(B,(x0,y0,z),(x1,y1,z),.035,.035) for z in(.14,.94)]; [B.add((x0+(x1-x0)*k/max(1,int(L/2.4)),y0+(y1-y0)*k/max(1,int(L/2.4)),.60),(.08,.08,1.2)) for k in range(int(L/2.4)+1)]
    B.obj("fnc",i)
BEDS=[(-7.5,3.0,5.5,3.6),(7.2,2.2,4.6,3.2),(-7.0,-8.2,5.0,3.6),(6.8,-9.0,4.6,3.6)]
def court(rose=True,people=True,skip=()):
    """中庭：れんがの広場、噴水、バラ、バス。"""
    env.poly("gr",[(-900,-900),(900,-900),(900,900),(-900,900)],-.05,snowmat() if NIGHT else P_("gr2",(.17,.17,.16),.9,noise=.2,scale=.1)); env.poly("pv",[(-34,-40),(34,-40),(34,36),(-34,36)],0,snowmat() if NIGHT else paving()); r=random.Random(2); fountain(0,-3.2); P=[]
    for cx,cy,a,b in BEDS:
        q=np.linspace(0,2*PI,48,endpoint=False); ov=lambda k,z:[(cx+(a/2+k)*math.copysign(abs(math.cos(t))**.7,math.cos(t)),cy+(b/2+k)*math.copysign(abs(math.sin(t))**.7,math.sin(t)),z) for t in q]; grid("be",np.array([ov(.14,0),ov(.14,.26),ov(-.02,.28),ov(-.02,.16)]),P_("bed",(.40,.33,.27),.85),wrap=True); mesh_obj("bs",ov(0,.18),[tuple(range(48))],snowmat() if NIGHT else P_("sol",(.10,.06,.035),.95,noise=.4,scale=5))
        while True:
            x,y=r.uniform(-1,1),r.uniform(-1,1)
            if abs(x)**2.6+abs(y)**2.6<.86: P.append((cx+x*a/2,cy+y*b/2,.17))
            if len(P)%24==0 and len(P): P.append((cx,cy,.17)); break
    if rose: ro.roses(P,4,(.75,1.15))
    [lamp(x,y) for x,y in((-3.6,5.2),(3.6,5.2),(-7.2,-5.6),(3.9,-6.3),(-11.5,-1),(11,-2.5),(-4.2,-14),(4.2,-14))]; bus(-12.2,-12.0,62)
    if people: env.people([(-2.4,1.6,0),(3.0,7.2,0),(3.5,7.6,0),(9.6,-4.6,0),(-10.2,-5.0,0),(5.4,-5.2,0)])
def trees(snow=False):
    lf=env.leaf_mat((.05,.11,.025),(.19,.30,.07)) if not snow else env.leaf_mat((.50,.54,.60),(.70,.74,.80)); bk=P_("tbk",(.13,.10,.08),.9); r=random.Random(6); CO=[]
    for i in range(3): co=bpy.data.collections.new(f"kt{i}"); env.tree_mesh(random.Random(50+i),lf,bk,7.0,co,n=3000 if not snow else 900,ls=.6); CO.append(co)
    for x,y,h in((-16,2,8),(-18,-7,9),(-15.5,-20,8),(-20,-15,10),(-22,4,9),(13.5,-16,6.0),(-17,-27,9),(15.5,9.5,5.5)): e=link(bpy.data.objects.new("kt",None)); e.instance_type="COLLECTION"; e.instance_collection=r.choice(CO); e.scale=(h/7,)*3; e.location=(x,y,0); e.rotation_euler[2]=r.random()*6
def town(rose=True,people=True,ivy=True):
    K=Kit(); tower(K,ivy); factory(K); Y=-27
    for i,(w,h) in enumerate(((8.6,7.4),(9.6,8.2),(8.2,7.0),(9.0,7.8))): tudor(K,18.5,Y+w/2,-90,w,h,i); Y+=w+.25
    for i,(w,h) in enumerate(((9.0,7.6),(8.4,7.0))): tudor(K,-12.5+i*9.3,-33,180,w,h,i+5)
    M=mats(); M["awn"]=P_("awn",(.42,.030,.030),.8); K.done(M); court(rose,people); trees(NIGHT); fence([(-34,-29),(-26,-29),(-26,10),(-17.4,10)]); env.forest([(x,70+random.Random(x).uniform(-6,6)) for x in range(-160,170,9)],seed=3,h=(10,15),n=900) if not NIGHT else None
    r=random.Random(1); hl=[env.poly("mt",[(x+260*math.cos(a),900+120*math.sin(a)) for a in np.linspace(0,2*PI,20,endpoint=False)],0,P_("mt",(.07,.12,.10),1.0)) for x in(-400,0,420)]
def hills():
    X=np.linspace(-1500,1500,90); r=random.Random(4); ph=[r.random()*6 for _ in range(5)]; H=[95+60*math.sin(x/260+ph[0])+34*math.sin(x/110+ph[1])+12*math.sin(x/45+ph[2]) for x in X]; grid("hl",np.array([[(x,780,0) for x in X],[(x,900,h*.6) for x,h in zip(X,H)],[(x,1000,h) for x,h in zip(X,H)]]),P_("hlm",(.030,.045,.085) if NIGHT else (.075,.135,.085),1.0,noise=.3,scale=.02))
# ---- 冬のイルミネーション
def lights():
    """雪の庭に、あかりのツリー・ハート・光のアーチ。"""
    r=random.Random(7); sn=snowmat(); G=[];W=[];B=[];PK=[]
    for x,y,h,c in((-7.5,3.0,6.2,W),(7.4,2.2,5.2,G),(-7.0,-8.4,3.6,G),(-16,2,6.5,B),(13.2,-14.5,4.2,W)):
        for _ in range(int(h*300)): t=r.random()**1.25; a=r.random()*6.28; d=h*.27*(1-t)+.05; c.append((x+d*math.cos(a),y+d*math.sin(a),.3+h*t))
        lathe("cn",[(h*.25,.2),(h*.12,h*.55),(.02,h*.98)],P_("cnd",(.05,.075,.055),.9),(x,y,0),24); lathe("st",[(.001,h+.1),(.22,h+.32),(.001,h+.55)],E_("star",(1,.90,.66),18),(x,y,0),5)
    for k in range(-6,7):   # 大きなハート
        for t in np.linspace(0,2*PI,150): x=16*math.sin(t)**3; z=13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t); s=.105*math.sqrt(max(0,1-(k/6.6)**2)); PK.append((6.8+x*s,-9.0+k*.16,2.55+z*s))
    for y in np.arange(-26,-15.5,1.15):   # 光のトンネル
        for t in np.linspace(0,PI,46): W.append((2.1*math.cos(t),y,1.5+2.0*math.sin(t)))
        for s in(-1,1): W.extend([(s*2.1,y,z) for z in np.arange(.1,1.5,.14)])
    for s in(-1,1):
        for t in np.linspace(.15,PI-.15,14): W.extend([(2.1*math.cos(t)*1.0,y,1.5+2.0*math.sin(t)) for y in np.arange(-26,-15.5,.28)]) if s>0 else None
    for cx,cy,a,b in BEDS: G.extend([(cx+r.gauss(0,a*.24),cy+r.gauss(0,b*.24),.30+abs(r.gauss(0,.12))) for _ in range(330)]); G.extend([(cx+(a/2+.1)*math.cos(t),cy+(b/2+.1)*math.sin(t),.34) for t in np.linspace(0,2*PI,90)])
    for x in np.arange(-17,17.1,.20): G.append((x,TY-3.95,9.3)) if abs(x)>5.9 else None; 
    for a in np.linspace(-PI,0,80): G.append((6.12*math.cos(a),TY-1+6.12*math.sin(a),ZB+.2)); G.append((6.28*math.cos(a),TY-1+6.28*math.sin(a),ZB+3.9))
    for x in(-15.5,-20,13.5): G.extend([(x+r.gauss(0,1.1),{-15.5:-20,-20:-15,13.5:-16}[x]+r.gauss(0,1.1),r.uniform(1.8,7)) for _ in range(500)])
    for yy in np.arange(-27,8.5,.16): G.append((17.75,yy,3.62))
    bulbs("lG",G,.030,(1,.56,.17),9); bulbs("lW",W,.028,(1,.80,.56),9); bulbs("lB",B,.030,(.08,.25,1),14); bulbs("lP",PK,.028,(1,.10,.20),12); [area(p,(0,0,0),1.5,1.5,e,c) for p,e,c in(((-7.5,3,3),90,(1,.84,.62)),((7.4,2.2,3),70,(1,.66,.30)),((6.8,-9.6,2.2),60,(1,.30,.42)),((0,-20,3.1),110,(1,.86,.66)),((-7,-8.4,2.6),60,(1,.68,.32)))]
    for cx,cy,a,b in BEDS+[(0,-12,3,1.2)]: lathe("sm",[(.001,.62),(.35,.55),(.75,.36),(1.0,.14)],sn,(cx,cy,0),48).scale=(a*.52,b*.52,.75)
    for _ in range(46):   # 雪のかたまり
        x,y=r.uniform(-15,15),r.uniform(-27,9)
        if abs(x)<2.9 or math.hypot(x,y+3.2)<3.6 or any(abs(x-c[0])<c[2]/2+1 and abs(y-c[1])<c[3]/2+1 for c in BEDS) or (abs(x+12)<4 and abs(y+12)<5): continue
        s=r.uniform(.3,.8); lathe("sp",[(.001,.50),(.45,.42),(.85,.20),(1.05,-.02)],sn,(x,y,0),28).scale=(s*1.4,s,s)
    S=Boxes(); S.add((0,TY+2.5,9.85),(33,11.4,.35)); S.add((0,TY-1.2,ZB+19.75),(4.9,4.9,.24)); S.add((4,46,18.6),(86,15.6,.5)); S.obj("snr",sn); [area((x,TY-5.5,.4),(math.radians(168),0,0),1.2,.4,150,(1,.72,.38)) for x in(-12,-7.5,7.5,12)]; [area((s*4.6,TY-5.6,ZB+4.4),(math.radians(168),0,math.radians(s*25)),.9,.4,330,(1,.74,.40)) for s in(-1,0,1)]
# ---- 工場の中
def cookie(nm,hi=False,c=(.66,.42,.17)):
    """四角いラング・ド・シャ：ふちがこんがり。"""
    n=NT("ckm"); p=n.n("TexCoord").outputs["Object"]; s=n.n("SeparateXYZ",{0:p}); e=n.math("MAXIMUM",n.math("ABSOLUTE",s.outputs[0]),n.math("ABSOLUTE",s.outputs[1])); z=n.n("TexNoise",{"Vector":p,"Scale":60.0,"Detail":4.0}).outputs[0]; k=n.math("ADD",n.math("DIVIDE",e,.0275),n.math("MULTIPLY",n.math("SUBTRACT",z,.5),.35)); n.bsdf(color=n.ramp(k,[(.45,(.74,.53,.25)),(.78,(.68,.42,.15)),(.97,(.42,.19,.050))]),rough=.55,normal=n.n("Bump",{"Height":z,"Strength":.35,"Distance":.0015}).outputs[0]); N=34 if hi else 10; r=random.Random(3); a=.0265; G=[]
    for z0,f in((0,.98),(.0012,1.0),(.0026,.985)): G.append([(x*f,y*f,z0) for x,y in sq(a,.006,N)])
    V=[v for g in G for v in g]; M=len(G[0]); F=[(i*M+j,i*M+(j+1)%M,(i+1)*M+(j+1)%M,(i+1)*M+j) for i in range(2) for j in range(M)]; b=len(V); K=8
    for q in range(1,K): f=1-q/K; V+=[(x*.985*f,y*.985*f,.0026+.0005*math.sin(q*1.7+j*.3)*f) for j,(x,y) in enumerate(sq(a,.006,N))]
    for q in range(K-1): o0=(2*M if q==0 else b+(q-1)*M); F+=[(o0+j,o0+(j+1)%M,b+q*M+(j+1)%M,b+q*M+j) for j in range(M)]
    F.append(tuple(b+(K-2)*M+j for j in range(M))); F.append(tuple(range(M))[::-1]); return mesh_obj(nm,V,F,n.m)
def sq(a,r,N):
    P=[]
    for i,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))): P+=[((a-r)*sx+r*math.cos(i*PI/2+t),(a-r)*sy+r*math.sin(i*PI/2+t)) for t in np.linspace(0,PI/2,max(4,N//4))]
    return P
def chocoplate(nm):
    B=Boxes(); B.add((0,0,.0021),(.047,.047,.0042)); o=B.obj(nm,P_("wch",(.80,.74,.60),.22,spec=.5)); o.modifiers.new("b","BEVEL").width=.0012; return o
def sandline(kps,n,smooth):
    """さくさくの生地に、ホワイトチョコをはさむ。"""
    ck=cookie("ck",True); wp=chocoplate("wp"); ck.location=wp.location=(0,0,-9); st=ro.steelm(); b=Boxes(); b.add((0,0,-.006),(4,.46,.010)); b.obj("cvb",P_("cvw",(.56,.60,.64),.5,noise=.06,scale=90)); B=Boxes(); [B.add((0,s*.25,.004),(4,.03,.05)) for s in(-1,1)]; B.obj("cv",st); O=[]; r=random.Random(5)
    for i in range(-9,10):
        for j in(-1,0,1):
            x,y=i*.092,j*.092; t0=.25+(i+9)*.10+(j+1)*.05; a=link(bpy.data.objects.new("c0",ck.data)); a.location=(x,y,0); a.rotation_euler[2]=r.gauss(0,.02); q=link(bpy.data.objects.new("w0",wp.data)); q.modifiers.new("b","BEVEL").width=.0012; c=link(bpy.data.objects.new("c1",ck.data)); O.append((x,y,t0,q,c,r.gauss(0,.05)))
    for f in range(-1,n+2):
        t=f/kps
        for x,y,t0,q,c,w in O: u=1-smooth((t-t0)/.42); v=1-smooth((t-t0-.42)/.42); q.location=(x,y,.0030+.16*u); q.rotation_euler=(.5*u*w*10,.7*u,w*u); c.location=(x,y,.0074+.20*v); c.rotation_euler=(.8*v,.5*w*10*v,w); [(o.keyframe_insert("location",frame=f+1),o.keyframe_insert("rotation_euler",frame=f+1)) for o in(q,c)]
    env.poly("fl",[(-4,-4),(4,-4),(4,4),(-4,4)],-.5,P_("pfl",(.30,.36,.40),.18))
def facline():
    """ガラスの向こうを流れる、たくさんのお菓子。"""
    ro.plant(); [bpy.data.objects.remove(o) for o in list(bpy.context.scene.objects) if o.name.split(".")[0] in("mo","mc2","tk","tl","tp","tb","ms","mc","ma","mb","mh")]; ck=cookie("ck"); ck.location=(0,0,-9); r=random.Random(2); P=[]
    for y0 in(2.6,4.4,6.2):
        if y0==2.6: ro.line(y0,-15.5,15.5,.95)
        for x in np.arange(-15,15,.082):
            for j in(-2,-1,0,1,2): e=link(bpy.data.objects.new("c",ck.data)); e.location=(x,y0+j*.082,.953); e.scale=(1.35,)*3; e.rotation_euler[2]=r.gauss(0,.03)
    st=ro.steelm(); ov=Boxes(); [ov.add((x,9.6,1.5),(5.6,2.0,2.6)) for x in(-9,-3,3,9)]; ov.obj("ovn",st); D=Boxes(); [D.add((x+dx,8.58,1.7),(1.1,.03,.55)) for x in(-9,-3,3,9) for dx in(-1.8,0,1.8)]; D.obj("ovw",E_("ovg",(1,.50,.16),1.6)); [tube("ovp",[(x,9.6,2.8),(x,9.6,7.4)],.28,st,24) for x in(-9,-3,3,9)]; [kid((x,y,0),a,1.68,(.72,.73,.74),seed=110+i) for i,(x,y,a) in enumerate(((-1.8,7.4,200),(3.4,3.5,180)))]
def canroom():
    """大きな缶の中の部屋：青と白と、巨大なお菓子。"""
    bl=P_("cnb",(.035,.13,.36),.45,.35); wh=P_("cnw",(.72,.74,.76),.5); mesh_obj("cc",[(-5,-4,5),(5,-4,5),(5,6,5),(-5,6,5)],[(3,2,1,0)],wh); sv=P_("slv",(.62,.64,.66),.25,.9); env.poly("cf",[(-5,-4),(5,-4),(5,6),(-5,6)],0,P_("cfl",(.58,.64,.72),.25,spec=.5)); mesh_obj("cb",[(-5,6,0),(5,6,0),(5,6,5),(-5,6,5)],[(0,1,2,3)],bl); [mesh_obj("cs",[(s*5,-4,0),(s*5,6,0),(s*5,6,5),(s*5,-4,5)],[(0,1,2,3)],bl) for s in(-1,1)]; B=Boxes(); [B.add((0,5.9,z),(10,.25,.22)) for z in(.12,4.85)]; [B.add((s*4.9,1,z),(.25,10,.22)) for s in(-1,1) for z in(.12,4.85)]; B.obj("cr",sv); r=random.Random(5)
    def flake(M,R):   # 雪の結晶（よくある六方の形）
        F=Boxes(); 
        for i in range(6):
            a=i*PI/3; d=lambda l,o=0:M@Vector((l*math.cos(a)-o*math.sin(a),0,l*math.sin(a)+o*math.cos(a))); rod(F,tuple(M@Vector((0,0,0))),tuple(d(R)),.045*R*2,.03)
            for l in(.45,.70): [rod(F,tuple(d(R*l)),tuple(d(R*(l+.22),s*R*.20)),.038*R*2,.03) for s in(-1,1)]
        F.obj("fk",wh)
    for x,z,q in((-3.3,3.6,.62),(-1.0,4.1,.34),(1.5,3.5,.50),(3.6,4.0,.40),(3.1,2.2,.55),(-3.9,2.0,.42),(-2.0,2.7,.26),(.3,2.9,.24)): flake(Matrix.Translation((x,5.93,z)),q)
    for s in(-1,1): [flake(Matrix.Translation((s*4.93,y,z))@Matrix.Rotation(PI/2,4,'Z'),q) for y,z,q in((-1.5,3.3,.5),(1.2,2.2,.40),(3.4,3.7,.52))]
    ck=cookie("ck",True); ck.location=(0,0,-9); wp=chocoplate("wp"); wp.location=(0,0,-9)
    def sandwich(x,y,z,S,e):
        M=Matrix.Translation((x,y,z))@Matrix.Rotation(e[2],4,'Z')@Matrix.Rotation(e[1],4,'Y')@Matrix.Rotation(e[0],4,'X')@Matrix.Scale(S,4)
        for d,h in((ck,0),(wp,.0030),(ck,.0072)): o=link(bpy.data.objects.new("gs",d.data)); o.matrix_world=M@Matrix.Translation((0,0,h)); d is wp and setattr(o.modifiers.new("b","BEVEL"),"width",.0012)
    sandwich(-2.5,3.9,1.10,38,(math.radians(72),0,.35)); sandwich(2.4,4.2,1.15,40,(math.radians(74),0,-.30)); sandwich(0,3.1,.02,34,(0,0,.5)); sandwich(.25,3.0,.42,32,(.05,.06,.1)); sandwich(-3.4,1.0,.02,22,(0,0,.9)); sandwich(3.3,.8,.02,24,(0,0,.2))
    [kid(p,a,h,c,seed=120+i) for i,(p,a,h,c) in enumerate((((-.9,1.1,0),8,1.16,(.62,.10,.10)),((-1.7,.6,0),-15,1.64,(.44,.42,.38)),((1.2,1.5,0),15,1.08,(.70,.46,.06))))]; [area((x,y,4.9),(0,0,0),1.8,1.8,75,(.93,.97,1)) for x in(-3,0,3) for y in(-1.5,1.5,4.3)]; area((0,-3.5,3.5),(math.radians(55),0,0),3,1.5,60,(1,.95,.88))
