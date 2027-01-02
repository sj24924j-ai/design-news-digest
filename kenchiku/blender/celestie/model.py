"""16本目 AOI CELESTIE COFFEE ROASTERY：空から落ちてきたような青い屋根のカフェ。写真を見て似せた形で、図面どおりではない。室内の寸法・家具・まわりの街は、ふんいきを合わせた作り物。店の印（ロゴ）は入れない。
座標：東 +x、北 +y、地面 z=0、単位 m。交差点の角 C0 に庭があり、建物が庭をかこむ。"""
import math,random,os,sys
import numpy as np
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
ao=_load("aoao"); nk=ao.nk; eb=ao.eb; P_,E_,area=eb.P_,eb.E_,eb.area; kid,sit,lathe,body,sm,mixc=ao.kid,ao.sit,ao.lathe,ao.body,ao.sm,ao.mixc
NIGHT=False; PI=math.pi; X0,X1,Y0,Y1=-11.0,11.0,-9.0,11.0; C0=np.array([X0,Y0]); RG=11.0; F2=3.9; RS=13.2; PK=np.array([5.6,4.6]); ZP=15.2
def begin(): ao.NIGHT=NIGHT; ao.begin(); nk.NIGHT=eb.NIGHT=NIGHT
# ---- 屋根：まわりの線から、1つの山へ、布のようにたれ上がる
def outline(n=220):
    """屋根のふち。角の庭のところは、円くへこむ。軒は少し出る。"""
    o=.75; r=RG-1.3; P=[]
    a=np.linspace(0,PI/2,60); P+=[(C0[0]+r*math.cos(t),C0[1]+r*math.sin(t)) for t in a]
    P=[(P[0][0],Y0-o)]+P+[(X0-o,P[-1][1])]; P+=[(X0-o,Y1+o),(X1+o,Y1+o),(X1+o,Y0-o),P[0]]; P=np.array(P); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; q=np.linspace(0,d[-1],n,endpoint=False); return np.stack([np.interp(q,d,P[:,i]) for i in(0,1)],-1)
def edgez(x,y):
    """ふちの高さ。庭の角へ向かって、やさしく下がる。"""
    u=(x-X0)/(X1-X0); v=(y-Y0)/(Y1-Y0); return 7.25+1.15*u*u+1.3*v*v-.55*math.exp(-((u-.45)**2+(v-.45)**2)/.05)
def roofgrid(nu=220,nv=46,off=0.0):
    O=outline(nu); P=np.zeros((nv,nu,3))
    for i in range(nv):
        s=i/(nv-1)
        for j,(x,y) in enumerate(O):
            zb=edgez(x,y); p=(1-s)*np.array([x,y])+s*PK; h=zb+(ZP-zb)*(.16*s+.84*s**2.75); P[i,j]=(*p,h+off)
    return P
BLUES=[(.040,.085,.42),(.070,.135,.52),(.115,.20,.60),(.175,.275,.66),(.255,.355,.72),(.36,.45,.78)]
def tilemat(nm="rtl",size=.135,grad=True):
    """青いタイル。1枚ごとに6色からえらぶ。下ほど淡く、山ほど濃い。"""
    n=NT(nm); p=n.n("NewGeometry").outputs["Position"]; s=n.n("SeparateXYZ",{0:p}); f=lambda v:n.math("DIVIDE",n.math("ADD",v,100.0),size); a,b=f(s.outputs[0]),f(s.outputs[1]); cell=n.n("CombineXYZ",{0:n.math("FLOOR",a),1:n.math("FLOOR",b)}).outputs[0]; w=n.n("TexWhiteNoise",{"Vector":cell}); r=w.outputs[0]; r2=n.n("SeparateColor",{"Color":w.outputs["Color"]}).outputs[1]
    big=n.n("TexNoise",{"Vector":p,"Scale":.16,"Detail":1.0}).outputs[0]; h=n.math("DIVIDE",n.math("SUBTRACT",s.outputs[2],6.6),ZP-6.6); k=n.math("ADD",n.math("ADD",n.math("SUBTRACT",.86,n.math("MULTIPLY",n.math("POWER",n.math("MAXIMUM",h,0.0),.6),.62)),n.math("MULTIPLY",n.math("SUBTRACT",r,.5),.40)),n.math("MULTIPLY",n.math("SUBTRACT",big,.5),.7)); rp=n.n("ValToRGB",{"Fac":k}); rp.color_ramp.interpolation="CONSTANT"; e=rp.color_ramp.elements
    while len(e)<6: e.new(.5)
    for i,el in enumerate(e): el.position=i/6; el.color=(*BLUES[i],1)
    fa,fb=n.math("FRACT",a),n.math("FRACT",b); ed=n.math("MINIMUM",n.math("MINIMUM",fa,n.math("SUBTRACT",1.0,fa)),n.math("MINIMUM",fb,n.math("SUBTRACT",1.0,fb))); g=n.math("LESS_THAN",ed,.035); c=n.mix(1.0,rp.outputs[0],n.ramp(r2,[(0,(.86,.86,.88)),(1,(1.12,1.12,1.10))]),"MULTIPLY"); c=n.mix(g,c,(.30,.32,.40)); bp=n.n("Bump",{"Height":n.math("MINIMUM",n.math("MULTIPLY",ed,7.0),1.0),"Strength":.45,"Distance":.01}); tl=n.n("Bump",{"Height":n.math("ADD",n.math("MULTIPLY",fa,n.math("SUBTRACT",r,.5)),n.math("MULTIPLY",fb,n.math("SUBTRACT",r2,.5))),"Strength":.5,"Distance":.006,"Normal":bp.outputs[0]}); n.bsdf(color=c,rough=n.math("ADD",.20,n.math("MULTIPLY",r2,.16)),spec=.55,normal=tl.outputs[0]); return n.m
def conc(nm="cc",c=(.40,.395,.38)):
    """コンクリート：型わくの線と、まるい穴。"""
    n=NT(nm); uv=n.n("UVMap",uv_map="uv").outputs[0]; p=n.n("NewGeometry").outputs["Position"]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(.5,.5,.5,1),"Scale":1.0,"Mortar Size":.006,"Mortar Smooth":.3,"Brick Width":1.8,"Row Height":.9},offset=0.0); z=n.n("TexNoise",{"Vector":p,"Scale":.9,"Detail":6.0}).outputs[0]; z2=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(9,9,1.1)}).outputs[0],"Scale":1.0,"Detail":4.0}).outputs[0]; k=n.mix(1.0,c,n.ramp(z,[(.3,(.82,.82,.83)),(.7,(1.12,1.12,1.10))]),"MULTIPLY"); k=n.mix(1.0,k,n.ramp(z2,[(.3,(.88,.88,.88)),(.7,(1.06,1.06,1.05))]),"MULTIPLY"); k=n.mix(n.math("MULTIPLY",b.outputs["Fac"],.45),k,(.16,.155,.15)); n.bsdf(color=k,rough=.75,normal=n.n("Bump",{"Height":z2,"Strength":.12,"Distance":.01}).outputs[0]); return n.m
