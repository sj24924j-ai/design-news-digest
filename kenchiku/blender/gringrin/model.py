"""8本目 ぐりんぐりん：うねる1枚の屋根が、3つの丘になる。写真を見て似せた形で、図面どおりではない。
座標：長手が x（-92〜92）、よこが lat。z=0 が地面。"""
import math,random,os,sys
import numpy as np
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__)); sys.path.append(os.path.join(_H,".."))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
eb=_load("ebetsu"); P_,E_,area=eb.P_,eb.E_,eb.area
XC=(-60.0,0.0,60.0); SG=(1,-1,1); LX=92.0; TH=0.40
def begin(): eb.begin()
# ---- 形
def bump(x): x=np.asarray(x,float); return np.cos(math.pi*np.clip((x+30)%60-30,-30,30)/60)**2
def ends(x): q=np.clip((LX+1.5-np.abs(x))/13,0,1); return q*q*(3-2*q)
def cl(x): x=np.asarray(x,float); return 9*np.sin(math.pi*x/92)
def cn(x): d=9*math.pi/92*np.cos(math.pi*np.asarray(x,float)/92); l=np.hypot(1,d); return -d/l,1/l
def wid(x): return 5.6+13.2*bump(x)
def crown(x): return (4.3+4.9*bump(x))*ends(x)
def lift(x,side):
    x=np.asarray(x,float); e=np.zeros_like(x)
    for c,s in zip(XC,SG): e=e+(6.3*np.exp(-((x-c)/15.5)**2)**1.0 if s==side else 0)
    for c in(-30,30): e=np.maximum(e,3.25*np.exp(-((x-c)/6.5)**4))
    return np.minimum(e,crown(x)*.92)
def zr(x,v):
    """屋根の上面。v はよこの位置（-1〜1）。"""
    x,v=np.broadcast_arrays(np.asarray(x,float),np.asarray(v,float)); H=crown(x); t=np.abs(v); e=np.where(v>0,lift(x,1),lift(x,-1)); m=.5+.5*np.tanh(v*6); e=lift(x,1)*m+lift(x,-1)*(1-m); return e+(H-e)*(1-t**2.3)-1.5*(1-ends(x))**2
def pos(x,lat): nx,ny=cn(x); return np.asarray(x)+nx*lat,cl(x)+ny*lat
def P3(x,lat,dz=0.0): X,Y=pos(x,lat); return np.stack(np.broadcast_arrays(X,Y,zr(x,np.asarray(lat)/wid(x))+dz),-1)
SKY=(12.5,8.2)      # 天窓の半径
def inell(x,lat,k=1.0): return min(((x-c)/SKY[0]/k)**2+(lat/SKY[1]/k)**2 for c in XC)<1
# ---- 屋根
def holemat(name,kind):
    """天窓のところだけ透明にした材質。uv は（長手, よこ）m。"""
    n=NT(name); uv=n.n("UVMap",uv_map="uv").outputs[0]; s=n.n("SeparateXYZ",{0:uv}); u,v=s.outputs[0],s.outputs[1]; p=n.n("NewGeometry").outputs["Position"]
    if kind=="green":
        t=n.n("TexNoise",{"Vector":p,"Scale":.22,"Detail":9.0,"Roughness":.72}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":8.0,"Detail":4.0}).outputs[0]; g=n.ramp(t,[(.30,(0.028,0.075,0.012)),(.55,(0.060,0.14,0.022)),(.78,(0.12,0.18,0.04))]); at=n.n("Attribute",attribute_name="tint").outputs["Color"]; c=n.mix(n.n("SeparateColor",{"Color":at}).outputs[0],g,(0.52,0.51,0.48)); b=n.n("Bump",{"Height":f,"Strength":.8,"Distance":.12}).outputs[0]; sh=n.n("BsdfPrincipled",{"Base Color":c,"Roughness":.9,"Normal":b})
    else:
        t=n.n("TexNoise",{"Vector":p,"Scale":.5,"Detail":7.0}).outputs[0]; k=0.56 if kind=="under" else .72; br=n.n("TexBrick",{"Vector":uv,"Color1":(1,1,1,1),"Color2":(.95,.95,.95,1),"Mortar":(.80,.80,.80,1),"Scale":1.0,"Mortar Size":.006,"Brick Width":1.8,"Row Height":.6}); sh=n.n("BsdfPrincipled",{"Base Color":n.mix(1.0,n.ramp(t,[(.3,(k*.9,k*.89,k*.86)),(.7,(k*1.06,k*1.05,k*1.02))]),br.outputs["Color"],"MULTIPLY"),"Roughness":.75})
    out=sh.outputs[0]
    if kind!="cloth":
        d=None
        for c in XC:
            a=n.math("DIVIDE",n.math("SUBTRACT",u,c),SKY[0]); b=n.math("DIVIDE",v,SKY[1]); q=n.math("ADD",n.math("MULTIPLY",a,a),n.math("MULTIPLY",b,b)); d=q if d is None else n.math("MINIMUM",d,q)
        m=n.n("MixShader",{0:n.math("LESS_THAN",d,1.0),1:sh.outputs[0],2:n.n("BsdfTransparent").outputs[0]}); out=m.outputs[0]
    n.t.links.new(out,n.out.inputs[0]); return n.m
def sheet(NX=460,NV=81,k=1.0,tw=1.0):
    """k=0 平らな帯、k=1 できあがり。"""
    x=np.linspace(-LX-1.4,LX+1.4,NX); v=np.linspace(-1,1,NV); X,V=np.meshgrid(x,v,indexing="ij"); W=wid(x)[:,None]*V; Z=zr(X,V)
    if k<1: w0=13.0*V; W=w0*(1-k)+W*k; nx,ny=cn(x); XX=X+nx[:,None]*W*k; Y=cl(x)[:,None]*k+(ny[:,None]*k+(1-k))*W; Z=Z*k+(1-k)*(.5+0*X); return X,V,W,np.stack([XX,Y,Z],-1)
    px,py=pos(X,W); return X,V,W,np.stack([px,py,Z],-1)
def under(P): 
    a=np.gradient(P,axis=0); b=np.gradient(P,axis=1); n=np.cross(a,b); n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-9); return P-n*TH
