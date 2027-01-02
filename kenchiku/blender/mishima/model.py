"""13本目 三島スカイウォーク：谷にかかる、歩く人だけのつり橋。写真を見て似せた形で、図面どおりではない。まわりの山・街・海は、おおよその向きだけ合わせた作り物。
座標：橋は y=-200（入り口）から y=200。道の高さ z=0、谷底は z=-71。富士山は北西、海は南西。単位 m（遠くの山と海は、近くに半分の大きさで置く）。"""
import math,random,os,sys
import numpy as np
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
sp=_load("shinpuhkan"); eb=sp.eb; P_,E_,area=eb.P_,eb.E_,eb.area
NIGHT=False; HT=43.5; X0=1.55; XT=2.15
def begin(): sp.begin()
def sm(x): x=np.clip(x,0,1); return x*x*(3-2*x)
def dz(y): return 2.6*(1-np.minimum(1,(np.asarray(y,float)/200)**2))
def zc(y): return 4.45+(HT-4.45)*(np.asarray(y,float)/200)**2
def xc(y): return X0+(XT-X0)*(np.asarray(y,float)/200)**2
# ---- 地形
_N=None
def _noise(x,y,s,seed=0):
    global _N
    if _N is None:
        from scipy.ndimage import gaussian_filter as G
        _N=[(lambda q:(q/q.std()).astype(np.float32))(G(np.random.default_rng(k).standard_normal((512,512)),6,mode="wrap")) for k in range(4)]
    from scipy.ndimage import map_coordinates as mc
    x,y=np.broadcast_arrays(np.asarray(x,float),np.asarray(y,float)); return mc(_N[seed%4],[(x/s*6+100).ravel(),(y/s*6+200).ravel()],order=1,mode="grid-wrap").reshape(x.shape)
def far(x,y):
    """遠くの地形：西は街と海へ下り、北と東は箱根の山、北西に愛鷹山と富士山。"""
    x,y=np.asarray(x,float),np.asarray(y,float); r=np.hypot(x,y); a=np.degrees(np.arctan2(y,x))%360; ang=lambda c: np.abs((a-c+180)%360-180)
    w=1-sm((ang(212)-45)/42); low=-62*sm((r-250)/500)-143*sm((r-500)/1700); up=(70+_noise(x,y,1700,1)*46)*sm((r-700)/2300)+190*sm((r-2600)/3600)*(1-sm((ang(35)-70)/40)); h=low*w+up*(1-w)
    mid=1-sm((ang(132)-18)/22); h=h*(1-mid*.9)-60*mid*sm((r-900)/2500)
    h+=(_noise(x,y,620,2)*17+_noise(x,y,230,3)*7)*sm((r-500)/900)*(1-w*.9*sm((r-1900)/1200))
    h-=14*w*sm((r-3300)/500); px,py=4700*math.cos(math.radians(146)),4700*math.sin(math.radians(146)); d=np.hypot(x-px,(y-py)); h+=430*np.exp(-(d/1050)**1.5)*(1+.16*_noise(x,y,600,0))
    for c,rr,hh,sg in((236,7600,330,1300),(250,7000,250,900),(262,7600,300,1200),(281,6800,260,1400)): h+=hh*np.exp(-np.hypot(x-rr*math.cos(math.radians(c)),y-rr*math.sin(math.radians(c)))**2/(2*(sg*.55)**2))*(1+.2*_noise(x,y,500,2))
    return h
def gz(x,y):
    x,y=np.asarray(x,float),np.asarray(y,float); r=np.hypot(x,y); yc=26*np.sin(x/150.)*sm(np.abs(x)/120); t=np.abs(y-yc)/203.; V=-71*(1-sm((t-.045)/.96)**1.12)+.0*x; V=V-x*.055*(1-sm(t-.2))*0
    sidey=sm((np.abs(y)-196)/20); pl=np.where(y<0,sm((130-np.abs(x))/60),sm((46-np.abs(x))/40))                     # 両はしの広場は平ら
    n=(_noise(x,y,150,0)*6.5+_noise(x,y,60,1)*2.2); edge=sm((np.abs(x)-20)/90); V=V+n*np.maximum(edge,.30)*(1-sidey*pl)*(1-.0*t)
    V=V+sidey*(1-pl)*(np.where(y>0,1,-.35)*.11*(np.abs(y)-200)+np.where(x<0,-.24,.07)*np.maximum(np.abs(x)-np.where(x<0,55,40),0)); V=V+np.where((y>0),.10*np.clip(y-262,0,400)*pl,0)
    V=V+np.where(np.abs(y)<215,(np.clip(x,-500,500))*np.where(x<0,.07,.045)*sm((np.abs(x)-60)/200),0)
    V=np.where((np.abs(y)>203)&(pl>.98)&(np.abs(y)<262),-.12,V); w=1-sm((r-430)/420); return V*w+far(x,y)*(1-w)