def smooth_conc(): return P_("sc",(.47,.46,.44),.72,noise=.16,scale=1.4,bump=.05)
def steel(): return P_("stc",(.33,.34,.35),.4,.5)
def brickmat(nm="bkv",w=.075,h=.235,c=((.50,.25,.165),(.60,.335,.235),(.44,.205,.13)),mo=(.62,.57,.50)):
    """桃色がかった、たてのれんが。uv は m。"""
    n=NT(nm); uv=n.n("UVMap",uv_map="uv").outputs[0]; s=n.n("SeparateXYZ",{0:uv}); a=n.math("DIVIDE",n.math("ADD",s.outputs[0],50.0),w); b=n.math("DIVIDE",n.math("ADD",s.outputs[1],50.0),h); r=n.n("TexWhiteNoise",{"Vector":n.n("CombineXYZ",{0:n.math("FLOOR",a),1:n.math("FLOOR",b)}).outputs[0]}).outputs[0]; fa,fb=n.math("FRACT",a),n.math("FRACT",b); da=n.math("MULTIPLY",n.math("MINIMUM",fa,n.math("SUBTRACT",1.0,fa)),w); db=n.math("MULTIPLY",n.math("MINIMUM",fb,n.math("SUBTRACT",1.0,fb)),h); e=n.math("MINIMUM",da,db); g=n.math("LESS_THAN",e,.0055); z=n.n("TexNoise",{"Vector":n.n("NewGeometry").outputs["Position"],"Scale":60.0,"Detail":3.0}).outputs[0]; k=n.mix(1.0,n.ramp(r,[(0,c[0]),(.5,c[1]),(1,c[2])]),n.ramp(z,[(.3,(.85,.85,.85)),(.7,(1.1,1.1,1.1))]),"MULTIPLY"); n.bsdf(color=n.mix(g,k,mo),rough=.55,normal=n.n("Bump",{"Height":n.math("MINIMUM",n.math("DIVIDE",e,.010),1.0),"Strength":.5,"Distance":.006}).outputs[0]); return n.m
def herring(nm="hrb",w=.072,l=.216):
    """矢ばね張りの、れんがの床（計算で目地をつくる）。"""
    n=NT(nm); p=n.n("NewGeometry").outputs["Position"]; q=n.n("SeparateXYZ",{0:n.n("Mapping",{"Vector":p,"Rotation":(0,0,PI/4)}).outputs[0]}); u=n.math("DIVIDE",n.math("ADD",q.outputs[0],100.0),w); v=n.math("DIVIDE",n.math("ADD",q.outputs[1],100.0),w); iu,iv=n.math("FLOOR",u),n.math("FLOOR",v); K=l/w
    # 3:1 の矢ばね。たて・よこを (iu-iv) mod 6 で決める
    m=n.math("FLOORED_MODULO",n.math("SUBTRACT",iu,iv),6.0); hor=n.math("LESS_THAN",m,2.5); fu,fv=n.math("FRACT",u),n.math("FRACT",v); ah=n.math("ADD",m,fu); mv=n.math("SUBTRACT",5.0,m); av=n.math("ADD",mv,fv)
    def ed(t,L): return n.math("MINIMUM",t,n.math("SUBTRACT",L,t))
    eh=n.math("MINIMUM",ed(ah,3.0),ed(fv,1.0)); ev=n.math("MINIMUM",ed(av,3.0),ed(fu,1.0)); e=n.math("ADD",n.math("MULTIPLY",hor,eh),n.math("MULTIPLY",n.math("SUBTRACT",1.0,hor),ev)); idh=n.n("CombineXYZ",{0:n.math("SUBTRACT",iu,m),1:iv,2:1.0}).outputs[0]; idv=n.n("CombineXYZ",{0:iu,1:n.math("SUBTRACT",iv,mv),2:2.0}).outputs[0]; w1=n.n("TexWhiteNoise",{"Vector":idh}).outputs[0]; w2=n.n("TexWhiteNoise",{"Vector":idv}).outputs[0]; r=n.math("ADD",n.math("MULTIPLY",hor,w1),n.math("MULTIPLY",n.math("SUBTRACT",1.0,hor),w2)); g=n.math("LESS_THAN",e,.055); k=n.ramp(r,[(0,(.30,.115,.065)),(.5,(.42,.185,.11)),(1,(.50,.255,.165))]); n.bsdf(color=n.mix(g,k,(.50,.45,.39)),rough=.55,normal=n.n("Bump",{"Height":n.math("MINIMUM",n.math("DIVIDE",e,.10),1.0),"Strength":.35,"Distance":.005}).outputs[0]); return n.m
def terrazzo(nm="trz"):
    n=NT(nm); p=n.n("NewGeometry").outputs["Position"]; v=n.n("TexVoronoi",{"Vector":p,"Scale":26.0}); v2=n.n("TexVoronoi",{"Vector":p,"Scale":60.0}); r=n.n("SeparateColor",{"Color":v.outputs["Color"]}).outputs; c=n.ramp(r[0],[(0,(.15,.18,.21)),(.3,(.62,.60,.55)),(.6,(.36,.30,.25)),(1,(.78,.77,.74))]); k=n.math("MULTIPLY",n.math("LESS_THAN",v.outputs["Distance"],.33),n.math("GREATER_THAN",r[1],.35)); q=n.math("LESS_THAN",v2.outputs["Distance"],.22); n.bsdf(color=n.mix(k,n.mix(q,(.50,.50,.48),(.30,.30,.29)),c),rough=.25,spec=.5); return n.m
def oak(nm="oak",c=(.40,.235,.12)):
    """木目：細長いすじ。"""
    n=NT(nm); p=n.n("NewGeometry").outputs["Position"]; a=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(1.6,26,26)}).outputs[0],"Scale":1.0,"Detail":5.0}).outputs[0]; b=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(.7,5,5)}).outputs[0],"Scale":1.0,"Detail":3.0}).outputs[0]; k=n.mix(1.0,c,n.ramp(a,[(.3,(.84,.82,.78)),(.7,(1.10,1.10,1.10))]),"MULTIPLY"); k=n.mix(1.0,k,n.ramp(b,[(.3,(.90,.89,.87)),(.7,(1.07,1.07,1.06))]),"MULTIPLY"); n.bsdf(color=k,rough=.45,spec=.4,normal=n.n("Bump",{"Height":a,"Strength":.10,"Distance":.003}).outputs[0]); return n.m
def glass(): return glass_mat("cgl",(.90,.96,.95),.45,.03)
def rb(t,r): return (C0[0]+r*math.cos(t),C0[1]+r*math.sin(t))
def rmax(t): c,s=math.cos(t),math.sin(t); return min((X1-X0)/max(c,1e-6),(Y1-Y0)/max(s,1e-6))
TH=np.linspace(0,PI/2,91)
def ringfloor(nm,r0,z,m,thick=.0,t=TH):
    P=np.array([[(*rb(a,r0+(rmax(a)-r0)*u),z) for a in t] for u in np.linspace(0,1,8)]); return grid(nm,P,m,smooth=False)
def zroof(x,y):
    """(x,y) での屋根うらの高さ（近似）。"""
    d=np.array([x,y])-PK; L=np.linalg.norm(d); O=_O[0]; an=np.arctan2(O[:,1]-PK[1],O[:,0]-PK[0]); i=np.argmin(np.abs((an-math.atan2(d[1],d[0])+PI)%(2*PI)-PI)); B=np.linalg.norm(O[i]-PK); s=max(0,1-L/B); zb=edgez(*O[i]); return zb+(ZP-zb)*(.16*s+.84*s**2.75)
_O=[None]
def roof(under=True):
    R=roofgrid(); o=grid("roof",R,tilemat(),wrap=True); th=.16; U=R.copy(); U[...,2]-=th; u=grid("roofu",U,P_("rfu",(.30,.205,.125),.6,noise=.2,scale=4) if under else steel(),flip=True,wrap=True); e=grid("roofe",np.stack([R[0],U[0]]),P_("rfe",(.20,.23,.34),.45,.2),wrap=True); return [o,u,e]
