"""10本目 京都・新風館：1926年のれんがの電話局（L字・3階）と、木組みのひさしが中庭をかこむ新しい棟。写真を見て似せた形で、図面どおりではない。
座標：東が +x、北が +y。烏丸通は x<-3、姉小路通は y>43、東洞院通は x>81。単位 m。"""
import math,random,os,sys
import numpy as np
from mathutils import geometry as G
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
eb=_load("ebetsu"); co=_load("cosmos"); P_,E_,area=eb.P_,eb.E_,eb.area
BL,BH=32.0,15.4            # 北がわの長さ、れんがの高さ
GX=21.0                    # アーチの入口
F1,FH=4.9,3.55             # 新しい棟の1階と上の階の高さ
CT=(16.0,60.0,4.0,26.0)    # 中庭
def begin(): eb.begin(); eb._S.clear(); co.begin()
NIGHT=False
# ---- 材質
def brick(flip=False):
    k="bkf" if flip else "bk"
    if k in eb._M: return eb._M[k]
    n=NT(k); uv=n.n("UVMap",uv_map="uv").outputs[0]
    if flip: uv=n.n("Mapping",{"Vector":uv,"Rotation":(0,0,math.pi/2)}).outputs[0]
    b=n.n("TexBrick",{"Vector":uv,"Color1":(.335,.200,.120,1),"Color2":(.205,.112,.066,1),"Mortar":(.20,.165,.13,1),"Scale":1.0,"Mortar Size":.006,"Mortar Smooth":.15,"Bias":-.05,"Brick Width":.235,"Row Height":.072}); t=n.n("TexNoise",{"Vector":uv,"Scale":.33,"Detail":8.0,"Roughness":.72}).outputs[0]; s=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":uv,"Scale":(1.6,.12,1)}).outputs[0],"Scale":1.3,"Detail":5.0}).outputs[0]; f=n.n("TexNoise",{"Vector":uv,"Scale":60.0,"Detail":3.0}).outputs[0]
    c=n.mix(1.0,b.outputs["Color"],n.ramp(t,[(.3,(.72,.72,.75)),(.7,(1.24,1.18,1.10))]),"MULTIPLY"); c=n.mix(1.0,c,n.ramp(s,[(.35,(.74,.73,.74)),(.6,(1.04,1.03,1.02))]),"MULTIPLY"); c=n.mix(1.0,c,n.ramp(f,[(.3,(.82,.82,.82)),(.7,(1.14,1.14,1.14))]),"MULTIPLY"); n.bsdf(color=c,rough=.86,spec=.25,normal=n.n("Bump",{"Height":n.math("ADD",n.math("MULTIPLY",b.outputs["Fac"],-1.0),n.math("MULTIPLY",f,.35)),"Strength":.7,"Distance":.008}).outputs[0]); eb._M[k]=n.m; return n.m
def copper():
    """硫化させた銅の板：こい茶色に、むらがある。"""
    if "cu" in eb._M: return eb._M["cu"]
    n=NT("cu"); p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":.9,"Detail":9.0,"Roughness":.75}).outputs[0]; n.bsdf(color=n.ramp(t,[(.3,(.105,.052,.032)),(.55,(.20,.098,.055)),(.75,(.31,.155,.085))]),rough=.42,metal=.55); eb._M["cu"]=n.m; return n.m
def wood(dark=1.0): return co.hinoki("hin" if dark==1 else f"hin{dark}",.80*dark,.92)
def steel(): return P_("stb",(.075,.052,.042),.45,.45)
def stone(): return P_("gran",(.34,.32,.29),.8,noise=.22,scale=3,bump=.2)
def dark(): return P_("fr",(.018,.026,.026),.45,.2)
def glass(): return E_("gwn",(1,.70,.38),1.5) if NIGHT else P_("gwd",(.030,.040,.046),.05,spec=1.0)
class WB(Boxes):
    """木目が長さの向きにそろう箱。"""
    def add(s,c,size,rot=None,col=None,taper=1.0):
        r=random.random(); super().add(c,size,rot,(r,r,r,1),taper); L=max(range(3),key=lambda i:size[i]); D=[(0,1),(0,1),(0,2),(1,2),(0,2),(1,2)]; u=s.UV[-24:]; o=random.random()*9
        for q,(a,b) in enumerate(D):
            for k in range(4): i=q*4+k; x,y=u[i]; u[i]=(y+o,x+o*.3) if b==L else (x+o,y+o*.3)
        s.UV[-24:]=u
    def obj(s,name,mat,coll=None):
        o=mesh_obj(name,s.V,s.F,mat,coll,uv=s.UV); a=o.data.attributes.new("tint","FLOAT_COLOR","FACE"); a.data.foreach_set("color",np.asarray(s.C,np.float32).ravel()); return o