def rimparts(P,x):
    """ふちの、少し立ち上がった白い帯。"""
    R=[]
    for j,s in((0,-1),(-1,1)):
        E=P[:,j]; I=P[:,j-s*1]; o=E-I; o[:,2]=0; o/=np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-9); up=np.array([0,0,1.0]); pr=[(-.62,-.02),(-.60,.09),(-.10,.12),(.04,.08),(.06,-.32),(-.04,-.42),(-.55,-.40)]; R.append((np.stack([E+o*a+up*b for a,b in pr]),s))
    return R
def roof(cloth=False):
    X,V,W,P=sheet(); uv=np.stack([X,W],-1); edge=np.minimum(wid(X)*(1-np.abs(V)),99); li=np.where(V>0,lift(X,1),lift(X,-1)); t=np.clip((1.3-edge)/.3,0,1)*(li>.3); at=np.stack([t,t,t,t*0+1],-1)
    top=grid("roof",P,holemat("green" if not cloth else "cloth0","green" if not cloth else "cloth"),uv=uv,attr=at,flip=False); un=grid("under",under(P),holemat("under" if not cloth else "cloth1","under" if not cloth else "cloth"),uv=uv,flip=True); m=P_("rim",(0.66,0.655,0.63),.6,noise=.06,scale=.8); rs=[grid("rim",R,m,flip=s>0) for R,s in rimparts(P,X[:,0])]
    return top,un,rs
def cloth(kps,n0,sm):
    """平らな布がうねって、3つの丘になる。"""
    top,un,rs=roof(True); T=[(0.35,2.6),(1.0,2.6),(1.65,2.6)]
    for i in range(-1,n0+1):
        t=i/kps; X,V,W,P1=sheet(); _,_,_,P0=sheet(k=0.0); x=X[:,:1,None]; K=np.zeros_like(x)
        w=[np.clip(1-np.abs(x-c)/60,0,1) for c in XC]; w[0]=np.where(x<XC[0],1,w[0]); w[2]=np.where(x>XC[2],1,w[2]); S=sum(w); K=sum(a*sm((t-t0)/d) for a,(t0,d) in zip(w,T))/S; P=P0*(1-K)+P1*K; wob=np.sin(X*.16-t*4.2)*np.sin(V*2.2+X*.05+t*2)*1.1; amp=np.clip(t/.5,0,1)*(1-K[...,0])*4*np.clip(K[...,0]+.18,0,.5); P=P.copy(); P[...,2]+=np.maximum(wob*amp,-.3*amp)+amp*.6
        for o,Q in[(top,P),(un,under(P))]+[(o,R) for o,(R,s) in zip(rs,rimparts(P,X[:,0]))]:
            if i==-1: o.shape_key_add(name="b")
            k=o.shape_key_add(name=f"k{i}",from_mix=False); k.data.foreach_set("co",Q.reshape(-1).astype(np.float32))
            for f,val in((i,0.0),(i+1,1.0),(i+2,0.0)): k.value=val; k.keyframe_insert("value",frame=f)
def curbs(night=False):
    """天窓：ふちの立ち上がり、ガラスのふくらみ、白い骨。"""
    a=np.linspace(0,2*math.pi,97)[:-1]; m=P_("rim",(0.66,0.655,0.63),.6); fr=P_("wfr",(0.72,0.73,0.73),.4,.2); gl=glass_mat("sg",(0.90,0.95,0.94),.55,.03); 
    def g(c,r,t,dz=0): 
        x=c+SKY[0]*r*np.cos(t); l=SKY[1]*r*np.sin(t); return P3(x,l,dz)
    def dome(c,x,l): q=((x-c)/SKY[0])**2+(l/SKY[1])**2; p=P3(x,l,0); p[...,2]+=.35+1.25*np.clip(1-q,0,1); return p
    for c in XC:
        grid("cb",np.stack([g(c,1.0,a,-.62),g(c,1.0,a,.42),g(c,1.045,a,.42),g(c,1.045,a,-.05)]),m,wrap=True); r=np.linspace(.001,1,14); grid("sg",np.stack([dome(c,c+SKY[0]*k*np.cos(a),SKY[1]*k*np.sin(a)) for k in r]),gl,wrap=True); B=Boxes()
        for l in np.arange(-7.2,7.3,1.2): h=SKY[0]*math.sqrt(max(0,1-(l/SKY[1])**2)); q=dome(c,np.linspace(c-h,c+h,22),np.full(22,l)); [rod(B,a_,b_,.07,.12) for a_,b_ in zip(q,q[1:])]
        for x in np.arange(-10,10.1,2.5): h=SKY[1]*math.sqrt(max(0,1-(x/SKY[0])**2)); q=dome(c,np.full(16,c+x),np.linspace(-h,h,16)); [rod(B,a_,b_,.05,.07) for a_,b_ in zip(q,q[1:])]
        for k in range(12): t=k*math.pi/6; q=dome(c,c+SKY[0]*np.linspace(.98,.0,12)*math.cos(t),SKY[1]*np.linspace(.98,.0,12)*math.sin(t)); [rod(B,(*a_[:2],a_[2]-.25),(*b_[:2],b_[2]-.25),.10,.26) for a_,b_ in zip(q,q[1:])]
        B.obj("rb",fr)
def loop(c,sg,N=220):
    """部屋のガラスの壁の線：(長手, よこ)。"""
    a=np.linspace(0,2*math.pi,N,endpoint=False); co,si=np.cos(a),np.sin(a); k=(np.abs(co)**4+np.abs(si)**4)**-.25; x=c+24.0*k*co; v=k*si; v=np.where(v*sg>0,.74*v,.985*v); return x,v*wid(x)