def olives(P,seed=3,n=4200,lights=False):
    """オリーブ：銀色がかった細い葉。根もとから数本に分かれる。"""
    r=random.Random(seed); lf=env.leaf_mat((.085,.115,.065),(.24,.29,.20)); bk=P_("obk",(.20,.17,.13),.9,noise=.4,scale=10); CO=[]
    for i in range(4): co=bpy.data.collections.new(f"ol{i}"); q=random.Random(seed*10+i); env.tree_mesh(q,lf,bk,5.0,co,n=n,ls=.50); CO.append(co)
    for x,y,h in P:
        for k in range(2): e=link(bpy.data.objects.new("olv",None)); e.instance_type="COLLECTION"; e.instance_collection=r.choice(CO); s=h/5*r.uniform(.8,1.05); e.scale=(s,s,s*1.05); e.location=(x+r.uniform(-.18,.18),y+r.uniform(-.18,.18),0); e.rotation_euler=(r.uniform(-.14,.14),r.uniform(-.14,.14),r.random()*6.28)
        if lights:
            V=[];F=[]
            for _ in range(420):
                a=r.random()*6.28; q=r.random()**.5*h*.24; z=h*r.uniform(.28,1.02); c=(x+q*math.cos(a),y+q*math.sin(a),z); d=.013; b=len(V); V+=[(c[0]-d,c[1],c[2]),(c[0],c[1]-d,c[2]),(c[0]+d,c[1],c[2]),(c[0],c[1]+d,c[2]),(c[0],c[1],c[2]-d),(c[0],c[1],c[2]+d)]; F+=[(b,b+1,b+5),(b+1,b+2,b+5),(b+2,b+3,b+5),(b+3,b,b+5),(b+1,b,b+4),(b+2,b+1,b+4),(b+3,b+2,b+4),(b,b+3,b+4)]
            mesh_obj("fl",V,F,E_("flt",(1,.86,.62),11))
TREES=[(-9.4,-3.2,4.9),(-7.7,-.6,5.3),(-5.0,-2.6,5.4),(-3.3,-5.3,5.1),(-7.1,-4.9,4.6),(-5.3,-7.4,4.7),(-9.6,-6.6,4.2)]
def garden(tr=True,lights=False,skip=()):
    r=random.Random(8); env.poly("soil",[rb(t,RG-1.9) for t in TH]+[(X0,Y0)],.06,P_("gsl",(.14,.095,.065),.95,noise=.45,scale=6)); P=np.array([[(*rb(a,q),.075) for a in TH] for q in(RG-1.9,RG-.02)]); grid("gp",P,herring("hrb2"),smooth=False)
    Pp=np.array([(-10.9,-5.2),(-8.6,-4.3),(-6.6,-3.6),(-6.2,-2.0),(-5.9,-.2)]); from scipy.interpolate import CubicSpline as Cs; f=Cs(np.linspace(0,1,5),Pp); q=f(np.linspace(0,1,40)); d=np.gradient(q,axis=0); nn=np.stack([-d[:,1],d[:,0]],-1)/np.linalg.norm(d,axis=1)[:,None]; grid("gpath",np.array([[(*(a+b*s),.085) for a,b in zip(q,nn)] for s in(-.55,.55)]),herring("hrb2"),smooth=False)
    pm=ao.plantmat("gpm"); BS=[ao.bushclump("gb0",1,.42,620,(.07,.11,.05),(.22,.29,.15),pm,.022),ao.bushclump("gb1",2,.34,560,(.035,.075,.02),(.13,.22,.05),pm,.024),ao.bushclump("gb2",3,.40,560,(.10,.12,.10),(.34,.37,.32),pm,.018)]; GR=[ao.grassclump("gg0",4,.62,60,(.07,.11,.03),(.25,.30,.10),pm,.0045,.06,.7),ao.grassclump("gg1",5,.45,60,(.10,.11,.06),(.34,.33,.20),pm,.004,.06,.8)]
    def spots(n):
        Q=[]
        while len(Q)<n:
            x,y=r.uniform(X0+.1,0),r.uniform(Y0+.1,2); 
            if math.hypot(x-X0,y-Y0)>RG-2.1 or np.min(np.linalg.norm(q-np.array([x,y]),axis=1))<.72: continue
            Q.append((x,y,.05))
        return np.array(Q)
    scatter("gbs",spots(150),np.array([r.uniform(.6,1.5) for _ in range(150)]),BS,150); scatter("ggs",spots(190),np.array([r.uniform(.6,1.4) for _ in range(190)]),GR,190); tr and olives([t for i,t in enumerate(TREES) if i not in skip],lights=lights)
def curtain(z1=None):
    """庭にそって曲がる、ガラスの壁。"""
    M=Boxes(); G=[]; n=11; s=steel()
    for i in range(n+1):
        t=i/n*PI/2; x,y=rb(t,RG); z=zroof(x,y)-.16; M.add((x,y,z/2),(.16,.07,z),rot=t)
    for zz in(.06,2.75,5.2):
        for i in range(n): a,b=rb(i/n*PI/2,RG),rb((i+1)/n*PI/2,RG); rod(M,(*a,zz),(*b,zz),.10,.07)
    M.obj("cwm",s); tt=np.linspace(0,PI/2,n+1); grid("cwg",np.array([[(*rb(t,RG),.06) for t in tt],[(*rb(t,RG),zroof(*rb(t,RG))-.17) for t in tt]]),glass(),smooth=False)
def walls(cut=None,inner=True):
    """コンクリートの外壁。cut を入れると、その高さで切る。"""
    c=conc(); H=lambda x,y:(zroof(x,y)-.42) if cut is None else cut; V=[];F=[];U=[]
    def wall(p,q,ops=()):
        p,q=np.array(p,float),np.array(q,float); L=np.linalg.norm(q-p); d=(q-p)/L; nn=np.array([d[1],-d[0]]); xs=sorted({0,L,*np.linspace(0,L,25),*[v for o in ops for v in o[:2]]})
        for a,b in zip(xs,xs[1:]):
            m=(a+b)/2; Z=[(0,None)]
            for o in ops:
                if o[0]<=m<=o[1]: Z=[(0,o[2]),(o[3],None)] if o[2]>0 else [(o[3],None)]
            for z0,z1 in Z:
                pa,pb=p+d*a,p+d*b; za=H(*pa) if z1 is None else min(z1,H(*pa)); zb=H(*pb) if z1 is None else min(z1,H(*pb))
                if za<=z0: continue
                for off in(0,-.28): k=len(V); V.extend([(*(pa+nn*off),z0),(*(pb+nn*off),z0),(*(pb+nn*off),zb),(*(pa+nn*off),za)]); F.append((k,k+1,k+2,k+3) if off==0 else (k+3,k+2,k+1,k)); U.extend([(a,z0),(b,z0),(b,zb),(a,za)] if off==0 else [(a,za),(b,zb),(b,z0),(a,z0)])
                k=len(V); V.extend([(*pa,za),(*pb,zb),(*(pb-nn*.28),zb),(*(pa-nn*.28),za)]); F.append((k,k+1,k+2,k+3)); U.extend([(0,0),(.1,0),(.1,.1),(0,.1)])
                if z0>0: k=len(V); V.extend([(*pa,z0),(*(pa-nn*.28),z0),(*(pb-nn*.28),z0),(*pb,z0)]); F.append((k,k+1,k+2,k+3)); U.extend([(0,0)]*4)
        for o in ops:
            for a in o[:2]:
                pa=p+d*a; z1=min(o[3],H(*pa)); 
                if z1>o[2]: k=len(V); V.extend([(*pa,o[2]),(*(pa-nn*.28),o[2]),(*(pa-nn*.28),z1),(*pa,z1)]); F.append((k,k+1,k+2,k+3)); U.extend([(0,0)]*4)
    S=[(0.9,4.4,0,3.1),(6.6,9.6,4.9,6.4)]; wall((0,Y0),(X1,Y0),S); wall((X1,Y0),(X1,Y1),[(4,7,4.9,6.3)]); wall((X1,Y1),(X0,Y1)); wall((X0,Y1),(X0,2),[(2.2,6.4,4.7,6.5)])
    mesh_obj("wall",V,F,c,uv=U); g=Boxes(); g.add((2.65,Y0+.14,1.55),(3.5,.03,3.1)); g.add((8.1,Y0+.14,5.65),(3,.03,1.5)); g.add((X0+.14,6.7,5.6),(.03,4.2,1.8)); g.add((X1-.14,Y0+5.5,5.6),(.03,3,1.4)); cut is None and g.obj("wgl",glass()); D=Boxes(); [D.add((x,Y0+.12,1.55),(.06,.10,3.1)) for x in(.93,2.65,4.37)]; D.add((2.65,Y0+.12,3.07),(3.5,.10,.06)); D.obj("dfr",steel())