# ---- れんがの壁と窓
def facade(name,p0,p1,H,ops,z0=0.0,d=.34,base=True,top=True):
    """外は p0→p1 の右。ops=(中心,下,幅,まっすぐな高さ,アーチか,窓の桟の数(横,縦)／None は入口)"""
    p0,p1=np.array(p0,float),np.array(p1,float); L=np.linalg.norm(p1-p0); u=(p1-p0)/L; inn=np.array([-u[1],u[0]]); a=math.atan2(u[1],u[0]); W=lambda s,z,k=0.0: (*(p0+u*s+inn*k),z)
    loops=[[(0,z0),(L,z0),(L,H),(0,H)]]; Fr=Boxes(); St=Boxes(); gV=[];gF=[]; V=[];F=[];UV=[]; rV=[];rF=[];rU=[]; lV=[];lF=[];lU=[]
    for s,b,w,h,ar,bars in ops:
        r=w/2; lp=[(s-r,b),(s+r,b),(s+r,b+h)]+([(s+r*math.cos(q),b+h+r*math.sin(q)) for q in np.linspace(0,math.pi,17)[1:-1]] if ar else [])+[(s-r,b+h)]; loops.append(lp); m=len(lp); k0=len(V); acc=0
        for i in range(m):   # 窓の厚み
            A,B=lp[i],lp[(i+1)%m]; l=math.dist(A,B); q=len(V); V+=[W(*A),W(*B),W(*B,d),W(*A,d)]; UV+=[(acc,0),(acc+l,0),(acc+l,d),(acc,d)]; F.append((q+3,q+2,q+1,q)); acc+=l
        if ar:   # アーチのふち
            R=r+(.62 if bars is None else .30); pr=.05; Q=np.linspace(0,math.pi,25)
            for q0,q1 in zip(Q,Q[1:]):
                for (ra,ka),(rb,kb) in(((r,-pr),(R,-pr)),((R,-pr),(R,0)),((r,0),(r,-pr))): q=len(lV); c=lambda q_,r_,k_: W(s+r_*math.cos(q_),b+h+r_*math.sin(q_),k_); lV+=[c(q0,ra,ka),c(q0,rb,kb),c(q1,rb,kb),c(q1,ra,ka)]; lU+=[(q0*R,ra),(q0*R,rb+.01),(q1*R,rb+.01),(q1*R,ra)]; lF.append((q,q+1,q+2,q+3))
        else: q=len(lV); [lV.append(W(x,z,-.02)) for x,z in((s-r-.14,b+h),(s+r+.14,b+h),(s+r+.14,b+h+.26),(s-r-.14,b+h+.26))]; lU+=[(0,0),(w+.28,0),(w+.28,.26),(0,.26)]; lF.append((q,q+1,q+2,q+3))
        if bars is None: continue
        St.add(W(s,b-.07,-.02),(w+.30,.30,.14),rot=a); q=len(gV); gV+=[W(x,z,d-.06) for x,z in lp]; gF.append(tuple(range(q,q+m))); nx,nz=bars; topz=lambda x: b+h+(math.sqrt(max(r*r-(x-s)**2,0)) if ar else 0)
        for i in range(m): A,B=lp[i],lp[(i+1)%m]; rod(Fr,W(*A,d-.10),W(*B,d-.10),.11,.10)
        for i in range(1,nx): x=s-r+w*i/nx; rod(Fr,W(x,b,d-.10),W(x,topz(x),d-.10),.075 if i*2==nx else .038,.07)
        for i in range(1,nz+(2 if ar else 0)): z=b+h*i/nz; e=math.sqrt(max(r*r-max(z-b-h,0)**2,0)) if ar else r; rod(Fr,W(s-e,z,d-.10),W(s+e,z,d-.10),.085 if i==nz//2 or (ar and i==nz) else .038,.07)
    T=G.tessellate_polygon([[Vector((x,z,0)) for x,z in lp] for lp in loops]); fl=[p for lp in loops for p in lp]; q=len(V); V+=[W(*p) for p in fl]; UV+=[p for p in fl]; 
    for t in T: A,B,C=[fl[i] for i in t]; F.append(tuple(q+i for i in(t if (B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>0 else t[::-1])))
    uv=[UV[i] for f in F for i in f]; mesh_obj(name,V,F,brick(),uv=uv)
    if lV: mesh_obj(name+"A",lV,lF,brick(True) if 0 else brick(),uv=[(v,u_) for f in lF for u_,v in [lU[i] for i in f]])
    if gV: mesh_obj(name+"G",gV,gF,glass())
    if top: [St.add(W(L/2,z,-k/2+.1),(L+2*k,k+.2,hh),rot=a) for z,k,hh in((H+.08,.20,.22),(H-.34,.09,.14))]
    if base:
        c=sorted([(s-w/2,s+w/2) for s,b,w,h,ar,bars in ops if bars is None]); x=0
        for e0,e1 in c+[(L,L)]: e0>x and St.add(W((x+e0)/2,.36,-.02),(e0-x,.20,.72),rot=a); x=e1
    Fr.obj(name+"F",dark()); St.obj(name+"S",stone())
def bays(L,n,x0=0,skip=()):
    o=[]
    for i in range(n):
        s=x0+L*(i+.5)/n
        if i in skip: continue
        o+=[(s,1.25,1.75,2.45,False,(4,4)),(s,5.95,1.75,2.55,False,(4,4)),(s,10.45,2.15,1.55,True,(4,3))]
    return o
def old(court=True):
    facade("wst",(0,40),(0,0),BH,bays(40,8)); facade("sth",(0,0),(16,0),BH,bays(16,3))
    no=[(c,*q[1:]) for c in(2.3,5.9,16.2,20.7,25.2,29.7) for q in bays(2,1)]+[(BL-GX,0.0,4.4,2.55,True,None)]; no+=[(BL-GX+k*2.82,z,.70,2.0,False,(2,4)) for k in(-1,1) for z in(6.2,10.5)]; facade("nth",(BL,40),(0,40),BH,no)
    if court: facade("est",(16,0),(16,26),BH,bays(26,5)); facade("sin",(16,26),(BL,26),BH,[q for q in bays(16,4) if abs(q[0]-(GX-16))>2.3 or q[1]>5]+[(GX-16,0.0,4.4,2.55,True,None)]); facade("end",(BL,26),(BL,40),BH,[])
    B=Boxes(); B.add((8,20,BH-.25),(15.4,39.4,.3)); B.add((24,33,BH-.25),(15.4,13.4,.3)); B.add((9,14,BH+1.1),(5,7,2.4)); B.add((11,34,BH+.9),(4,4,2.0)); B.obj("rf",P_("rfg",(.13,.125,.12),.85,noise=.15,scale=.6))
    # 入口の上の出窓
    V=[];F=[];U=[]; X=[(-2.1,0),(-1.25,1.05),(1.25,1.05),(2.1,0)]; bw=Boxes(); S=Boxes(); g=Boxes()
    for (a,b),(c,e) in zip(X,X[1:]):
        facade("bw%d"%round(a*9),(GX+c,40+e),(GX+a,40+b),13.3,[(math.hypot(c-a,e-b)/2,z,1.55 if abs(c-a)>2 else .78,2.1,False,(4 if abs(c-a)>2 else 2,4)) for z in(6.5,10.2)],z0=5.75,d=.16,base=False,top=False)
    for z,k,h in((5.66,.22,.26),(13.42,.22,.30),(5.44,.02,.24)): env.poly("bwc",[(GX+a*(1+k/3),40+b+(k if b else 0)) for a,b in X],z+h/2,stone(),thick=h)
    # アーチの通りぬけ：かまぼこ形の天井
    r=2.2; h=2.55; q=np.linspace(0,math.pi,25); pr=[(r,0)]+[(r*math.cos(a),h+r*math.sin(a)) for a in q]+[(-r,0)]; grid("vlt",np.array([[(GX+a,y,z) for a,z in pr] for y in np.linspace(39.7,26.3,30)]),P_("vlt",(.115,.115,.118),.7,noise=.08,scale=1.5),flip=False,smooth=False); R=Boxes()
    for y in(37.2,34.6,32.0,29.4):
        for i in range(24): a0,a1=q[i],q[i+1]; rod(R,(GX+(r-.10)*math.cos(a0),y,h+(r-.10)*math.sin(a0)),(GX+(r-.10)*math.cos(a1),y,h+(r-.10)*math.sin(a1)),.42,.24)
        [R.add((GX+s*(r-.10),y,h/2),(.24,.42,h)) for s in(-1,1)]
    R.obj("rib",P_("rib",(.20,.195,.19),.7)); L=Boxes()
    for y in(38.5,33.3,28.1): tube("ln",[(GX,y,3.05),(GX,y,3.28),(GX,y,3.5)],[.12,.19,.13],E_("lnt",(1,.62,.26),9),14); L.add((GX,y,4.1),(.03,.03,1.2)); L.add((GX,y,3.53),(.34,.34,.05)); L.add((GX,y,3.03),(.28,.28,.04)); area((GX,y,2.9),(0,0,0),.5,.5,110,(1,.70,.40))
    L.obj("lnb",dark())
# ---- 新しい棟
def slats(B,c,a,w,h,tilt,nrm,n=13):
    """銅色の格子 1枚。上のはしを軸に、外へかたむける。"""
    t=Vector((math.cos(a),math.sin(a),0)); o=Vector((nrm[0],nrm[1],0)); d=(Vector((0,0,-1))*math.cos(tilt)+o*math.sin(tilt)).normalized(); f=t.cross(d); R=Matrix((t,f,d)).transposed()
    for i in range(n): p=Vector(c)+t*(w*(i/(n-1)-.5))+d*(h/2); B.add(p,(.055,.045,h),rot=R)
    for k in(.03,.97): p=Vector(c)+d*(h*k)+f*.03; B.add(p,(w+.1,.04,.05),rot=R)
def wing(name,p0,p1,fl,seed,lo=1,gap=()):
    """外がわの1面。p0→p1 の右が外。"""
    r=random.Random(seed); p0,p1=np.array(p0,float),np.array(p1,float); L=np.linalg.norm(p1-p0); u=(p1-p0)/L; nr=np.array([u[1],-u[0]]); a=math.atan2(u[1],u[0]); n=max(1,round(L/2.4)); st=L/n; S=Boxes(); M=Boxes(); C=Boxes(); g=Boxes(); E=Boxes(); W=lambda s,k,z: (*(p0+u*s+nr*k),z)
    for f in range(lo,fl):
        z=F1+FH*(f-1); S.add(W(L/2,.10,z),(L+.2,.5,.46),rot=a); g.add(W(L/2,-.10,z+FH/2),(L,.05,FH-.4),rot=a); E.add(W(L/2,.62,z+FH-.50),(L+.6,1.15,.07),rot=a)
        for i in range(n+1): M.add(W(i*st,.06,z+FH/2),(.16 if i%2==0 else .07,.24,FH-.3),rot=a)
        for i in range(n):
            if r.random()<.20: continue
            slats(C,W((i+.5)*st,1.05,z+FH-.55),a,st*.86,r.choice((1.15,1.35,1.5)),r.choice((.10,.28,.5,.75)),nr)
    z=F1+FH*(fl-1); S.add(W(L/2,.35,z),(L+1.0,1.3,.5),rot=a); S.add(W(L/2,.02,z+.6),(L,.10,.9),rot=a)
    if lo==1:
        for i in range(n+1):
            if any(x0<i*st<x1 for x0,x1 in gap): continue
            M.add(W(i*st,-.3,F1/2),(.10,.16,F1),rot=a)
            if i<n and not any(x0<(i+.5)*st<x1 for x0,x1 in gap): g2=Boxes(); g2.add(W((i+.5)*st,-.42,F1/2),(st,.03,F1),rot=a); g2.obj("gs",shopglass())
        S.add(W(L/2,-.3,F1-.4),(L,.3,.5),rot=a)
    S.obj(name+"s",steel()); M.obj(name+"m",P_("mul",(.055,.045,.040),.45,.4)); C.obj(name+"c",copper()); E.obj(name+"e",copper()); g.obj(name+"g",roomglass())
def roomglass():
    if "rg" in eb._M: return eb._M["rg"]
    n=NT("rg"); sx=n.n("SeparateXYZ",{0:n.n("UVMap",uv_map="uv").outputs[0]}).outputs[0]; pz=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}).outputs; uv=n.n("CombineXYZ",{"X":n.math("ADD",sx,n.math("MULTIPLY",n.math("FLOOR",n.math("DIVIDE",pz[0],30.0)),7.2)),"Y":n.math("SUBTRACT",pz[2],F1)}).outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(0,0,0,1),"Scale":1.0,"Mortar Size":0.0,"Brick Width":2.4,"Row Height":FH},offset=0.0); e=n.math("GREATER_THAN",b.outputs["Color"],.48); n.bsdf(color=n.mix(e,(.035,.045,.052),(.20,.19,.17)),rough=.06,spec=1.0,emit=n.ramp(b.outputs["Color"],[(.48,(.60,.24,.07)),(.75,(1,.46,.15)),(1,(1,.60,.28))]),estr=n.math("MULTIPLY",e,.26 if NIGHT else .06)); n.m.cycles.emission_sampling="NONE"; eb._M["rg"]=n.m; return n.m