def walls(night=False):
    gl=glass_mat("wg",(0.80,0.88,0.87) if not night else (.95,.97,.96),.9,.06); fr=P_("mul",(0.16,0.165,0.17),.4,.4); B=Boxes()
    for c,sg in zip(XC,SG):
        x,l=loop(c,sg); X,Y=pos(x,l); s=np.r_[0,np.cumsum(np.hypot(np.diff(X),np.diff(Y)))]; n=int(s[-1]/1.25); u=np.linspace(0,s[-1],n); xx=np.interp(u,s,x); ll=np.interp(u,s,l); X,Y=pos(xx,ll); z=zr(xx,ll/wid(xx))-.42; ok=z>.35; Q=np.stack([np.c_[X,Y,X*0],np.c_[X,Y,np.maximum(z,0)]])
        grid("wg",Q,gl,smooth=False)
        for i in range(n-1):
            if ok[i]: B.add((X[i],Y[i],z[i]/2),(.07,.16,z[i]),rot=math.atan2(Y[i+1]-Y[i],X[i+1]-X[i]))
            if ok[i] and ok[i+1]: [rod(B,(X[i],Y[i],h),(X[i+1],Y[i+1],h),.06,.09) for h in(.12,2.35,4.7) if h<min(z[i],z[i+1])]
        # 入口
        i0=int(np.argmin(np.abs(xx-(c+3))+(ll*sg<0)*99)); an=math.atan2(Y[i0+1]-Y[i0-1],X[i0+1]-X[i0-1]); D=Boxes(); w=P_("dfr",(0.62,0.62,0.61),.4,.3)
        for q in(-3.0,0.2): R=Matrix.Rotation(an,3,'Z'); f=lambda a_,b_,z_: tuple(R@Vector((a_,b_,z_))+Vector((X[i0],Y[i0],0))); [D.add(f(q+d,0,1.12),(.09,.30,2.24),rot=an) for d in(0,.95,1.9)]; D.add(f(q+.95,0,2.26),(2.0,.30,.12),rot=an)
        D.obj("door",w)
    B.obj("mul",fr)
# ---- 屋上の道
def decklat(x): x=np.asarray(x,float); return 11.2*bump(x)**1.15*np.where(np.abs(x)<30,1,-1)
def deckline(n=700,x0=-84.5,x1=84.5): x=np.linspace(x0,x1,n); l=decklat(x); p=P3(x,l,.22); z=p[:,2]; k=np.ones(21)/21; p[:,2]=np.maximum(np.convolve(np.pad(z,10,mode="edge"),k,"valid"),z-.02); return p
def deck():
    p=deckline(); T=np.gradient(p[:,:2],axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=np.c_[-T[:,1],T[:,0]]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; n=NT("deck"); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0.20,0.165,0.13,1),"Color2":(0.27,0.235,0.195,1),"Mortar":(0.03,0.027,0.025,1),"Scale":1.0,"Mortar Size":.008,"Brick Width":9.0,"Row Height":.14}); g=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":uv,"Scale":(1,14,1)}).outputs[0],"Scale":2.5,"Detail":6.0}).outputs[0]; n.bsdf(color=n.mix(1.0,b.outputs["Color"],n.ramp(g,[(.3,(.8,.8,.8)),(.7,(1.15,1.15,1.15))]),"MULTIPLY"),rough=.8)
    f=lambda o,dz: np.c_[p[:,:2]+N*o,p[:,2]+dz]; prof=[(-1.2,-.9),(-1.2,0),(1.2,0),(1.2,-.9)]; grid("dk",np.stack([f(o,z) for o,z in prof]),n.m,uv=np.stack([np.c_[np.full(len(s),o+z*0),s] for o,z in prof]),smooth=False,flip=True)
    w=P_("rail",(0.74,0.75,0.75),.35,.1); S=Boxes(); k=np.arange(0,s[-1],1.5); idx=np.searchsorted(s,k)
    for o in(-1.14,1.14):
        for h,r in((1.08,.032),(.72,.020),(.36,.020)): tube("rl",f(o,h)[::4],r,w,8,cap=False)
        q=f(o,0); [S.add((*q[i][:2],q[i][2]+.52),(.045,.045,1.08)) for i in idx if i<len(q)]
    S.obj("pst",w)
# ---- 草と木
def tufts():
    out=[]; r=random.Random(3); lf=env.leaf_mat((0.035,0.095,0.014),(0.11,0.21,0.035)); lf.name="gt"; fw=[P_(f"fl{i}",c,.7) for i,c in enumerate(((.75,.72,.66),(.60,.46,.10)))]
    for k in range(12):
        co=bpy.data.collections.new(f"tf{k}"); V=[];F=[];C=[]
        for _ in range(34): a=r.random()*6.28; q=Vector((r.gauss(0,.13),r.gauss(0,.13),0)); H=r.uniform(.10,.30); d=Vector((math.cos(a),math.sin(a),0))*r.uniform(.04,.18); w=Vector((-math.sin(a),math.cos(a),0))*r.uniform(.006,.014); b=len(V); V+=[q-w,q+w,q+d*.4+w*.7+Vector((0,0,H*.7)),q+d*.4-w*.7+Vector((0,0,H*.7)),q+d+Vector((0,0,H))]; F+=[(b,b+1,b+2,b+3),(b+3,b+2,b+4)]; C+=[(r.random(),0,0,1)]*2
        mesh_obj("tf",V,F,lf,co,col=C)
        if k>=10:
            V=[];F=[]
            for _ in range(5): q=Vector((r.gauss(0,.13),r.gauss(0,.13),r.uniform(.22,.36))); n_=len(V); V+=[q+Vector((.022*math.cos(t),.022*math.sin(t),.006*math.sin(3*t))) for t in np.linspace(0,6.28,7)[:-1]]; F.append(tuple(range(n_,n_+6)))
            mesh_obj("tff",V,F,fw[k-10],co)
        out.append(co)
    return out
def shrubs(seed=11,n=900,cols=((0.03,0.07,0.015),(0.10,0.17,0.035)),nm="sb",kinds=4,s=1.0):
    r=random.Random(seed); lf=env.leaf_mat(*cols); lf.name=nm; out=[]
    for k in range(kinds):
        co=bpy.data.collections.new(f"{nm}{k}"); V=[];F=[];C=[]
        for _ in range(n): d=Vector((r.gauss(0,1),r.gauss(0,1),abs(r.gauss(0,.9)))).normalized(); p=d*(.45*r.uniform(.55,1))*(1+.25*math.sin(d.x*5+k)); u=(d+Vector((r.gauss(0,.6),r.gauss(0,.6),r.gauss(0,.6)))).normalized()*r.uniform(.03,.06)*s; w=u.cross(Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1)))).normalized()*r.uniform(.016,.03)*s; b=len(V); V+=[p-u,p+w,p+u,p-w]; F.append((b,b+1,b+2,b+3)); C.append((r.random(),0,0,1))
        mesh_obj(nm,V,F,lf,co,col=C); out.append(co)
    return out