def ground_mat():
    n=NT("gmt"); g=n.n("NewGeometry"); p=g.outputs["Position"]; z=n.n("SeparateXYZ",{0:p}).outputs[2]; a=n.n("TexNoise",{"Vector":p,"Scale":.012,"Detail":10.0,"Roughness":.72}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":.16,"Detail":6.0,"Roughness":.7}).outputs[0]; v=n.n("TexVoronoi",{"Vector":p,"Scale":.11}); dk=n.n("SeparateColor",{"Color":v.outputs["Color"]}).outputs[0]
    c=n.mix(n.ramp(a,[(.36,(0,0,0)),(.64,(1,1,1))]),(.030,.050,.018),(.085,.110,.034)); c=n.mix(1.0,c,n.ramp(dk,[(0,(.55,.6,.55)),(1,(1.45,1.35,1.1))]),"MULTIPLY"); c=n.mix(1.0,c,n.ramp(v.outputs["Distance"],[(0,(1.25,1.25,1.2)),(.8,(.35,.4,.4))]),"MULTIPLY")
    flat=n.ramp(z,[(0,(1,1,1)),(1,(0,0,0))]); s=n.ramp(n.math("ADD",n.math("MULTIPLY",z,1/40.),199/40.),[(0,(1,1,1)),(1,(0,0,0))])                                             # 低い平野は、街と畑の色
    t=n.ramp(f,[(.35,(.12,.13,.075)),(.5,(.24,.235,.21)),(.62,(.30,.30,.29))]); c=n.mix(s,c,t); n.bsdf(color=c,rough=.95,spec=.1,normal=n.n("Bump",{"Height":n.math("MULTIPLY",v.outputs["Distance"],-1.0),"Strength":.9,"Distance":3.0}).outputs[0]); return n.m
def near_mat():
    n=NT("nmt"); p=n.n("NewGeometry").outputs["Position"]; a=n.n("TexNoise",{"Vector":p,"Scale":.06,"Detail":10.0,"Roughness":.72}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":2.2,"Detail":6.0,"Roughness":.7}).outputs[0]
    c=n.ramp(a,[(.34,(.030,.042,.014)),(.52,(.085,.100,.034)),(.70,(.20,.165,.085))]); c=n.mix(1.0,c,n.ramp(f,[(.3,(.6,.62,.6)),(.7,(1.3,1.25,1.2))]),"MULTIPLY"); q=n.n("VectorMath",{0:p},operation="LENGTH").outputs["Value"]; v=n.n("TexVoronoi",{"Vector":p,"Scale":.12}); fo=n.mix(1.0,n.mix(n.n("SeparateColor",{"Color":v.outputs["Color"]}).outputs[0],(.035,.062,.020),(.120,.150,.045)),n.ramp(v.outputs["Distance"],[(0,(1.2,1.2,1.2)),(.8,(.3,.35,.35))]),"MULTIPLY"); c=n.mix(n.ramp(n.math("DIVIDE",q,1000.0),[(.60,(0,0,0)),(.72,(1,1,1))]),c,fo); n.bsdf(color=c,rough=.95,spec=.1,normal=n.n("Bump",{"Height":f,"Strength":.7,"Distance":.25}).outputs[0]); return n.m
def fuji():
    """富士山。上のほうは雪。"""
    A=math.radians(125); cx,cy=13000*math.cos(A),13000*math.sin(A); na,nr=720,150; th=np.linspace(0,2*np.pi,na,endpoint=False); rr=np.concatenate([np.linspace(0,210,14),np.linspace(230,9000,nr-14)**1.0]); T,R=np.meshgrid(th,rr); g=np.random.default_rng(5)
    from scipy.ndimage import gaussian_filter1d as G1
    rid=sum(G1(g.standard_normal(na),s,mode="wrap")*s**.5*w for s,w in((1.6,1.0),(4,1.0),(11,1.1))); rid=rid/rid.std(); rim=G1(g.standard_normal(na),9,mode="wrap"); rim/=rim.std()
    q=np.maximum(R-200,0); z=-212+1895*(.30*np.exp(-q/1150)+.70*np.exp(-q/4300)); z=z-np.where(R<200,(1-(R/200)**2)*60,0)+rim[None]*14*np.exp(-np.abs(R-200)/160); z=z+rid[None]*np.clip(q/900,0,1)*np.exp(-q/2600)*34
    P=np.stack([cx+R*np.cos(T),cy+R*np.sin(T),z],-1); n=NT("fuji"); p=n.n("NewGeometry").outputs["Position"]; zz=n.n("SeparateXYZ",{0:p}).outputs[2]; t=n.n("TexNoise",{"Vector":n.n("Attribute",attribute_name="tint").outputs["Vector"],"Scale":34.0,"Detail":8.0,"Roughness":.66}).outputs[0]
    sn=n.ramp(n.math("ADD",n.math("MULTIPLY",n.math("SUBTRACT",zz,760.0),1/620.),n.math("MULTIPLY",n.math("SUBTRACT",t,.5),2.3)),[(.18,(0,0,0)),(.44,(1,1,1))]); lo=n.ramp(n.math("MULTIPLY",n.math("ADD",zz,210.0),1/900.),[(0,(.030,.050,.036)),(.45,(.040,.054,.050)),(.8,(.060,.062,.072))]); n.bsdf(color=n.mix(sn,lo,(.86,.89,.94)),rough=.8,spec=.15)
    tint=np.stack([np.cos(T)*1.0,np.sin(T)*1.0,R/9000,np.ones_like(R)],-1); grid("fuji",P[::-1],n.m,wrap=True,attr=tint[::-1],flip=True)
def land():
    x=np.arange(-900,901,6.0); y=np.arange(-900,901,6.0); X,Y=np.meshgrid(x,y,indexing="ij"); Z=gz(X,Y); grid("near",np.stack([X,Y,Z],-1),near_mat())
    a=np.linspace(0,2*np.pi,901)[:-1]; r=np.concatenate([np.linspace(840,3000,70),np.geomspace(3060,15000,90)]); R,A=np.meshgrid(r,a,indexing="ij"); X,Y=R*np.cos(A),R*np.sin(A); grid("far",np.stack([X,Y,far(X,Y)-4*(R<900)+_noise(X,Y,46,1)*3.0*(far(X,Y)>-170)],-1)[::-1],ground_mat(),wrap=True,flip=True); fuji()
    n=NT("sea"); p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":.02,"Detail":6.0,"Roughness":.7}).outputs[0]; n.bsdf(color=n.ramp(n.n('TexNoise',{'Vector':n.n('VectorMath',{0:p,1:(.0006,.0018,1)},operation='MULTIPLY').outputs[0],'Scale':1.0,'Detail':5.0}).outputs[0],[(.3,(.016,.070,.135)),(.7,(.034,.125,.205))]),rough=.9,spec=0.0,normal=n.n("Bump",{"Height":t,"Strength":.25,"Distance":6.0}).outputs[0])
    an=np.linspace(math.radians(188),math.radians(283),90); co=[(3250+300*math.sin(k*3.1)+170*math.sin(k*7.3+1)) for k in an]; V=[(c*math.cos(k),c*math.sin(k),-199.0) for c,k in zip(co,an)]+[(19000*math.cos(k),19000*math.sin(k),-199.0) for k in an]; m=len(an); mesh_obj("sea",V,[(i+1,i,m+i,m+i+1) for i in range(m-1)],n.m)
def town():
    """ふもとの街。同じ街を、向きを変えてならべる。"""
    a=set(bpy.data.objects); env.town(seed=7,night=NIGHT,hole=(0,0,1,1)); O=[o for o in bpy.data.objects if o not in a and o.type=="MESH" and o.users_collection and o.users_collection[0]==bpy.context.scene.collection]; T=[o for o in bpy.data.objects if o not in a and o.instance_type=="COLLECTION"]
    for o in T: bpy.data.objects.remove(o)
    for k,(an,r,rz) in enumerate(((213,2350,.3),(196,2500,1.2),(228,2450,2.2),(204,2900,.9),(221,3000,2.9),(241,2700,.2),(188,3300,2.5))):
        for o in O:
            q=o if k==0 else o.copy(); k and link(q); q.location=(r*math.cos(math.radians(an)),r*math.sin(math.radians(an)),-198); q.rotation_euler[2]=rz
def trees(near=760,seed=3,sp_=6.8):
    """谷の森。落葉樹と針葉樹をまぜる。"""
    g=np.random.default_rng(seed); k=int(2*near/sp_); X,Y=np.meshgrid(np.linspace(-near,near,k),np.linspace(-near,near,k)); x=X.ravel()+g.uniform(-2.6,2.6,X.size); y=Y.ravel()+g.uniform(-2.6,2.6,X.size); z=gz(x,y); cl=_noise(x,y,170,2); con=(cl>.55)|((g.random(x.size)<.12)); s=np.where(con,g.uniform(1.15,1.75,x.size),g.uniform(.85,1.45,x.size))
    top=z+s*np.where(con,10.2,8.6); ok=np.hypot(x,y)<near; deck=(np.abs(x)<16)&(np.abs(y)<215); ok&=~(deck&(top>dz(y)-7.5)); pz=(np.abs(y)>196)&(np.abs(x)<np.where(y<0,57,24))&(np.abs(y)<np.where(y<0,400,300)); ok&=~pz; dd=np.hypot(x*.85,np.abs(y)-192); ok&=~((dd<32+13*_noise(x,y,46,3)+6*_noise(x,y,15,1))&(np.abs(y)<226)); ok&=~((x>8)&(x<62)&(y<-150)&(y>-225)&(top>-6)); ok&=~((x<0)&(x>-420)&(y<-60)&(top>1-.046*np.hypot(x,y+32))&(y>-420)&(np.arctan2(-y,-x+1e-6)<1.25))   # 塔の下の斜面は、ひらけた草地
    ok&=~((np.abs(x)<9)&(np.abs(y)>196)&(np.abs(y)<330)); ok&=g.random(x.size)<.93
    lf=[env.leaf_mat((.055,.105,.024),(.165,.230,.055)),env.leaf_mat((.085,.125,.026),(.250,.265,.064))]; bk=P_("tbk",(.10,.085,.065),.9); B=[]; r=random.Random(seed)
    for i in range(5): c=bpy.data.collections.new(f"br{i}"); env.tree_mesh(r,lf[i%2],bk,8.0,c,1500,ls=1.75); B.append(c)
    a=set(bpy.data.collections); conifers([],seed=4,kinds=3,n=1500,col=((.020,.050,.024),(.070,.118,.046))); C=sorted((c for c in bpy.data.collections if c not in a),key=lambda c:c.name); d=ok&~con; scatter("tb",np.stack([x[d],y[d],z[d]-.2],-1),s[d],B,1); d=ok&con; scatter("tc",np.stack([x[d],y[d],z[d]-.2],-1),s[d],C,2)
    k=520; x=g.uniform(-62,62,k*4); y=np.where(np.arange(k*4)%3<2,-1,1)*g.uniform(150,214,k*4); z=gz(x,y); q=(np.abs(x)>6.5)&~((np.abs(y)>204)&(np.abs(x)<41))&(_noise(x,y,24,1)>-.35); scatter("ts",np.stack([x[q],y[q],z[q]-.1],-1),g.uniform(.12,.34,int(q.sum())),B,3)
# ---- 橋
def blue(): return P_("mblue",(.245,.560,.610),.42,.0,spec=.5)
def white(): return P_("mwh",(.80,.81,.81),.38)
def steel(): return P_("mst",(.46,.49,.50),.38,.7)
def perf(name,sx,sy,bar,avg,col,d0=7.0,d1=15.0,ax="xy"):
    """あみ目の板。近くは1本ずつ、遠くは平均のすけ具合にする（遠くのちらつきを防ぐ）。"""
    n=NT(name); p=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}); u=p.outputs["XYZ".index(ax[0].upper())]; v=p.outputs["XYZ".index(ax[1].upper())]
    def b(q,s,w): return n.math("LESS_THAN",n.math("FRACT",n.math("DIVIDE",n.math("ADD",q,1000.0),s)),w/s)
    k=n.math("MAXIMUM",b(u,sx,bar),b(v,sy,bar)); d=n.n("CameraData").outputs["View Distance"]; f=n.math("SMOOTHSTEP" if False else "MULTIPLY",n.math("SUBTRACT",d,d0),1/(d1-d0)); x=n.n("Clamp",{0:f}).outputs[0]; al=n.math("ADD",n.math("MULTIPLY",k,n.math("SUBTRACT",1.0,x)),n.math("MULTIPLY",x,avg))
    s=n.n("BsdfPrincipled",{"Base Color":(*col,1),"Roughness":.5,"Metallic":.5}); t=n.n("BsdfTransparent"); m=n.n("MixShader",{0:al,1:t.outputs[0],2:s.outputs[0]}); n.t.links.new(m.outputs[0],n.out.inputs[0]); return n.m