def shopglass():
    if "sg" not in eb._M: eb._M["sg"]=glass_mat("sg",(.80,.84,.82),.9,.05)
    return eb._M["sg"]
def inside(x0,x1,y0,y1,e=1.0):
    """1階の店の中：床・奥のかべ・棚・あかり。"""
    B=Boxes(); B.add(((x0+x1)/2,(y0+y1)/2,F1-.25),(x1-x0,y1-y0,.1)); B.obj("icl",P_("icl",(.42,.29,.17),.7)); B=Boxes(); B.add(((x0+x1)/2,(y0+y1)/2,F1/2),((x1-x0) if x1-x0>y1-y0 else .2,.2 if x1-x0>y1-y0 else (y1-y0),F1)); B.obj("iwl",P_("iwl",(.40,.33,.25),.8)); r=random.Random(int(x0*7+y0)); S=Boxes(); D=[Boxes() for _ in range(4)]
    for _ in range(int((x1-x0)*(y1-y0)/13)):
        x,y=r.uniform(x0+1.5,x1-1.5),r.uniform(y0+1.5,y1-1.5); w,d=r.choice(((1.8,.8),(.8,1.8),(1.2,1.2))); S.add((x,y,.42),(w,d,.84)); S.add((x,y+.0,1.5),(w*.96,.05,1.2)) if r.random()<.4 else None
        for _ in range(5): D[r.randrange(4)].add((x+r.uniform(-.35,.35)*w,y+r.uniform(-.35,.35)*d,.94),(r.uniform(.12,.3),r.uniform(.12,.3),.2))
    S.obj("isf",P_("isf",(.36,.24,.14),.55)); [b.obj("igd",P_(f"igd{i}",c,.7)) for i,(b,c) in enumerate(zip(D,((.60,.55,.46),(.10,.16,.18),(.38,.13,.07),(.62,.60,.55))))]; nx,ny=max(1,round((x1-x0)/8)),max(1,round((y1-y0)/8))
    for i in range(nx):
        for j in range(ny): area((x0+(x1-x0)*(i+.5)/nx,y0+(y1-y0)*(j+.5)/ny,F1-.35),(0,0,0),(x1-x0)/nx*.8,(y1-y0)/ny*.8,(150 if NIGHT else 190)*e,(1,.80,.56))