# ---- 1階：れんがのカウンターと、一段低い窓ぎわ
def curveblock(nm,t0,t1,r0,r1,z0,z1,side,top,n=60):
    """庭と同じ中心で曲がる、ベンチやカウンター。"""
    t=np.linspace(t0,t1,n); V=[];F=[];U=[]
    def strip(A,B,u):
        for i in range(len(A)-1): k=len(V); V.extend([A[i],A[i+1],B[i+1],B[i]]); F.append((k,k+1,k+2,k+3)); U.extend([(u[i],z0),(u[i+1],z0),(u[i+1],z1),(u[i],z1)])
    for r in(r0,r1): strip([(*rb(a,r),z0) for a in t],[(*rb(a,r),z1) for a in t],t*r)
    for a in(t0,t1): strip([(*rb(a,r0),z0),(*rb(a,r1),z0)],[(*rb(a,r0),z1),(*rb(a,r1),z1)],[0,r1-r0])
    mesh_obj(nm,V,F,side,uv=U); mesh_obj(nm+"t",[(*rb(a,r),z1+.03*q) for q in(0,1) for r in(r0-.02,r1+.02) for a in t],[(2*n+i,2*n+i+1,3*n+i+1,3*n+i) for i in range(n-1)]+[(i,i+1,2*n+i+1,2*n+i) for i in range(n-1)]+[(n+i,3*n+i,3*n+i+1,n+i+1) for i in range(n-1)],top)
def pendant(x,y,z,zc,r=.24):
    w=P_("pdw",(.50,.34,.19),.6,noise=.2,scale=6); lathe("pd",[(.018,.15),(.06,.145),(.14,.10),(r,.0),(r-.012,.0),(.13,.088),(.05,.13),(.001,.13)],w,(x,y,z),40); tube("pdc",[(x,y,z+.15),(x,y,zc)],.006,P_("blk",(.02,.02,.02),.5),8); lathe("pdb",[(.001,-.035),(.032,-.02),(.04,.01),(.03,.04),(.001,.05)],E_("pdb",(1,.80,.55),9),(x,y,z+.05),16); area((x,y,z+.02),(0,0,0),.3,.3,16,(1,.80,.56))
def cup(p,s=1.0,lid=False): lathe("cp",[(.001,0),(.029,0),(.0395,.093),(.0415,.096),(.0385,.096),(.0285,.005),(.001,.005)],P_("cpb",(.020,.115,.60),.5),p,48).scale=(s,)*3; lathe("cf",[(.001,.084),(.0375,.084)],P_("cff",(.16,.070,.026),.3,spec=.6),p,40).scale=(s,)*3
def plate(p,r=.13,grad=True):
    n=NT("plt"); q=n.n("SeparateXYZ",{0:n.n("TexCoord").outputs["Object"]}); c=n.ramp(n.math("DIVIDE",n.math("ADD",q.outputs[1],r),2*r),[(0,(.030,.11,.55)),(.35,(.16,.30,.70)),(.75,(.66,.72,.80)),(1,(.78,.78,.76))]); n.bsdf(color=c if grad else (.52,.54,.56),rough=.2,spec=.6); return lathe("ple",[(.001,.010),(r*.62,.010),(r*.75,.013),(r,.026),(r*1.02,.024),(r*.78,.005),(r*.6,0),(.001,0)],n.m,p,72)
def leafplant(x,y,z,h=.7,seed=1):
    lathe("pot",[(.001,0),(.13,0),(.17,.28),(.155,.28),(.15,.24),(.001,.24)],P_("pot",(.45,.42,.38),.8),(x,y,z),32); r=random.Random(seed); V=[];F=[];C=[]
    for i in range(26):
        a=r.random()*6.28; t=r.uniform(.25,1.0); L=h*r.uniform(.45,.9); b=np.array([x,y,z+.24]); d=np.array([math.cos(a)*t,math.sin(a)*t,1.2-.5*t]); d/=np.linalg.norm(d); s=np.cross(d,[0,0,1]); s/=np.linalg.norm(s); k=len(V); w=L*.16; m=b+d*L*.55; e=b+d*L*.95-np.array([0,0,L*.22*t]); V+=[b,m-s*w,m+s*w,e,(m+e)/2-s*w*.8+[0,0,.01],(m+e)/2+s*w*.8+[0,0,.01]]; F+=[(k,k+2,k+1),(k+1,k+2,k+5,k+4),(k+4,k+5,k+3)]
    mesh_obj("lf",V,F,P_("lfp",(.045,.12,.030),.4),smooth=False)
def chair(x,y,az,z=0):
    """木のわくの、低い背のいす。"""
    B=Boxes(); R=Matrix.Rotation(math.radians(az),3,'Z'); [B.add(tuple(Vector((x,y,z))+R@Vector(c)),sz,rot=R) for c,sz in [((sx,sy,.36 if sy<0 else .37),(.032,.032,.72 if sy<0 else .74)) for sx in(-.23,.23) for sy in(-.20,.20)]+[((0,-.20,.42),(.46,.03,.04)),((0,.20,.42),(.46,.03,.04)),((0,.215,.70),(.50,.028,.10)),((-.23,0,.70),(.034,.46,.028)),((.23,0,.70),(.034,.46,.028))]]; B.obj("ch",oak("chw",(.36,.19,.085))); S=Boxes(); S.add(tuple(Vector((x,y,z))+R@Vector((0,0,.445))),(.44,.42,.035),rot=R); S.obj("chs",P_("chs",(.55,.43,.28),.85,noise=.25,scale=40))