def strip(name,f0,f1,mat,y0=-206,y1=206,n=83):
    Y=np.linspace(y0,y1,n); V=[];F=[]
    for y in Y: V+=[(*f0(y),),(*f1(y),)]
    return mesh_obj(name,V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n-1)],mat)
def bridge():
    Y=np.linspace(-206,206,83); D=dz; B=Boxes(); S=Boxes(); G=Boxes()
    gr=perf("grt",.034,.10,.006,.36,(.30,.33,.35)); pl=P_("plt",(.20,.215,.225),.5,.5,noise=.15,scale=2); strip("gr",lambda y:(-.42,y,float(D(y))),lambda y:(.42,y,float(D(y))),gr)
    for s in(-1,1): strip("pl",lambda y:(s*.42,y,float(D(y))+.002),lambda y:(s*.98,y,float(D(y))+.002),pl)
    me=perf("rmesh",.10,.10,.0045,.085,(.62,.66,.68),5.0,12.0,"yz")
    for s in(-1,1):
        strip("rm",lambda y:(s*1.03,y,float(D(y))+.12),lambda y:(s*1.10,y,float(D(y))+1.16),me); q=[(s*1.13,y,float(D(y))+1.24) for y in Y]; tube("top",q,.058,P_("rail",(.72,.79,.81),.33)); tube("mid",[(s*1.04,y,float(D(y))+.86) for y in Y],.024,steel()); tube("low",[(s*1.02,y,float(D(y))+.14) for y in Y],.022,blue())
        for y0,y1 in zip(Y,Y[1:]): rod(B,(s*1.06,y0,float(D(y0))-.24),(s*1.06,y1,float(D(y1))-.24),.16,.44); rod(B,(s*.44,y0,float(D(y0))-.07),(s*.44,y1,float(D(y1))-.07),.05,.13)
    for i,y in enumerate(np.arange(-205,205.1,2.5)):
        z=float(D(y)); B.add((0,y,z-.42),(3.3,.11,.18))
        for s in(-1,1):
            rod(B,(s*1.16,y,z-.30),(s*1.16,y,z+1.20),.10,.17); rod(B,(s*1.62,y,z-.36),(s*1.20,y,z+.62),.05,.09)
        if i%2==0 and i+2<165:
            z2=float(D(y+5)); [rod(S,(s*1.0,y,z-.50),(-s*1.0,y+5,z2-.50),.045) for s in(-1,1)]
    B.obj("girder",blue()); S.obj("brace",steel())
    # ケーブルとハンガーロープ
    yy=np.linspace(-200,200,161); cb=P_("cab",(.47,.50,.52),.75,.0,spec=.2); H=Boxes(); K=Boxes()
    for s in(-1,1):
        tube("cable",[(s*float(xc(y)),y,float(zc(y))) for y in yy],.085,cb,12)
        for e in(-1,1):
            ax,ay=s*6.2,e*286.0; az=float(gz(ax,ay))+.6
            for o in(-.16,.16): tube("back",[(s*XT+o+(ax-s*XT)*t,e*200+(ay-e*200)*t,HT+(az-HT)*t-5.0*t*(1-t)) for t in np.linspace(0,1,24)],.065,cb,10)
            G.add((ax,ay,az-.6),(3.4,6.0,3.4)); H.add((ax,ay-e*2.2,az+.4),(.9,1.6,1.0))
        for y in np.arange(-195,195.1,5.0):
            x,z=float(xc(y)),float(zc(y)); zb=float(D(y))-.30; rod(H,(s*x,y,z),(s*1.56,y,zb),.034); K.add((s*x,y,z),(.20,.20,.22)); K.add((s*1.56,y,zb),(.10,.10,.22))
        # 横ゆれをおさえる、下のケーブル
        gp=lambda t: np.array([s*(9+44*(t*t)),150*t,float(D(150*t))-6-34*t*t]); T=np.linspace(-1,1,61); E=[gp(t) for t in T]; tube("guy",E,.05,cb,10)
        for t in np.linspace(-.94,.94,15): a=gp(t); rod(H,a,(s*1.3,a[1],float(D(a[1]))-.42),.026)
        for e in(-1,1): a=gp(e); g=np.array([a[0]+s*9,a[1]+e*16,0]); g[2]=float(gz(g[0],g[1])); rod(H,a,g,.10); G.add(tuple(g),(4,4,2.4))
    H.obj("hang",cb); K.obj("clamp",P_("clm",(.30,.33,.35),.45,.6)); towers(G); G.obj("conc",P_("cnc",(.44,.43,.41),.85,noise=.2,scale=.7,bump=.2))