def canopy(name,p0,p1,dep,z=4.15,col=True,roof=True,ends=(0,0),bench=True,lit=True,out=1.0):
    """中庭をかこむ木組みのひさし。右が外（中庭がわ）。鉄の柱＋たて・よこに重ねた木の梁＋銅の屋根。"""
    random.seed(len(name)+int(p0[0]*3+p0[1])); p0,p1=np.array(p0,float),np.array(p1,float); L=np.linalg.norm(p1-p0); u=(p1-p0)/L; nr=np.array([u[1],-u[0]]); a=math.atan2(u[1],u[0]); W=lambda s,k,z_: (*(p0+u*s+nr*k),z_); B=WB(); S=Boxes(); R=Boxes(); E=Boxes(); n=max(2,round(L/1.8)); st=L/n; m=max(1,round(L/3.6))
    for i in range(n): B.add(W((i+.5)*st,(dep+out)/2-.1,z),(.27,dep+out+.3,.46),rot=a)                # 下の段：手前へ突き出す
    for k in np.arange(.5,dep+.01,1.15): B.add(W(L/2,k,z+.42),(L,.24,.38),rot=a)                          # 上の段：横にわたす
    for i in range(0,n,2): B.add(W((i+1)*st,(dep)/2+.3,z+.80),(.20,dep+1.6,.34),rot=a)
    if col:
        for i in range(m+1): S.add(W(min(max(L*i/m,.25),L-.25),dep-.55,(z+1)/2),(.36,.36,z+1),rot=a)
        S.add(W(L/2,dep-.55,z+.55),(L,.22,.34),rot=a)
    if roof:
        R.add(W(L/2,(dep+out)/2-.2,z+1.06),(L+.2,dep+out-.2,.10),rot=a)
        for s in np.arange(.06,L,.16): R.add(W(s,dep+out*.5+.55,z+1.02),(.05,1.5,.07),rot=a)
        R.add(W(L/2,dep+out+.35,z+1.00),(L,.05,.12),rot=a)
    if lit:
        for i in range(n-1): E.add(W((i+1)*st,dep*.45,z+.66),(st*.42,dep*.55,.03),rot=a)
        E.obj(name+"l",E_("cvl",(1,.62,.30),2.6 if NIGHT else 1.5)); k=max(1,round(L/6)); [area(W(L*(i+.5)/k,dep*.5,z-.35),(0,0,a),L/k*.8,dep*.7,(30 if NIGHT else 20)*L/k,(1,.70,.42)) for i in range(k)]; [area(W(L*(i+.5)/k,dep*.5,.5),(math.pi,0,a),L/k*.8,dep*.6,(13 if NIGHT else 9)*L/k,(1,.70,.42)) for i in range(k)]
    if bench: B.add(W(L/2,dep-.15,.44),(L*.94,.52,.09),rot=a); [S.add(W(L*(i+.5)/(2*m),dep-.15,.2),(.10,.40,.40),rot=a) for i in range(2*m)]
    B.obj(name+"b",wood()); S.obj(name+"s",steel()); R.obj(name+"r",copper())
def newb():
    x0,x1,y0,y1=CT; N=7
    wing("nc",(BL,26),(60,26),3,1); wing("no",(60,40),(BL,40),3,2)                         # 北の低い棟（中庭がわ・通りがわ）
    wing("sc",(60,4),(16,4),N,3,gap=((40,44),)); wing("so",(8,-14),(78,-14),N,4); wing("sw",(8,4),(8,-14),N,5,gap=((4,9),)); wing("s2",(16,4),(8,4),N,12,lo=2)
    wing("ec",(60,26),(60,4),N,6,gap=((8,14),)); wing("eo",(78,-14),(78,40),N,7,gap=((24,30),)); wing("en",(78,40),(60,40),N,8); wing("ew",(60,40),(60,26),N,9,lo=3)
    R=Boxes(); z=F1+FH*6+.28; R.add((43,-5,z),(69.6,17.6,.2)); R.add((69,13,z+.04),(17.6,53.6,.2)); R.add((46,33,F1+FH*2+.28),(27.6,13.6,.2)); r=random.Random(4)
    for _ in range(16): x,y=r.uniform(14,72),r.uniform(-11,1); h=r.uniform(1.2,2.2); R.add((x,y,z+.05+h/2),(r.uniform(1.5,4),r.uniform(1.5,3),h))
    R.add((69,20,z+1.6),(9,14,3.2)); R.obj("nrf",P_("rfd",(.115,.11,.105),.85,noise=.12,scale=.5)); T=[(r.uniform(34,58),r.uniform(28,38),F1+FH*2+.3) for _ in range(46)]; trees(T,31,(1.2,2.6),900,2.0); S=Boxes()
    S.obj("x",steel()) if S.V else None
    for q in((17,59,-13.2,-5.6),(17,59,-4.6,3.3),(33,59,27,39),(61.2,77,-13,8.5),(61.2,77,17,39)): inside(*q)
    fl=Boxes(); [fl.add(((a+b)/2,(c+d)/2,F1+.02),(b-a,d-c,.3)) for a,b,c,d in((8.2,77.8,-13.8,3.8),(60.2,77.8,4,39.8),(BL,60,26.2,39.8))]; fl.obj("sl2",P_("sl2",(.12,.10,.085),.8))
    canopy("cn",(33,26),(56.4,26),3.4); canopy("ce",(60,26),(60,4),3.4); canopy("cs",(56.4,4),(19.6,4),3.4); canopy("cw",(16,4),(16,22.4),3.4)
    canopy("ent",(8,1.5),(8,-14),8.5,z=4.3,bench=False,out=1.6); [canopy("ex%d"%y,(78,y-2.4),(78,y+2.4),2.2,bench=False,col=False) for y in(12.6,)]
# ---- 庭
def _spl(P,n=160):
    from scipy.interpolate import splprep,splev
    t,_=splprep(np.array(P,float).T,s=0,k=3); return np.stack(splev(np.linspace(0,1,n),t),-1)
PATH=_spl([(21,27),(21.2,22.6),(24.6,18.8),(30.5,17.2),(36.5,13.6),(43,10.6),(49,11.8),(54.5,12.5),(58.5,12.7)])
POND=(40.5,17.6,4.6,2.1)
def gz(x,y):
    """庭の高さ。道は平ら、植えこみは小さな山。"""
    x,y=np.asarray(x,float),np.asarray(y,float); d=np.min(np.hypot(x[...,None]-PATH[:,0],y[...,None]-PATH[:,1]),-1); e=np.minimum.reduce([x-19.9,56.1-x,y-7.9,22.1-y]); k=np.clip((d-1.35)/2.2,0,1)*np.clip(e/1.6,0,1); k=k*k*(3-2*k)
    h=.35+.75*np.exp(-(((x-30)/4.2)**2+((y-11)/2.6)**2))+.95*np.exp(-(((x-49)/4.5)**2+((y-18.5)/2.8)**2))+.55*np.exp(-(((x-30)/3)**2+((y-21)/1.6)**2))+.08*np.sin(x*1.9)*np.cos(y*2.3); q=np.hypot((x-POND[0])/POND[2],(y-POND[1])/POND[3]); return h*k*np.clip((q-.72)/.6,0,1)-.30*np.clip(1-q,0,1)
def moss():
    if "ms" in eb._M: return eb._M["ms"]
    n=NT("ms"); p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":.8,"Detail":9.0,"Roughness":.75}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":24.0,"Detail":5.0,"Roughness":.8}).outputs[0]; n.bsdf(color=n.mix(1.0,n.ramp(t,[(.32,(.028,.045,.013)),(.55,(.062,.090,.024)),(.72,(.115,.130,.042))]),n.ramp(f,[(.3,(.6,.6,.6)),(.7,(1.3,1.3,1.3))]),"MULTIPLY"),rough=.95,normal=n.n("Bump",{"Height":f,"Strength":.9,"Distance":.05}).outputs[0]); eb._M["ms"]=n.m; return n.m