def first(people=True):
    """1階。"""
    ceil=oak("clg",(.36,.235,.135)); ringfloor("f1",RG-.1,.02,herring()); ringfloor("c1",RS,F2-.02,ceil); bv=brickmat(); wt=oak("ctp",(.47,.30,.165)); sc=smooth_conc()
    # 2階の床のはし：丸みのあるコンクリートの帯
    t=np.linspace(0,PI/2,80); pr=[(RS+.25,F2-.02),(RS+.02,F2-.03),(RS-.12,F2+.10),(RS-.17,F2+.42),(RS-.13,F2+.80),(RS-.03,F2+.98),(RS+.10,F2+1.0),(RS+.15,F2+.92)]; grid("band",np.array([[(*rb(a,r),z) for a in t] for r,z in pr]),sc)
    # 窓ぎわ：長いれんがの台と、木のつくえ、いす
    curveblock("bench",.16,1.16,RG+1.72,RG+2.08,0,.72,bv,bv); curveblock("bench2",.16,1.16,RG+1.30,RG+1.72,0,.40,bv,P_("csh",(.20,.245,.225),.9,noise=.15,scale=20)); curveblock("desk",.12,1.20,RG+.28,RG+.78,.70,.745,wt,wt); [lathe("dl",[(.03,0),(.03,.70)],steel(),(*rb(a,RG+.53),0),12) for a in np.linspace(.2,1.1,7)]
    # 大きなカウンター
    curveblock("cnt",.34,.98,RG+4.3,RG+5.0,0,1.06,bv,wt); curveblock("cnt2",.34,.44,RG+5.0,RG+6.6,0,1.06,bv,wt); curveblock("bkc",.40,1.0,RG+6.5,RG+7.1,0,.95,bv,wt)
    for a in(.44,.58,.72,.86): pendant(*rb(a,RG+4.65),2.15,F2)
    # 奥の壁と、アーチのたな
    a0=.42; W2=Boxes(); 
    wl=np.array([[(*rb(a,RG+7.35),z) for a in np.linspace(.28,1.12,40)] for z in(0,F2)]); grid("bkw",wl,sc); 
    for a,w in((.60,.11),(.80,.11)):
        aa=np.linspace(a-w,a+w,30); ht=lambda q:1.25+1.35*math.sqrt(max(0,1-((q-a)/w)**2))**.6; grid("nic",np.array([[(*rb(q,RG+7.33),1.2) for q in aa],[(*rb(q,RG+7.33),ht(q)) for q in aa]]),E_("nic",(1,.66,.34),.75),smooth=False); S=Boxes()
        for z in(1.25,1.68,2.08): [rod(S,(*rb(p,RG+7.22),z),(*rb(q,RG+7.22),z),.20,.028) for p,q in zip(aa[4:-4],aa[5:-4])]
        S.obj("nsh",wt); r=random.Random(int(a*100)); [lathe("nj",[(.001,0),(.045,0),(.05,.10),(.03,.13),(.001,.13)],P_(f"nj{k%3}",((.62,.60,.56),(.06,.14,.42),(.40,.26,.16))[k%3],.4),(*rb(q,RG+7.20),z+.015),16) for z in(1.25,1.68,2.08) for k,q in enumerate(np.linspace(a-w*.72,a+w*.72,9)) if r.random()<.85]
    # 道具：コーヒーをいれる機械、ミル、焼菓子
    mt=P_("cmc",(.62,.62,.61),.25,.9); bk=P_("cmb",(.03,.03,.033),.4); x,y=rb(.62,RG+4.78); M=Boxes(); R=.62; M.add((x,y,1.30),(.52,.92,.36),rot=R); M.obj("cm",mt); M=Boxes(); M.add((x,y,1.13),(.56,.96,.06),rot=R); M.add((x,y,1.50),(.50,.90,.03),rot=R); M.obj("cm2",bk); [cup((*rb(.62+d,RG+4.78),1.515),.9) for d in(-.022,-.011,0,.011,.022)]
    for a in(.70,.735): x,y=rb(a,RG+4.8); lathe("ml",[(.001,0),(.09,0),(.08,.30),(.06,.34),(.10,.40),(.11,.56),(.001,.57)],bk,(x,y,1.09),24)
    for a in(.50,.535): x,y=rb(a,RG+4.62); plate((x,y,1.09),.14,False); [ao.croissant((x+dx,y+dy,1.105),az,.8,k) for k,(dx,dy,az) in enumerate(((-.05,.03,20),(.05,.04,140),(0,-.05,260)))]
    roaster(*rb(.20,RG+5.6),-50); bl=P_("sck",(.40,.29,.17),.95,noise=.35,scale=45,bump=.2)
    for x,y,z,a in((7.6,-7.6,0,.3),(8.3,-7.3,0,1.2),(7.9,-6.8,0,2.0),(7.9,-7.3,.42,.8),(8.9,-6.6,0,.5),(7.3,-3.6,0,1.0),(8.1,-3.4,0,.2)): o=body("sck",[(0,0,.16,.20),(.04,0,.25,.30),(.20,0,.28,.33),(.36,0,.24,.29),(.43,0,.10,.13),(.50,0,.09,.11)],lambda *q:(1,1,1),bl,n=20,k=22); o.location=(x,y,z); o.rotation_euler[2]=a
    S=Boxes(); [S.add((9.6,-5.2,h),(.34,5.4,.045)) for h in(.55,1.15,1.75,2.35)]; [S.add((9.6,y,1.25),(.34,.05,2.5)) for y in(-7.9,-6.1,-4.3,-2.5)]; S.obj("rsh",wt); q=random.Random(9); G=[Boxes() for _ in range(3)]
    for h in(.575,1.175,1.775):
        for y in np.arange(-7.75,-2.6,.17): q.random()<.86 and min(abs(y-v) for v in(-7.9,-6.1,-4.3,-2.5))>.09 and G[q.randrange(3)].add((9.54,y,h+.14),(.11,.13,.28),taper=.92)
    [g.obj("bag",P_(f"bag{i}",((.045,.14,.50),(.58,.55,.49),(.30,.19,.11))[i],.6)) for i,g in enumerate(G)]; area((6.2,-6.6,F2-.15),(0,0,0),1.6,1.6,95,(1,.84,.64)); area((9.1,-5.2,F2-.2),(0,math.radians(20),0),.4,5,40,(1,.80,.58))
    for a,r in((1.08,RG+1.0),(.05,RG+2.6)): leafplant(*rb(a,r),0,1.0,int(a*10))
    if people:
        ct=((.55,.54,.52),(.12,.13,.15),(.30,.25,.20)); [kid((*rb(a,RG+5.9),0),math.degrees(a)+90+d,1.66+.03*i,ct[i],seed=20+i) for i,(a,d) in enumerate(((.56,10),(.78,-15)))]; kid((*rb(.66,RG+3.55),0),math.degrees(.66)-90,1.64,(.42,.36,.28),seed=24)
        for i,a in enumerate((.34,.46,.86)): sit((*rb(a,RG+1.50),0),math.degrees(a)+90,((.36,.31,.26),(.08,.12,.20),(.50,.47,.42))[i],30+i,1.62)
    for a in(.3,.6,.9,1.2): area((*rb(a,RG+4.0),F2-.1),(0,0,0),2.2,2.2,60 if not NIGHT else 90,(1,.86,.68))
def roaster(x,y,az):
    """豆を焼く機械：大きな胴と、じょうご、冷ます皿。"""
    e=link(bpy.data.objects.new("rs",None)); b=set(bpy.context.scene.objects); dk=P_("rdk",(.035,.05,.10),.35,.3); br=P_("rbr",(.62,.42,.16),.25,.9); mt=P_("cmc",(.62,.62,.61),.25,.9); tube("rd",[(0,-.10,1.15),(0,.9,1.15)],.46,dk,48); tube("rf",[(0,-.16,1.15),(0,-.10,1.15)],.48,mt,48); tube("rw",[(0,-.19,1.20),(0,-.15,1.20)],.10,E_("rwn",(1,.45,.12),2.0),24); tube("rr",[(0,-.18,1.20),(0,-.155,1.20)],.13,br,24); lathe("rh",[(.07,1.55),(.09,1.72),(.34,2.08),(.35,2.16),(.33,2.16),(.08,1.74)],br,(0,.35,0),40); lathe("rt",[(.001,.62),(.52,.62),(.55,.66),(.55,.80),(.53,.80),(.53,.70),(.001,.70)],mt,(0,-.85,0),56); n=NT("bns"); v=n.n("TexVoronoi",{"Vector":n.n("NewGeometry").outputs["Position"],"Scale":70.0}); q=n.n("SeparateColor",{"Color":v.outputs["Color"]}).outputs[0]; n.bsdf(color=n.ramp(q,[(0,(.055,.022,.010)),(1,(.15,.062,.026))]),rough=.35,normal=n.n("Bump",{"Height":v.outputs["Distance"],"Strength":1.0,"Distance":.012,"Invert":0} if 0 else {"Height":v.outputs["Distance"],"Strength":1.0,"Distance":.012}).outputs[0]); lathe("rb",[(.001,.735),(.53,.72)],n.m,(0,-.85,0),48); B=Boxes(); B.add((0,-.85,.78),(1.0,.05,.03),rot=.6); B.add((0,-.85,.78),(1.0,.05,.03),rot=2.1); B.add((0,-.85,.74),(.07,.07,.14)); B.add((0,.4,.35),(.75,1.0,.70)); B.add((0,-.85,.30),(.35,.35,.60)); B.add((.52,.4,1.2),(.12,.5,1.0)); B.obj("rl",dk); tube("rp",[(0,.95,1.3),(0,1.25,1.5),(0,1.3,2.2),(0,1.3,3.9)],.10,mt,20)
    bpy.context.view_layer.update(); [setattr(o,"parent",e) for o in list(bpy.context.scene.objects) if o not in b and o is not e and not o.parent]; e.location=(x,y,0); e.rotation_euler[2]=math.radians(az)