def legx(z): u=np.clip(z/26.,0,1); return XT+(5.9-XT)*(1-sm(u*.5+.0)*2 if False else (1-u)**1.55)
def towers(G):
    w=white(); B=Boxes()
    for e in(-1,1):
        for s in(-1,1):
            Z=np.linspace(-1.2,HT+1.0,44); tube("leg",[(s*float(legx(z)),e*200,z) for z in Z],1.12,w,36); G.add((s*5.95,e*200,-1.0),(4.2,4.6,2.2)); B.add((s*XT,e*200,HT+1.25),(1.0,2.0,.5)); B.add((s*XT,e*200,HT+1.6),(.5,2.4,.5))
        for z,h in((14.5,1.5),(34.5,1.3),(40.6,1.5)): B.add((0,e*200,z),(2*float(legx(z)),1.3,h))
        for s in(-1,1): B.add((s*3.2,e*200-e*0,12.9),(.5,1.0,1.8),rot=Matrix.Rotation(s*.7,3,'Y')) if False else None
        G.add((0,e*207.5,-1.15),(5.2,5.0,2.2))
    B.obj("beam",w)
# ---- 入り口の広場
def pave():
    n=NT("mpv"); p=n.n("NewGeometry").outputs["Position"]; b=n.n("TexBrick",{"Vector":p,"Color1":(.40,.39,.375,1),"Color2":(.32,.315,.305,1),"Mortar":(.20,.195,.19,1),"Scale":1.0,"Mortar Size":.008,"Brick Width":.6,"Row Height":.6,"Bias":.1},offset=.0); t=n.n("TexNoise",{"Vector":p,"Scale":.5,"Detail":7.0}).outputs[0]; n.bsdf(color=n.mix(1.0,b.outputs["Color"],n.ramp(t,[(.3,(.82,.82,.82)),(.7,(1.12,1.12,1.1))]),"MULTIPLY"),rough=.75); return n.m