def rockmat():
    if "rk" in eb._M: return eb._M["rk"]
    n=NT("rk"); g=n.n("NewGeometry"); p=g.outputs["Position"]; nz=n.n("SeparateXYZ",{0:g.outputs["Normal"]}).outputs[2]; t=n.n("TexNoise",{"Vector":p,"Scale":2.2,"Detail":9.0,"Roughness":.75}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":14.0,"Detail":6.0,"Roughness":.75}).outputs[0]; c=n.ramp(t,[(.3,(.050,.048,.044)),(.55,(.115,.108,.096)),(.72,(.185,.172,.150))]); k=n.n("MapRange",{0:n.math("ADD",n.math("MULTIPLY",nz,.55),n.math("MULTIPLY",t,.9)),1:.86,2:1.0}).outputs[0]; n.bsdf(color=n.mix(k,c,(.060,.088,.024)),rough=.93,normal=n.n("Bump",{"Height":n.math("ADD",f,t),"Strength":.8,"Distance":.05}).outputs[0]); eb._M["rk"]=n.m; return n.m
def rock(x,y,s,seed,z=None,m=None,flat=.62,sx=1.0):
    r=random.Random(seed); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=1); o=bpy.context.object; me=o.data; V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get("co",V); V=V.reshape(-1,3); g=np.random.default_rng(seed)
    for _ in range(11): d=g.normal(size=3); d/=np.linalg.norm(d); c=g.uniform(.52,.88); k=V@d; V=V-np.maximum(k-c,0)[:,None]*d*.92        # 平らに割れた面
    V+=.018*np.sin(V[:,[1,2,0]]*9+seed)+.010*np.sin(V[:,[2,0,1]]*23+seed); V*=np.array([s*sx,s*r.uniform(.6,.85),s*flat]); me.vertices.foreach_set("co",V.astype(np.float32).ravel()); me.update(); me.materials.append(m or rockmat()); o.location=(x,y,(float(gz(x,y)) if z is None else z)+s*flat*.30); o.rotation_euler=(r.uniform(-.15,.15),r.uniform(-.15,.15),r.random()*6.28); return o
ROCKS=[(44.6,18.6,1.15),(36.3,19.0,1.0),(43.4,15.9,.85),(38.2,15.6,.7),(45.4,16.9,.55),(35.6,17.2,.55),(41.0,20.2,.95),(28.4,14.6,1.0),(33.4,10.4,.9),(31.2,13.6,.55),(50.2,15.1,.9),(52.4,18.6,.75),(26.2,10.4,.8),(40.0,15.2,.5),(42.1,14.9,.42),(39.0,19.9,.85),(29.0,20.4,.75),(46.8,8.4,.7),(52.8,9.2,.6),(22.8,12.8,.8),(39.4,9.4,.6)]
def trees(P,seed,h,n,ls,col=((.040,.088,.018),(.150,.235,.045)),kinds=3):
    r=random.Random(seed); bark=plain("bark",(.13,.105,.080),.9,noise=.3,scale=6); lf=env.leaf_mat(*col); pr=[]
    for k in range(kinds): c=bpy.data.collections.new(f"tr{seed}{k}"); env.tree_mesh(r,lf,bark,8.0,c,n,ls=ls); pr.append(c)
    for p in P: e=bpy.data.objects.new("t",None); e.instance_type="COLLECTION"; e.instance_collection=r.choice(pr); s=r.uniform(*h)/8; e.location=(p[0],p[1],p[2] if len(p)>2 else 0); e.rotation_euler[2]=r.random()*6.28; e.scale=(s,s,s); link(e)
TREES=[(28.6,10.4),(33.0,21.2),(48.0,19.6),(52.6,16.4),(46.2,15.4),(36.0,9.0),(51.0,8.8),(38.4,20.9),(28.0,21.6),(31.0,11.6),(54.2,20.2),(22.6,11.4)]
def garden(tr=True):
    r=random.Random(8); xs,ys=np.linspace(19.0,57.0,381),np.linspace(7.0,23.0,161); X,Y=np.meshgrid(xs,ys,indexing="ij"); Zg=gz(X,Y); Zg=Zg-.028; grid("gd",np.stack([X,Y,Zg],-1),moss()); env.poly("pond",[(POND[0]+4.3*math.cos(a),POND[1]+1.95*math.sin(a)) for a in np.linspace(0,2*math.pi,40)[:-1]],-.07,env.water_mat(.5)); [rock(x,y,s,i+3) for i,(x,y,s) in enumerate(ROCKS)]
    if not tr: return
    trees([(x,y,float(gz(x,y))-.1) for x,y in TREES],5,(6.0,9.2),9000,.44); sh=[]
    for _ in range(2600):
        x,y=r.uniform(20.2,55.8),r.uniform(8.2,21.8)
        if float(gz(x,y))>.16 and not(37<x<46.5 and 12.2<y<19.6 and r.random()<.9) and all((x-a)**2+(y-b)**2>s*s*.9 for a,b,s in ROCKS) and all((x-a)**2+(y-b)**2>.38 for a,b,*_ in sh): sh.append((x,y,float(gz(x,y))-.05))
        if len(sh)>=300: break
    trees(sh[:190],6,(.55,1.15),520,2.6,((.030,.070,.016),(.115,.185,.040))); trees(sh[190:],7,(.5,.9),420,2.4,((.060,.100,.020),(.230,.260,.070)))
# ---- まわりの街
def ground():
    env.poly("gnd",[(-3000,-3000),(3000,-3000),(3000,5000),(-3000,5000)],-.16,P_("gnd",(.10,.098,.092),.9,noise=.3,scale=.02)); rd=eb.M("asphalt"); pv=P_("pvk",(.165,.160,.152),.75,noise=.14,scale=2.0)
    for a,b,c,d in((-30,-7,-900,900),(83,90,-900,900)): env.poly("rd",[(a,c),(b,c),(b,d),(a,d)],-.10,rd)
    env.poly("rd",[(-900,44),(900,44),(900,50.5),(-900,50.5)],-.09,rd); env.poly("pv",[(-7,-60),(83,-60),(83,44),(-7,44)],-.03,pv); env.poly("fl",[(8,-14),(78,-14),(78,26),(8,26)],-.005,P_("flk",(.075,.073,.072),.32,noise=.15,scale=1.5)); env.poly("fl2",[(18.6,25),(23.4,25),(23.4,43),(18.6,43)],-.004,P_("flk",(.075,.073,.072),.32)); Q=Boxes()
    for x in(-18.5,-24.3,-12.7): [Q.add((x,y,-.094),(.15,4.5,.01)) for y in range(-200,240,10)]
    for y0 in(40.2,51.6): [Q.add((x,y0+1.5,-.085),(.45,3.0,.01)) for x in np.arange(-29.4,-7.4,.95)]
    [Q.add((-8.2+.9*0,y,-.085),(3.0,.45,.01)) for y in()]; Q.obj("ln",P_("lnw",(.60,.60,.58),.7))