def green(n=90000,near=None,rad=0):
    """屋根の上の草と低い木。"""
    g=np.random.default_rng(2); x=g.uniform(-LX,LX,n*3); v=g.uniform(-1,1,n*3); l=v*wid(x)
    if near is not None: X,Y=pos(x,l); k=np.hypot(X-near[0],Y-near[1])<rad; x,l,v=x[k],l[k],v[k]
    d=np.min([((x-c)/(SKY[0]+.9))**2+(l/(SKY[1]+.9))**2 for c in XC],axis=0); ed=wid(x)-np.abs(l); li=np.where(l>0,lift(x,1),lift(x,-1)); z=zr(x,l/wid(x)); ok=(d>1)&(np.abs(l-decklat(x))>1.5)&~((ed<1.4)&(li>.3))&(z>.1); x,l,z=x[ok][:n],l[ok][:n],z[ok][:n]; X,Y=pos(x,l); P=np.c_[X,Y,z-.02]; scatter("tuf",P,g.uniform(.7,1.6,len(P)),tufts(),3)
    if near is None or rad>30: k=g.random(len(P))<650/len(P); Q=P[k]; ed2=(wid(x[k])-np.abs(l[k]))>2.2; scatter("shr",Q[ed2],g.uniform(.5,1.35,int(ed2.sum())),shrubs(),4)
def trees(P,seed=1,h=(6,10),n=4200,ls=.8):
    r=random.Random(seed); bark=P_("bark",(0.10,0.078,0.058),.9,noise=.3,scale=6); pr=[]
    for k in range(4): lf=env.leaf_mat(*(((0.03,0.075,0.016),(0.09,0.17,0.035)),((0.045,0.085,0.02),(0.14,0.20,0.05)))[k%2]); c=bpy.data.collections.new(f"tr{seed}{k}"); env.tree_mesh(r,lf,bark,8.0,c,n,ls=ls); pr.append(c)
    for x,y in P: e=bpy.data.objects.new("t",None); e.instance_type="COLLECTION"; e.instance_collection=r.choice(pr); s=r.uniform(*h)/8; e.location=(x,y,-.05); e.rotation_euler[2]=r.random()*6.28; e.scale=(s,s,s); link(e)
def offroof(x,y,m=3.0): return abs(x)>LX+4 or abs(y-float(cl(x)))>float(wid(x))+m
TR=[(-34,-52),(-40,-40),(-128,-6),(-100,-10),(-112,-16),(-30,-34),(28,28),(40,26),(-26,26),(-18,32),(14,-34),(24,-38),(66,-28),(76,-22),(88,-16),(98,10),(90,22),(-92,16),(-100,2),(-60,38),(-72,40),(44,44),(58,42),(16,60),(6,48),(-44,-46),(-58,-50),(-20,-56),(36,-54),(52,-52),(80,-44),(104,-24),(-110,-30),(-112,22),(110,34)]
def park(night=False):
    env.poly("gr",[(-2500,-2500),(2500,-2500),(2500,2500),(-2500,2500)],-.30,P_("far",(0.10,0.105,0.095),.95,noise=.2,scale=.02)); g=env.grass_mat(); a=np.linspace(0,2*math.pi,90,endpoint=False); env.poly("pk",[(215*math.cos(q),160*math.sin(q)) for q in a],-.06,g)
    pv=P_("path",(0.44,0.40,0.35),.85,noise=.10,scale=1.2)
    def strip(P,w,z=0.0): P=np.array(P,float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; from scipy.interpolate import CubicSpline as Q; c=Q(s,P); u=np.linspace(0,s[-1],120); p=c(u); t=c(u,1); t/=np.linalg.norm(t,axis=1,keepdims=True); m=np.c_[-t[:,1],t[:,0]]; grid("pt",np.stack([np.c_[p-m*w,u*0+z],np.c_[p+m*w,u*0+z]]),pv,flip=True)
    strip([(-125,-60),(-80,-38),(-36,-24),(-29,-8),(-28,10),(-34,30),(-62,34),(-100,40)],2.6,-.03); strip([(-36,-24),(0,-29),(40,-30),(80,-34),(130,-20)],2.6,-.028); strip([(34,-29),(31,-8),(32,12),(40,34),(80,40),(125,30)],2.6,-.026); strip([(-62,34),(-20,40),(20,40),(40,34)],2.4,-.024); X=np.linspace(-13,13,30)
    for c,s in zip(XC,SG): x=np.linspace(c-14,c+14,30); p0=np.stack(pos(x,s*wid(x)*.74),-1); p1=np.stack(pos(x,s*(wid(x)*1.0+7)),-1); grid("ap",np.stack([np.c_[p0,x*0-.02],np.c_[p1,x*0-.02]]),pv,flip=s>0)
    # 池と、遠くの海
    w=NT("wat"); f=w.n("TexNoise",{"Vector":w.n("NewGeometry").outputs["Position"],"Scale":.8,"Detail":4.0}).outputs[0]; f2=w.n("TexNoise",{"Vector":w.n("NewGeometry").outputs["Position"],"Scale":.09,"Detail":3.0}).outputs[0]; w.bsdf(color=w.mix(f2,(0.016,0.040,0.040),(0.050,0.095,0.075)),rough=w.math("MULTIPLY",f2,.34),spec=.6,normal=w.n("Bump",{"Height":f,"Strength":.6,"Distance":.12}).outputs[0]); sh=lambda k:[(96+(34+k)*math.cos(q)+4*math.sin(2*q)+(.9*math.sin(5*q)+.5*math.sin(11*q)),-66+(20+k)*math.sin(q)+.7*math.cos(7*q)) for q in a]; env.poly("pbank",sh(1.5),-.024,P_("bank",(0.27,0.25,0.21),.9,noise=.35,scale=1.5)); env.poly("pond",sh(0),-.02,w.m); g2=np.random.default_rng(6); q=g2.uniform(0,6.283,260); q=q[np.sin(3*q+1)>-.35]; k=g2.uniform(.6,3.2,len(q)); scatter("reed",np.c_[96+(34+k)*np.cos(q)+4*np.sin(2*q),-66+(20+k)*np.sin(q),q*0-.05],g2.uniform(1.0,2.4,len(q)),shrubs(),7); env.poly("sea",[(-2500,330),(2500,470),(2500,2500),(-2500,2500)],-.1,w.m); env.poly("sea2",[(-2500,-2500),(-420,-2500),(-370,328),(-2500,328)],-.12,w.m)
    n=P_("mtn",(0.13,0.19,0.21),1.0); x=np.linspace(-2600,2600,200); h=60+90*np.abs(np.sin(x*.0021+1))+40*np.sin(x*.008)+18*np.sin(x*.021); grid("mt",np.stack([np.c_[x,x*0+2300,x*0-2],np.c_[x,x*0+2500,h]]),n)
    trees([p for p in TR if offroof(*p,4)],1); r=random.Random(4); far=[p for p in eb.spots(330,-195,195,-150,150,5,8) if offroof(*p,16) and math.hypot(p[0]/150,p[1]/110)>.55 and math.hypot(p[0]-96,(p[1]+66)*1.6)>38]; trees(far,2,(7,12),1500,1.3)
def city(night=False):
    """人工の島の高いマンション（形は架空）。"""
    r=random.Random(8)
    def mt(name,wall,glass,bw,rh,ms):
        n=NT(name); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(.5,.5,.5,1),"Scale":1.0,"Mortar Size":ms,"Mortar Smooth":0.0,"Brick Width":bw,"Row Height":rh,"Bias":0.0},offset=0.0); g=n.math("LESS_THAN",b.outputs["Fac"],.5); n.bsdf(color=n.mix(g,wall,glass),rough=.45,emit=(1,.70,.40),estr=n.math("MULTIPLY",n.math("MULTIPLY",g,n.math("GREATER_THAN",b.outputs["Color"],.55)),.42 if night else 0.0)); n.m.cycles.emission_sampling="NONE"; return n.m
    M=[mt("t0",(0.17,0.20,0.24),(0.05,0.07,0.09),3.0,3.2,.45),mt("t1",(0.46,0.40,0.32),(0.07,0.08,0.09),6.0,3.1,.75),mt("t2",(0.52,0.51,0.49),(0.06,0.075,0.09),4.0,3.1,.7),mt("t3",(0.30,0.16,0.12),(0.05,0.06,0.075),3.4,3.2,.5)]; B=[Boxes() for _ in M]; T=Boxes()
    def put(x,y,w,d,h,k,rot=0): B[k].add((x,y,h/2-.2),(w,d,h),rot=rot,col=(r.random(),0,0,1)); T.add((x,y,h+.6),(w*1.01,d*1.01,1.4),rot=rot); T.add((x,y,h+3),(w*.4,d*.5,4),rot=rot)
    put(-36,230,30,30,150,0,.3); put(16,246,30,30,150,0,.3); T.add((-10,238,104),(28,12,9),rot=.3); put(96,214,46,18,58,1,-.1); put(150,226,40,18,50,1,-.1); put(-120,220,50,20,44,2,.1); put(-180,205,44,20,40,2,.1); put(205,150,20,56,46,2); put(230,60,22,50,38,1); put(-215,110,30,30,130,3,.2); put(-225,10,22,48,42,2); put(214,-60,20,60,34,2)
    for _ in range(170):
        x,y=r.uniform(-340,430),r.uniform(-420,320)
        if (abs(x)<200 and -165<y<185) or x<-330: continue
        put(x,y,r.uniform(9,16),r.uniform(8,14),r.choice((6,7,8,9,12,20)),r.choice((1,2,2)),r.random())
    for b,m in zip(B,M): b.obj("tw",m)
    T.obj("twt",P_("twt",(0.40,0.40,0.39),.8))