def plaza():
    pm=pave(); env.poly("pz",[(-40,-262),(44,-262),(44,-206.5),(3.2,-206.5),(3.2,-204.6),(-3.2,-204.6),(-3.2,-206.5),(-40,-206.5)],.0,pm,thick=3.5); env.poly("pz2",[(-20,206.5),(-3.2,206.5),(-3.2,204.6),(3.2,204.6),(3.2,206.5),(20,206.5),(20,246),(-20,246)],.0,pm,thick=3.0)
    B=Boxes(); k=P_("blk",(.05,.05,.052),.5,.4)
    def fence(a,b,h=1.15):
        a,b=np.array(a,float),np.array(b,float); L=np.linalg.norm(b-a); m=max(1,int(L/2)); [rod(B,(*(a+(b-a)*i/m),0),(*(a+(b-a)*i/m),h),.05) for i in range(m+1)]; [rod(B,(*a,z),(*b,z),.045) for z in(.12,h)]; n=int(L/.13); [rod(B,(*(a+(b-a)*i/n),.12),(*(a+(b-a)*i/n),h),.014) for i in range(n+1)]
    for s in(-1,1): fence((s*3.2,-206.7),(s*40,-206.7)); fence((s*40,-206.7),(s*40,-250)); fence((s*3.2,206.7),(s*20,206.7)); fence((s*20,206.7),(s*20,246)); fence((s*1.4,-205),(s*3.2,-206.7)); fence((s*1.4,205),(s*3.2,206.7))
    B.obj("fence",k); W=Boxes(); g=random.Random(2)
    for x,y in((-16,-222),(-9,-232),(13,-226),(20,-238),(-24,-240)): W.add((x,y,.44),(1.9,.5,.07)); [W.add((x+q*.7,y,.21),(.08,.42,.42)) for q in(-1,1)]
    W.obj("bench",sp.wood(.8)); E=Boxes()
    for s in(-1,1):
        for y in(-212,-218,-224,-230): E.add((s*7.5,y,.28),(1.2,1.2,.56))
    E.obj("plant",P_("ptr",(.16,.12,.09),.8)); R=[(s*7.5,y,.56) for s in(-1,1) for y in(-212,-218,-224,-230)]; flowers(R,.55,3)
    # 低い木の建物（売店）とガラスの温室
    H=Boxes(); H.add((30,-276,2.2),(40,16,4.4)); H.obj("shop",sp.wood(.55)); Gz=Boxes(); [Gz.add((11+i*2.7,-267.9,1.7),(2.3,.08,2.6)) for i in range(15)]; Gz.obj("shopg",P_("sgl",(.03,.045,.05),.08,spec=.9) if not NIGHT else E_("sgn",(1,.72,.42),1.3)); T=Boxes(); T.add((30,-275,4.65),(44,21,.4)); T.obj("shopr",P_("srf",(.055,.055,.06),.6)); gh=P_("ghs",(.62,.68,.69),.25); V=[];F=[]
    for i in range(3):
        x=-36+i*9.0; b=len(V); V+=[(x,-292,0),(x,-266,0),(x+9,-266,0),(x+9,-292,0),(x,-292,4),(x,-266,4),(x+9,-266,4),(x+9,-292,4),(x+4.5,-292,6.4),(x+4.5,-266,6.4)]; F+=[(b+1,b+2,b+6,b+9,b+5),(b,b+4,b+8,b+7,b+3),(b+5,b+9,b+8,b+4),(b+9,b+6,b+7,b+8),(b,b+1,b+5,b+4),(b+2,b+3,b+7,b+6)]
    mesh_obj("gh",V,F,gh)
