"""18本目 ロイズタウン（ロイズカカオ&チョコレートタウンと駅）。写真を見て似せた形で、図面どおりではない。館内の広さ・機械・まわりの畑は、ふんいきを合わせた作り物。店や鉄道の印（ロゴ）は入れない。
座標：東 +x、北 +y、地面 z=0、単位 m。工場の正面は南（-y）。"""
import math,random,os
import numpy as np
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
ko=_load("koe"); ao=ko.ao; nk=ao.nk; eb=ao.eb; P_,E_,area=eb.P_,eb.E_,eb.area; kid,sit,lathe,body,oak=ao.kid,ao.sit,ao.lathe,ao.body,ko.oak
NIGHT=False; PI=math.pi
def begin(): ko.NIGHT=NIGHT; ko.begin()
NAVY=(.010,.030,.20)
def panel(nm="pnl",c=(.70,.715,.73),w=5.4,h=1.25):
    """白い横長の板を張った外壁。"""
    n=NT(nm); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(.5,.5,.5,1),"Scale":1.0,"Mortar Size":.022,"Mortar Smooth":.1,"Brick Width":w,"Row Height":h},offset=0.0); r=n.ramp(b.outputs["Color"],[(0,(.95,.95,.955)),(1,(1.04,1.04,1.035))]); k=n.mix(1.0,c,r,"MULTIPLY"); n.bsdf(color=n.mix(b.outputs["Fac"],k,(.34,.36,.39)),rough=.38,spec=.45); return n.m
def choco(nm="cho",c=(.115,.040,.016),r=.12): return P_(nm,c,r,noise=.05,scale=8,spec=.55)
def glassw(): return glass_mat("rgl",(.90,.95,.97),.6,.05)
def dark(): return P_("drk",(.05,.06,.075),.35,.3)
def block(nm,x0,x1,y0,y1,h,m,z=0): B=Boxes(); B.add(((x0+x1)/2,(y0+y1)/2,z+(h-z)/2),(x1-x0,y1-y0,h-z)); return B.obj(nm,m)
# ---- 外：大きな白い箱の工場と、れんがの広場
def plantbldg(lit=False):
    pn=panel(); w=E_("wlit",(1,.80,.52),1.6) if lit else P_("wgl",(.035,.055,.080),.08,.3,spec=.8); W=Boxes(); block("m0",-34,26,8,48,27,pn); block("m1",-34,-18,2,8,23,pn); block("m2",26,58,14,44,13,pn); block("m3",-62,-34,18,48,15,pn)
    for z in(5.2,9.2,13.2,17.2): [W.add((x,7.97,z),(4.6,.10,.62)) for x in np.arange(-14.6,25,5.4)]
    for z in(5.2,9.2,13.2,17.2): [W.add((x,1.97,z),(2.3,.10,.62)) for x in(-31.6,-28.6,-25.6,-22.6)]
    W.obj("rw",w); g=Boxes(); g.add((42,13.93,3.1),(31,.10,5.4)); g.obj("hg",E_("hlit",(1,.78,.50),1.5) if lit else glassw()); M=Boxes(); [M.add((x,13.85,3.1),(.10,.16,5.4)) for x in np.arange(27,58,2.05)]; M.add((42,13.0,6.0),(33,3.4,.35)); [M.add((x,11.5,2.9),(.28,.28,5.8)) for x in np.arange(27.5,58,6)]; M.obj("hm",P_("hmw",(.60,.62,.64),.4)); T=Boxes(); T.add((-4,28,27.25),(60.6,40.6,.5)); T.add((42,29,13.2),(32.4,30.4,.4)); T.add((-26,5,23.2),(16.4,6.4,.4)); T.add((-48,33,15.2),(28.5,30.5,.4)); T.obj("tp",P_("tpc",(.60,.62,.64),.5))
    N=Boxes(); N.add((4,7.90,22.2),(30,.14,5.2)); N.add((42,13.90,9.7),(20,.14,2.2)); N.obj("nv",P_("navy",NAVY,.35)); R=Boxes(); [R.add((x,30,28.6),(5,4,2.6)) for x in(-20,-4,12)]; R.obj("rf",P_("rfc",(.50,.52,.54),.6))
def pavers(): 
    n=NT("pvr"); p=n.n("NewGeometry").outputs["Position"]; b=n.n("TexBrick",{"Vector":p,"Color1":(.50,.485,.45,1),"Color2":(.58,.565,.53,1),"Mortar":(.33,.32,.30,1),"Scale":1.0,"Mortar Size":.014,"Brick Width":1.0,"Row Height":.5}); n.bsdf(color=b.outputs["Color"],rough=.75); return n.m
def rosemat(): 
    L=[]
    for i,c in enumerate(((.60,.022,.085),(.72,.16,.28),(.70,.62,.50),(.66,.42,.05),(.52,.012,.022))): n=NT(f"rs{i}"); lw=n.n("LayerWeight",{"Blend":.4}).outputs[1]; n.bsdf(color=n.mix(lw,c,tuple(min(.9,v*1.35+.02) for v in c)),rough=.55,spec=.25); L.append(n.m)
    return L
def rosehead(nm,m,seed,R=.034,k=26):
    """バラの花：花びらを、うずまきに重ねる。"""
    r=random.Random(seed); V=[];F=[]
    for i in range(k):
        t=i/k; a=i*2.399; d=R*(.10+.90*t**.8); tilt=.15+1.05*t; w=R*(.42+.55*t); h=R*(1.0-.25*t); c=np.array([math.cos(a),math.sin(a),0]); s=np.array([-c[1],c[0],0]); up=np.array([0,0,1]); b=len(V); nx,ny=5,4
        for y in range(ny):
            v=y/(ny-1)
            for x in range(nx): u=x/(nx-1)*2-1; cu=(1-u*u); ou=math.sin(tilt)*v*h*.75+.18*h*v**4; V.append(tuple(c*(d*(.35+.65*v)+ou-(.30*w*u*u))+s*(u*w*(.55+.60*v-.35*v**5))+up*(h*v*math.cos(tilt*.8)*(.80+.20*cu)-.25*h*t)))
        F+=[(b+y*nx+x,b+y*nx+x+1,b+(y+1)*nx+x+1,b+(y+1)*nx+x) for y in range(ny-1) for x in range(nx-1)]
    o=mesh_obj(nm,V,F,m); o.location=(0,0,-80); return o
def rosebush(nm,m,seed,R=.55,n=520,fl=44,pm=None):
    """バラの株：葉のかたまりに、花が散る。"""
    co=bpy.data.collections.new(nm); b=ao.bushclump(nm+"b",seed,R,n,(.028,.075,.018),(.11,.21,.045),pm or ao.plantmat("rpm"),.055); r=random.Random(seed); h=rosehead(nm+"h",m,seed); q=None
    [co.objects.link(o) for o in b.objects]
    for i in range(fl): a=r.random()*6.28; e=r.uniform(.15,1.45); d=R*r.uniform(.86,1.02); o=bpy.data.objects.new(nm+"f",h.data); o.location=(d*math.cos(a)*math.cos(e),d*math.sin(a)*math.cos(e),d*math.sin(e)*1.0); o.rotation_euler=(0,PI/2-e*.9,a); o.scale=(r.uniform(.8,1.35),)*3; co.objects.link(o)
    return co
def roses(P,seed=2,sc=(.7,1.15)):
    r=random.Random(seed); ms=rosemat(); pm=ao.plantmat("rpm"); C=[rosebush(f"rb{i}",ms[i%5],i+3,pm=pm) for i in range(5)]
    for x,y,z in P: e=link(bpy.data.objects.new("rbs",None)); e.instance_type="COLLECTION"; e.instance_collection=r.choice(C); s=r.uniform(*sc); e.scale=(s,s,s*r.uniform(.9,1.15)); e.location=(x,y,z); e.rotation_euler[2]=r.random()*6.28