# ---- 2階
def ovaltable(x,y,a,b,az,z=0,top=None):
    t=np.linspace(0,2*PI,64,endpoint=False); ca,sa=math.cos(az),math.sin(az); P=[[(x+(a+d)*math.cos(q)*ca-(b+d)*math.sin(q)*sa,y+(a+d)*math.cos(q)*sa+(b+d)*math.sin(q)*ca,z+h) for q in t] for d,h in((-.05,.70),(0,.715),(0,.735),(-.008,.742))]; m=top or P_("otp",(.56,.52,.47),.35,noise=.08,scale=6); grid("ot",np.array(P),m,wrap=True); mesh_obj("ott",P[-1],[tuple(range(64))],m); [lathe("ol",[(.16,0),(.15,.02),(.10,.10),(.09,.60),(.16,.70)],P_("olg",(.16,.24,.22),.5),(x+s*a*.45*ca,y+s*a*.45*sa,z),32) for s in((-1,1) if a>.7 else (0,))]
def second(people=True):
    sc=smooth_conc(); ringfloor("f2",RS,F2+.02,terrazzo()); wt=oak("ctp",(.47,.30,.165))
    pr=[(RS+.25,F2-.02),(RS+.02,F2-.03),(RS-.12,F2+.10),(RS-.17,F2+.42),(RS-.13,F2+.80),(RS-.03,F2+.98),(RS+.10,F2+1.0),(RS+.15,F2+.92),(RS+.15,F2+.02)]; t=np.linspace(0,PI/2,80); grid("band",np.array([[(*rb(a,r),z) for a in t] for r,z in pr]),sc)
    # 庭の外側の、曲がった白い壁と、アーチの入口、うす緑のソファ
    for a0,a1 in((.02,.50),(.585,1.56)): aa=np.linspace(a0,a1,50); grid("w2",np.array([[(*rb(a,RG+6.4),F2) for a in aa],[(*rb(a,RG+6.4),min(F2+5.6,zroof(*rb(a,RG+6.4))-.3)) for a in aa]]),sc)
    aa=np.linspace(.50,.585,24); ht=lambda q:F2+2.0+.42*math.sqrt(max(0,1-((q-.5425)/.0425)**2)); grid("w2a",np.array([[(*rb(a,RG+6.4),ht(a)) for a in aa],[(*rb(a,RG+6.4),min(F2+5.6,zroof(*rb(a,RG+6.4))-.3)) for a in aa]]),sc); grid("w2b",np.array([[(*rb(a,RG+6.75),F2) for a in aa],[(*rb(a,RG+6.75),F2+2.6) for a in aa]]),P_("drk",(.05,.045,.04),.8))
    cl=P_("sfa",(.235,.30,.275),.95,noise=.15,scale=26,bump=.1)
    for a0,a1 in((.10,.47),(.63,.98),(1.03,1.40)): curveblock("sf",a0,a1,RG+5.35,RG+6.0,F2,F2+.42,cl,cl); tt=np.linspace(a0,a1,40); grid("sfb",np.array([[(*rb(a,r),z) for a in tt] for r,z in((RG+5.9,F2+.40),(RG+5.93,F2+.80),(RG+6.0,F2+.90),(RG+6.15,F2+.90),(RG+6.22,F2+.80),(RG+6.22,F2+.0))]),cl)
    for a in(.20,.37,.72,.89,1.12,1.30): ovaltable(*rb(a,RG+4.75),.36,.36,0,F2,P_("rtp",(.60,.47,.40),.4)); 
    for a in(.34,.86): x,y=rb(a,RG+3.35); ovaltable(x,y,1.05,.48,a+PI/2,F2); [chair(*rb(a+d*.060,RG+3.35+s*.78),math.degrees(a)+(-90 if s>0 else 90),F2) for d in(-.6,.6) for s in(-1,1)]; [cup((*rb(a+d,RG+3.35+s*.2),F2+.742)) for d,s in((-.03,1),(.035,-1))]
    for a in(.10,.60,1.12,1.34): x,y=rb(a,RG+2.72); ovaltable(x,y,.34,.34,0,F2); chair(*rb(a+.045,RG+2.75),math.degrees(a)+0,F2); chair(*rb(a-.045,RG+2.75),math.degrees(a)+180,F2)
    for a,r in((.585,RG+5.9),(1.01,RG+5.8),(1.48,RG+3.0)): leafplant(*rb(a,r),F2,.95,int(a*100))
    for a in(.28,.80,1.2): tube("wl",[(*rb(a,RG+6.38),F2+2.3),(*rb(a,RG+6.0),F2+2.5),(*rb(a,RG+5.7),F2+2.35)],.010,P_("brs",(.55,.38,.15),.3,.9),10); lathe("wb",[(.001,-.07),(.05,-.05),(.07,0),(.05,.05),(.001,.07)],E_("wbl",(1,.82,.60),5),(*rb(a,RG+5.7),F2+2.28),20)
    if people:
        for i,(a,r,d) in enumerate(((.30,RG+2.57,90),(.83,RG+4.13,-90),(1.20,RG+5.5,90))): sit((*rb(a,r),F2),math.degrees(a)+d,((.33,.29,.25),(.10,.14,.22),(.46,.40,.34))[i],40+i,1.62)
    for a in(.25,.6,.95,1.3): area((*rb(a,RG+4.2),F2+3.9),(0,0,0),2.0,2.0,50 if not NIGHT else 110,(1,.88,.72))