def road(cars=True):
    g=random.Random(9); env.forest([(x+g.uniform(-3,3),-334-g.uniform(0,16)) for x in range(-160,200,7)]+[(x+g.uniform(-3,3),-256-g.uniform(0,6)) for x in range(52,100,7)]+[(-48+g.uniform(-3,3),y) for y in range(-262,-212,8)]+[(50+g.uniform(-3,3),y) for y in range(-258,-212,8)],seed=21,h=(5,8),n=1800,kinds=3)
    """街へつづく国道と、走る車。"""
    a=P_("asp",(.055,.056,.058),.9,noise=.2,scale=.6); B=Boxes(); B.add((145,-322,-.1),(590,11,.30)); B.obj("road",a); L=Boxes(); [L.add((x,-322,.08),(5,.16,.02)) for x in range(-145,441,10)]; [L.add((145,-322+s*4.9,.08),(590,.16,.02)) for s in(-1,1)]; L.obj("line",P_("lnw",(.75,.75,.73),.7)); P=Boxes(); P.add((20,-303,-.12),(120,24,.3)); P.obj("park",a)
    C=Boxes(); W=Boxes(); cols=[(.75,.76,.77),(.06,.065,.07),(.45,.05,.05),(.08,.14,.30),(.34,.35,.36)]; r=random.Random(6); M=[P_(f"car{i}",c,.25,.2) for i,c in enumerate(cols)]; X=[Boxes() for _ in M]
    def car(x,y,t): q=r.choice(X); c,s=math.cos(t),math.sin(t); q.add((x,y,.62),(4.3,1.75,.72),rot=t); q.add((x-.2*c,y-.2*s,1.18),(2.4,1.55,.5),rot=t,taper=.82); W.add((x-.2*c,y-.2*s,1.16),(2.46,1.40,.36),rot=t,taper=.85); [C.add((x+a*1.35*c-b*.82*s,y+a*1.35*s+b*.82*c,.32),(.62,.22,.62),rot=t) for a in(-1,1) for b in(-1,1)]
    for x in range(-120,440,34): car(x+r.uniform(-9,9),-319.4,math.pi); car(x+r.uniform(-9,9),-324.6,0)
    for i in range(34): r.random()<.7 and car(-34+i*3.1,-299+(i%2)*0,math.pi/2); r.random()<.6 and car(-34+i*3.1,-309,math.pi/2)
    [q.obj(f"cars{i}",M[i]) for i,q in enumerate(X) if q.V]; W.obj("cwin",P_("cwn",(.02,.025,.03),.08)); C.obj("tire",P_("tyr",(.02,.02,.02),.8))