def land(train=False):
    """石狩平野：広い畑と防風林。"""
    n=NT("fld"); p=n.n("NewGeometry").outputs["Position"]; v=n.n("TexVoronoi",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(.0045,.011,0)}).outputs[0],"Scale":1.0,"Randomness":.6},distance="CHEBYCHEV"); q=n.n("SeparateColor",{"Color":v.outputs["Color"]}).outputs; c=n.ramp(q[0],[(0,(.10,.20,.035)),(.3,(.17,.27,.045)),(.5,(.40,.34,.10)),(.7,(.075,.16,.030)),(1,(.24,.30,.07))],) ; w=n.n("TexWave",{"Vector":p,"Scale":.35,"Distortion":.4}).outputs[0]; nz=n.n("TexNoise",{"Vector":p,"Scale":.05,"Detail":6.0}).outputs[0]; k=n.mix(1.0,c,n.ramp(w,[(0,(.86,.86,.86)),(1,(1.08,1.08,1.08))]),"MULTIPLY"); n.bsdf(color=n.mix(1.0,k,n.ramp(nz,[(.3,(.84,.84,.84)),(.7,(1.12,1.12,1.10))]),"MULTIPLY"),rough=.95); env.poly("gr",[(-3000,-3000),(3000,-3000),(3000,3000),(-3000,3000)],-.05,n.m); env.grass_mat(); env.poly("lw",[(-90,-60),(90,-60),(90,70),(-90,70)],.0,env.grass_mat()); env.poly("rd",[(-700,-78),(700,-78),(700,-69),(-700,-69)],-.02,P_("asr",(.075,.076,.08),.8,noise=.2)); B=Boxes(); [B.add((x,-73.5,-.012),(5,.15,.012)) for x in np.arange(-400,400,10)]; B.obj("rdw",P_("rdw",(.6,.6,.58),.7)); env.forest([(x,y+random.Random(x).uniform(-4,4)) for x in range(-420,430,9) for y in(210,)]+[(x,420) for x in range(-500,510,12)]+[(-330,y) for y in range(-200,380,11)]+[(300,y) for y in range(-60,380,11)],seed=6,h=(11,17),n=1100)
    B=Boxes(); r=random.Random(9); rc=[]
    for _ in range(46):
        x,y=r.uniform(-480,480),r.uniform(90,400); 
        if abs(x)<75: continue
        B.add((x,y,2.2),(11,8,4.4),col=(.5,.5,.5,1))
    B.obj("fh",P_("fhw",(.52,.50,.47),.7))
def site(rose=True):
    env.poly("pz",[(-34,-30),(62,-30),(62,14),(-34,14)],.02,pavers()); B=Boxes(); r=random.Random(2)
    for i in range(7): B.add((-14+i*9,-14,.28),(4,1.5,.10)); [B.add((-14+i*9+s*1.5,-14,.13),(.12,1.3,.26)) for s in(-1,1)]
    B.obj("bn",oak("bnw",(.36,.22,.12))); P=[]
    for x0,x1,y0,y1 in((-30,-4,-28,-22),(6,32,-28,-22),(-30,-16,-10,-6),(-10,20,2.5,5.5)):
        E=Boxes(); E.add(((x0+x1)/2,(y0+y1)/2,.18),(x1-x0,y1-y0,.34)); E.obj("bd",P_("bde",(.38,.33,.28),.85)); env.poly("bds",[(x0+.15,y0+.15),(x1-.15,y0+.15),(x1-.15,y1-.15),(x0+.15,y1-.15)],.36,P_("sol",(.10,.06,.035),.95,noise=.4,scale=5)); P+=[(x+r.uniform(-.25,.25),y+r.uniform(-.25,.25),.38) for x in np.arange(x0+.6,x1-.3,1.0) for y in np.arange(y0+.6,y1-.3,1.0)]
    rose and roses(P); [env.forest([(x,-34) for x in np.arange(-60,-36,7)]+[(x,-36) for x in np.arange(66,90,7)],seed=3,h=(5,7),n=1800)]
def garden():
    """バラのアーチがつづく小道。"""
    r=random.Random(4); n=NT("rbk"); p=n.n("NewGeometry").outputs["Position"]; b=n.n("TexBrick",{"Vector":p,"Color1":(.36,.135,.085,1),"Color2":(.47,.21,.14,1),"Mortar":(.30,.24,.20,1),"Scale":1.0,"Mortar Size":.006,"Brick Width":.22,"Row Height":.11}); n.bsdf(color=b.outputs["Color"],rough=.8); env.poly("gpt",[(-1.3,-70),(1.3,-70),(1.3,-30),(-1.3,-30)],.05,n.m); P=[(s*(2.1+a*.85)+r.uniform(-.2,.2),y+r.uniform(-.25,.25),.0) for s in(-1,1) for a in range(5) for y in np.arange(-66,-31,.9)]; P2=[]; A=Boxes(); w=P_("arc",(.62,.63,.62),.5)
    for y in np.arange(-62,-32,4.2):
        for d in(-.45,.45): tube("ar",[(1.75*math.cos(a),y+d,1.5+1.75*math.sin(a)) for a in np.linspace(0,PI,24)],.028,w,8); [A.add((s*1.75,y+d,.75),(.05,.05,1.5)) for s in(-1,1)]
        P2+=[(1.75*math.cos(a)+r.uniform(-.1,.1),y+r.uniform(-.45,.45),1.5+1.75*math.sin(a)) for a in np.linspace(.1,PI-.1,15)]+[(s*1.75,y+r.uniform(-.4,.4),z) for s in(-1,1) for z in(.5,.9,1.3)]
    A.obj("arp",w); roses(P,5,(.8,1.2)); roses(P2,6,(.45,.68))
# ---- 駅と電車
SX,SY=-150.,-140.   # 駅のまん中
def station(lit=False):
    wh=panel("pn2",(.72,.735,.75),3.0,1.5); nv=P_("nv2",NAVY,.3); y0=SY; B=Boxes(); G=Boxes(); M=Boxes(); N=Boxes(); x0=SX-24
    mesh_obj("sb",[(x0,y0,0),(x0+48,y0,0),(x0+48,y0,5.2),(x0,y0,7.4),(x0,y0+9,0),(x0+48,y0+9,0),(x0+48,y0+9,5.2),(x0,y0+9,7.4)],[(0,1,2,3),(5,4,7,6),(4,0,3,7),(1,5,6,2),(3,2,6,7)],wh,uv=[(0,0),(48,0),(48,5.2),(0,7.4),(48,0),(0,0),(0,7.4),(48,5.2),(0,0),(9,0),(9,7.4),(0,7.4),(0,0),(9,0),(9,5.2),(0,5.2),(0,0),(48,0),(48,9),(0,9)]); z=lambda x:7.4-2.2*(x-x0)/48
    V=[(x0+1.2,y0-.10,.3),(x0+17,y0-.10,.3),(x0+17,y0-.10,z(x0+17)-.9),(x0+1.2,y0-.10,z(x0+1.2)-.9)]; mesh_obj("sn",V,[(0,1,2,3)],nv); V=[(x0+17.6,y0-.10,.3),(x0+46.8,y0-.10,.3),(x0+46.8,y0-.10,z(x0+46.8)-.9),(x0+17.6,y0-.10,z(x0+17.6)-.9)]; mesh_obj("sg",V,[(0,1,2,3)],glassw()); [M.add((x,y0-.14,(z(x)-.9)/2+.15),(.08,.14,z(x)-1.2)) for x in np.arange(x0+17.6,x0+47,2.08)]; M.add((SX,y0-1.2,0),(.01,.01,.01)); M.obj("smu",P_("smw",(.66,.68,.70),.4)); R=Boxes(); a=math.atan2(-2.2,48); R.add((SX,y0+3.9,6.45),(50.5,12.2,.28),rot=Matrix.Rotation(-a,3,'Y')); R.obj("srf",P_("srfm",(.62,.64,.66),.4)); env.poly("spz",[(x0-16,y0-26),(x0+66,y0-26),(x0+66,y0),(x0-16,y0)],.015,P_("spz",(.34,.34,.33),.75,noise=.12,scale=.6)); env.poly("sas",[(x0-16,y0-24),(x0+66,y0-24),(x0+66,y0-9),(x0-16,y0-9)],.025,P_("asr",(.075,.076,.08),.8,noise=.2)); C=Boxes(); C.add((x0+12,y0-6,1.35),(.10,.10,2.7)); C.add((x0+12,y0-6,2.6),(.9,.14,.9)); C.obj("bst",nv); env.people([(x0+21,y0-3,0),(x0+30,y0-4.5,0),(x0+9,y0-5,0)]); eb.cars([(x0+40,y0-12,PI/2)],2)
    track(y0+17.5); platform(y0+13.2,x0-20,x0+110,lit)
def track(y,x0=-900,x1=900):
    env.poly("bl",[(x0,y-2.2),(x1,y-2.2),(x1,y+2.2),(x0,y+2.2)],.06,P_("blt",(.20,.17,.145),.95,noise=.5,scale=9,bump=.4)); T=Boxes(); [T.add((x,y,.10),(.24,2.0,.12)) for x in np.arange(max(x0,-420),min(x1,300),.62)]; T.obj("tie",P_("tie",(.30,.28,.26),.85)); R=Boxes(); [R.add((0,y+s*.535,.24),(x1-x0,.065,.15)) for s in(-1,1)]; R.obj("rl",P_("rlm",(.32,.25,.20),.35,.8)); M=Boxes(); [(M.add((x,y+2.9,3.6),(.22,.22,7.2)),M.add((x,y+1.4,6.3),(.08,3.0,.08))) for x in np.arange(-400,300,45)]; M.obj("pl",P_("plc",(.42,.42,.40),.8)); W=Boxes(); W.add((0,y,5.5),(1400,.014,.014)); W.add((0,y,6.5),(1400,.014,.014)); W.obj("wr",P_("blk",(.02,.02,.02),.5))
