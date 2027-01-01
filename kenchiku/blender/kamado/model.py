"""12本目 宝満宮竈門神社：曲線の屋根の拝殿と、ガラス張りのお守りの建物（授与所）。写真を見て似せた形で、図面どおりではない。
座標：広場 z=0、北(+y)が山、南(-y)がふもとの街。拝殿は北、授与所 J は東。単位 m。"""
import math,random,os,sys
import numpy as np
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
sp=_load("shinpuhkan"); eb=sp.eb; P_,E_,area=eb.P_,eb.E_,eb.area
NIGHT=False; SEASON="day"; J=(21.0,-6.0); HX,HY=7.4,5.8      # 授与所の中心と、柱の線
def begin(): sp.begin()
def gz(x,y):
    x,y=np.asarray(x,float),np.asarray(y,float); s=-np.clip(-24.5-y,0,None)*.45; s=np.maximum(s,-9-np.clip(-46-y,0,None)*.12); s=np.maximum(s,-48); n=np.clip(y-27,0,None); m=np.minimum(n*.42,60+n*.25); e=np.clip(x-35.5,0,None); w=np.clip(-27-x,0,None); return s+m-np.minimum(e*.42,40)*(y<27)+w*.22+(.25*np.sin(x*.31+1)*np.sin(y*.27)+.12*np.sin(x*.9)*np.sin(y*.8+2))*np.clip((np.abs(s)+m+e+w)/3,0,1)
def old(k="old",c=(.20,.145,.10)):
    return sp.co.hinoki("hin_old",.36,.9)
def lightwood(): return sp.wood(.92)
def granite(): return P_("grn",(.36,.345,.32),.85,noise=.25,scale=3,bump=.3)
def bark_roof():
    if "broof" in eb._M: return eb._M["broof"]
    n=NT("broof"); uv=n.n("UVMap",uv_map="uv").outputs[0]; w=n.n("TexWave",{"Vector":uv,"Scale":1.35,"Distortion":.3,"Detail":1.0},bands_direction="Y").outputs[1]; p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":1.6,"Detail":8.0,"Roughness":.7}).outputs[0]
    n.bsdf(color=n.ramp(t,[(.3,(.060,.068,.070)),(.55,(.105,.112,.110)),(.75,(.10,.125,.105))]),rough=.55,metal=.25,normal=n.n("Bump",{"Height":w,"Strength":.45,"Distance":.05}).outputs[0]); eb._M["broof"]=n.m; return n.m
def marble(k="pm"):
    """淡いピンクの大理石：うすい雲と、細いすじ。"""
    if k in eb._M: return eb._M[k]
    n=NT(k); p=n.n("NewGeometry").outputs["Position"]; r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}); q=n.n("VectorMath",{0:p,1:n.n("CombineXYZ",{"X":n.math("MULTIPLY",r.outputs[0],37.0),"Y":n.math("MULTIPLY",r.outputs[1],23.0),"Z":n.math("MULTIPLY",r.outputs[0],11.0)}).outputs[0]},operation="ADD").outputs[0]
    a=n.n("TexNoise",{"Vector":q,"Scale":1.1,"Detail":9.0,"Roughness":.62,"Distortion":1.2}).outputs[0]; b=n.n("TexNoise",{"Vector":q,"Scale":.9,"Detail":7.0,"Roughness":.6,"Distortion":2.2}).outputs[0]; v=n.math("ABSOLUTE",n.math("SUBTRACT",b,.5)); g=n.n("TexNoise",{"Vector":p,"Scale":60.0,"Detail":3.0}).outputs[0]
    c=n.ramp(a,[(.28,(.70,.42,.35)),(.5,(.80,.56,.49)),(.72,(.88,.70,.64))]); c=n.mix(n.ramp(v,[(0,(.55,.55,.55)),(.022,(0,0,0))]),c,(.50,.24,.19)); c=n.mix(1.0,c,n.ramp(r.outputs[1],[(0,(.88,.86,.85)),(1,(1.06,1.05,1.04))]),"MULTIPLY"); c=n.mix(1.0,c,n.ramp(g,[(.35,(.95,.94,.93)),(.65,(1.03,1.03,1.03))]),"MULTIPLY"); n.bsdf(color=c,rough=.20,spec=.5); eb._M[k]=n.m; return n.m
def white(): return P_("jw",(.80,.745,.715),.45)
def glassm():
    if "jg" not in eb._M: eb._M["jg"]=glass_mat("jg",(.95,.985,.975),.75,.035)
    return eb._M["jg"]
def rr(hx,hy,r,n=14):
    P=[]
    for sx,sy,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)): P+=[(sx*(hx-r)+r*math.cos(math.radians(a0+90*i/n)),sy*(hy-r)+r*math.sin(math.radians(a0+90*i/n))) for i in range(n+1)]
    return P
def blossom(cx,cy,z,r,rot=0.0,n=9,d=.03,up=(0,0,-1)):
    """桜のもよう：花びら5枚。下向きに、うすく出っぱる。"""
    V=[];F=[]
    for k in range(5):
        a=rot+k*2*math.pi/5; u=Vector((math.cos(a),math.sin(a),0)); w=Vector((-u.y,u.x,0)); L=[(.10,.03)]+[(.10+.9*t,.34*math.sin(math.pi*min(1,t*1.02)**.80)) for t in np.linspace(.08,.92,n)]; tip=[(.86,0)]; pts=[(x,y) for x,y in L]+tip+[(x,-y) for x,y in reversed(L)]; b=len(V)
        for h in(0,d): V+=[tuple(Vector((cx,cy,z-h))+u*x*r*(1-.05*(h>0))+w*y*r*(1-.08*(h>0))) for x,y in pts]
        m=len(pts); F+=[tuple(b+m+i for i in range(m))]+[(b+i,b+(i+1)%m,b+m+(i+1)%m,b+m+i) for i in range(m)]
    return V,F