HILLS=[]
def hills():
    """京都をかこむ山。"""
    n=NT("hl"); p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":.012,"Detail":10.0,"Roughness":.7}).outputs[0]; n.bsdf(color=n.ramp(t,[(.35,(.030,.052,.026)),(.65,(.070,.100,.045))]),rough=.95); a=np.linspace(-.25*math.pi,1.25*math.pi,420); rng=np.random.default_rng(3); ph=rng.random(9)*6.28; A=a[:,None]
    for R,Hh,w in((2500,250,900),(3400,430,1100)):
        d=np.linspace(0,1,26)[None]; h=Hh*(.55+.30*np.sin(A*5+ph[0]+R)+.18*np.sin(A*11+ph[1])+.10*np.sin(A*23+ph[2]+d*3)+.05*np.sin(A*51+ph[3]+d*9)); z=np.maximum(h,Hh*.2)*np.sin(np.clip(d*1.25,0,1)*math.pi/2)**1.4*(1+.10*np.sin(A*70+d*12)); r=R+w*d; grid("hl",np.stack([r*np.cos(A),r*np.sin(A),z-3],-1),n.m)
def city(seed=9,far=True):
    """まわりのビルと町屋（架空）。"""
    r=random.Random(seed); B=[Boxes() for _ in range(3)]; T=Boxes(); V=[];F=[]; 
    def house(x,y,w,d,h): b=len(V); V.extend([(x-w/2-.4,y-d/2-.5,h),(x+w/2+.4,y-d/2-.5,h),(x+w/2+.4,y+d/2+.5,h),(x-w/2-.4,y+d/2+.5,h),(x-w/2-.4,y,h+d*.24),(x+w/2+.4,y,h+d*.24)]); F.extend([(b,b+1,b+5,b+4),(b+2,b+3,b+4,b+5),(b+1,b+2,b+5),(b+3,b,b+4)]); B[2].add((x,y,h/2-.1),(w,d,h),col=(r.random(),r.random(),0,1))
    def bld(x,y,w,d,h): B[r.randrange(2)].add((x,y,h/2-.1),(w,d,h),col=(r.random(),r.random(),0,1)); T.add((x,y,h+.2),(w*1.005,d*1.005,.5)); T.add((x+w*.1,y,h+1.5),(w*.3,d*.35,2.6))
    for y in list(np.arange(-420,-24,19.0))+list(np.arange(62,620,19.0)):   # 大通りぞい
        bld(-3+8,y,15,17.5,r.choice((22,25,28,31))); bld(-39,y,15,17.5,r.choice((22,26,29,31)))
    for y in np.arange(-14,56,19.0): bld(-39,y,15,17.5,r.choice((24,28,31)))
    for x in np.arange(-700,760,13.0):
        for y in np.arange(-620,1050,15.0):
            q,w=x+r.uniform(-1,1),y+r.uniform(-1,1)
            if -50<q<16 or (-52<q<100 and -24<w<60): continue
            if not far and math.hypot(q-20,w)>260: continue
            k=math.hypot(q-30,w-10)
            if abs(q-86.5)<11 or abs(w-47)<11: continue
            if r.random()<.10: continue
            if r.random()<.15: bld(q,w,12,13,r.choice((10,13,16,20)))
            else: house(q,w,r.uniform(8,11.5),r.uniform(9,13),r.uniform(5.2,7.2))
    for y in(3,22,38): house(99,y,9,13,6.4)
    for i,(c,bw,rh) in enumerate((((.25,.225,.20),2.4,3.1),((.33,.32,.30),3.2,3.2),((.20,.15,.11),2.6,2.9))):
        n=NT(f"bl{i}"); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(.5,.5,.5,1),"Scale":1.0,"Mortar Size":.62,"Mortar Smooth":0.0,"Brick Width":bw,"Row Height":rh,"Bias":0.0},offset=0.0); gl=n.math("LESS_THAN",b.outputs["Fac"],.5); lit=n.math("MULTIPLY",gl,n.math("GREATER_THAN",b.outputs["Color"],.58)); v=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; c=n.mix(1.0,c,n.ramp(v,[(0,(.55,.52,.50)),(.5,(1,.97,.92)),(1,(1.35,1.3,1.25))]),"MULTIPLY"); n.bsdf(color=n.mix(gl,c,(.05,.07,.085)),rough=.55,emit=(1,.72,.42),estr=n.math("MULTIPLY",lit,1.3 if NIGHT else 0.0)); n.m.cycles.emission_sampling="NONE"; B[i].obj("bl",n.m)
    T.obj("blt",P_("blt",(.125,.125,.12),.85,noise=.25,scale=.15)); n=NT("kw"); p=n.n("NewGeometry").outputs["Position"]; n.bsdf(color=n.ramp(n.n("TexNoise",{"Vector":p,"Scale":.08,"Detail":4.0}).outputs[0],[(.35,(.032,.034,.038)),(.65,(.075,.075,.078))]),rough=.55); mesh_obj("kw",V,F,n.m)
def street(nightcars=False):
    trees([(-5.4,y) for y in(35.5,11.5,-21,-30,-41,60,71,82)]+[(-32,y) for y in range(-60,110,11)],14,(6.2,8.4),3600,.8); trees([(x,41.1+.3*math.sin(x)) for x in np.r_[1:18:1.0,24.5:32:1.0]],15,(.7,1.3),560,2.3); trees([(x,41.2) for x in(4.5,12.5,29.0)],16,(4.0,5.4),2600,.8); trees([(-1.5+.4*math.sin(y),y) for y in np.arange(1.5,39,1.2)],17,(.5,.9),480,2.3); trees([(x,y) for x in(-2.6,-1.4) for y in(-13,-11,-9.6)],18,(1.0,1.8),700,2.0)
    eb.cars([(-10.6,-28,math.pi),(-16,2,math.pi),(-15.6,62,math.pi),(-21.5,26,0),(-27,-16,0),(-21.4,70,0)]); S=Boxes()
    for y in(-34,0.8,52,84): S.add((-6.6,y,3.6),(.14,.14,7.2)); S.add((-8.2,y,7.1),(3.2,.10,.10)); S.add((-9.6,y,7.03),(.7,.26,.10))
    S.obj("lp",P_("lpg",(.11,.10,.09),.5,.4))