def fence_people(P): env.people(P)
def outpeople():
    d=deckline(); r=random.Random(3); P=[tuple(d[i]+[0,.4*r.uniform(-1,1),0]) for i in(150,158,290,360,372,470,540)]; env.people(P+[(9.5,-24,0),(11,-26,0),(-8,-33,0),(12,-29,0),(-58,24,0),(-55,30,0),(-30,-14,0),(-31,5,0),(60,37,0),(35,-33,0),(-22,43,0),(24,43,0),(-24,30,-.05)])
def glow():
    for c,s in zip(XC,SG):
        lx,ll=loop(c,s); X,Y=pos(lx,ll); env.poly('fl_',list(zip(X,Y)),-.012,P_('ifl',(0.52,0.42,0.30),.8))
        for q in(-15,-5,5,15): X,Y=pos(c+q,-s*3.0); area((float(X),float(Y),4.6),(0,0,0),6,6,1500,(1,.72,.40))
    d=deckline(); [area((*d[i][:2],d[i][2]+1.0),(0,0,0),.4,.4,26,(1,.74,.44)) for i in range(20,690,55)]
# ---- 温室の中
def leafy(name,a,b,gloss=.35):
    n=NT(name); at=n.n("Attribute",attribute_name="rnd").outputs["Color"]; q=n.n("SeparateColor",{"Color":at}); c=n.mix(q.outputs[0],a,b); c=n.mix(n.math("LESS_THAN",q.outputs[1],.07),c,tuple(min(1,k*2.6) for k in b)); t=n.n("BsdfTranslucent",{"Color":n.mix(.35,c,(0.30,0.50,0.05))}); p=n.n("BsdfPrincipled",{"Base Color":c,"Roughness":gloss,"Specular IOR Level":.4}); m=n.n("MixShader",{0:.32,1:p.outputs[0],2:t.outputs[0]}); n.t.links.new(m.outputs[0],n.out.inputs[0]); return n.m