def jroof(dz=0.0,ceil=True):
    """授与所の屋根：ゆるい四角すいの屋根と、放射状にならぶ細い木。"""
    cx,cy=J; ex,ey=HX+2.7,HY+2.7; z0,z1=3.28+dz,6.35+dz; rx=1.7; V=[];F=[];U=[]
    E=[(-ex,-ey,z0),(ex,-ey,z0),(ex,ey,z0),(-ex,ey,z0)]; R=[(-rx,0,z1),(rx,0,z1)]; n=12
    def quad(a,b,c,d):
        for i in range(n):
            t0,t1=i/n,(i+1)/n; k=lambda t:t; cv=lambda t:-.38*math.sin(math.pi*t)
            p=[Vector(a).lerp(Vector(d),t0),Vector(b).lerp(Vector(c),t0),Vector(b).lerp(Vector(c),t1),Vector(a).lerp(Vector(d),t1)]
            for v,t in zip(p,(t0,t0,t1,t1)): v.z+=cv(t)
            m=len(V); V.extend([(v.x+cx,v.y+cy,v.z+.10) for v in p]); F.append((m,m+1,m+2,m+3)); L=(p[1]-p[0]).length; U.extend([(0,t0*8),(L,t0*8),(L,t1*8),(0,t1*8)])
    quad(E[0],E[1],R[1],R[0]); quad(E[1],E[2],R[1],R[1]); quad(E[2],E[3],R[0],R[1]); quad(E[3],E[0],R[0],R[0])
    mesh_obj("jr",V,F,bark_roof(),uv=U); B=Boxes(); B.add((cx,cy,z1+.16),(2*rx+.8,.5,.34)); B.add((cx,cy,z1+.38),(2*rx+1.1,.7,.12)); B.obj("jrt",P_("jrt",(.07,.075,.075),.5,.3)); W=Boxes(); T=Boxes(); zi=3.50+dz
    def spoke(x0,y0,x1,y1,w=.065,h=.13): rod(W,(cx+x0,cy+y0,zi),(cx+x1,cy+y1,z0-.02),w,h)
    sp_=.40
    for s in(-1,1):
        for k in range(int(2*ex/sp_)+1): x=-ex+sp_*k; u=x/ex; spoke(u*(HX-.6),s*(HY-.6),x,s*(ey+.05))
        for k in range(int(2*ey/sp_)+1): y=-ey+sp_*k; u=y/ey; spoke(s*(HX-.6),u*(HY-.6),s*(ex+.05),y)
    W.obj("jsp",lightwood()); S=Boxes(); S.add((cx,cy,z0+.055),(2*ex+.12,2*ey+.12,.05)); S.obj("jsf",P_("jsf",(.62,.54,.46),.7)); D=Boxes()
    for s in(-1,1): D.add((cx,cy+s*(ey+.08),z0+.06),(2*ex+.2,.06,.16)); D.add((cx+s*(ex+.08),cy,z0+.06),(.06,2*ey+.2,.16)); T.add((cx,cy+s*HY,3.06+dz),(2*HX+.3,.16,.26)); T.add((cx+s*HX,cy,3.06+dz),(.16,2*HY+.3,.26))
    D.obj("jed",P_("jed",(.30,.36,.33),.5,.4)); T.obj("jbm",lightwood())
    if ceil:
        K=env.poly("jc",[(cx+x,cy+y) for x,y in rr(HX-.35,HY-.35,2.2)],2.93+dz,white(),thick=0.0); K.data.flip_normals(); r=random.Random(5); V=[];F=[]; L=[]
        for _ in range(900):
            x,y=r.uniform(-HX+.9,HX-.9),r.uniform(-HY+.9,HY-.9); s=r.choice((.52,.40,.30,.20,.14))
            if math.hypot(x-TB[0],y-TB[1])<1.25+s or any(math.hypot(x-a,y-b)<(s+c)*.90 for a,b,c in L): continue
            L.append((x,y,s)); v,f=blossom(cx+x,cy+y,2.93+dz,s,r.random()*6,d=.035); b=len(V); V+=v; F+=[tuple(i+b for i in q) for q in f]
            if len(L)>=130: break
        mesh_obj("jbl",V,F,P_("jbl",(.86,.60,.57),.5)); n=48; ring=[(cx+TB[0]+math.cos(a)*1.22,cy+TB[1]+math.sin(a)*1.22,2.90+dz) for a in np.linspace(0,2*math.pi,n+1)]; tube("jrg",np.array(ring),.030,E_("jrg",(1,.80,.62),7)); [area((cx+x,cy+y,2.80+dz),(0,0,0),2.4,2.0,62 if not NIGHT else 90,(1,.85,.74)) for x in(-4.4,0,4.4) for y in(-2.8,2.4)]