def olden():
    """100年前の通り：電信柱と、たくさんの電線。"""
    env.poly("gnd",[(-900,-900),(900,-900),(900,900),(-900,900)],-.05,P_("dirt",(.30,.265,.215),.95,noise=.25,scale=.6,bump=.4)); r=random.Random(2); V=[];F=[]; B=Boxes(); W=Boxes()
    for x0,y0,nx,ny in((16,-70,9,5),(-60,-70,3,14),(4,52,10,4),(40,0,6,4)):
        for i in range(nx):
            for j in range(ny):
                x,y=x0+i*9.4,y0+j*13.5
                if -30<x<8 or (x<36 and -4<y<46): continue
                h=r.uniform(4.6,6.0); b=len(V); w,d=8.6,11.5; V+=[(x-w/2-.4,y-d/2-.5,h),(x+w/2+.4,y-d/2-.5,h),(x+w/2+.4,y+d/2+.5,h),(x-w/2-.4,y+d/2+.5,h),(x-w/2-.4,y,h+2.5),(x+w/2+.4,y,h+2.5)]; F+=[(b,b+1,b+5,b+4),(b+2,b+3,b+4,b+5),(b+1,b+2,b+5),(b+3,b,b+4)]; B.add((x,y,h/2),(w,d,h))
    mesh_obj("kw",V,F,P_("kw0",(.10,.10,.105),.6)); B.obj("hs",P_("hs0",(.24,.185,.13),.85,noise=.2,scale=.8)); wd=P_("pole",(.13,.095,.065),.85,noise=.2,scale=5); P=Boxes(); ys=list(range(-64,70,16)); I=Boxes()
    for y in ys:
        P.add((-4.6,y,5.2),(.30,.30,10.8),taper=.75)
        for k in range(6): P.add((-4.6,y,7.4+k*.55),(2.3,.10,.12)); [I.add((-4.6+q,y,7.53+k*.55),(.07,.07,.14)) for q in(-1.05,-.75,-.45,.45,.75,1.05)]
    for y0,y1 in zip(ys,ys[1:]):
        for k in range(6):
            for q in(-1.05,-.75,-.45,.45,.75,1.05):
                pts=[(-4.6+q,y0+(y1-y0)*t,7.58+k*.55-.9*t*(1-t)) for t in np.linspace(0,1,7)]; [rod(W,a,b,.022) for a,b in zip(pts,pts[1:])]
    for y in(-16,0,16): [rod(W,(-4.6+.3*q,y,8.0+.4*q),(0,y+3+1.2*q,13.8),.022) for q in range(5)]
    P.obj("pl",wd); I.obj("is",P_("ins",(.72,.72,.70),.3)); W.obj("wr",P_("wr",(.03,.03,.03),.6))
# ---- 木組みの動き
def kumi(kps,n,smooth,T=(.05,.72,1.25,1.72)):
    """柱 → よこの梁 → たての梁 → 上の梁、と順に組み上がる。"""
    random.seed(3); env.poly("fl",[(-60,-60),(60,-60),(60,60),(-60,60)],0,P_("stg",(.62,.60,.56),.8)); M=wood(1.0)
    def piece(c,size,t0,frm,mat=M,bev=True):
        B=WB(); B.add((0,0,0),size); o=B.obj("pc",mat)
        if bev: b=o.modifiers.new("b","BEVEL"); b.width=.012; b.segments=2
        c=Vector(c); f=Vector(frm)
        for i in range(n+1): k=smooth((i/kps-t0)/.62); o.location=c+f*(1-k); o.keyframe_insert("location",frame=i+1)
    X=(-3.2,0,3.2); Y=(-2.6,2.6)
    for x in X: [piece((x,y,2.0),(.36,.36,4.0),T[0]+.06*i,(0,0,9),steel(),False) for i,y in enumerate(Y)]
    for i,y in enumerate((-2.6,-.9,.9,2.6)): piece((0,y,4.2),(10.0,.30,.46),T[1]+.07*i,(-13 if i%2 else 13,0,.0))
    for i,x in enumerate(np.linspace(-4.2,4.2,7)): piece((x,0,4.50),(.27,8.4,.44),T[2]+.055*i,(0,-12 if i%2 else 12,2.2))
    for i,y in enumerate(np.linspace(-3.4,3.4,5)): piece((0,y,4.84),(11.2,.22,.34),T[3]+.05*i,(13 if i%2 else -13,0,4.0))