# ---- 大きさくらべ
def shinkansen(x=11.5,z=1.2):
    """16両の新幹線（404.7m）。形は一般的なもので、実在の車両の写しではない。"""
    L=404.7; h=3.45; w=3.35; n=28; A=np.linspace(0,2*np.pi,n,endpoint=False); S=np.concatenate([np.linspace(0,1,26)**1.5*11,np.linspace(11.5,L-11.5,60),L-np.linspace(1,0,26)**1.5*11]); P=[]
    for s in S:
        u=min(s,L-s)/11.0; u=min(1,u); k=math.sqrt(1-(1-u)**2) if u<1 else 1; kw=max(.02,k**.55); kh=max(.02,.20+.80*sm(u*1.0)**.75 if u>0 else .02); c=np.sign(np.cos(A))*np.abs(np.cos(A))**.55; d=np.sign(np.sin(A))*np.abs(np.sin(A))**.55; P.append(np.stack([x+c*w/2*kw,np.full(n,s-L/2),z+h*.5*kh+d*h*.5*kh],-1))
    grid("sk",np.array(P),P_("skw",(.86,.87,.88),.22),wrap=True); W=Boxes(); U=Boxes(); J=Boxes(); bl=P_("skb",(.02,.10,.38),.3)
    for i in range(16):
        y0=-L/2+i*L/16
        for s in(-1,1):
            X=x+s*w/2; a=y0+(11 if i==0 else 1.9); b=y0+L/16-(11 if i==15 else 1.9); m=int((b-a)/1.05); [W.add((X,a+(j+.5)*(b-a)/m,z+2.18),(.05,.72,.52)) for j in range(m)]; [U.add((X,(a+b)/2,z+q),(.04,(b-a)+3.8 if 0<i<15 else (b-a)+2.0,t)) for q,t in((1.62,.20),(1.34,.07))]
        if i: J.add((x,y0,z+1.75),(w*.985,.35,h*.95))
        for o in(3.2,L/16-3.2): U2=J; U2.add((x,y0+o,z-.22),(2.5,3.2,.5))
    W.obj("skwin",P_("skg",(.015,.02,.03),.1)); U.obj("skbl",bl); J.obj("skj",P_("skd",(.06,.065,.07),.6))
def building(x=27.0,y=6.0):
    """20階建て（1階3.5m＝70m）のビルを、谷底に立ててみる。"""
    z0=float(gz(x,y))+.5; z0=-68.5; B=Boxes(); W=Boxes(); S=Boxes(); w,d=17,15; B.add((x,y,z0+35),(w-.8,d-.8,70)); r=random.Random(3)
    for i in range(20):
        z=z0+i*3.5; S.add((x,y,z+3.36),(w+1.3,d+1.3,.24)); 
        for s in(-1,1): S.add((x,y+s*(d/2+.60),z+.62),(w+1.3,.10,1.1)); S.add((x+s*(w/2+.60),y,z+.62),(.10,d+1.3,1.1))
        for k in range(5):
            for s in(-1,1): W.add((x-w/2+1.7+k*3.4,y+s*(d/2-.38),z+1.5),(2.5,.10,2.2)); k<4 and W.add((x+s*(w/2-.38),y-d/2+2.0+k*3.65,z+1.5),(.10,2.6,2.2))
    S.add((x,y,z0+70.4),(w+1.3,d+1.3,.9)); B.obj("bw",P_("bwl",(.50,.44,.38),.8)); S.obj("bs",P_("bsl",(.72,.71,.68),.7)); W.obj("bg",P_("bgl",(.05,.075,.10),.08,spec=.9)); return z0
# ---- 花の天井
def fl_mat(name,a,b):
    n=NT(name); r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; c=n.mix(r,a,b); d=n.n("BsdfDiffuse",{"Color":c}); t=n.n("BsdfTranslucent",{"Color":c}); m=n.n("MixShader",{0:.35,1:d.outputs[0],2:t.outputs[0]}); n.t.links.new(m.outputs[0],n.out.inputs[0]); return n.m
FC=[((.62,.02,.05),(.85,.10,.12)),((.80,.20,.34),(.92,.50,.58)),((.86,.84,.78),(.95,.93,.88)),((.86,.50,.05),(.95,.74,.16)),((.30,.06,.42),(.56,.20,.66)),((.88,.28,.10),(.95,.48,.22))]
def baskets():
    """つり下げた花のかご。葉の玉に、花びらのたばをのせる。"""
    if "bsk" in eb._M: return eb._M["bsk"]
    r=random.Random(8); O=[]; lf=env.leaf_mat((.03,.085,.02),(.12,.22,.05))
    for k,(a,b) in enumerate(FC):
        co=bpy.data.collections.new(f"bk{k}"); V=[];F=[];C=[]; VV=[];FF=[];CC=[]
        def leaf(V,F,C,p,u,w,s): b_=len(V); V+=[p-u*s,p+w*s*.55,p+u*s,p-w*s*.55]; F.append((b_,b_+1,b_+2,b_+3)); C.append((r.random(),0,0,1))
        for _ in range(900): d=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(-.25,.9))).normalized(); p=Vector((d.x*.44,d.y*.44,d.z*.40-(.5*max(0,-d.z))))*r.uniform(.72,1.0); u=(d*.5+Vector((r.gauss(0,.6),r.gauss(0,.6),r.gauss(-.3,.5)))).normalized(); w=u.cross(d+Vector((.1,.2,.05))).normalized(); leaf(V,F,C,p,u,w,r.uniform(.04,.07))
        for _ in range(150):
            d=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(-.25,.9))).normalized(); p=Vector((d.x*.47,d.y*.47,d.z*.43-(.5*max(0,-d.z))))*r.uniform(.95,1.10); a0=r.random()*6.28; x=d.cross(Vector((.3,.5,.8))).normalized(); y=d.cross(x); R=r.uniform(.038,.066); c=r.random()
            for ring,(rr,lift,m) in enumerate(((1,.25,6),(.6,.55,5))):
                for j in range(m):
                    t=a0+ring*.5+j*6.283/m; e=(x*math.cos(t)+y*math.sin(t)); f=(y*math.cos(t)-x*math.sin(t)); b_=len(VV); q=p+d*R*.1*ring; VV+=[q,q+e*R*rr*.7+f*R*rr*.45+d*R*lift*.5,q+e*R*rr*1.1+d*R*lift,q+e*R*rr*.7-f*R*rr*.45+d*R*lift*.5]; FF.append((b_,b_+1,b_+2,b_+3)); CC.append((min(1,max(0,c+r.uniform(-.2,.2))),0,0,1))
        mesh_obj("bl",V,F,lf,co,col=C); mesh_obj("bf",VV,FF,fl_mat(f"flm{k}",a,b),co,col=CC); O.append(co)
    eb._M["bsk"]=O; return O