TB=(-2.3,-.6)            # まるい台
def omamori(table=True,wall=True):
    """まるい台と、色とりどりのお守り。"""
    cx,cy=J; x0,y0=cx+TB[0],cy+TB[1]; r=random.Random(9); B=Boxes(); C=Boxes(); S=Boxes(); T=Boxes()
    def disc(nm,rad,z0,z1,m,k=96):
        V=[(x0+rad*math.cos(i*2*math.pi/k),y0+rad*math.sin(i*2*math.pi/k),z) for z in(z0,z1) for i in range(k)]; mesh_obj(nm,V,[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[tuple(range(k,2*k))],m)
    disc("t1",1.55,.06,.86,white()); disc("t2",.92,.86,1.02,white()); disc("t3",1.50,0,.06,P_("tk",(.25,.2,.18),.6)); B.add((x0,y0,1.12),(.5,.34,.16)); B.obj("jb",lightwood())
    def bag(R,p,hue,z=1.0):       # 平たいお守り：袋・白いひも・ふさ
        u=(hue,r.random(),0,1); k=lambda a,b,c:tuple(Vector(p)+R@(Vector((a,b,c))*z)); q=lambda *a:tuple(v*z for v in a)
        C.add(k(0,0,.010),q(.050,.072,.014),rot=R,col=u); C.add(k(0,.043,.010),q(.032,.016,.012),rot=R,col=u); S.add(k(0,.030,.019),q(.034,.007,.004),rot=R)
        for s in(-1,1): S.add(k(s*.008,.030,.020),q(.013,.013,.004),rot=R@Matrix.Rotation(s*.5,3,'Z')); S.add(k(s*.004,.072,.008),q(.0045,.045,.004),rot=R@Matrix.Rotation(-s*.09,3,'Z'))
        T.add(k(0,-.010,.0185),q(.020,.032,.003),rot=R,col=(r.random(),0,0,1)); T.add(k(0,.050,.0135),q(.010,.010,.006),rot=R)
    n=22
    for i in range(n):
        a=(i+.5)*2*math.pi/n; hue=i/n
        for j,rad in enumerate((1.03,1.20,1.37)):
            for q in(-1,1): aa=a+q*.064/rad; bag(Matrix.Rotation(aa-math.pi/2,3,'Z'),(x0+rad*math.cos(aa),y0+rad*math.sin(aa),.868),hue,1.38)
        a2=i*2*math.pi/n; S.add((x0+1.24*math.cos(a2),y0+1.24*math.sin(a2),.872),(.56,.014,.022),rot=a2)
    if wall:                 # 奥の細長い台
        for s in np.arange(-3.6,3.61,.145):
            for k in range(4): p=wl(s/9.0+.5,.95+.17*k); R=Matrix.Rotation(p[2],3,'Z')@Matrix.Rotation(math.radians(14),3,'X'); bag(R,(p[0],p[1],.965-.040*k),(s+4)/8*.999)
    n_=NT("omm"); h=n_.n("SeparateColor",{"Color":n_.n("Attribute",attribute_name="rnd").outputs["Color"]}); c=n_.ramp(h.outputs[0],[(0,(.80,.06,.12)),(.16,(.85,.30,.06)),(.32,(.80,.55,.07)),(.48,(.16,.45,.10)),(.62,(.05,.38,.48)),(.76,(.09,.14,.50)),(.90,(.42,.12,.45)),(1,(.85,.25,.40))]); p=n_.n("NewGeometry").outputs["Position"]; w=n_.n("TexVoronoi",{"Vector":p,"Scale":95.0}).outputs[0]; c=n_.mix(n_.math("LESS_THAN",w,.24),c,(.85,.72,.42)); n_.bsdf(color=c,rough=.5,normal=n_.n("Bump",{"Height":w,"Strength":.4,"Distance":.002}).outputs[0]); C.obj("om",n_.m); S.obj("omw",P_("omw",(.84,.82,.78),.6)); T.obj("omt",P_("omt",(.80,.66,.30),.35,.6))
def wl(u,off=0.0):
    """奥のまるい壁の線。u=0..1。返り値 (x,y,向き)"""
    cx,cy=J; a=math.radians(62-124*u); R=6.9; x=cx+.15+R*math.cos(a)*.98-.0; y=cy+R*.80*math.sin(a); nx,ny=math.cos(a),math.sin(a)*1.1; l=math.hypot(nx,ny); return x-off*nx/l,y-off*ny/l,math.atan2(-nx,ny)+math.pi/2*0+math.atan2(0,1) if 0 else math.atan2(ny,nx)+math.pi/2
def jroom(cut=False):
    """授与所：土間・柱・まがったガラス・桜色の石の壁。"""
    cx,cy=J; env.poly("jf",[(cx-HX-1.5,cy-HY-1.5),(cx+HX+1.5,cy-HY-1.5),(cx+HX+1.5,cy+HY+1.5),(cx-HX-1.5,cy+HY+1.5)],.02,P_("jfl",(.34,.305,.275),.5,noise=.12,scale=1.5),thick=.3); W=Boxes(); H=1.3 if 0 else 3.0
    for x in(-HX,-HX/3,HX/3,HX): [W.add((cx+x,cy+y,H/2),(.24,.24,H)) for y in(-HY,HY)]
    for y in(-HY/3,HY/3): [W.add((cx+x,cy+y,H/2),(.24,.24,H)) for x in(-HX,HX)]
    W.obj("jp",lightwood()); G=rr(HX-.55,HY-.55,2.6,14); G.append(G[0]); g=[];V=[];F=[]; M=Boxes()
    for (a,b),(c,d) in zip(G,G[1:]):
        if (a+c)/2>3.4: continue
        if abs((b+d)/2+.0)<1.0 and a<-5: continue             # 入口
        m=len(V); V+=[(cx+a,cy+b,.02),(cx+c,cy+d,.02),(cx+c,cy+d,2.93),(cx+a,cy+b,2.93)]; F.append((m,m+1,m+2,m+3))
    mesh_obj("jgl",V,F,glassm()); [M.add((cx-HX+.55,cy+y,1.46),(.05,.05,2.92)) for y in(-3.2,3.2,-1.6,1.6)]; M.obj("jgm",P_("jgm",(.10,.10,.10),.4,.6)); B=Boxes(); r=random.Random(7); u=0.0
    while u<1:                                                 # 短冊のような石
        w=r.choice((.16,.20,.26,.32)); du=w/12.6; p=wl(min(1,u+du/2)); k=r.uniform(-.018,.030); q=wl(min(1,u+du/2),k); zc=0
        cuts=[.02]; 
        while cuts[-1]<2.93: cuts.append(min(2.93,cuts[-1]+r.uniform(.55,1.6)))
        for z0,z1 in zip(cuts,cuts[1:]):
            if z1-z0<.03: continue
            k=r.uniform(-.015,.05); q=wl(min(1,u+du/2),k); B.add((q[0],q[1],(z0+z1)/2),(w-.006,.06,z1-z0-.006),rot=q[2],col=(r.random(),r.random(),0,1))
        u+=du
    B.obj("jmw",marble()); us=np.linspace(.05,.95,80)                                   # 壁ぞいの細長い台
    def strip(nm,a,b,m): V=[tuple((*wl(u,o)[:2],z)) for u in us for o,z in(a,b)]; F=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(us)-1)]; mesh_obj(nm,V,F,m,col=[(.5,.5,0,1)]*len(F))
    strip("jct",(1.58,.02),(1.58,.93),marble()); strip("jcf",(1.63,.96),(1.63,.925),white()); strip("jcu",(1.63,.925),(1.58,.925),white()); strip("jctt",(.80,.96),(1.63,.96),white()); strip("jcb",(.80,.02),(.80,.96),white())
    for u in(.05,.95): p,q=wl(u,.80),wl(u,1.60); mesh_obj("jce",[(p[0],p[1],.02),(q[0],q[1],.02),(q[0],q[1],.95),(p[0],p[1],.95)],[(0,1,2,3)],marble(),col=[(.5,.5,0,1)])