class Lf:
    """葉をためる。1枚＝根もと・向き・長さ・幅・たれ方。"""
    def __init__(s): s.V=[]; s.F=[]; s.C=[]
    def leaf(s,p,az,el,L,w,droop,c,n=8,shape=.75,fold=.18):
        d=np.array([math.cos(az),math.sin(az)]); sd=np.array([-d[1],d[0],0]); u=np.linspace(0,1,n+1); e=el-droop*u; dr=np.cumsum(np.r_[0,np.cos(e[1:])])*L/n; dz=np.cumsum(np.r_[0,np.sin(e[1:])])*L/n; W=w*np.sin(math.pi*np.clip(u**shape*.96+.03,0,1))**.8; b=len(s.V)
        for i in range(n+1):
            m=np.array([p[0]+d[0]*dr[i],p[1]+d[1]*dr[i],p[2]+dz[i]])
            for k,q in((-1,.55),(0,.02),(1,.55)): o=m+sd*k*W[i]; o[2]+=abs(k)*W[i]*fold; s.V.append(tuple(o)); s.C.append((c,abs(k),0,1))
        for i in range(n): a=b+3*i; s.F+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    def obj(s,nm,m,co=None):
        me=bpy.data.meshes.new(nm); me.from_pydata(s.V,[],s.F); t=me.attributes.new("rnd","FLOAT_COLOR","POINT"); t.data.foreach_set("color",np.array(s.C,np.float32).ravel()); me.polygons.foreach_set("use_smooth",np.ones(len(me.polygons),bool)); me.materials.append(m); me.update(); o=bpy.data.objects.new(nm,me); (co.objects.link(o) if co else link(o)); return o
def protos():
    r=random.Random(12); st=P_("stem",(0.10,0.15,0.04),.6); tk=P_("ptrunk",(0.17,0.13,0.09),.9,noise=.3,scale=9,bump=.6); A=leafy("lA",(0.035,0.11,0.018),(0.10,0.24,0.035)); Bm=leafy("lB",(0.020,0.075,0.018),(0.06,0.16,0.035),.25); Cm=leafy("lC",(0.05,0.13,0.02),(0.15,0.28,0.05)); D={}
    def co(k,i): c=bpy.data.collections.new(f"{k}{i}"); D.setdefault(k,[]).append(c); return c
    for i in range(3):
        c=co("banana",i); L=Lf(); S=Boxes(); h=r.uniform(1.0,1.8); S.add((0,0,h/2),(.20,.20,h),taper=.6); S.obj("bs",st,c)
        for k in range(9): az=k*2.4+r.uniform(-.3,.3); L.leaf((0,0,h*r.uniform(.75,1)),az,r.uniform(.8,1.35),r.uniform(1.5,2.3),r.uniform(.22,.32),r.uniform(1.0,1.9),r.random(),10,.6)
        L.obj("bl",A,c)
        c=co("monst",i); L=Lf()
        for k in range(26): az=r.random()*6.28; el=r.uniform(.5,1.3); q=r.uniform(.4,1.0); p=(math.cos(az)*q*.45,math.sin(az)*q*.45,q*r.uniform(.6,1.1)); L.leaf(p,az,el-.7,r.uniform(.34,.62),r.uniform(.12,.20),r.uniform(.4,1.0),r.random(),5,.55); V=len(L.V); L.leaf((0,0,0),az,math.atan2(p[2],q*.45),math.hypot(p[2],q*.45),.007,.0,.1,2)
        L.obj("ml",Bm,c)
        c=co("fern",i); L=Lf()
        for k in range(16):
            az=k*.41+r.uniform(-.2,.2)+k*2; el=r.uniform(.6,1.25); Ln=r.uniform(.6,1.1); dr=r.uniform(1.1,1.8); x=z=0.0; N=16
            for j in range(N): e=el-dr*j/N; x+=math.cos(e)*Ln/N; z+=math.sin(e)*Ln/N; q=.17*math.sin(math.pi*min(1,j/N*.9+.12)); [L.leaf((x*math.cos(az),x*math.sin(az),z+.05),az+s_*1.25,e*.3,q,.017,.35,r.random(),2) for s_ in(-1,1)]
        L.obj("fl",Cm,c)
    for i in range(3):
        c=co("palm",i); L=Lf(); h=r.uniform(2.4,3.8); T=np.linspace(0,1,12); bx=r.uniform(-.3,.3); o=tube("pt",[(bx*u*u,0,h*u) for u in T],np.interp(T,[0,.15,1],[.16,.11,.09]),tk,10); [bpy.context.scene.collection.objects.unlink(q) or c.objects.link(q) for q in list(bpy.context.scene.collection.objects) if q.name.startswith("pt") and not q.users_collection[0].name.startswith("palm")]
        for k in range(17):
            az=k*2.4; el=r.uniform(.2,1.35); Ln=r.uniform(1.6,2.3); dr=r.uniform(1.2,1.9); x=0; z=h; N=20
            for j in range(N): e=el-dr*(j/N)**1.2; x+=math.cos(e)*Ln/N; z+=math.sin(e)*Ln/N; q=.55*math.sin(math.pi*min(1,j/N*.85+.13))**.7; [L.leaf((bx+x*math.cos(az),x*math.sin(az),z),az+s_*(1.05-.35*j/N),e*.4-.25,q,.022,.6,r.random(),3) for s_ in(-1,1)]
        L.obj("pl",Cm,c)
    def bush(k,i,n,sz,pet,pc,cc,clus):
        c=co(k,i); L=Lf()
        for _ in range(n): d=np.array([r.gauss(0,1),r.gauss(0,1),r.gauss(.4,.8)]); d/=np.linalg.norm(d); q=d*np.array([.5,.5,.55])*r.uniform(.6,1); L.leaf((q[0],q[1],q[2]+.55),math.atan2(d[1],d[0])+r.uniform(-.7,.7),r.uniform(-.2,.7),sz*r.uniform(.7,1.2),sz*.27,.6,r.random(),3,.6)
        L.obj("sl",Bm if k=="hib" else Cm,c); X=Lf(); Y=Lf()
        for _ in range(pet):
            d=np.array([r.gauss(0,1),r.gauss(0,1),r.gauss(.7,.6)]); d/=np.linalg.norm(d); q=d*np.array([.56,.56,.60])+[0,0,.55]
            if clus: [Y.leaf(q+np.array([r.gauss(0,.022),r.gauss(0,.022),r.gauss(.012,.01)]),r.random()*6.28,r.uniform(-.2,.6),.022,.010,0,r.random(),2) for _ in range(26)]
            else: a0=r.random(); [X.leaf(q,a0+j*1.257,.75,.085,.042,1.0,r.random(),4,.5) for j in range(5)]
        X.V and X.obj("ptl",P_(k+"p",pc,.55),c); Y.V and Y.obj("cl",P_(k+"c",cc,.6),c)
    for i in range(3): bush("hib",i,420,.10,12,(0.72,0.015,0.03),(.8,.6,.1),False); bush("lan",i,520,.075,26,(0,0,0),(0.85,0.46,0.02),True); bush("pnk",i,480,.08,24,(0,0,0),(0.72,0.05,0.26),True)
    return D