def platform(y,x0,x1,lit=False):
    """ホーム：赤い帯と黄色い点字の板、片持ちの屋根。上り側（電車は y+4.3 を走る）。"""
    L=x1-x0; c=(x0+x1)/2; B=Boxes(); B.add((c,y,.55),(L,5.0,1.1)); B.obj("pf",P_("pfc",(.36,.355,.345),.8,noise=.12,scale=1)); R=Boxes(); R.add((c,y+2.05,1.105),(L,.85,.012)); R.obj("pfr",P_("pfr",(.42,.060,.045),.7)); Y=Boxes(); Y.add((c,y+1.45,1.110),(L,.30,.014)); Y.obj("pfy",P_("pfy",(.68,.44,.030),.7)); S=Boxes(); [(S.add((x,y-1.9,2.7),(.18,.22,3.4)),S.add((x,y+.1,4.55),(.14,4.4,.22))) for x in np.arange(x0+22,x0+96,5)]; S.add((x0+59,y+.1,4.72),(76,4.9,.12)); S.add((x0+59,y-2.35,2.4),(76,.06,2.5)); S.obj("pfs",P_("pfsw",(.64,.66,.68),.45)); K=Boxes(); [K.add((x,y-1.7,1.50),(3.4,.45,.06)) for x in np.arange(x0+26,x0+92,13)]; K.obj("pfb",oak("bnw",(.36,.22,.12))); lit and [area((x,y,4.4),(0,0,0),3,1.6,260,(1,.97,.92)) for x in np.arange(x0+26,x0+92,13)]
def train(cars_=3):
    """白地に黄緑の帯の、ふつう列車。前（+x）を向く。返すのは親。"""
    e=link(bpy.data.objects.new("trn",None)); b=set(bpy.context.scene.objects); w=P_("tw",(.66,.67,.67),.28,.25,spec=.5); g=P_("tg",(.16,.50,.07),.35); d=P_("td",(.045,.045,.05),.5); gl=P_("tgl",(.02,.03,.04),.06,.2,spec=.9); W=Boxes(); G=Boxes(); D=Boxes(); K=Boxes(); H=Boxes(); S=Boxes()
    for i in range(cars_):
        c=-i*20.3; W.add((c,0,2.15),(20,2.80,2.45)); W.add((c,0,3.50),(19.8,2.5,.42),taper=.86); G.add((c,0,1.72),(20.01,2.83,.34)); D.add((c,0,.62),(18.6,2.4,.55)); D.add((c,0,3.80),(3.6,1.8,.35)); [K.add((c+x,0,2.55),(1.75,2.84,.88)) for x in(-8.6,-5.0,-2.6,2.6,5.0,8.6)]; [S.add((c+x,0,2.05),(1.05,2.845,2.05)) for x in(-6.85,0,6.85)]; [K.add((c+x+s*.26,0,2.55),(.40,2.86,.80)) for x in(-6.85,0,6.85) for s in(-1,1)]; [D.add((c+x+a,y_,.43),(.86,.10,.86)) for x in(-7,7) for a in(-1.05,1.05) for y_ in(-.56,.56)]
    K.add((10.02,0,2.72),(.06,2.45,.98)); G.add((10.02,0,1.72),(.06,2.83,.34)); K.add((10.03,0,3.52),(.05,1.5,.26)); S.add((10.04,0,2.20),(.05,.74,2.1)); K.add((10.07,0,2.72),(.04,.55,.80)); D.add((10.12,0,.78),(.35,2.6,.62)); [H.add((10.08,s*.98,2.02),(.05,.26,.20)) for s in(-1,1)]
    W.obj("tw",w).modifiers.new("b","BEVEL").width=.10; G.obj("tg",g); D.obj("td",d); K.obj("tk",gl); S.obj("ts",P_("tsd",(.56,.57,.58),.3,.4)); H.obj("th",E_("thl",(1,.95,.82),9)); tube("pg",[(-5,0,4.0),(-4.3,0,4.9),(-5,0,5.5)],.05,d,8); bpy.context.view_layer.update(); [setattr(o,"parent",e) for o in list(bpy.context.scene.objects) if o not in b and o is not e and not o.parent]; return e
# ---- カカオの農園
def podmesh(nm,seed,c,L=.20,R=.050,hi=False):
    """カカオの実：たてのみぞと、ざらっとした皮。"""
    NU,NV=(160,90) if hi else (50,26); r=random.Random(seed); V=[]
    for j in range(NV+1):
        t=j/NV; q=max(.001,math.sin(PI*t**.92))**.62*(1-.12*t)+.10*max(0,1-abs(t-.97)/.06)*.15
        for i in range(NU): a=2*PI*i/NU; rr=R*q*(1+.075*math.cos(10*a)*(.5+.5*math.cos(0))*(1 if int(round(a/(2*PI)*10))%2 else .72)+(.022*math.sin(37*a+5*math.sin(23*t))*math.sin(61*t+a*3) if hi else 0)); V.append((rr*math.cos(a),rr*math.sin(a),-L*t))
    F=[(j*NU+i,(j+1)*NU+i,(j+1)*NU+(i+1)%NU,j*NU+(i+1)%NU) for j in range(NV) for i in range(NU)]; n=NT(nm+"m"); p=n.n("TexCoord").outputs["Object"]; z=n.n("TexNoise",{"Vector":p,"Scale":24.0,"Detail":5.0}).outputs[0]; z2=n.n("TexNoise",{"Vector":p,"Scale":150.0,"Detail":4.0}).outputs[0]; k=n.mix(1.0,c,n.ramp(z,[(.3,(.72,.68,.60)),(.7,(1.16,1.12,1.0))]),"MULTIPLY"); k=n.mix(n.math("GREATER_THAN",z2,.66),k,tuple(v*.45+.02 for v in c)); n.bsdf(color=k,rough=.42,spec=.45,normal=n.n("Bump",{"Height":z2,"Strength":.35,"Distance":.003}).outputs[0]); o=mesh_obj(nm,V,F,n.m); return o
PC=((.66,.36,.035),(.50,.060,.030),(.70,.46,.05),(.33,.045,.055),(.34,.33,.05))
def cacaotree(nm,seed,h=3.4,pods=12,leaves=300,PM=None,LM=None,BM=None):
    r=random.Random(seed); co=bpy.data.collections.new(nm); O=[]; pt=[np.array([0,0,0.])]; d=np.array([r.uniform(-.10,.10),r.uniform(-.10,.10),1])
    for i in range(6): d=d+np.array([r.gauss(0,.09),r.gauss(0,.09),0]); pt.append(pt[-1]+d/np.linalg.norm(d)*h*.5/6)
    O.append(tube(nm+"t",pt,[.085,.078,.072,.068,.064,.060,.056],BM,14)); br=[]
    for i in range(5): a=i*2*PI/5+r.uniform(-.3,.3); q=[pt[-1]]; d=np.array([math.cos(a)*.75,math.sin(a)*.75,.95]); [(q.append(q[-1]+d/np.linalg.norm(d)*h*.56/5),d.__iadd__(np.array([math.cos(a)*.12,math.sin(a)*.12,-.10]))) for _ in range(5)]; br.append(q); O.append(tube(nm+"b",q,[.050,.042,.034,.026,.018,.010],BM,10))
    V=[];F=[]
    for _ in range(leaves):
        q=r.choice(br); k=r.randrange(2,6); b0=np.array(q[k])+np.array([r.gauss(0,.10) for _ in range(3)]); a=r.random()*6.28; L=r.uniform(.24,.40); dv=np.array([math.cos(a),math.sin(a),r.uniform(-.9,.1)]); dv/=np.linalg.norm(dv); s=np.cross(dv,[0,0,1]); s/=np.linalg.norm(s); w=L*.17; b=len(V)
        for j,(t,ww,dz) in enumerate(((0,.05,0),(.25,.8,-.01),(.55,1,-.05),(.85,.5,-.13),(1,.02,-.20))): c=b0+dv*L*t+np.array([0,0,dz*L]); V+=[tuple(c-s*w*ww+[0,0,.02*L]),tuple(c-[0,0,.03*L*ww]),tuple(c+s*w*ww+[0,0,.02*L])]
        F+=[(b+3*j+i,b+3*j+i+1,b+3*j+i+4,b+3*j+i+3) for j in range(4) for i in range(2)]
    O.append(mesh_obj(nm+"l",V,F,LM))
    for o in O: bpy.context.scene.collection.objects.unlink(o); co.objects.link(o)
    for i in range(pods):
        if r.random()<.72: k=r.randrange(1,6); u=r.random(); p=np.array(pt[k])*(1-u)+np.array(pt[k+1])*u; R0=.072
        else: q=r.choice(br); k=r.randrange(0,2); p=np.array(q[k+1]); R0=.045
        a=r.random()*6.28; o=bpy.data.objects.new(nm+"p",r.choice(PM)); o.location=(p[0]+(R0+.045)*math.cos(a),p[1]+(R0+.045)*math.sin(a),p[2]); o.rotation_euler=(r.uniform(-.2,.2),-.22*1,a); o.scale=(r.uniform(.75,1.15),)*3; co.objects.link(o)
    return co