def sand():
    if "sand" in eb._M: return eb._M["sand"]
    n=NT("sand"); p=n.n("NewGeometry").outputs["Position"]; z=n.n("SeparateXYZ",{0:p}); a=n.n("TexNoise",{"Vector":p,"Scale":.5,"Detail":9.0,"Roughness":.7}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":40.0,"Detail":4.0}).outputs[0]; u=n.n("Attribute",attribute_name="tint").outputs["Color"]; s=n.ramp(a,[(.3,(.235,.200,.155)),(.7,(.33,.288,.230))]); g=n.ramp(a,[(.3,(.050,.045,.022)),(.5,(.085,.085,.030)),(.7,(.16,.115,.065))]); g=g if SEASON!="aki" else n.ramp(a,[(.3,(.10,.05,.022)),(.6,(.24,.075,.03)),(.75,(.30,.14,.05))]); n.bsdf(color=n.mix(n.n("SeparateColor",{"Color":u}).outputs[0],s,g),rough=.95,normal=n.n("Bump",{"Height":f,"Strength":.5,"Distance":.02}).outputs[0]); eb._M["sand"]=n.m; return n.m
def land():
    xs=np.r_[np.linspace(-150,-30,61),np.linspace(-29.5,42,180),np.linspace(43,170,64)]; ys=np.r_[np.linspace(-190,-60,55),np.linspace(-59,36,230),np.linspace(37,210,70)]; X,Y=np.meshgrid(xs,ys,indexing="ij"); Z=gz(X,Y); st=(np.abs(X)<4.2)&(Y<-24)&(Y>-45); Z=np.where(st,Z-.9,Z); T=np.zeros(X.shape+(4,)); q=np.maximum.reduce([np.abs(X-4.5)-30,np.abs(Y+1)-22.5]); pt=(np.abs(X)<3.6)&(Y<-20); T[...,0]=np.clip(q/2.2+.35*np.sin(X*.7)*np.sin(Y*.6),0,1)*(~pt); T[...,3]=1; grid("land",np.stack([X,Y,Z],-1),sand(),attr=T)
def steps():
    """石の階段と、石の鳥居。"""
    B=Boxes(); S=Boxes(); r=random.Random(3); n=56; y0,y1=-24.4,-44.6; H=9.05
    for k in range(n):
        y=y0+(y1-y0)*(k+.5)/n; z=-H*(k)/n; x=-3.7
        while x<3.7: w=min(3.7-x,r.uniform(.8,1.7)); B.add((x+w/2,y,z-.30),(w-.012,abs(y1-y0)/n+.06,.60),rot=r.uniform(-.006,.006),col=(r.random(),0,0,1)); x+=w
    for s in(-1,1):
        for k in range(30): y=y0+(y1-y0)*(k+.5)/30; S.add((s*3.98,y,-H*(k+.5)/30-.20),(.42,.74,.72+r.uniform(0,.08)),rot=r.uniform(-.05,.05),col=(r.random(),0,0,1))
    B.obj("st",granite()); S.obj("sts",P_("grd",(.20,.195,.17),.9,noise=.3,scale=3,bump=.4)); R=Boxes(); rod(R,(0,y0,.86),(0,y1,-H+.86),.045,.045); [R.add((0,y0+(y1-y0)*q,-H*q+.43),(.04,.04,.9)) for q in np.linspace(0,1,12)]; R.obj("rl",P_("rls",(.45,.46,.46),.35,.7))
def cyl(a,b,r0,r1,m,k=28):
    a,b=Vector(a),Vector(b); D=(b-a).to_track_quat('Z','X').to_matrix(); V=[p+D@Vector((r*math.cos(i*2*math.pi/k),r*math.sin(i*2*math.pi/k),0)) for p,r in((a,r0),(b,r1)) for i in range(k)]; return mesh_obj("cy",V,[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[tuple(range(k,2*k)),tuple(reversed(range(k)))],m)
def torii(x,y,z,H=5.6,W=4.5):
    g=granite(); [cyl((x+s*W/2*1.06,y,z-.3),(x+s*W/2*.95,y,z+H-.55),.29,.25,g) for s in(-1,1)]
    def beam(zc,h,d,L,sag):
        k=24; V=[];F=[]
        for i in range(k+1):
            u=2*i/k-1; c=x+u*L/2; zz=z+zc+sag*abs(u)**2.6
            for dy,dz in((-d/2,-h/2),(d/2,-h/2),(d/2,h/2),(-d/2,h/2)): V.append((c*(1)+(.03*u*(dz>0)),y+dy,zz+dz))
        for i in range(k): F+=[(4*i+a,4*i+4+a,4*i+4+(a+1)%4,4*i+(a+1)%4) for a in range(4)]
        mesh_obj("bm",V,F+[(3,2,1,0),(4*k,4*k+1,4*k+2,4*k+3)],g)
    beam(H-1.35,.36,.26,W*1.36,0); beam(H-.38,.34,.46,W*1.50,.22); beam(H-.10,.20,.60,W*1.58,.26); B=Boxes(); B.add((x,y-.02,z+H-.86),(.62,.20,.66)); B.obj("gk",P_("gkd",(.23,.225,.21),.85,noise=.2,scale=5))
def lantern(x,y,z=0.0):
    B=Boxes(); [B.add((x,y,z+c),s,taper=t) for c,s,t in((.15,(.95,.95,.3),.9),(.95,(.34,.34,1.3),.85),(1.68,(.72,.72,.18),1.0),(1.95,(.48,.48,.36),1.0),(2.26,(.98,.98,.26),.35),(2.46,(.20,.20,.22),.3))]; B.obj("sl",granite()); B=Boxes(); B.add((x,y,z+1.95),(.30,.50,.22)); B.obj("sg",E_("sgl",(1,.66,.32),5) if NIGHT else P_("sgd",(.05,.05,.05),.8))
def haiden():
    """拝殿：なめらかにそる屋根、しめ縄、白い幕。正面は南（-y）。"""
    w=old(); g=granite(); X0,Y0=0.0,13.0; B=Boxes(); B.add((X0,Y0+4,.45),(11.2,12.4,.9)); [B.add((X0,Y0-2.35-.36*(3-k),.9*(k+.5)/4/1-.9*(k+.5)/8),(5.4,.38,.9*(k+1)/4)) for k in range(4)]; B.obj("hb",g); HW=6.3; n=40
    def zc(u): return 4.55+3.75*(1-abs(u))**1.55+.62*abs(u)**5          # 屋根の線
    def roof(y0,y1,yr,hw,dz,sc=1.0):
        V=[];F=[];U=[]; us=np.linspace(-1,1,2*n+1); s=0; Lp=[0]
        for a,b in zip(us,us[1:]): s+=math.hypot((b-a)*hw,(zc(b)-zc(a))*sc); Lp.append(s)
        for th in(0,-.26):
            for u,l in zip(us,Lp): V+=[(X0+u*hw,y0+(.0 if th==0 else .10),zc(u)*sc+dz+th),(X0+u*hw,y1,zc(u)*sc+dz+th)]
        m=2*len(us)
        for i in range(len(us)-1): a=2*i; F.append((a,a+1,a+3,a+2)[::-1]); F.append((m+a,m+a+1,m+a+3,m+a+2)); F.append((a,a+2,m+a+2,m+a)); F.append((a+1,a+3,m+a+3,m+a+1)[::-1]); U+=[(0,Lp[i]),(y1-y0,Lp[i]),(y1-y0,Lp[i+1]),(0,Lp[i+1])][::-1]+[(0,0)]*12
        F.append((0,1,m+1,m)); F.append((m-2,m-1,2*m-1,2*m-2)); U+=[(0,0)]*8; mesh_obj("hr",V,F,bark_roof(),uv=U)
        W=Boxes()                                                  # 破風板（正面のふち）と、たる木
        for a,b in zip(us,us[1:]): rod(W,(X0+a*hw*.985,y0+.06,zc(a)*sc+dz-.40),(X0+b*hw*.985,y0+.06,zc(b)*sc+dz-.40),.12,.34)
        for y in np.arange(y0+.45,y1,.34):
            for a,b in zip(us[::4],us[4::4]): rod(W,(X0+a*hw*.97,y,zc(a)*sc+dz-.33),(X0+b*hw*.97,y,zc(b)*sc+dz-.33),.08,.10)
        W.obj("hf",w); R=Boxes(); R.add((X0,(y0+y1)/2,zc(0)*sc+dz+.16),(.55,y1-y0+.1,.46)); R.add((X0,(y0+y1)/2,zc(0)*sc+dz+.44),(.34,y1-y0+.25,.14)); R.add((X0,y0-.02,zc(0)*sc+dz+.30),(.72,.22,.95)); R.obj("hrg",P_("jrt",(.07,.075,.075),.5,.3))
    roof(Y0-4.1,Y0+8.4,0,HW,0); W=Boxes()
    for x in(-3.9,3.9): cyl((X0+x,Y0-2.0,.9),(X0+x,Y0-2.0,4.25),.19,.18,w)
    for x in(-3.9,-1.7,1.7,3.9): cyl((X0+x,Y0+.6,.9),(X0+x,Y0+.6,4.6),.17,.165,w)
    for y,z,h in((Y0-2.0,4.15,.42),(Y0-2.0,4.66,.24),(Y0+.6,4.15,.34)): W.add((X0,y,z),(9.2,.28,h))
    for s in(-1,1): [W.add((X0+s*3.9,Y0+2.2,z),(.24,9.0,.30)) for z in(4.15,4.75)]; W.add((X0+s*3.95,Y0+4.5,2.5),(.10,7.8,3.2)); [W.add((X0+s*4.02,y,2.5),(.10,.10,3.2)) for y in np.arange(Y0+.6,Y0+8.5,.5)]; rod(W,(X0+s*.3,Y0-2.1,5.95),(X0+s*2.6,Y0-2.1,4.75),.22,.26)
    W.add((X0,Y0-2.1,5.5),(.30,.22,1.9)); W.add((X0,Y0-4.02,7.50),(.85,.16,.95),taper=.4); [W.add((X0,Y0+.9,2.5),(.01,.01,.01))]; PT=Boxes(); PT.add((X0,Y0-1.8,5.5),(6.6,.08,1.3),taper=.42); PT.obj("pt",w)
    for a,b in((-3.75,-1.85),(1.85,3.75)):                       # 格子戸
        [W.add((X0+x,Y0+.6,2.55),(.045,.06,2.7)) for x in np.arange(a+.1,b,.15)]; [W.add((X0+(a+b)/2,Y0+.6,z),(b-a,.06,.045)) for z in np.arange(1.25,3.95,.15)]; W.add((X0+(a+b)/2,Y0+.6,1.05),(b-a,.1,.3))
    W.obj("hw",w); D=Boxes(); D.add((X0,Y0+5.5,2.5),(7.6,.1,3.2)); D.add((X0,Y0+4.5,.93),(7.8,7.8,.06)); D.add((X0,Y0+3.5,4.35),(7.8,7,.06)); D.obj("hd",P_("hdk",(.13,.085,.05),.6)); Q=Boxes(); [Q.add((X0+x,Y0+4.4,z),s) for x,z,s in((0,1.5,(3.2,.8,1.1)),(0,2.2,(1.2,.6,.5)),(-1.2,2.35,(.18,.18,.7)),(1.2,2.35,(.18,.18,.7)))]; Q.obj("hq",P_("gdq",(.55,.36,.12),.35,.7)); area((X0,Y0+3,4.1),(0,0,0),5,3,260 if NIGHT else 150,(1,.72,.42))
    # 幕（桜のしるし）
    C=Boxes(); cr=P_("mk",(.78,.74,.68),.8); V=[];F=[]
    for k in range(5): x=X0-1.36+.68*k; C.add((x,Y0+.42,3.55),(.64,.02,.78)); v,f=blossom(0,0,0,.20,math.pi/2,d=.01); b=len(V); V+=[(x+p[0],Y0+.405+p[2],3.55+p[1]) for p in v]; F+=[tuple(b+i for i in q) for q in f]
    C.obj("mk",cr); mesh_obj("mkb",V,F,P_("mkp",(.72,.06,.13),.7))
    # しめ縄・紙垂・わらのふさ
    xs=np.linspace(-3.6,3.6,90); z=lambda x:3.55+.34*(x/3.6)**2; st=P_("wara",(.55,.42,.20),.9,noise=.3,scale=14)
    for k in range(3): ph=k*2*math.pi/3; rr_=lambda x:.10*(1-.45*abs(x/3.6)); tube("sm",np.array([(X0+x,Y0-2.05+rr_(x)*math.sin(x*7+ph),z(x)+rr_(x)*math.cos(x*7+ph)) for x in xs]),.085,st,k=10)
    Sd=Boxes()
    for x in(-2.7,-.9,.9,2.7): [Sd.add((X0+x+.085*((q%2)*2-1)*(1),Y0-2.10-.012*q,z(x)-.26-.19*q),(.20,.012,.24),rot=Matrix.Rotation(.28*((q%2)*2-1),3,'Y')) for q in range(4)]
    Sd.obj("sd",P_("sdw",(.82,.82,.80),.8))
    for x in(-1.8,0,1.8):
        cyl((X0+x,Y0-2.05,z(x)-.05),(X0+x,Y0-2.05,z(x)-.24),.05,.07,st,12); [rod_s(X0+x+.09*math.cos(a)*q,Y0-2.05+.09*math.sin(a)*q,z(x)-.22,z(x)-.72,st) for a in np.linspace(0,6.28,10) for q in(.35,1)]
    G=Boxes(); G.add((X0,Y0-2.28,4.66),(.84,.12,1.16),rot=Matrix.Rotation(-.16,3,'X')); G.obj("hg",P_("gdq",(.55,.36,.12),.35,.7)); G=Boxes(); G.add((X0,Y0-2.36,4.66),(.56,.08,.88),rot=Matrix.Rotation(-.16,3,'X')); G.obj("hg2",P_("gk2",(.045,.10,.075),.5))
    for s in(-1,1):                                              # 白いちょうちん
        L=[(0,.15),(.06,.22),(.2,.28),(.45,.30),(.7,.28),(.84,.22),(.9,.15)]; V=[(X0+s*4.55+r_*math.cos(a),Y0-2.3+r_*math.sin(a),2.55+h) for h,r_ in L for a in np.linspace(0,2*math.pi,25)[:-1]]; mesh_obj("cho",V,[(24*i+j,24*i+(j+1)%24,24*i+24+(j+1)%24,24*i+24+j) for i in range(len(L)-1) for j in range(24)],E_("chl",(1,.80,.58),2.6) if NIGHT else P_("chw",(.82,.79,.74),.7),smooth=True); v,f=blossom(0,0,0,.17,math.pi/2,d=.01); mesh_obj("chb",[(X0+s*4.55+p[0],Y0-2.615+p[2],3.0+p[1]) for p in v],f,P_("mkp",(.72,.06,.13),.7)); rb=Boxes(); rb.add((X0+s*4.55,Y0-2.3,3.9),(.05,.05,.9)); rb.add((X0+s*4.55,Y0-2.3,3.5),(.3,.3,.08)); rb.add((X0+s*4.55,Y0-2.3,2.52),(.3,.3,.08)); rb.obj("chr",P_("blk",(.02,.02,.02),.5))
    # うしろの大きな屋根
    V=[];F=[];U=[]; k=16
    for i in range(k+1): t=i/k; yy,zz=Y0+5.5+6*t,4.4+5.6*t**1.5; yb=Y0+17.5-6*t; V+=[(X0-9.8,yy,zz),(X0+9.8,yy,zz),(X0-9.8,yb,zz),(X0+9.8,yb,zz)]
    for i in range(k): a=4*i; F+=[(a,a+1,a+5,a+4),(a+3,a+2,a+6,a+7)]; U+=[(0,i*.5),(19,i*.5),(19,i*.5+.5),(0,i*.5+.5)]*2
    mesh_obj("hr2",V,F,bark_roof(),uv=U); W=Boxes(); W.add((X0,Y0+11.5,2.4),(16,8.6,4.4)); [W.add((X0+x,Y0+7.1,2.4),(.22,.3,4.4)) for x in np.arange(-8,8.1,2)]; W.obj("hw2",w); R=Boxes(); R.add((X0,Y0+11.5,10.15),(20,.6,.5)); [R.add((X0+x,Y0+11.5,10.5),(.42,.9,.42)) for x in(-6,-3,0,3,6)]; R.obj("hr3",P_("jrt",(.07,.075,.075),.5,.3))
def rod_s(x,y,z0,z1,m):
    B=Boxes(); B.add((x,y,(z0+z1)/2),(.022,.022,z0-z1)); B.obj("fs",m)
def bigtree(x,y,h=17):
    """クスノキの大木。"""
    r=random.Random(4); bark=P_("kbk",(.30,.255,.20),.95,noise=.35,scale=5,bump=.6); tips=[]
    def limb(p,d,L,rad,lv):
        pts=[p]; dd=d
        for _ in range(4): dd=(dd+Vector((r.gauss(0,.10),r.gauss(0,.10),r.gauss(.03,.07)))).normalized(); pts.append(pts[-1]+dd*L/4)
        V=[]; k=14
        for i,q in enumerate(pts): R=(pts[min(i+1,4)]-pts[max(i-1,0)]).to_track_quat('Z','X').to_matrix(); rr_=rad*(1-.32*i/4)*(1.35 if lv==4 and i==0 else 1); V+=[q+R@Vector((rr_*math.cos(a)*(1+.10*math.sin(3*a)),rr_*math.sin(a),0)) for a in np.linspace(0,2*math.pi,k+1)[:-1]]
        mesh_obj("lb",V,[(k*i+j,k*i+(j+1)%k,k*i+k+(j+1)%k,k*i+k+j) for i in range(4) for j in range(k)],bark,smooth=True)
        if lv<=1: tips.append(pts[-1]); tips.append(pts[2])
        if lv==0: return
        for j in range(3): a=Vector((math.cos(j*2.1+r.random()),math.sin(j*2.1+r.random()),r.uniform(.25,.8))).normalized(); limb(pts[-1],(dd*.55+a*.8).normalized(),L*r.uniform(.66,.82),rad*.58,lv-1)
    limb(Vector((x,y,-.2)),Vector((.06,-.05,1)).normalized(),h*.30,.72,4); V=[];F=[];C=[]
    for _ in range(52000):
        c=r.choice(tips); p=c+Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,.7)))*1.15; u=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,.6))).normalized(); w=u.cross(Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1)))).normalized(); s=r.uniform(.09,.15); b=len(V); V+=[p-u*s*1.4,p+w*s*.7,p+u*s*1.4,p-w*s*.7]; F.append((b,b+1,b+2,b+3)); C.append((r.random(),r.random(),0,1))
    mesh_obj("kl",V,F,env.leaf_mat((.030,.070,.016),(.110,.180,.040)),col=C)