# ---- まわりの街
def around(cars=True,poles=False):
    env.poly("gr",[(-900,-900),(900,-900),(900,900),(-900,900)],-.14,P_("grd",(.17,.17,.165),.9,noise=.15,scale=.05)); pv=P_("pvc",(.30,.295,.285),.75,noise=.14,scale=1.6)
    asp=P_("asc",(.060,.061,.064),.8,noise=.25,scale=1.0); env.poly("r1",[(-400,-33),(400,-33),(400,-14.5),(-400,-14.5)],-.10,asp); env.poly("r2",[(-32,-400),(-15.5,-400),(-15.5,400),(-32,400)],-.099,asp); [env.poly("sw",q,-.03,pv) for q in([(-15.5,-14.5),(300,-14.5),(300,-9),(-15.5,-9)],[(-15.5,-9),(-11,-9),(-11,300),(-15.5,300)],[(11,-9),(14,-9),(14,40),(11,40)],[(-15.5,-38),(300,-38),(300,-33),(-15.5,-33)],[(-300,-14.5),(-32,-14.5),(-32,-9),(-300,-9)])]; M=Boxes(); w=P_("rdw",(.62,.62,.60),.7)
    [M.add((x,-24,-.088),(.45,13.5,.012)) for x in []]; [M.add((-23.75+0*q,-16-0*q,-.08),(.01,.01,.001)) for q in(0,)]
    for q in np.arange(-31,-16,.95): M.add((q,-11.6,-.086),(.45,4.2,.012))
    for q in np.arange(-32.3,-15,.95): M.add((-11.8,q,-.086),(4.2,.45,.012))
    for x in np.arange(-3,200,9): [M.add((x,y,-.088),(4,.13,.012)) for y in(-20,-27.6)]; M.add((98,-23.8,-.088),(190,.14,.012))
    for y in np.arange(-5,150,9): M.add((-20,y,-.088),(.13,4,.012)); M.add((-27.6,y,-.088),(.13,4,.012))
    M.obj("mk",w); 
    for nm,x,y,a,b,h,c,bw,rh,ms in(("a1",5,31,26,16,13,(.52,.505,.48),2.6,3.0,.85),("a2",34,24,24,28,17,(.50,.48,.455),3.2,3.0,.9),("a3",-3,58,34,22,20,(.40,.37,.33),2.4,3.1,.7),("a4",32,-4,22,16,12,(.44,.42,.39),2.6,3.4,.8),("a5",64,8,24,30,24,(.34,.30,.26),2.4,3.2,.7),("a6",-48,14,24,30,30,(.42,.40,.37),2.6,3.3,.8),("a7",-50,48,28,26,44,(.30,.29,.28),2.4,3.2,.6),("a8",98,10,26,30,46,(.44,.43,.41),2.8,3.2,.8),("b1",4,-52,24,20,26,(.38,.36,.33),2.6,3.3,.8),("b2",34,-54,28,24,38,(.45,.43,.40),2.4,3.1,.7),("b3",70,-54,28,24,30,(.33,.31,.29),2.6,3.2,.8),("b4",-50,-50,26,24,13,(.42,.41,.39),2.6,3.3,.8),("b5",-82,-50,26,24,22,(.30,.30,.31),2.4,3.2,.6),("b6",-84,10,26,28,38,(.43,.41,.38),2.6,3.2,.8)): nk.tower(nm,x,y,a,b,h,c,bw,rh,ms)
    r=random.Random(5); B=Boxes()
    for x in np.arange(-700,720,34.):
        for y in np.arange(-700,760,34.):
            if -105<x<118 and -72<y<76 or abs(x+23.7)<17 or abs(y+23.7)<17 or r.random()<.06: continue
            h=r.choice((14,20,26,32,40)); B.add((x,y,h/2),(r.uniform(20,28),r.uniform(20,28),h),col=(r.random(),0,0,1))
    n=NT("fbc"); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(.5,.5,.5,1),"Scale":1.0,"Mortar Size":.8,"Mortar Smooth":0.0,"Brick Width":2.8,"Row Height":3.2,"Bias":0.0},offset=0.0); g=n.math("LESS_THAN",b.outputs["Fac"],.5); lit=n.math("MULTIPLY",g,n.math("GREATER_THAN",b.outputs["Color"],.66)); v=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; c=n.mix(1.0,(.38,.365,.34),n.ramp(v,[(0,(.6,.58,.57)),(1,(1.3,1.27,1.22))]),"MULTIPLY"); n.bsdf(color=n.mix(g,c,(.05,.075,.095)),rough=.5,emit=(1,.76,.46),estr=n.math("MULTIPLY",lit,.42 if NIGHT else 0.0)); n.m.cycles.emission_sampling="NONE"; B.obj("fb",n.m)
    env.forest([(x,-12.6) for x in np.arange(20,120,8)]+[(-13.6,y) for y in np.arange(18,90,8)]+[(x,-35.5) for x in np.arange(-5,120,9)]+[(-34.5,y) for y in np.arange(-4,90,9)],seed=4,h=(5,7),n=1500)
    cars and eb.cars([(24,-17.4,PI/2),(52,-17.4,PI/2),(38,-30.2,-PI/2),(-55,-30.2,-PI/2),(-29.6,30,0),(-17.8,52,PI)],4)
# ---- タイルを1枚ずつ
def tiles(kps,n,smooth):
    """空から降りてきて、ならぶタイル。"""
    r=random.Random(3); rr=np.random.default_rng(3); S=.135; G=.008; NX,NY=17,26; P=[NT(f"tk{i}") for i in range(6)]
    for i,q in enumerate(P): p=q.n("TexCoord").outputs["Object"]; z=q.n("TexNoise",{"Vector":p,"Scale":14.0,"Detail":4.0}).outputs[0]; q.bsdf(color=q.mix(1.0,BLUES[i],q.ramp(z,[(.3,(.72,.74,.82)),(.7,(1.18,1.15,1.08))]),"MULTIPLY"),rough=.16,spec=.7,normal=q.n("Bump",{"Height":z,"Strength":.25,"Distance":.004}).outputs[0])
    me=[]
    for i in range(6): B=Boxes(); B.add((0,0,0),(S-G,S-G,.016),taper=.97); o=B.obj("tl",P[i].m); o.modifiers.new("b","BEVEL").width=.004; o.modifiers["b"].segments=3; me.append(o); o.location=(0,0,-50)
    Z=lambda x,y:.030*(x-1.2)**2+.060*max(0,y)**1.9; B=[]
    X=np.linspace(-1.6,1.6,40); Y=np.linspace(-1.2,4.2,50); grid("bed",np.array([[(x,y,Z(x,y)-.014) for x in X] for y in Y]),P_("bed",(.36,.37,.42),.9,noise=.2,scale=20))
    for i in range(NX):
        for j in range(NY):
            x=(i-(NX-1)/2)*S; y=-.9+j*S; k=min(5,max(0,int(j/NY*6+r.gauss(0,.9)))); o=link(bpy.data.objects.new("t",me[5-k].data)); m=o.modifiers.new("b","BEVEL"); m.width=.004; m.segments=3; nx=-.060*(x-1.2); ny=-.060*1.9*max(0,y)**.9; t1=.15+j*.075+r.uniform(0,.35)+abs(x)*.12; B.append((o,x,y,Z(x,y),Vector((0,0,1)).rotation_difference(Vector((nx,ny,1))).to_euler(),t1,Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1)))*1.6,r.uniform(.7,1.5)))
    for f in range(-1,n+2):
        t=f/kps
        for o,x,y,z,e,t1,w,h in B: q=1-smooth((t-t1+.55)/.55); o.location=(x+w.x*.06*q,y+w.y*.06*q,z+h*q*q); o.rotation_euler=(e.x+w.x*q,e.y+w.y*q,w.z*q); o.keyframe_insert("location",frame=f+1); o.keyframe_insert("rotation_euler",frame=f+1)
    area((-.8,1.0,3.6),(math.radians(-8),math.radians(-14),0),2.2,2.2,120,(1,.97,.92))
# ---- 食べもの（つくえの上）
def tabletop(r=.60):
    wd=oak("ttp",(.40,.235,.125)); lathe("tt",[(.001,0),(r-.01,0),(r,-.008),(r,-.03),(r-.02,-.038),(.001,-.038)],wd,(0,0,0),128); lathe("ttl",[(.045,-.04),(.045,-.7),(.25,-.72)],P_("blk",(.02,.02,.02),.5),(0,0,0),32)
def pudding(p):
    """かためのプリン。上にカラメルと、ふわっとしたクリーム。"""
    x,y,z=p; plate((x,y,z),.115,False); cu=P_("pdc2",(.78,.50,.155),.32,noise=.06,scale=30,spec=.45); ca=P_("car",(.16,.040,.007),.08,spec=.9); lathe("pu",[(.001,.012),(.050,.012),(.0505,.016),(.0455,.045),(.0405,.064),(.0385,.068)],cu,(x,y,z),72); lathe("pc",[(.0405,.0645),(.0392,.0675),(.036,.0695),(.001,.0700)],ca,(x,y,z),72); a=np.linspace(0,2*PI,90,endpoint=False); q=.066+.010*np.sin(a*3+1)+.006*np.sin(a*5); grid("pp",np.array([[(x+f*q_*math.cos(t),y+f*q_*math.sin(t),z+h) for t,q_ in zip(a,q)] for f,h in((.5,.0145),(.93,.0145),(1,.0112))]),ca,wrap=True)
    for k,t0 in enumerate((.3,1.5,2.5,3.9,5.0)):   # たれるカラメル
        L=(.030,.045,.022,.038,.026)[k]; pr=[(.0392,.0672),(.0418,.064),(.0418+.11*L*1.2,.064-L*.6),(.0425+.11*L*1.6,.064-L)]; tube("pd",[(x+r*math.cos(t0),y+r*math.sin(t0),z+h) for r,h in pr],[.0035,.0045,.0045,.0052],ca,10)
    cr=P_("crm2",(.84,.81,.73),.5,spec=.3); aa=np.linspace(0,2*PI,60,endpoint=False); pr=[(.0,.100),(.012,.0985),(.024,.092),(.033,.083),(.036,.0755),(.031,.0705),(.0,.070)]; grid("cm",np.array([[(x+.004+r*(1+.07*math.sin(3*t+i))*math.cos(t),y+r*(1+.06*math.cos(2*t+i*.7))*math.sin(t),z+h+.002*math.sin(4*t+i)) for t in aa] for i,(r,h) in enumerate(pr)]),cr,wrap=True); mn=Boxes(); V=[];F=[]
    for s in(-1,1): k=len(V); c=np.array([x+.006,y,z+.101]); V+=[c,c+[s*.008,.005,.006],c+[s*.017,.002,.007],c+[s*.008,-.005,.005]]; F.append((k,k+1,k+2,k+3))
    mesh_obj("mnt",V,F,P_("mnt",(.06,.22,.04),.5))