def farm():
    """3階の、カカオの農園。落ち葉の地面と、木の通路。"""
    r=random.Random(5); bk=P_("cbk",(.19,.145,.105),.9,noise=.45,scale=14,bump=.5); lf=env.leaf_mat((.035,.095,.018),(.16,.28,.045)); PM=[podmesh(f"pd{i}",i,c) for i,c in enumerate(PC)]; [setattr(o,"location",(0,0,-90)) for o in PM]; PM=[o.data for o in PM]; C=[cacaotree(f"ct{i}",i+2,r.uniform(3.0,3.9),15,330,PM,lf,bk) for i in range(5)]
    def pl(x,y,i,s=1.0,a=None): e=link(bpy.data.objects.new("ct",None)); e.instance_type="COLLECTION"; e.instance_collection=C[i]; e.location=(x,y,0); e.scale=(s,)*3; e.rotation_euler[2]=r.random()*6.28 if a is None else a
    for y in np.arange(-3,15,1.9):
        for x in(-5.4,-3.5,-1.65,1.65,3.5,5.4): pl(x+r.uniform(-.3,.3),y+r.uniform(-.4,.4),r.randrange(5),r.uniform(.88,1.1))
    env.poly("fg",[(-12,-8),(12,-8),(12,20),(-12,20)],0,P_("fgs",(.15,.085,.045),.95,noise=.5,scale=6,bump=.4)); V=[];F=[]
    for _ in range(9000):
        x,y=r.uniform(-7.5,7.5),r.uniform(-5,16); 
        if abs(x)<1.0: continue
        a=r.random()*6.28; L=r.uniform(.10,.20); d=np.array([math.cos(a),math.sin(a),r.uniform(-.1,.25)])*L; s=np.array([-math.sin(a),math.cos(a),r.uniform(-.3,.3)])*L*.18; c=np.array([x,y,.012+r.random()*.03]); b=len(V); V+=[c,c+d*.5-s,c+d,c+d*.5+s]; F.append((b,b+1,b+2,b+3))
    n=NT("dlf"); q=n.n("NewGeometry").outputs["Random Per Island"]; n.bsdf(color=n.ramp(q,[(0,(.20,.095,.040)),(.5,(.36,.19,.075)),(.85,(.46,.30,.10)),(1,(.20,.22,.05))]),rough=.75); mesh_obj("dl",V,F,n.m,smooth=False); B=Boxes(); [B.add((0,y,.05),(1.9,.135,.06)) for y in np.arange(-7,17,.145)]; B.obj("wk",oak("wkw",(.36,.24,.14)))
    w=NT("sky3"); z=w.n("SeparateXYZ",{0:w.n("NewGeometry").outputs["Position"]}).outputs[2]; nz=w.n("TexNoise",{"Vector":w.n("NewGeometry").outputs["Position"],"Scale":.7,"Detail":4.0}).outputs[0]; c=w.ramp(w.math("ADD",w.math("DIVIDE",z,6.0),w.math("MULTIPLY",w.math("SUBTRACT",nz,.5),.35)),[(.10,(.06,.13,.035)),(.35,(.17,.30,.08)),(.55,(.55,.68,.60)),(1,(.50,.70,.95))]); e=w.n("Emission",{"Color":c,"Strength":1.0}); w.t.links.new(e.outputs[0],w.out.inputs[0]); grid("bw",np.array([[(9.5*math.cos(a),6+12*math.sin(a),z) for a in np.linspace(0,2*PI,60,endpoint=False)] for z in(-.5,3,7)]),w.m,wrap=True)
    mesh_obj("rfg",[(-10,-8,6.9),(10,-8,6.9),(10,20,6.9),(-10,20,6.9)],[(0,1,2,3)],E_("rfe",(.72,.86,1),.85)); B=Boxes(); [B.add((0,y,6.75),(20,.14,.22)) for y in np.arange(-7,20,1.8)]; [B.add((x,6,6.8),(.10,28,.14)) for x in np.arange(-9,10,1.8)]; B.obj("rfb",P_("rfbw",(.60,.62,.62),.5))
    for x,y in((-2.6,1),(2.4,4.5),(-2.5,8),(2.6,11.5),(.2,-2)): L=bpy.data.lights.new("sp","SPOT"); L.energy=900; L.spot_size=1.5; L.spot_blend=.6; L.color=(1,.93,.78); L.shadow_soft_size=.10; o=link(bpy.data.objects.new("sp",L)); o.location=(x,y-1,6.4); o.rotation_euler=(.18,0,0)
    area((0,5,6.3),(0,0,0),9,18,420,(.96,.98,1)); return PM
def podhero(PM):
    """幹から、じかに実がぶら下がる。"""
    b=P_("cbk",(.19,.145,.105),.9,noise=.45,scale=14,bump=.5); tube("ht",[(.01*math.sin(z*3),.01*math.cos(z*2),z) for z in np.linspace(-.5,5.2,40)],[.088+.008*math.sin(z*7) for z in np.linspace(-.5,5.2,40)],b,40)
    for i,(z,a,s,k) in enumerate(((.62,-1.75,1.15,0),(.50,-1.05,1.05,1),(.95,-2.35,1.0,2),(.98,-1.15,.9,3),(.28,-2.1,.85,4))): o=podmesh(f"hp{i}",i,PC[k],.21,.054,True); o.location=(.135*math.cos(a),.135*math.sin(a),z); o.rotation_euler=(0,-.12,a); o.scale=(s,)*3; tube("hs",[(.08*math.cos(a),.08*math.sin(a),z+.025),(.115*math.cos(a),.115*math.sin(a),z+.022),(.135*math.cos(a),.135*math.sin(a),z-.004)],[.011,.009,.010],b,12)
def podopen(kps,n,smooth):
    """実が半分に割れて、白い果肉に包まれた種が見える。"""
    r=random.Random(3); L,R=.21,.058; rind=podmesh("rx",1,PC[0],L,R,True); m=rind.data.materials[0]; bpy.data.objects.remove(rind); fl=P_("rfl",(.74,.60,.38),.5,noise=.12,scale=30); pu=P_("pul",(.80,.775,.70),.22,noise=.07,scale=60,spec=.55); E=[]
    for s in(-1,1):
        e=link(bpy.data.objects.new("hf",None)); E.append(e); NU,NV=80,90; V=[]
        def prof(t): return max(.001,math.sin(PI*t**.92))**.62*(1-.12*t)
        for j in range(NV+1):
            t=j/NV; q=prof(t)
            for i in range(NU+1): a=PI*i/NU; rr=R*q*(1+.075*math.cos(10*a)*(1 if int(round(a/(2*PI)*10))%2 else .72)+.022*math.sin(37*a+5*math.sin(23*t))*math.sin(61*t+a*3)); V.append((rr*math.cos(a),L*(t-.5),-rr*math.sin(a)))
        F=[(j*(NU+1)+i,j*(NU+1)+i+1,(j+1)*(NU+1)+i+1,(j+1)*(NU+1)+i) for j in range(NV) for i in range(NU)]; o=mesh_obj("rh",V,F,m); o.parent=e; I=[]
        for j in range(NV+1):   # 切り口と、くぼみ
            t=j/NV; q=prof(t); q2=max(0,prof(max(.001,min(.999,(t-.5)*1.12+.5)))) if abs(t-.5)<.44 else 0
            I.append([(R*q*f*(1),L*(t-.5),-R*q2*.72*math.sqrt(max(0,1-(f/.80)**2)) if abs(f)<.80 else 0) for f in np.linspace(-1,1,41)])
        o=grid("ri",np.array(I),fl); o.parent=e; k=0
        for row in(-1,0,1):
            for j in range(9 if row==0 else 8):
                y=L*.78*((j+.5)/(9 if row==0 else 8)-.5); q=prof(y/L+.5); x=row*R*.47*q; z=-.016+.007*(row==0)+r.uniform(-.002,.002)
                if s>0 or True: S=[(.001,-.0155),(.0075,-.0125),(.0112,-.005),(.0118,.003),(.0090,.011),(.001,.0150)]; o=lathe("sd",S,pu,(x,y,z),22); o.rotation_euler=(PI/2+r.uniform(-.3,.3),r.uniform(-.3,.3),r.uniform(-.35,.35)); o.scale=(1,.78,1.0); o.parent=e
    for f in range(-1,n+2):
        t=f/kps; q=smooth((t-.9)/1.3)
        for s,e in zip((-1,1),E): e.location=(s*(.001+.070*q),0,R*1.02+.030*math.sin(PI*q)); e.rotation_euler=(0,s*(PI/2-(PI/2-.10)*q),s*.10*q); e.keyframe_insert("location",frame=f+1); e.keyframe_insert("rotation_euler",frame=f+1)
    wood(); beans(r)