# ---- 切って見せる
def section():
    """南の棟を切って、正面（南）から見る。"""
    x0,x1=8.0,78.0; D=7.5; w=P_("sw",(.50,.48,.45),.7); cu=Boxes(); S=Boxes(); E=Boxes(); z=lambda f: 0 if f==0 else F1+FH*(f-1); r=random.Random(5)
    for f in range(1,8): S.add(((x0+x1)/2,D/2,z(f)),(x1-x0+.4,D,.36))
    S.add(((x0+x1)/2,D/2,-.25),(x1-x0+.4,D,.5)); S.add((x0,D/2+.02,z(7)/2),(.35,D,z(7))); S.add((x1,D/2+.02,z(7)/2),(.35,D,z(7))); nr=14; rw=(x1-x0)/nr
    for f in range(1,7): [S.add((x0+i*rw,D/2+.04,z(f)+FH/2),(.16,D,FH)) for i in range(1,nr)]
    S.obj("slb",w); W=Boxes(); W.add(((x0+x1)/2,D,z(7)/2),(x1-x0,.2,z(7))); W.obj("bkw",P_("bkw",(.50,.40,.29),.8)); bd=Boxes(); wh=Boxes(); th=Boxes(); hd=WB(); A=[Boxes() for _ in range(3)]
    for f in range(1,7):
        for i in range(nr):
            x=x0+(i+.5)*rw; b=z(f)+.18; bd.add((x-.6,D-1.6,b+.22),(2.0,2.2,.36)); wh.add((x-.6,D-1.6,b+.50),(1.96,2.16,.22)); th.add((x-.6,D-2.3,b+.63),(2.0,.7,.05)); hd.add((x-.6,D-.3,b+.75),(2.3,.14,1.1)); hd.add((x+1.55,D-.7,b+.40),(.9,.7,.8)); A[(i+f)%3].add((x-.6,D-.14,b+1.95),(.9,.05,.75)); area((x,D*.45,b+FH-.6),(0,0,0),3.2,3.0,80,(1,.80,.56))
    bd.obj("bd",P_("bd",(.20,.13,.08),.6)); wh.obj("wh",P_("whs",(.80,.79,.76),.8)); th.obj("th",P_("thr",(.07,.12,.17),.8)); hd.obj("hd",wood()); [a.obj("art",P_(f"art{i}",c,.7)) for i,(a,c) in enumerate(zip(A,((.45,.12,.06),(.06,.20,.24),(.62,.42,.12))))]
    # 1階の店
    F=Boxes(); G_=[Boxes() for _ in range(4)]; WD=WB()
    for i in range(10):
        x=x0+3.5+i*7.0; WD.add((x,D-.5,1.5),(5.2,.5,2.8)); [F.add((x+a,D-2.9,.45),(1.5,.9,.9)) for a in(-1.4,1.4)]
        for _ in range(26): G_[r.randrange(4)].add((x+r.uniform(-2.4,2.4),D-.82,r.choice((.7,1.35,2.0,2.55))),(r.uniform(.15,.4),.2,r.uniform(.2,.4)))
        for _ in range(8): G_[r.randrange(4)].add((x+r.uniform(-2.0,2.0),D-2.9,1.02),(r.uniform(.15,.3),.3,.22))
        area((x,D*.5,F1-.5),(0,0,0),5.5,4,170,(1,.80,.56)); WD.add((x,D/2,F1-.42),(.28,D,.42)); WD.add((x+3.5,D/2,F1-.42),(.28,D,.42))
    F.obj("cnt",P_("cnt",(.52,.45,.36),.6)); WD.obj("wd",wood()); [g.obj("gds",P_(f"gd{i}",c,.7)) for i,(g,c) in enumerate(zip(G_,((.66,.60,.50),(.08,.18,.20),(.50,.15,.07),(.72,.69,.62))))]
    # 地面と地下
    earth=soil(); Er=Boxes(); H=[(13,48,-6.4,-.9),(-6,48,-12.6,-7.4),(-27,-6,-14.0,-6.6)]; xs=sorted({-90.0,140.0,*[q for h in H for q in h[:2]]}); zs=sorted({-45.0,-.5,*[q for h in H for q in h[2:]]})
    for a,b in zip(xs,xs[1:]):
        for c,e in zip(zs,zs[1:]):
            m=((a+b)/2,(c+e)/2); hole=any(h[0]<m[0]<h[1] and h[2]<m[1]<h[3] for h in H); Er.add((m[0],(0 if not hole else 14)+20,m[1]),(b-a,40,e-c))
    Er.obj("er",earth); g=env.grass_mat(); env.poly("top",[(-90,0),(x0,0),(x0,40),(-90,40)],-.46,eb.M("asphalt")); env.poly("top2",[(x1,0),(140,0),(140,40),(x1,40)],-.46,eb.M("asphalt")); C=Boxes()
    for a,b,c,e in H: [C.add(((a+b)/2,6.9,k),(b-a+.6,14.2,.35)) for k in(c,e)]; [C.add((k,6.93,(c+e)/2),(.35,14.2,e-c)) for k in((a,b) if a<-20 else ((b,) if a<0 else (a,b)))]; C.add(((a+b)/2,13.9,(c+e)/2),(b-a,.2,e-c))
    C.obj("cnc",P_("cnc",(.46,.45,.43),.8,noise=.08,scale=1))
    # 映画館（4つの部屋）
    Wl=Boxes(); Se=Boxes(); Sc=Boxes()
    for i in range(3):
        a=13.2+i*11.6; i and Wl.add((a-.1,6.9,-3.65),(.4,14,5.5)); Sc.add((a+.55,5.2,-3.3),(.06,8.4,3.3))
        for k in range(6): Wl.add((a+4.2+k*1.15,6.5,-6.2+.16*(k+1)),(1.15,11,.34*(k+1))); [Se.add((a+4.2+k*1.15+.1,1.3+j*.95,-5.75+.34*(k+1)),(.55,.75,.85)) for j in range(11)]
        area((a+1.0,5.2,-3.3),(0,math.radians(90),math.pi),3.2,8,110,((.55,.72,1),(1,.72,.45),(.70,1,.78))[i])
        area((a+6,5,-1.3),(0,0,0),6,6,22,(1,.7,.45))
    Wl.obj("cw",P_("cwl",(.10,.055,.05),.8)); Se.obj("sea",P_("sea",(.42,.035,.03),.8)); Sc.obj("scr",E_("scr",(.80,.90,1),3.2))
    # 駅：ホームと電車
    Pf=Boxes(); Pf.add((21,6.5,-12.0),(54,13,1.0)); Pf.add((-8.5,6.5,-12.1),(5,13,1.6)); Pf.obj("pf",P_("pfm",(.50,.49,.46),.6)); L=Boxes(); [L.add((x,6.5,-7.75),(5.0,.25,.06)) for x in np.arange(-1,46,7.0)]; L.obj("lt",E_("ltw",(1,.95,.86),8)); [area((x,6,-7.9),(0,0,0),6,6,190,(1,.94,.84)) for x in np.arange(0,46,9.0)]; [area((x,3,-6.9),(0,0,0),5,5,170,(1,.94,.86)) for x in(-22,-12)]
    Ga=Boxes(); [Ga.add((6+k*.95,4.5,-10.95),(.22,1.5,1.05)) for k in range(6)]; Ga.obj("gt",P_("gat",(.60,.61,.62),.35,.5)); Cl=Boxes(); [Cl.add((x,8,-10),(.6,.6,5)) for x in(0,14,24,34,44)]; Cl.obj("cl",P_("clm",(.70,.69,.66),.5))
    for x,lit in((-15.2,1),(-21.6,0)): train(x,3.4)
    St=Boxes(); [St.add((34-.33*k,2.2,-6.6-.30*k+.1),(.36,2.2,.28)) for k in range(17)]; St.obj("stp",P_("stp",(.50,.49,.46),.6))
def soil():
    """地面を切った面：土の層と小石。"""
    n=NT("eth"); p=n.n("NewGeometry").outputs["Position"]; z=n.n("SeparateXYZ",{0:p}).outputs[2]; w=n.n("TexNoise",{"Vector":p,"Scale":.09,"Detail":5.0}).outputs[0]; l=n.n("TexNoise",{"Vector":n.n("CombineXYZ",{"Z":n.math("ADD",n.math("MULTIPLY",z,.42),n.math("MULTIPLY",w,2.2))}).outputs[0],"Scale":1.4,"Detail":3.0}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":5.0,"Detail":8.0,"Roughness":.75}).outputs[0]; v=n.n("TexVoronoi",{"Vector":p,"Scale":1.9}).outputs[0]
    c=n.ramp(l,[(.32,(.060,.040,.028)),(.45,(.125,.085,.055)),(.55,(.175,.125,.080)),(.68,(.095,.068,.048))]); c=n.mix(1.0,c,n.ramp(f,[(.3,(.65,.65,.65)),(.7,(1.3,1.3,1.3))]),"MULTIPLY"); c=n.mix(n.math("LESS_THAN",v,.13),c,(.24,.21,.18)); n.bsdf(color=c,rough=.95,normal=n.n("Bump",{"Height":f,"Strength":.7,"Distance":.12}).outputs[0]); return n.m
def train(x,y):
    """地下鉄の電車（架空）：正面が南を向く。"""
    s=P_("trs",(.62,.64,.65),.3,.7); B=Boxes(); B.add((x,y+8,-10.9),(2.8,16,3.1)); o=B.obj("trn",s); b=o.modifiers.new("b","BEVEL"); b.width=.28; b.segments=5; G2=Boxes(); G2.add((x,y-.02,-10.35),(2.3,.06,1.15)); G2.obj("trg",P_("trg",(.02,.025,.03),.06,spec=1)); S=Boxes(); S.add((x,y-.03,-11.35),(2.7,.06,.30)); S.obj("trl",P_("trgreen",(.03,.34,.14),.4)); L=Boxes(); [L.add((x+a,y-.05,-11.85),(.34,.06,.16)) for a in(-.9,.9)]; L.obj("thl",E_("thl",(1,.96,.85),22)); U=Boxes(); U.add((x,y+8,-12.7),(2.3,15,.6)); [U.add((x+a,y+6,-13.5),(.12,20,.16)) for a in(-.72,.72)]; U.obj("tru",P_("tru",(.05,.05,.05),.7))