GREEN=((.035,.085,.016),(.140,.240,.045)); RED=((.42,.020,.008),(.78,.13,.015)); ORG=((.55,.10,.010),(.85,.34,.030)); PINK=((.74,.43,.47),(.90,.70,.72))
MAPLE=[(-9.5,7.5),(-14,2),(-15.5,11),(11.5,8.5),(15,13),(-8,-17),(-15,-12),(9.5,-19.5),(-19,-5),(29,9),(-5.8,-21.5),(6.3,-22.5),(-21,16)]
def green(near=True):
    col=dict(day=(GREEN,GREEN),haru=(PINK,PINK),aki=(RED,ORG),dusk=(RED,ORG))[SEASON]; r=random.Random(6); ML=MAPLE+([] if SEASON=='day' else [(-8.3,-8.6),(-7.4,-1.5),(2.9,-5.6),(10.9,-2.2),(16.3,-14.8)]); A,B=ML[::2],ML[1::2]
    def zz(L): return [(x,y,float(gz(x,y))-.1) for x,y in L]
    extra=[(s*(5.6+r.uniform(0,2.5)),y) for y in np.arange(-26,-52,-4.2) for s in(-1,1)]; n=15000
    sp.trees(zz(A+extra[::2]),31,(6.0,8.6),n,.42,col[0]); sp.trees(zz(B+extra[1::2]),32,(6.0,8.6),n,.42,col[1]); far=[]; con=[]; br=[]
    for _ in range(5200):
        x,y=r.uniform(-140,160),r.uniform(-95,190)
        if -26<x<39 and -27<y<27: continue
        if abs(x)<6.5 and y<0: continue
        if x>20 and y<14 and x-abs(y)*.4<110: 
            if r.random()<.72 or x<50: continue
        d=math.hypot(x,y)
        if r.random()>(1.0 if d<80 else .55): continue
        (con if r.random()<.42 and y>10 else br).append((x,y,float(gz(x,y))-.3))
    conifers([p for p in con],33,(13,21),4,5200,((.022,.048,.022),(.060,.100,.040))); sp.trees(br[::3],34,(8,13),3600,.95,((.022,.055,.014),(.080,.135,.032))); sp.trees(br[1::3],35,(8,13),3600,.95,((.040,.080,.016),(.135,.190,.045))); sp.trees(br[2::3],36,(6,10),3600,.85,col[0] if SEASON!="day" else ((.06,.10,.02),(.18,.22,.05))); sh=[]
    for _ in range(1500):
        x,y=r.uniform(-29,40),r.uniform(-48,30)
        if (-25<x<34.8 and -23.3<y<25) or abs(x)<4.9: continue
        sh.append((x,y,float(gz(x,y))-.1))
    sp.trees(sh[:620],37,(.7,1.7),480,2.4,((.030,.065,.016),(.120,.180,.040))); bigtree(9.6,3.6)
    if SEASON!="day" and near:                                 # 落ちた葉・花びら
        V=[];F=[];C=[]; q=np.random.default_rng(2); L=MAPLE+extra
        for _ in range(9000): a=L[q.integers(len(L))]; x,y=a[0]+q.normal()*3.2,a[1]+q.normal()*3.2; z=float(gz(x,y))+.012; an=q.random()*6.28; s=.05; u=(math.cos(an)*s,math.sin(an)*s); b=len(V); V+=[(x-u[0],y-u[1],z),(x+u[1]*.7,y-u[0]*.7,z+.01),(x+u[0],y+u[1],z),(x-u[1]*.7,y+u[0]*.7,z+.008)]; F.append((b,b+1,b+2,b+3)); C.append((q.random(),q.random(),0,1))
        mesh_obj("lv",V,F,env.leaf_mat(*col[0]),col=C)