def wood(c=(.27,.155,.08)): env.poly("tp",[(-1.6,-1.6),(1.6,-1.6),(1.6,1.6),(-1.6,1.6)],0,oak("tpw",c))
def beans(r):
    m=P_("ben",(.17,.070,.035),.55,noise=.3,scale=60); o=lathe("bn",[(.001,-.0125),(.0060,-.0105),(.0088,-.004),(.0090,.003),(.0066,.0092),(.001,.0122)],m,(0,0,-9),18)
    for i in range(70): a=r.uniform(.3,2.8); d=r.uniform(.17,.36); q=link(bpy.data.objects.new("bn",o.data)); q.location=(d*1.05*math.cos(a),.05+d*.95*math.sin(a),.0055); q.rotation_euler=(PI/2+r.uniform(-.15,.15),0,r.random()*6.28); q.scale=(1,.62,1)
# ---- 工場
def steelm(): return P_("stl",(.60,.61,.62),.24,.95)
def mold(nm,nx=3,ny=5,m=None):
    """板チョコの型（15個のくぼみ）。"""
    S=.058; L=S*nx+.02; M=S*ny+.02; N=10; X=np.linspace(-L/2,L/2,nx*N+1); Y=np.linspace(-M/2,M/2,ny*N+1)
    def z(x,y):
        u=abs(((x+S*nx/2)/S)%1-.5)*2 if abs(x)<S*nx/2 else 1; v=abs(((y+S*ny/2)/S)%1-.5)*2 if abs(y)<S*ny/2 else 1; e=max(u,v); return -.0085 if e<.72 else (-.0085+(e-.72)/.20*.0068 if e<.92 else -.0017)
    X=sorted(set([round((i+a)*S-S*nx/2,6) for i in range(nx) for a in(0,.04,.14,.5,.86,.96,1)])); Y=sorted(set([round((i+a)*S-S*ny/2,6) for i in range(ny) for a in(0,.04,.14,.5,.86,.96,1)])); return X,Y,z,L,M