def spoon(x,y,z,az): m=P_("spn",(.66,.65,.62),.18,1.0); tube("sp",[(x,y,z+.006),(x-.06*math.cos(az),y-.06*math.sin(az),z+.005),(x-.14*math.cos(az),y-.14*math.sin(az),z+.008)],[.0022,.0026,.0042],m,10); a=np.linspace(0,2*PI,30,endpoint=False); ca,sa=math.cos(az),math.sin(az); grid("sb",np.array([[(x+.022*ca+f*(.024*math.cos(t)*ca-.015*math.sin(t)*sa),y+.022*sa+f*(.024*math.cos(t)*sa+.015*math.sin(t)*ca),z+.003+.006*f*f) for t in a] for f in(.01,.5,.85,1)]),m,wrap=True)
def burger(p):
    x,y,z=p; plate((x,y,z),.155,True); bx,by=x-.045,y+.005; r=random.Random(4); bun=P_("bun",(.47,.20,.055),.28,noise=.18,scale=18,spec=.5); cut=P_("bct",(.74,.56,.32),.8); lathe("b1",[(.001,.012),(.048,.012),(.055,.018),(.056,.027),(.052,.033),(.001,.033)],bun,(bx,by,z),72); pr=[(.055,.068),(.059,.074),(.0585,.086),(.052,.100),(.040,.110),(.022,.116),(.001,.118)]; lathe("b2",pr,bun,(bx,by,z),72); lathe("b2u",[(.001,.0675),(.055,.068)],cut,(bx,by,z),48)
    def wavy(nm,r0,z0,amp,m,k,sd): a=np.linspace(0,2*PI,160,endpoint=False); q=random.Random(sd); ph=[q.random()*6 for _ in range(4)]; grid(nm,np.array([[(bx+f*r0*(1+.05*math.sin(5*t+ph[0]))*math.cos(t),by+f*r0*(1+.05*math.cos(4*t+ph[1]))*math.sin(t),z+z0+amp*f**4*(math.sin(k*t+ph[2])+.6*math.sin(k*1.7*t+ph[3]))-.004*f**6) for t in a] for f in np.linspace(.3,1,8)]),m,wrap=True)
    wavy("lt",.066,.0365,.0042,P_("let",(.17,.36,.045),.5),11,1); n=NT("pty"); q=n.n("NewGeometry").outputs["Position"]; v=n.n("TexVoronoi",{"Vector":q,"Scale":210.0}); n.bsdf(color=n.ramp(v.outputs["Distance"],[(0,(.17,.070,.030)),(1,(.050,.018,.008))]),rough=.38,spec=.6,normal=n.n("Bump",{"Height":v.outputs["Distance"],"Strength":.9,"Distance":.004}).outputs[0]); lathe("pt",[(.001,.040),(.054,.040),(.0595,.045),(.0595,.055),(.054,.060),(.001,.060)],n.m,(bx,by,z),72); wavy("ms",.0605,.0615,.0022,P_("mso",(.20,.065,.018),.14,spec=.8),7,2); wavy("cb",.061,.0655,.0030,P_("cab",(.62,.66,.40),.5),17,3); V=[];F=[]
    for _ in range(80): a=r.random()*6.28; s=r.random()**.5*.85; R=.055*s; h=np.interp(R,[0.001,.022,.040,.052],[.118,.116,.110,.100]); t=r.random()*6; d=np.array([math.cos(t),math.sin(t),0])*.0022; w=np.array([-math.sin(t),math.cos(t),0])*.0012; c=np.array([bx+R*math.cos(a),by+R*math.sin(a),z+h+.0008]); k=len(V); V+=[c-d,c+w,c+d,c-w,c+[0,0,.0009]]; F+=[(k,k+1,k+4),(k+1,k+2,k+4),(k+2,k+3,k+4),(k+3,k,k+4)]
    mesh_obj("ssm",V,F,P_("ssm",(.78,.64,.38),.5)); B=Boxes()
    for _ in range(34): a=r.uniform(-1.2,1.2); q=r.uniform(.055,.118); L=r.uniform(.045,.075); B.add((x+.045+ (q-.05)*math.cos(a)*.9,y+q*.55*math.sin(a),z+.022+r.uniform(0,.030)),(L,.011,.011),rot=Matrix.Rotation(r.random()*3.1,3,'Z')@Matrix.Rotation(r.uniform(-.35,.35),3,'Y'),taper=.9)
    o=B.obj("fry",P_("fry",(.70,.42,.10),.5,noise=.25,scale=60)); o.modifiers.new("b","BEVEL").width=.0015
def toast(p):
    """厚切りのトーストと、目玉焼き・サラダ。"""
    x,y,z=p; plate((x,y,z),.145,True); cr=P_("crs",(.36,.155,.045),.6,noise=.2,scale=30); n=NT("tst"); q=n.n("TexCoord").outputs["Object"]; z_=n.n("TexNoise",{"Vector":q,"Scale":38.0,"Detail":5.0}).outputs[0]; s=n.n("SeparateXYZ",{0:q}); e=n.math("MAXIMUM",n.math("ABSOLUTE",n.math("DIVIDE",s.outputs[0],.055)),n.math("ABSOLUTE",n.math("DIVIDE",s.outputs[1],.055))); k=n.math("ADD",n.math("MULTIPLY",n.math("POWER",e,4.0),.5),n.math("MULTIPLY",n.math("SUBTRACT",z_,.4),.9)); n.bsdf(color=n.ramp(k,[(0,(.80,.56,.24)),(.5,(.66,.34,.09)),(1,(.34,.13,.035))]),rough=.45,normal=n.n("Bump",{"Height":z_,"Strength":.5,"Distance":.003}).outputs[0])
    B=Boxes(); B.add((0,0,.014),(.110,.110,.028)); o=B.obj("ts",cr); o.location=(x-.035,y+.02,z+.012); o.rotation_euler[2]=.25; o.modifiers.new("b","BEVEL").width=.008; o.modifiers["b"].segments=4; T=Boxes(); T.add((0,0,.029),(.098,.098,.003)); o=T.obj("tt2",n.m); o.location=(x-.035,y+.02,z+.012); o.rotation_euler[2]=.25; o.modifiers.new("b","BEVEL").width=.0014; b=Boxes(); b.add((0,0,.036),(.026,.020,.010)); o=b.obj("btr",P_("btr",(.86,.70,.28),.25)); o.location=(x-.030,y+.022,z+.012); o.rotation_euler[2]=.6; o.modifiers.new("b","BEVEL").width=.003
    lf=ao.bushclump("sld",5,.045,260,(.08,.20,.02),(.24,.44,.07),ao.plantmat("slm"),.013,.9); scatter("sl",np.array([(x+.062,y-.030,z+.014),(x+.078,y+.012,z+.014)]),np.array([1.0,.8]),[lf],2); [lathe("tm",[(.001,-.011),(.008,-.008),(.0115,0),(.008,.008),(.001,.010)],P_("tmt",(.55,.045,.020),.15,spec=.7),(x+.05+dx,y-.06+dy,z+.026),24) for dx,dy in((0,0),(.022,.012))]