def stoneblue(): 
    if "aji" in eb._M: return eb._M["aji"]
    n=NT("aji"); p=n.n("NewGeometry").outputs["Position"]; v=n.n("SeparateColor",{"Color":n.n("TexVoronoi",{"Vector":p,"Scale":170.0}).outputs["Color"]}).outputs[0]; t=n.n("TexNoise",{"Vector":p,"Scale":5.0,"Detail":5.0}).outputs[0]; n.bsdf(color=n.mix(1.0,n.ramp(v,[(0,(.10,.108,.118)),(.5,(.25,.26,.275)),(1,(.46,.47,.48))]),n.ramp(t,[(.35,(.86,.86,.86)),(.65,(1.08,1.08,1.08))]),"MULTIPLY"),rough=.42,spec=.5); eb._M["aji"]=n.m; return n.m
def lathe(nm,x,y,z,P,m,k=72): V=[(x+r*math.cos(a),y+r*math.sin(a),z+h) for r,h in P for a in np.linspace(0,2*math.pi,k+1)[:-1]]; return mesh_obj(nm,V,[(k*i+j,k*i+(j+1)%k,k*i+k+(j+1)%k,k*i+k+j) for i in range(len(P)-1) for j in range(k)],m,smooth=True)
STL=[(31.3,-15.2),(32.3,-13.3),(31.1,-10.9),(32.5,-9.0)]
def terrace():
    """街を見わたすテラスと、石のいす・ベンチ。"""
    env.poly("tr",[(29.0,-21.5),(35.2,-21.5),(35.2,8),(29.0,8)],.05,P_("trd",(.27,.255,.230),.75,noise=.12,scale=1.5),thick=.5); Q=Boxes(); [Q.add((x,-6.7,.052),(.014,29.4,.006)) for x in np.arange(29.9,35.2,.9)]; [Q.add((32.1,y,.052),(6.2,.014,.006)) for y in np.arange(-20.6,8,.9)]; Q.obj("trj",P_("trj",(.15,.14,.13),.9)); G=Boxes(); R=Boxes(); G.add((35.05,-6.75,.60),(.02,29.3,1.0)); R.add((35.05,-6.75,1.12),(.06,29.4,.05)); [R.add((35.05,y,.60),(.045,.05,1.08)) for y in np.arange(-21.4,8.1,1.63)]; G.obj("trg",glassm()); R.obj("trr",P_("rls",(.45,.46,.46),.35,.7)); m=stoneblue()
    for x,y in STL: lathe("stl",x,y,.05,[(0,0),(.205,0),(.215,.012),(.165,.20),(.160,.28),(.170,.33),(.172,.345),(.180,.352),(.275,.395),(.290,.412),(.288,.432),(.270,.447),(.15,.440),(0,.436)],m)
    for y0 in(-5.0,1.8):
        V=[];F=[]; L=2.5; n=40; pr=[(-.24,.0),(-.255,.02),(-.255,.095),(-.235,.115),(0,.105),(.235,.115),(.255,.095),(.255,.02),(.24,0)]; k=len(pr)
        for i in range(n+1): t=-1+2*i/n; q=(1-abs(t)**14)**.5; V+=[(32.2+a*(.55+.45*q),y0+t*L/2,.05+.33+b) for a,b in pr]
        F=[(k*i+j,k*i+(j+1)%k,k*i+k+(j+1)%k,k*i+k+j) for i in range(n) for j in range(k)]+[tuple(range(k)),tuple(range(k*n,k*n+k))[::-1]]; mesh_obj("bn",V,F,m); [lathe("bl",32.2,y0+s*.78,.05,[(0,0),(.20,0),(.205,.01),(.16,.16),(.17,.335)],m) for s in(-1,1)]