PATH=lambda x: -2.2+2.0*np.sin(np.asarray(x)*.13+.6)
MUSH=[(3.2,4.4,1.0),(8.6,-6.2,.9)]
def put(c,x,l,s,r,z=0): e=bpy.data.objects.new("p",None); e.instance_type="COLLECTION"; e.instance_collection=c; X,Y=pos(x,l); e.location=(float(X),float(Y),z); e.rotation_euler[2]=r.random()*6.28; e.scale=(s,s,s*r.uniform(.9,1.15)); link(e); return e
def mush(x,l,s):
    X,Y=map(float,pos(x,l)); w=P_("msh",(0.78,0.77,0.73),.45); a=np.linspace(0,2*math.pi,65)[:-1]
    def lathe(n,pr,m,**k): grid(n,np.stack([np.stack([X+q*np.cos(a),Y+q*np.sin(a),a*0+z],-1) for q,z in pr]),m,wrap=True,**k)
    f=np.linspace(0,math.pi/2,14); lathe("mc",[(2.0*s*math.sin(q)+.001,2.05+1.25*s*math.cos(q)) for q in f]+[(1.93*s,2.0),(1.86*s,2.07)]+[(1.86*s*math.sin(q)+.001,2.07+1.12*s*math.cos(q)) for q in f[::-1]],w); lathe("ms",[(.16,0),(.14,2.0),(.10,3.0)],w); lathe("mb",[(1.15*s,0),(1.18*s,.42),(1.22*s,.47),(.75*s,.47),(.70*s,.36),(.1,.36)],P_("mbs",(0.50,0.42,0.33),.7,noise=.1,scale=6)); g=P_("gst",(0.055,0.135,0.040),.6,noise=.25,scale=7)
    for k in range(6): t=k*1.047+.3; q=np.linspace(0,math.pi,12); cx,cy=X+2.0*s*math.cos(t),Y+2.0*s*math.sin(t); grid("gs",np.stack([np.stack([cx+.23*math.sin(u)*np.cos(a),cy+.23*math.sin(u)*np.sin(a),.22+.20*math.cos(u)+a*0],-1) for u in q]),g,wrap=True)
def garden(kind):
    r=random.Random(21); D=protos(); x=np.linspace(-23.5,23.5,120); y=PATH(x); so=P_("soil",(0.075,0.052,0.035),.95,noise=.35,scale=5,bump=.7); lx,ll=loop(0.0,SG[1]); X,Y=pos(lx,ll); env.poly("soil",list(zip(X,Y)),-.012,so); pv=NT("ipv"); uv=pv.n("UVMap",uv_map="uv").outputs[0]; b=pv.n("TexBrick",{"Vector":uv,"Color1":(0.40,0.37,0.33,1),"Color2":(0.50,0.47,0.42,1),"Mortar":(0.20,0.18,0.15,1),"Scale":1.0,"Mortar Size":.008,"Brick Width":.4,"Row Height":.4}); pv.bsdf(color=b.outputs["Color"],rough=.55); f=lambda o: np.stack([*pos(x,y+o),x*0+.006],-1); grid("ip",np.stack([f(-1.15),f(1.15)]),pv.m,uv=np.stack([np.c_[x,x*0-1.15],np.c_[x,x*0+1.15]]),flip=True)
    lg=P_("lg",(0.27,0.185,0.115),.85,noise=.3,scale=8)
    for s in(-1,1):   # 丸太の縁
        for q in np.arange(-23,23,.17): X,Y=map(float,pos(q,float(PATH(q))+s*1.24)); h=.20+.10*r.random(); tube("lgx",[(X,Y,-.05),(X,Y,h*.6),(X,Y,h)],.075,lg,8)
    for mx in MUSH: mush(*mx)
    ok=lambda x,l,m: abs(l-PATH(x))>1.35+m and all(math.hypot(x-a,l-b)>2.4*s+m for a,b,s in MUSH) and (abs(x)/23)**4+(l/(13.2 if l<0 else 17.4))**4<1 and math.hypot(x-.35,l+4.1)>1.0+m and not(-3.5<x<2.5 and -7.5<l<-3.6)
    def many(k,n,m,s0,s1,cond=lambda x,l: True):
        c=0
        for _ in range(n*30):
            x,l=r.uniform(-23,23),r.uniform(-13,17)
            if ok(x,l,m) and cond(x,l): put(r.choice(D[k]),x,l,r.uniform(s0,s1),r); c+=1
            if c>=n: return
    many("palm",16,.7,.8,1.15,lambda x,l: abs(x)<19); many("banana",34,.8,.8,1.2); many("monst",150,.35,.7,1.25); many("fern",190,.25,.6,1.1); many("hib",26,.35,.9,1.4,lambda x,l: abs(l-PATH(x))<4); many("lan",16,.35,.8,1.2,lambda x,l: abs(l-PATH(x))<4); many("pnk",18,.35,.8,1.2,lambda x,l: abs(l-PATH(x))<4)
    lf=env.leaf_mat((0.03,0.085,0.015),(0.10,0.21,0.035)); lf.name="itl"; bk=P_("bark",(0.10,0.078,0.058),.9)
    c=bpy.data.collections.new("itree"); env.tree_mesh(r,lf,bk,5.6,c,3800,ls=1.2); [put(c,a,b_,r.uniform(.85,1.05),r) for a,b_ in((-15,9),(-9,-8.5),(-5,11),(6,11),(14,6),(16,-7),(-20,4),(1.5,-9.8))]
    put(D["lan"][0],.35,-4.35,.95,r); put(D["pnk"][1],1.4,-4.1,.8,r); put(D["hib"][0],-.6,-4.0,.75,r); [put(r.choice(D["fern"]),a,b_,.8,r) for a,b_ in((-1.4,-3.75),(2.2,-4.0),(.9,-3.65))]
    env.people([(*map(float,pos(a,b_)),0) for a,b_ in((12.5,-2.2),(13.4,-3.0),(-3.5,4.6),(9.0,-.4))]); X,Y=map(float,pos(0,0)); area((X,Y,7.6),(0,0,0),16,9,1500,(1,.98,.93)); area((X,Y-13.0,3.4),(math.radians(90),0,0),30,5,650,(.92,.97,1))
    for a,b_,z,h,sc_ in((-3.2,-1.2,2.5,.6,1),(4.6,-3.4,2.9,2.0,1),(1.0,1.6,3.3,3.4,1)): fly_at((*map(float,pos(a,b_)),z),h,.5,sc_)