def barmesh(nm,m,nx=3,ny=5,top=True):
    X,Y,z,L,M=mold(nm,nx,ny); G=np.array([[(x,y,-z(x+1e-7,y+1e-7)+.004) for x in X] for y in Y]); o=grid(nm,G,m,smooth=False); B=[]; x0,x1,y0,y1=X[0],X[-1],Y[0],Y[-1]; h=.0057; mesh_obj(nm+"s",[(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0),(x0,y0,h),(x1,y0,h),(x1,y1,h),(x0,y1,h)],[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m).parent=o; return o
def line(y=0,x0=-6,x1=6,z=.95):
    """青いベルトの流れ作業台。"""
    st=steelm(); B=Boxes(); B.add(((x0+x1)/2,y,z-.07),(x1-x0,.50,.10)); [B.add(((x0+x1)/2,y+s*.27,z+.01),(x1-x0,.03,.09)) for s in(-1,1)]; [B.add((x,y+s*.2,z/2-.06),(.05,.05,z-.1)) for x in np.arange(x0+.2,x1,1.1) for s in(-1,1)]; B.obj("cv",st); b=Boxes(); b.add(((x0+x1)/2,y,z-.012),(x1-x0,.49,.02)); b.obj("cvb",P_("cvb",(.025,.13,.42),.5))
def plant():
    """ガラスの向こうの工場：大きな銀色のタンクと、管と、流れ作業。"""
    st=steelm(); br=P_("bcp",(.55,.34,.18),.2,.95); wh=P_("pwl",(.66,.675,.68),.5); fl=P_("pfl",(.17,.25,.235),.14,spec=.5); env.poly("pf",[(-16,-1),(16,-1),(16,20),(-16,20)],0,fl); mesh_obj("pw",[(-16,18,0),(16,18,0),(16,18,8),(-16,18,8)],[(0,1,2,3)],wh); mesh_obj("pc",[(-16,-1,7.5),(16,-1,7.5),(16,20,7.5),(-16,20,7.5)],[(3,2,1,0)],wh); [mesh_obj("ps",[(s*16,-1,0),(s*16,20,0),(s*16,20,8),(s*16,-1,8)],[(0,1,2,3)],wh) for s in(-1,1)]
    for i,x in enumerate(np.arange(-9,10,3.6)): lathe("tk",[(.16,.9),(.24,1.2),(1.25,1.9),(1.30,2.0),(1.30,4.4),(1.24,4.6),(.55,4.95),(.30,5.0),(.30,5.15),(.001,5.16)],st,(x,13.5,0),48); B=Boxes(); [B.add((x+a,13.5+b,1.0),(.10,.10,2.0)) for a in(-.9,.9) for b in(-.9,.9)]; B.obj("tl",st); tube("tp",[(x,13.5,5.1),(x,13.5,5.9),(x,12.0,6.1),(x,9,6.1),(x,8.6,5.8),(x,8.6,3.0)],.085,(st,br)[i%2],14); tube("tb",[(x,13.5,1.0),(x,13.5,.5),(x+1.8,13.5,.5)],.07,st,12)
    for x in np.arange(-7.2,8,3.6): lathe("ms",[(.001,1.0),(.95,1.0),(1.02,1.1),(1.05,1.95),(1.10,2.0),(1.02,2.0),(.96,1.12),(.001,1.06)],st,(x,8.6,0),56); lathe("mc",[(.001,1.78),(.99,1.78)],choco(),(x,8.6,0),56); [tube("ma",[(x,8.6,3.0),(x,8.6,1.9)],.05,st,12)]; B=Boxes(); B.add((x,8.6,1.84),(1.7,.07,.16),rot=.5+x); B.obj("mb",st); lathe("mh",[(.22,2.9),(.26,3.3),(.001,3.4)],st,(x,8.6,0),24)
    for y in(4.4,6.2): line(y,-15.5,15.5); m=P_("mwh",(.68,.70,.71),.4); r=random.Random(int(y)); [(lambda b:(b.add((x,y,.975),(.36,.42,.045)),b.obj("mo",m)))(Boxes()) for x in np.arange(-15,15,.62)]; X=Boxes(); [X.add((x+dx,y+dy,.998),(.14,.36,.006)) for x in np.arange(-15,15,.62) for dx in(-.085,.085) for dy in(0,)]; X.obj("mc2",choco())
    B=Boxes(); [(B.add((x,4.4,1.9),(1.5,.9,1.3)),B.add((x,4.4,1.18),(1.3,.5,.14))) for x in(-6,3.5)]; B.add((-1.2,6.2,1.95),(2.6,1.0,1.5)); B.obj("mcn",st); S=Boxes(); [S.add((x,3.94,2.0),(.5,.02,.34)) for x in(-6.2,3.3)]; S.obj("scr",E_("scr",(.25,.75,1),1.6))
    for i,(x,y,a) in enumerate(((-3.4,3.5,0),(1.0,5.35,15),(6.3,3.6,-20),(-8.6,5.3,30))): kid((x,y,0),a,1.68,(.72,.73,.74),seed=80+i)
    F=Boxes(); [F.add((x,0,3.2),(.045,.06,6.4)) for x in np.arange(-15,16,2.5)]; F.add((0,0,.5),(32,.12,.08)); F.obj("gfm",P_("blk2",(.05,.05,.055),.4)); g=Boxes(); g.add((0,0,3.2),(32,.015,6.4)); g.obj("ggl",glass_mat("ggl",(.97,.99,.99),.10,.01)); [area((x,y,7.3),(0,0,0),5,2.2,230,(.98,.99,1)) for x in(-10,-3.5,3.5,10) for y in(4,9,14)]
def pour(kps,n,smooth):
    """とろとろのチョコが、型に流れこむ。"""
    X,Y,z,L,M=mold("m"); wh=P_("mwh",(.70,.72,.73),.30,spec=.5); ch=choco("chl",(.135,.045,.017),.06); K=[-.42,0,.42]; fs=range(-1,n+2); T0=[-1.0,.35,2.0]; D=1.45; root=link(bpy.data.objects.new("mr",None)); N=90; r=random.Random(2); ph=[r.random()*6.28 for _ in range(5)]
    for kx,t0 in zip(K,T0):
        G=np.array([[(x+kx,y,z(x+1e-7,y+1e-7)+.012) for x in X] for y in Y]); grid("mo",G,wh,smooth=False); B=Boxes(); [B.add((kx+a,b,.004),(c,d,.022)) for a,b,c,d in((X[0]-.012,0,.026,M+.03),(X[-1]+.012,0,.026,M+.03),(0,Y[0]-.012,X[-1]-X[0]-.002,.026),(0,Y[-1]+.012,X[-1]-X[0]-.002,.026))]; o=B.obj("mor",wh); o.modifiers.new("b","BEVEL").width=.004
        # 広がるチョコ：角の丸い四角へ広がっていく面
        A=np.linspace(0,2*PI,N,endpoint=False)
        def coat(t):
            g=smooth(t/D) if t>0 else 0; V=[]; hx,hy=(X[-1]-.001),(Y[-1]-.001)
            for f in(0,.08,.16,.24,.32,.40,.48,.56,.64,.72,.80,.88,.94,.975,.99,.996,1.0):
                for a in A:
                    c,s=math.cos(a),math.sin(a); rb=1/max(abs(c)/hx,abs(s)/hy); rc=.16*(1+.05*math.sin(3*a+ph[0])+.03*math.sin(7*a+ph[1])); q=min(rb,rc*1.35*g+.0008); rr=q*f; zz=.0118-.0012*(1-g)*0+(.0024*(1-f**4))*(1-g)+.0009*math.sin(rr*190-t*16)*math.exp(-rr*26)*(1 if 0<t<D+.5 else 0)-(.004 if g<.01 else 0); V.append((kx+rr*c,rr*s,zz if f<1 else zz-.003))
            return V
        F=[(i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j) for i in range(16) for j in range(N)]; o=mesh_obj("lq",coat(-1),F,ch); o.shape_key_add(name="b")
        for f in fs:
            k=o.shape_key_add(name=f"k{f}"); k.data.foreach_set("co",np.array(coat(f/kps-t0),dtype=np.float32).ravel())
            for h,v in((f-1,0),(f,1),(f+1,0)): k.value=v; k.keyframe_insert("value",frame=h+1)
        linear(o)
    st=steelm(); nz=link(bpy.data.objects.new("nz",None)); H=.20; s=tube("str",[(.0016*math.sin(z*60),0,z) for z in np.linspace(0,H,30)],[.0085+.007*math.exp(-z*70)+.0035*(z/H)**2 for z in np.linspace(0,H,30)],ch,24); s.parent=nz; a=lathe("nzl",[(.013,0),(.016,0),(.034,.05),(.036,.10),(.001,.10)],st,(0,0,H-.012),40); a.parent=nz; B=Boxes(); B.add((0,0,H+.13),(.20,.16,.09)); b=B.obj("nzb",st); b.parent=nz; b.modifiers.new("b","BEVEL").width=.008
    for f in fs:
        t=f/kps; u=smooth((t-1.60)/.55); nz.location=(.42*u,0,.012+.10*math.sin(PI*u)); nz.keyframe_insert("location",frame=f+1)
    b=Boxes(); b.add((0,0,-.020),(4,.52,.02)); b.obj("cvb",P_("cvb",(.025,.13,.42),.5)); B=Boxes(); [B.add((0,s_*.28,-.005),(4,.04,.06)) for s_ in(-1,1)]; B.obj("cv",st); env.poly("fl",[(-4,-4),(4,-4),(4,4),(-4,4)],-.5,P_("pfl",(.42,.46,.45),.18))
def linear(o):
    ac=o.data.shape_keys.animation_data.action; cv=ac.fcurves if hasattr(ac,"fcurves") else [c for l in ac.layers for s in l.strips for b_ in s.channelbags for c in b_.fcurves]
    for c in cv:
        for kp in c.keyframe_points: kp.interpolation="LINEAR"
def demold(kps,n,smooth):
    """型がふわりと持ち上がると、つやつやの板チョコがならんでいる。"""
    ch=choco("chs",(.125,.043,.017),.20); wh=P_("mwh",(.70,.72,.73),.30,spec=.5); X,Y,z,L,M=mold("m"); b=Boxes(); b.add((0,0,-.012),(6,.56,.02)); b.obj("cvb",P_("cvb",(.025,.13,.42),.5)); st=steelm(); B=Boxes(); [B.add((0,s_*.31,.005),(6,.05,.07)) for s_ in(-1,1)]; B.obj("cv",st); bar=barmesh("bar",ch); D=[bar.data,[o for o in bpy.context.scene.objects if o.name.startswith("bars")][0].data]; bar.location=(0,0,-9); BR=[]
    for i in range(-4,5):
        for d in D: q=link(bpy.data.objects.new("br",d)); q["i"]=i; BR.append((q,i*.245))
    mo=link(bpy.data.objects.new("mo",None))
    for i in(-1,0,1):
        G=np.array([[(x+i*.245,y,-z(x+1e-7,y+1e-7)+.0052) for x in X] for y in Y]); o=grid("mg",G,wh,smooth=False); o.modifiers.new("s","SOLIDIFY").thickness=.004; o.parent=mo; B=Boxes(); [B.add((i*.245+a,b_,.010),(c,d,.020)) for a,b_,c,d in((-L/2-.008,0,.022,M+.04),(L/2+.008,0,.022,M+.04),(0,-M/2-.008,L+.03,.022),(0,M/2+.008,L+.03,.022))]; o=B.obj("mgr",wh); o.parent=mo
    A=Boxes(); A.add((0,0,.045),(.80,.06,.03)); [A.add((x,0,.032),(.03,.34,.02)) for x in(-.245,0,.245)]; A.add((0,0,.40),(.07,.07,.70)); o=A.obj("arm",st); o.parent=mo
    for f in range(-1,n+2):
        t=f/kps; u=smooth((t-.75)/.75); k=.012*math.sin(t*40)*max(0,1-abs(t-.6)/.16)*.25; mo.location=(0,0,.0004+k+.55*u*u); mo.rotation_euler=(.0,.06*u,0); mo.keyframe_insert("location",frame=f+1); mo.keyframe_insert("rotation_euler",frame=f+1)
        for q,x in BR: q.location=(x+.20*max(0,t-1.5)**1.2,0,.0); q.keyframe_insert("location",frame=f+1)
def topping(kps,n,smooth):
    """自分だけの板チョコ：好きな具が、ぱらぱら落ちる。"""
    r=random.Random(6); ch=choco("chm",(.145,.050,.019),.10); wh=P_("mwh",(.70,.72,.73),.30,spec=.5); hx,hy=.060,.115; B=Boxes(); B.add((0,0,-.004),(hx*2+.05,hy*2+.05,.022)); o=B.obj("tr",wh); o.modifiers.new("b","BEVEL").width=.006; G=[[(x,y,.0085+.0006*math.sin(x*80)*math.sin(y*60)) for x in np.linspace(-hx,hx,30)] for y in np.linspace(-hy,hy,50)]; grid("sl",np.array(G),ch); B=Boxes(); [B.add((a,b,.008),(c,d,.014)) for a,b,c,d in((-hx-.006,0,.012,hy*2+.024),(hx+.006,0,.012,hy*2+.024),(0,-hy-.006,hx*2,.012),(0,hy+.006,hx*2,.012))]; B.obj("trr",wh); wood((.43,.28,.15)); K=[]
    al=P_("alm",(.50,.25,.095),.5,noise=.2,scale=90); be=P_("ber",(.50,.018,.035),.3,spec=.5,noise=.2,scale=90); pi=P_("pst",(.25,.33,.055),.5,noise=.2,scale=90); ma=P_("mar",(.80,.76,.70),.6); co=P_("cof",(.72,.50,.24),.6,noise=.2,scale=120); bl=P_("blu",(.045,.16,.52),.3)
    SH=[lathe("s0",[(.001,-.0125),(.0055,-.006),(.0068,.002),(.0042,.010),(.001,.0130)],al,(0,0,-9),20),lathe("s1",[(.001,-.0058),(.0046,-.0035),(.0058,.0008),(.0035,.0052),(.001,.0060)],be,(0,0,-9),16),lathe("s2",[(.001,-.0070),(.0036,-.0035),(.0042,.001),(.0026,.0058),(.001,.0075)],pi,(0,0,-9),16),lathe("s3",[(.001,-.0062),(.0060,-.0058),(.0066,0),(.0060,.0058),(.001,.0062)],ma,(0,0,-9),20),lathe("s4",[(.001,-.0035),(.0030,-.0022),(.0036,0),(.0024,.0026),(.001,.0034)],co,(0,0,-9),10),lathe("s5",[(.001,-.0026),(.0052,-.0024),(.0060,0),(.0052,.0024),(.001,.0026)],bl,(0,0,-9),24)]; P=[]
    tries=0
    while len(P)<74 and tries<9000:
        tries+=1; x,y=r.uniform(-hx+.008,hx-.008),r.uniform(-hy+.008,hy-.008); k=r.choices(range(6),(4,5,4,3,7,3))[0]; R=(.0095,.0068,.0062,.0072,.004,.0066)[k]
        if all(math.hypot(x-a,y-b)>(R+q)*.95 for a,b,q in P): P.append((x,y,R)); o=link(bpy.data.objects.new("tp",SH[k].data)); lay=k in(0,2); K.append((o,x,y,.0115+(.003 if lay else .0015),(PI/2+r.uniform(-.25,.25),r.uniform(-.2,.2),r.random()*6.28) if lay else (r.uniform(-.3,.3),r.uniform(-.3,.3),r.random()*6.28),.25+2.3*len(P)/74+r.uniform(0,.2),[r.gauss(0,2) for _ in range(3)]))
    for f in range(-1,n+2):
        t=f/kps
        for o,x,y,z,e,t1,w in K: q=max(0,1-max(0,(t-t1+.38)/.38)); o.location=(x+w[0]*.006*q,y+w[1]*.006*q,z+.30*(1-(1-q)**2)**1.0*(1 if q>0 else 0)); o.rotation_euler=tuple(a+b*q for a,b in zip(e,w)); o.keyframe_insert("location",frame=f+1); o.keyframe_insert("rotation_euler",frame=f+1)
    for i,(x,y,k) in enumerate(((-.17,.11,0),(.17,.12,1),(-.175,-.02,2),(.175,-.01,3),(-.16,-.15,5))): bowl(x,y,SH[k],r)
def bowl(x,y,S,r):
    lathe("bw",[(.001,.002),(.026,.002),(.046,.022),(.050,.040),(.0475,.040),(.043,.023),(.024,.007),(.001,.006)],P_("bwl",(.62,.60,.56),.35),(x,y,0),48)
    for _ in range(85): a=r.random()*6.28; d=.040*r.random()**.5; o=link(bpy.data.objects.new("bi",S.data)); o.location=(x+d*math.cos(a),y+d*math.sin(a),.030+.009*(1-(d/.040)**2)+r.uniform(-.004,.004)); o.rotation_euler=[r.random()*6.28 for _ in range(3)]
def melt(kps,n,smooth):
    """とけたチョコが、ゆっくり回る。"""
    ch=choco("chv",(.095,.030,.011),.06); st=steelm(); NR,NA=90,180; G=[]
    for i in range(NR+1):
        rr=.50*i/NR; G.append([(rr*math.cos(a),rr*math.sin(a),.010*math.sin(rr*46-3*a)*math.exp(-((rr-.22)/.17)**2)*(.35+rr*1.4)-.050*math.exp(-(rr/.060)**2)+.006*math.sin(rr*90-2*a)*math.exp(-rr*12)) for a in np.linspace(0,2*PI,NA,endpoint=False)])
    o=grid("sw",np.array(G),ch,wrap=True); lathe("vt",[(.50,-.30),(.505,.10),(.53,.12),(.54,.10),(.54,-.30)],st,(0,0,0),120); ax=link(bpy.data.objects.new("ax",None)); tube("sh",[(0,0,-.05),(0,0,.9)],.022,st,24).parent=ax; B=Boxes(); B.add((0,0,.035),(.80,.035,.05)); b=B.obj("bl",st); b.parent=ax; b.modifiers.new("b","BEVEL").width=.006; r=.0
    for f in range(-1,n+2): t=f/kps; o.rotation_euler[2]=.62*t; o.keyframe_insert("rotation_euler",frame=f+1); ax.rotation_euler[2]=.62*t+.6; ax.keyframe_insert("rotation_euler",frame=f+1)
def flat(o):
    for q in bpy.context.scene.objects:
        if q.animation_data and q.animation_data.action and not q.data is None and getattr(q.data,"shape_keys",None) is None: pass
# ---- 館内：大きな箱・お店・ホール
def hall(box=False,shop=False,obj=False):
    """明るい1階のホール。"""
    fl=P_("hfl",(.50,.46,.41),.22,noise=.07,scale=1.4,spec=.5); wl=P_("hwl",(.56,.45,.34),.7,noise=.05,scale=1); env.poly("hf",[(-14,-9),(14,-9),(14,13),(-14,13)],0,fl); wd=oak("hwd",(.42,.28,.16)); ce=P_("hce",(.60,.585,.56),.8); mesh_obj("hc",[(-14,-9,5),(14,-9,5),(14,13,5),(-14,13,5)],[(3,2,1,0)],ce); mesh_obj("hb",[(-14,13,0),(14,13,0),(14,13,5),(-14,13,5)],[(0,1,2,3)],wl); [mesh_obj("hs",[(s*14,-9,0),(s*14,13,0),(s*14,13,5),(s*14,-9,5)],[(0,1,2,3)],wl) for s in(-1,1)]; S=Boxes(); [S.add((x,4,4.86),(.10,18,.20)) for x in np.arange(-13.5,14,.55)]; S.obj("hsl",wd); [area((x,y,4.7),(0,0,0),2.5,2.5,90,(1,.90,.76)) for x in(-9,-3,3,9) for y in(-5,1,7)]
    if obj:   # まんなかの、大きな金色のカカオ
        gd=P_("gdc",(.33,.165,.045),.22,.75,noise=.15,scale=3); NU,NV=110,70; V=[]
        for j in range(NV+1):
            t=j/NV; q=max(.001,math.sin(PI*t))**.6
            for i in range(NU+1): a=PI+PI*i/NU; rr=.78*q*(1+.07*math.cos(10*a)); V.append((3.4*(t-.5),rr*1.15*math.cos(a),.86+rr*math.sin(a)))
        mesh_obj("gp",V,[(j*(NU+1)+i,(j+1)*(NU+1)+i,(j+1)*(NU+1)+i+1,j*(NU+1)+i+1) for j in range(NV) for i in range(NU)],gd).modifiers.new("s","SOLIDIFY").thickness=.07; r=random.Random(3); be=P_("gbe",(.24,.115,.038),.28,.6)
        for row in(-1,0,1):
            for j in range(9): t=(j+.5)/9; q=math.sin(PI*(t*.86+.07))**.6; o=lathe("gb",[(.001,-.23),(.11,-.17),(.165,-.05),(.165,.06),(.11,.17),(.001,.22)],be,(3.4*.86*(t-.5),row*.46*q,.84+.10*(row==0)),26); o.rotation_euler=(r.uniform(-.2,.2)+(.45*row),r.uniform(-.2,.2),0)
        B=Boxes(); B.add((0,0,.06),(4.4,2.6,.12)); B.obj("gst",wd); [kid((x,y,0),a,h,c,seed=90+i) for i,(x,y,a,h,c) in enumerate(((-2.0,-2.0,-25,1.15,(.55,.10,.08)),(-2.9,-1.9,-40,1.66,(.20,.25,.33)),(2.7,1.9,130,1.70,(.42,.38,.33)),(-5.5,6.2,0,1.68,(.13,.16,.20)),(4.6,6.3,10,1.62,(.50,.42,.34))))]
        # 奥：ガラスの中の製造ライン
        st=steelm(); B=Boxes(); B.add((0,10.4,.92),(20,.55,.10)); [B.add((x,10.4,.45),(.06,.4,.9)) for x in np.arange(-9.5,10,1.6)]; [B.add((x,10.6,1.75),(1.5,.9,1.2)) for x in(-6.5,-1,5.5)]; B.obj("ln",st); b=Boxes(); b.add((0,10.4,.98),(20,.48,.02)); b.obj("cvb",P_("cvb",(.025,.13,.42),.5)); X=Boxes(); [X.add((x,10.4,1.0),(.17,.34,.02)) for x in np.arange(-9.8,10,.27)]; X.obj("lnc",choco()); F=Boxes(); [F.add((x,8.6,1.9),(.06,.08,3.8)) for x in np.arange(-10,10.1,2.5)]; F.add((0,8.6,3.8),(20,.10,.10)); F.add((0,8.6,.35),(20,.10,.7)); F.obj("lnf",P_("navy",NAVY,.35)); g=Boxes(); g.add((0,8.6,2.2),(20,.012,3.1)); g.obj("lng",glass_mat("ggl",(.96,.98,.98),.5,.03)); area((0,10.4,4.4),(0,0,0),18,1,260,(.97,.99,1)); [kid((x,11.5,0),180,1.68,(.72,.73,.74),seed=96+i) for i,x in enumerate((-3.5,2.6))]
    if box: bigbox()
    if shop: shopping()
def bigbox():
    """人が入れる、大きなチョコの箱。"""
    nv=P_("navy",NAVY,.35); gd=P_("gld",(.66,.45,.16),.3,.9); L,D,H=2.5,1.5,.82; t=.05; B=Boxes(); [B.add(p,s) for p,s in(((0,0,.06),(L,D,.10)),((0,-D/2,H/2),(L,t,H)),((0,D/2,H/2),(L,t,H)),((-L/2,0,H/2),(t,D,H)),((L/2,0,H/2),(t,D,H)))]; R=Matrix.Rotation(-.28,3,'X'); c=Vector((0,D/2+.04,H)); B.add(tuple(c+R@Vector((0,0,D/2))),(L+.06,.06,D+.04),rot=R); B.add(tuple(c+R@Vector((0,-.15,D))),(L+.06,.30,.05),rot=R); [B.add(tuple(c+R@Vector((s*(L/2+.01),-.15,D/2))),(.05,.30,D),rot=R) for s in(-1,1)]; B.obj("bb",nv); G=Boxes(); [G.add((0,-D/2-.028,z),(L,.006,.018)) for z in(.10,H-.07)]; G.obj("bbg",gd); ch=choco("chb",(.125,.043,.017),.28); C=Boxes()
    for i in range(6):
        for j in range(3):
            x,y=(i-2.5)*.395,(j-1)*.44
            if (i,j) in((2,0),(3,0),(2,1),(3,1)): continue
            C.add((x,y,.56),(.36,.40,.30))
    o=C.obj("bbc",ch); o.modifiers.new("b","BEVEL").width=.035; o.modifiers["b"].segments=4; W=Boxes(); [W.add((x,0,.50),(.012,D-.1,.55)) for x in np.arange(-.79*1.25,1.0,.395)]; W.obj("bbw",P_("bbw",(.62,.55,.42),.8)); tube("rib",[(-L/2-.03,-D/2-.03,.45),(0,-D/2-.035,.45),(L/2+.03,-D/2-.03,.45)],.022,gd,10)
    front((-.20,-.18,.0),1.22,(.62,.10,.10),1); front((.22,-.16,.0),1.12,(.70,.46,.06),2)
    bk=Boxes(); bk.add((0,3.0,2.3),(7.5,.12,4.6)); bk.obj("bkd",P_("bkd",(.64,.42,.055),.7)); q=Boxes(); [q.add((x,2.93,z),(.50,.03,.50),rot=Matrix.Rotation(.4,3,'Y')) for x,z in((-2.9,3.6),(-2.2,1.3),(2.4,3.4),(3.1,1.5))]; q.obj("bkq",ch)
def front(p,h,c,seed):
    """箱の中で両手を上げる子ども（こちら向き。顔は描きこまない）。"""
    e=kid((p[0],p[1],p[2]),180,h,c,seed=70+seed); x,y=p[0],p[1]; k=h/1.7; cl=P_(f"kc{70+seed}",c,.85); sk=P_("ksk",(.45,.29,.21),.6)
    return e
def shopping():
    """200種類のチョコがならぶ、お店のたな。"""
    wd=oak("hwd",(.42,.28,.16)); r=random.Random(8); CL=((.012,.035,.24),(.50,.025,.03),(.62,.42,.03),(.16,.36,.06),(.40,.22,.11),(.62,.58,.50),(.20,.065,.030),(.58,.20,.05)); B=Boxes(); G=[Boxes() for _ in CL]
    for k,(x0,y0) in enumerate(((-3.6,1.6),(3.6,1.6),(-3.6,5.2),(3.6,5.2))):
        for t in range(4): B.add((x0,y0+t*.30,.24+t*.13),(4.6,.34,.48+t*.26)); 
        for t in range(4):
            x=x0-2.15
            while x<x0+2.1: c=r.randrange(8); w=r.choice((.18,.24,.30)); n=r.randrange(2,6); [G[c].add((x+w/2+r.uniform(-.004,.004),y0+t*.30-.01,.48+t*.26+.028+q*.052),(w,.20,.048)) for q in range(n)]; x+=w+.035
    for z in np.arange(.5,3.1,.52): B.add((0,11.4,z),(20,.45,.05)); x=-9.8; 
    for z in np.arange(.5,2.7,.52):
        x=-9.8
        while x<9.6: c=r.randrange(8); w=r.choice((.22,.30,.38)); [G[c].add((x+w/2,11.3,z+.06+q*.075),(w,.26,.070)) for q in range(r.randrange(2,6))]; x+=w+.05
    B.obj("sh",wd); [g.obj("gb",P_(f"gb{i}",CL[i],.45)) for i,g in enumerate(G)]; [kid((x,y,0),a,h,c,seed=100+i) for i,(x,y,a,h,c) in enumerate(((-.7,2.2,-60,1.66,(.42,.38,.33)),(.9,4.8,40,1.62,(.13,.18,.25)),(-.4,8.2,10,1.70,(.34,.16,.13)),(5.4,.5,10,1.60,(.22,.28,.24))))]; area((0,11,3.6),(math.radians(-25),0,0),18,.5,160,(1,.92,.80))
def soft(x=0,y=0,z=0):
    """チョコのソフトクリーム。"""
    n=NT("wfl"); q=n.n("UVMap",uv_map="uv").outputs[0]; cn=P_("cnm",(.58,.30,.10),.6,noise=.2,scale=70); V=[];F=[]; NU,NV=96,50
    for j in range(NV+1):
        t=j/NV
        for i in range(NU): a=2*PI*i/NU; R=.010+.024*t; d=.0011*(1 if (math.sin(a*9+t*26)>.72 or math.sin(a*9-t*26)>.72) else 0); V.append((x+(R+d)*math.cos(a),y+(R+d)*math.sin(a),z+.115*t))
    F=[(j*NU+i,j*NU+(i+1)%NU,(j+1)*NU+(i+1)%NU,(j+1)*NU+i) for j in range(NV) for i in range(NU)]; mesh_obj("con",V,F,cn); lathe("sfd",[(.001,.1275),(.0365,.1245),(.0365,.118)],P_("sfc",(.235,.105,.050),.38,noise=.03,scale=30,spec=.45),(x,y,z),64); lathe("cnr",[(.0345,.108),(.0375,.112),(.0375,.126),(.033,.126)],cn,(x,y,z),64); cr=P_("sfc",(.235,.105,.050),.38,noise=.03,scale=30,spec=.45); N,M=420,20; V=[]
    for i in range(N+1):
        t=i/N; a=t*2*PI*4.6; R=.0245*(1-t)**.85; rr=.0140*(1-.72*t); h=.126+.086*t; c=np.array([R*math.cos(a),R*math.sin(a),h]); o=np.array([math.cos(a),math.sin(a),0])
        for j in range(M): b=2*PI*j/M; w=rr*(1+.10*math.cos(5*b)); V.append(tuple(np.array([x,y,z])+c+o*w*math.cos(b)+np.array([0,0,1])*w*.92*math.sin(b)))
    F=[(i*M+j,i*M+(j+1)%M,(i+1)*M+(j+1)%M,(i+1)*M+j) for i in range(N) for j in range(M)]; F.append(tuple(range(M))); mesh_obj("sfs",V,F,cr); B=Boxes(); [B.add((x+a,y+b,z-.01),(c,d,.05)) for a,b,c,d in((-.07,0,.10,.10),(.07,0,.10,.10),(0,-.035,.04,.03),(0,.035,.04,.03))]; B.obj("hld",oak("hld",(.36,.22,.12))); env.poly("tp",[(-1.6,-1.6),(1.6,-1.6),(1.6,1.6),(-1.6,1.6)],z-.036,oak("tpw",(.48,.33,.19))); lathe("sft",[(.001,.24),(.0022,.232),(.0055,.218),(.0070,.208),(.001,.204)],cr,(x,y,z),20); o=body("sfb",[(0,0,.030,.030),(.02,0,.026,.026)],lambda *q:(1,1,1),cr,n=10,k=20); o.location=(x,y,z+.118)