def town():
    """ふもとの街（架空）。高い所から見おろす。"""
    a=set(bpy.data.objects); env.town(seed=7,night=NIGHT,hole=(0,0,1,1)); env.poly("tg",[(-3000,-3000),(3000,-3000),(3000,3000),(-3000,3000)],0,P_("tgd",(.115,.12,.085),.95,noise=.3,scale=.03)); T=Matrix.Translation((620,-420,-47))
    for o in set(bpy.data.objects)-a: 
        if o.parent is None and not any(c.name.startswith(("for","tree")) for c in o.users_collection if c!=bpy.context.scene.collection): o.matrix_world=T@o.matrix_world
    sp.HILLS.clear(); b=set(bpy.data.objects); sp.hills(); 
    for o in set(bpy.data.objects)-b: o.location.z-=60; o.scale=(1,1,.75); o.rotation_euler[2]=-math.pi/2
def site(j=True):
    land(); steps(); torii(0,-48.3,float(gz(0,-48.3)),6.4,5.0); torii(0,-22.4,0,4.6,3.9); haiden(); [lantern(s*5.6,8.2) for s in(-1,1)]; [lantern(s*4.8,-16.5) for s in(-1,1)]
    if j: jroom(); jroof(); omamori()
    terrace(); green(); town(); F=Boxes()                               # 木のさく・うしろの建物（社務所）
    F.add((19,13,2.1),(13,7,4.2)); F.obj("sm",old()); V=[(11.5,8.4,4.0),(26.5,8.4,4.0),(26.5,17.6,4.0),(11.5,17.6,4.0),(13.5,13,6.9),(24.5,13,6.9)]; mesh_obj("smr",V,[(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4)],bark_roof()); G=Boxes(); [G.add((12.9+k*1.35,9.47,1.9),(1.15,.05,2.9)) for k in range(10)]; G.obj("smg",E_("smg",(1,.72,.42),1.6) if NIGHT else P_("smd",(.10,.095,.085),.15,spec=.8))