# ---- オオゴマダラ
def wingtex():
    """白い羽に、黒いすじと点。"""
    import cv2
    im=np.zeros((1024,1024,4),np.uint8); F=np.array([(60,560),(200,330),(430,130),(700,40),(900,60),(960,150),(930,300),(820,430),(640,520),(420,580),(200,610)],np.int32); H=np.array([(60,600),(250,590),(470,600),(640,640),(700,740),(660,860),(540,950),(380,960),(230,880),(120,740)],np.int32)
    def smo(P): from scipy.interpolate import splprep,splev; t,_=splprep(np.vstack([P,P[:1]]).T.astype(float),s=0,per=1); return np.stack(splev(np.linspace(0,1,240),t),-1).astype(np.int32)
    for P,cen in((smo(H),(330,700)),(smo(F),(420,390))):
        m=np.zeros((1024,1024),np.uint8); cv2.fillPoly(m,[P],255); c=np.zeros((1024,1024,3),np.uint8); c[:]=(232,236,226); o=np.array((70,580)); d=cv2.distanceTransform(m,cv2.DIST_L2,5)
        for e in P[::13]: q=o+(e-o)*.98; cv2.line(c,tuple(map(int,o+(e-o)*.12)),tuple(map(int,q)),(22,20,20),8,cv2.LINE_AA)
        for e in P[6::13]:
            for k,rr in((.90,13),(.74,19),(.52,14)): q=o+(e-o)*k; cv2.ellipse(c,tuple(map(int,q)),(int(rr*1.5),rr),math.degrees(math.atan2(*(e-o)[::-1])),0,360,(22,20,20),-1,cv2.LINE_AA)
        c[(d<13)&(m>0)]=(20,18,18); im[m>0,:3]=c[m>0]; im[m>0,3]=255
    img=bpy.data.images.new("wing",1024,1024,alpha=True); img.pixels.foreach_set((im[::-1].astype(np.float32)/255).ravel()); img.pack(); return img
def wingmat():
    if "wing" in eb._M: return eb._M["wing"]
    n=NT("wing"); t=n.n("TexImage",{"Vector":n.n("UVMap",uv_map="uv").outputs[0]},image=wingtex()); d=n.n("BsdfDiffuse",{"Color":t.outputs[0]}); l=n.n("BsdfTranslucent",{"Color":t.outputs[0]}); m=n.n("MixShader",{0:.35,1:d.outputs[0],2:l.outputs[0]}); f=n.n("MixShader",{0:t.outputs[1],1:n.n("BsdfTransparent").outputs[0],2:m.outputs[0]}); n.t.links.new(f.outputs[0],n.out.inputs[0]); eb._M["wing"]=n.m; return n.m
def fly_at(p,h,fl,s=1.0,col=None):
    """羽を広げると約14cm。h は向き、fl は羽の角度。"""
    e=link(bpy.data.objects.new("bf",None)); e.location=p; e.rotation_euler=(0,0,h); e.scale=(s,)*3; W=[]
    for k in(-1,1):
        w=link(bpy.data.objects.new("bfw",None)); w.parent=e; w.rotation_euler=(k*fl,0,0); u=np.linspace(0,1,9); U,V=np.meshgrid(u,u,indexing="ij"); P=np.stack([(.56-V)*-.082*1.0+.0,k*U*.078,.006*np.sin(U*3)],-1); P[...,0]=(V-.45)*.082; o=grid("bw",P,wingmat(),uv=np.stack([U,V],-1)); o.parent=w; W.append(w)
    b=P_("bbd",(0.02,0.018,0.016),.6); o=tube("bb",[(-.030,0,0),(-.02,0,0),(.0,0,.001),(.022,0,.002),(.030,0,.002)],np.array([.0012,.0035,.0042,.0040,.0024]),b,10); o.parent=e
    for k in(-1,1): o=tube("ba",[(.030,0,.003),(.040,k*.006,.009),(.050,k*.013,.013)],.0004,b,5,cap=False); o.parent=e
    for q in bpy.context.scene.objects:
        if q.name.startswith(("bbc","bac")) and q.parent is None: q.parent=e
    return e,W
def flights(kps,n0,sm):
    """花のまわりを舞うオオゴマダラ。"""
    B=np.array(pos(.35,-4.35)); z=1.32
    K=[((-.26,.10,.24),(-.07,.0,.04),.3,0.0),((.24,.02,.26),(.10,.0,.10),2.2,1.3),((.0,-.10,-.165),(.0,-.10,-.165),1.9,2.1)]
    for i,(a,b,h,ph) in enumerate(K):
        e,W=fly_at((0,0,0),h,.5)
        for f in range(-1,n0+1):
            t=f/kps; u=sm(t/4.2) if i<2 else 0; p=np.array(a)*(1-u)+np.array(b)*u; amp=(1-u*.6) if i<2 else .0; p=p+amp*np.array([.05*math.sin(t*1.9+ph),.05*math.cos(t*1.5+ph),.03*math.sin(t*3.1+ph)]); e.location=(B[0]+p[0],B[1]+p[1],z+p[2]); e.rotation_euler=(.12*math.sin(t*2+ph),-.18,h+.5*math.sin(t*.9+ph)*amp); fl=(.42+.62*math.sin(t*(11 if i<2 else 2.2)+ph)) if i<2 else .75+.35*math.sin(t*2.4); e.keyframe_insert("location",frame=f+1); e.keyframe_insert("rotation_euler",frame=f+1)
            for k,w in zip((-1,1),W): w.rotation_euler=(k*fl,0,0); w.keyframe_insert("rotation_euler",frame=f+1)
if __name__=="__main__":
    import json; d=deckline(); json.dump(dict(x=np.linspace(-84.5,84.5,700).tolist(),deck=d.tolist()),open(os.path.join(_H,"deck.json"),"w"))