def flowers(P,s=1.0,seed=1):
    g=np.random.default_rng(seed); scatter(f"fb{seed}",np.array(P,float),np.full(len(P),float(s))*g.uniform(.85,1.2,len(P)),baskets(),seed)
def garden():
    """ガラスの温室：天井から花のかごが、すき間なく下がる。"""
    W,L=14.0,34.0; st=P_("gst",(.80,.81,.80),.4); B=Boxes(); env.poly("gf",[(-W/2,-L/2),(W/2,-L/2),(W/2,L/2),(-W/2,L/2)],0,pave()); n=7; zr=lambda x: 4.4+1.9*(1-abs(x)/(W/2))
    for i in range(18):
        y=-L/2+i*L/17; [rod(B,(s*W/2,y,0),(s*W/2,y,4.4),.10) for s in(-1,1)]; [rod(B,(s*W/2,y,4.4),(0,y,6.3),.09) for s in(-1,1)]; rod(B,(-W/2,y,4.35),(W/2,y,4.35),.06)
    for s in(-1,1):
        for k in range(n+1): x=s*W/2*k/n; rod(B,(x,-L/2,zr(x)),(x,L/2,zr(x)),.05)
        [rod(B,(s*W/2,-L/2,z),(s*W/2,L/2,z),.06) for z in(1.0,2.6)]
    B.obj("gfr",st); g=NT("gpan"); t=g.n("BsdfTranslucent",{"Color":(.93,.95,.95,1)}); tr=g.n("BsdfTransparent",{"Color":(.95,.97,.97,1)}); m=g.n("MixShader",{0:.55,1:tr.outputs[0],2:t.outputs[0]}); g.t.links.new(m.outputs[0],g.out.inputs[0]); V=[(-W/2,-L/2,4.46),(0,-L/2,6.36),(W/2,-L/2,4.46),(-W/2,L/2,4.46),(0,L/2,6.36),(W/2,L/2,4.46)]; mesh_obj("gro",V,[(0,1,4,3),(1,2,5,4)],g.m)
    env.poly("gout",[(-200,-200),(200,-200),(200,200),(-200,200)],-.1,env.grass_mat()); r=random.Random(4); P=[]; H=Boxes()
    for i in range(-5,6):
        for j in range(-14,15):
            x,y=i*1.24+r.uniform(-.25,.25),j*1.2+r.uniform(-.25,.25); z=(3.55 if abs(x)>1.6 else 4.15)-r.uniform(0,.9)*(.55+.45*math.sin(i*1.7+j*.9)); P.append((x,y,z)); rod(H,(x,y,z+.2),(x,y,zr(x)),.012)
    for s in(-1,1):
        for j in range(-15,16):
            for z in(1.5,2.5): r.random()<.75 and P.append((s*(W/2-.35),j*1.08,z+r.uniform(-.2,.2)))
    H.obj("gwr",P_("gwr",(.3,.3,.3),.5)); flowers(P,1.0,5); [area((sx,sy,.25),(math.pi,0,0),3.2,9.0,420,(1,.97,.93)) for sx in(-3.6,3.6) for sy in(-11,0,11)]; area((0,-L/2+.3,2.4),(math.radians(-90),0,0),9,3.6,520,(1,.98,.95)); T=Boxes(); K=Boxes(); C=[]
    for s in(-1,1):
        for y in(-9.5,-5.5,-1.5,2.5,6.5,10.5): x=s*3.9; T.add((x,y,.73),(1.5,.85,.05)); K.add((x,y,.36),(.08,.08,.72)); K.add((x,y,.02),(.6,.5,.03)); C+=[(x+.95,y,0.0),(x-.95,y,math.pi)]
    T.obj("gtb",sp.wood(.85)); K.obj("gtl",P_("blk",(.05,.05,.052),.5,.4)); eb._M["table"]=P_("orc",(.80,.25,.05),.5); eb.chairs(C)