# ---- 山の全体
def mount():
    n,m=620,620; x=np.linspace(-1900,1900,n); y=np.linspace(-1100,3100,m); X,Y=np.meshgrid(x,y,indexing="ij"); g=np.random.default_rng(3); from scipy.ndimage import gaussian_filter as G
    def noise(s): q=G(g.standard_normal(X.shape),s,mode="wrap"); return q/q.std()
    d=np.hypot((X+0)*.92,(Y-1750)*.80); H=640*np.exp(-(d/760)**2)+330*np.exp(-d/900); R=noise(38)*.5+noise(18)*.3+noise(9)*.16; ridge=1-np.abs(np.clip(noise(21),-2,2))*.5; H=H*(1+.10*R)+230*(ridge-.6)*np.clip(H/330,0,1)+22*noise(7)*np.clip(H/250,0,1); H+=260*np.exp(-(((X-1500)/700)**2+((Y-2500)/700)**2))+230*np.exp(-(((X+1500)/600)**2+((Y-2600)/700)**2)); i0=int(np.argmin(abs(x))); j0=int(np.argmin(abs(y-1750))); pk=H[max(0,i0-25):i0+25,j0-25:j0+25].max(); H*=829/pk; f=np.clip((Y+500)/900,0,1); H=H*f*f*(3-2*f); cn=np.abs(noise(1.0))*3.2+noise(2.2)*1.5; fo=np.clip((H-8)/18,0,1)
    T=np.zeros(X.shape+(4,)); T[...,0]=fo; T[...,3]=1; k=NT("mtm"); p=k.n("NewGeometry").outputs["Position"]; a=k.n("TexNoise",{"Vector":p,"Scale":.010,"Detail":10.0,"Roughness":.75}).outputs[0]; v=k.n("TexVoronoi",{"Vector":p,"Scale":.13}); c=k.n("SeparateColor",{"Color":v.outputs["Color"]}).outputs[0]; tc=k.ramp(c,[(0,(.014,.030,.013)),(.5,(.028,.052,.019)),(.85,(.050,.075,.026)),(1,(.095,.085,.034))]); tc=k.mix(1.0,tc,k.ramp(a,[(.3,(.65,.68,.7)),(.7,(1.25,1.22,1.1))]),"MULTIPLY"); gr=k.ramp(a,[(.3,(.045,.070,.026)),(.7,(.10,.11,.055))]); k.bsdf(color=k.mix(k.n("SeparateColor",{"Color":k.n("Attribute",attribute_name="tint").outputs["Color"]}).outputs[0],gr,tc),rough=.95,normal=k.n("Bump",{"Height":v.outputs["Distance"],"Strength":1.0,"Distance":-7.0}).outputs[0]); grid("mt",np.stack([X,Y,H+cn*1.3*fo],-1),k.m,attr=T)
    from scipy.interpolate import RegularGridInterpolator as RI
    f=RI((x,y),H); a=set(bpy.data.objects); env.town(seed=7,hole=(0,0,1,1))
    for o in set(bpy.data.objects)-a:
        if o.parent is None: o.location.y-=560
        # 街のはしが画面に出ないよう、左右にも同じ街をならべる
        if o.parent is None and o.type=="MESH":
            for dx in(-1302,1302): q=o.copy(); q.location.x+=dx; bpy.context.scene.collection.objects.link(q)
    env.poly("tg",[(-9000,-9000),(9000,-9000),(9000,9000),(-9000,9000)],-3,P_("tgd",(.16,.16,.11),.95,noise=.3,scale=.01)); np.savez(os.path.join(_H,"mt.npz"),x=x,y=y,h=H.astype(np.float32)); return f
