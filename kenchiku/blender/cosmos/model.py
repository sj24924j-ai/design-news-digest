"""9本目 みんなの森 ぎふメディアコスモス：波打つヒノキの格子屋根と、天井から下がる11個の「グローブ」。写真を見て似せた形で、図面どおりではない。
座標：正面（広場がわ・南）が -y、東西が x。1階の床 z=0、2階の床 z=ZF。屋根は 90m×80m。"""
import math,random,os,sys
import numpy as np
from common import *
import env
import importlib.util as _iu
_H=os.path.dirname(os.path.abspath(__file__))
def _load(n): s=_iu.spec_from_file_location(n+"_m",os.path.join(_H,"..",n,"model.py")); m=_iu.module_from_spec(s); s.loader.exec_module(m); return m
eb=_load("ebetsu"); P_,E_,area=eb.P_,eb.E_,eb.area
ZF=5.6; ZR=11.0; LX,LY=45.0,40.0; WX,WY=42.0,37.0; RIM=2.55
# (x, y, 半径, もよう, 床の色)
def _g(u,v,R,k,c): return (-WX+84*u,WY-74*v,R,k,c)
GL=[_g(.26,.13,7.0,"hexband","wood"),_g(.53,.17,5.5,"dots","grey"),_g(.80,.22,5.0,"tri","wood"),_g(.37,.33,4.5,"stripe","blue"),_g(.20,.46,5.0,"diamond","grey"),_g(.63,.43,6.0,"flower","wood"),
    _g(.40,.55,7.0,"circle","yellow"),_g(.81,.55,7.0,"wave","green"),_g(.54,.74,5.5,"zigzag","red"),_g(.14,.80,5.0,"clover","wood"),_g(.38,.86,4.5,"check","grey")]
MH=lambda R: 1.9+R*.30
MOUND=[(x,y,R*1.28+3.0,MH(R)) for x,y,R,_,_ in GL]+[(25,-38,14.5,3.6),(-28,-41,12.5,2.6)]
TC=(25.0,-37.0,10.0)   # 2階のテラス（まるくへこむ）
def RZ(x,y):
    """屋根の下がわの高さ。"""
    x,y=np.asarray(x,float),np.asarray(y,float); z=np.zeros(np.broadcast(x,y).shape)
    for a,b,w,h in MOUND: r=np.hypot(x-a,y-b)/w; z=np.maximum(z,0)+np.where(r<1,h*np.cos(np.minimum(r,1)*math.pi/2)**2,0)*(1-np.clip(z/6,0,1)*.6)
    return ZR+z
def begin(): eb.begin(); eb._S.clear(); _B.clear(); _T.clear()
_B={}
def hinoki(name="hin",dark=.66,red=.86):
    if name in eb._M: return eb._M[name]
    n=NT(name); uv=n.n("UVMap",uv_map="uv").outputs[0]; r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="tint").outputs["Color"]}).outputs[0]; g=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":uv,"Scale":(.7,16,1)}).outputs[0],"Scale":1.5,"Detail":6.0,"Distortion":.5}).outputs[0]
    c=n.ramp(g,[(.3,tuple(q*dark for q in(.40,.215*red,.095*red))),(.7,tuple(q*dark for q in(.60,.365*red,.185*red)))]); n.bsdf(color=n.mix(1.0,c,n.ramp(r,[(0,(.78,.76,.74)),(1,(1.14,1.12,1.08))]),"MULTIPLY"),rough=.55,spec=.3); eb._M[name]=n.m; return n.m
# ---- 屋根
PITCH=.50
def strips(k,box,z0=0.0,h=.30,w=.115,step=.62,zf=RZ,mask=None,pitch=PITCH):
    """k 番目の向きの細長い木の帯を、屋根の曲面にそわせて全部つくる。戻り値は頂点・面・uv・色。"""
    a=k*math.pi/3; d=np.array([math.cos(a),math.sin(a)]); n=np.array([-d[1],d[0]]); x0,x1,y0,y1=box; C=np.array([(x,y) for x in(x0,x1) for y in(y0,y1)]); s=C@d; q=C@n; Q=np.arange(math.ceil(q.min()/pitch)*pitch,q.max(),pitch); S=np.arange(s.min(),s.max()+step,step); rng=np.random.default_rng(k+3); V=[];F=[];U=[];T=[]; b=0
    for v in Q:
        P=S[:,None]*d+v*n; ok=(P[:,0]>x0)&(P[:,0]<x1)&(P[:,1]>y0)&(P[:,1]<y1)
        if mask is not None: ok&=mask(P[:,0],P[:,1])
        i=np.nonzero(ok)[0]
        if len(i)<2: continue
        for run in np.split(i,np.nonzero(np.diff(i)>1)[0]+1):
            if len(run)<2: continue
            p=P[run]; m=len(run); R=[]
            for o,zz in((-w/2,0),(w/2,0),(w/2,h),(-w/2,h)): g=p+n*o; R.append(np.c_[g,zf(p[:,0],p[:,1])+z0+zz])
            V.append(np.stack(R,1).reshape(-1,3)); j=np.arange(m-1)[:,None]*4+b; e=np.arange(4)[None]; F.append(np.stack([j+e,j+4+e,j+4+(e+1)%4,j+(e+1)%4],-1).reshape(-1,4)); F.append(np.array([[b,b+1,b+2,b+3],[b+4*m-1,b+4*m-2,b+4*m-3,b+4*m-4]])); U.append(np.stack([np.repeat(S[run],4),np.tile([0,w,w+h,2*w+h],m)+v*7.3],-1)); t=rng.random(); T.append(np.full((4*m,4),t)); b+=4*m
    return np.concatenate(V),np.concatenate(F),np.concatenate(U),np.concatenate(T)
def npmesh(name,V,F,mat,uv=None,tint=None,smooth=False):
    me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set("co",np.asarray(V,np.float32).ravel()); k=F.shape[1]; me.loops.add(len(F)*k); me.loops.foreach_set("vertex_index",F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start",np.arange(0,len(F)*k,k,dtype=np.int32))
    if uv is not None: l=me.uv_layers.new(name="uv"); l.data.foreach_set("uv",uv[F.ravel()].astype(np.float32).ravel())
    if tint is not None: t=me.attributes.new("tint","FLOAT_COLOR","POINT"); t.data.foreach_set("color",tint.astype(np.float32).ravel())
    me.polygons.foreach_set("use_smooth",np.full(len(F),smooth)); me.materials.append(mat); me.update(calc_edges=True); return link(bpy.data.objects.new(name,me))
def nohole(x,y):
    ok=np.ones(x.shape,bool)
    for a,b,Q,_,_ in GL: ok&=np.hypot(x-a,y-b)>Q*.205
    return ok
def eye(i,e=9.0,night=False):
    """かさのてっぺんの丸い天窓。6枚のガラス。"""
    x,y,Q,_,_=GL[i]; z=float(RZ(x,y))+.42; r=Q*.215; a=np.linspace(0,2*math.pi,49); disc(x,y,z,r,E_("eye",(.80,.93,1.0),e) if not night else E_("eyen",(.10,.16,.32),1.0),48); d=P_("eyed",(.16,.17,.18),.4,.5); B=Boxes(); [rod(B,(x,y,z-.10),(x+r*math.cos(q),y+r*math.sin(q),z-.10),.09,.10) for q in np.arange(6)*math.pi/3+.2]; B.obj("eyb",d); disc(x,y,z-.17,Q*.035,d,24); grid("eyr",np.stack([np.stack([x+Q*k*np.cos(a),y+Q*k*np.sin(a),a*0+z-h],-1) for k,h in((.205,.02),(.205,.62))]),P_("eyw",(.80,.81,.80),.5))
def lattice(box=(-LX,LX,-LY,LY),mask=None,step=.62):
    mask=mask or nohole
    for k in range(3): V,F,U,T=strips(k,box,z0=.02*k,mask=mask,step=step); npmesh("lat",V,F,hinoki(),U,T)
def lightpatch(x,y):
    """かさの真上だけ、屋根が白く透ける。"""
    r=np.full(np.broadcast(x,y).shape,9.0)
    for a,b,R,_,_ in GL: r=np.minimum(r,np.hypot(x-a,y-b)/(R*.62))
    return np.clip((1.06-r)/.10,0,1)
def deckabove(box=(-LX,LX,-LY,LY),e=5.0,half=False,night=False):
    """格子の上の板。まん中は光を通す。"""
    X=np.arange(box[0],box[1]+.01,.45); Y=np.arange(box[2],box[3]+.01,.45); XX,YY=np.meshgrid(X,Y,indexing="ij"); t=lightpatch(XX,YY); n=NT("dk"); a=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="tint").outputs["Color"]}).outputs[0]; n.bsdf(color=n.mix(a,(.20,.105,.05),(.85,.85,.82)),rough=.8,emit=(.92,.97,1.0) if not night else (1,.78,.5),estr=n.math("MULTIPLY",a,e)); n.m.cycles.emission_sampling="NONE"; return grid("dk",np.stack([XX,YY,RZ(XX,YY)+.36],-1),n.m,attr=np.repeat(t[...,None],4,-1))
def rooftop(night=False,box=(-LX,LX,-LY,LY)):
    """上から見た屋根：白い円と、黒い板。"""
    X=np.arange(box[0],box[1]+.01,.3); Y=np.arange(box[2],box[3]+.01,.3); XX,YY=np.meshgrid(X,Y,indexing="ij"); d=np.full(XX.shape,9.0); qx,qy=np.round(XX/1.2)*1.2,np.round(YY/.9)*.9
    for x,y,w,_ in MOUND: d=np.minimum(d,np.hypot(qx-x,qy-y)/(w*.90))
    blk=(d>1)&(np.abs(XX)<LX-3.2)&(np.abs(YY)<LY-3.0); n=NT("rt"); uv=n.n("NewGeometry").outputs["Position"]; a=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="tint").outputs["Color"]}).outputs[0]; k=n.math("GREATER_THAN",a,.5); b=n.n("TexBrick",{"Vector":uv,"Color1":(.022,.026,.038,1),"Color2":(.030,.035,.050,1),"Mortar":(.10,.105,.12,1),"Scale":1.0,"Mortar Size":.03,"Brick Width":1.2,"Row Height":.9},offset=0.0); s=n.n("TexNoise",{"Vector":uv,"Scale":.5,"Detail":7.0}).outputs[0]
    n.bsdf(color=n.mix(k,n.ramp(s,[(.3,(.58,.58,.57)),(.7,(.70,.70,.69))]),b.outputs["Color"]),rough=n.mix(k,(.6,.6,.6),(.42,.42,.42)),spec=.22); grid("rt",np.stack([XX,YY,RZ(XX,YY)+.52],-1),n.m,attr=np.repeat(blk[...,None].astype(float),4,-1))
    ed=P_("edge",(.56,.56,.55),.45,.2)
    for P in(np.c_[X,X*0+box[2]],np.c_[X,X*0+box[3]],np.c_[Y*0+box[0],Y],np.c_[Y*0+box[1],Y]): z=RZ(P[:,0],P[:,1]); grid("eg",np.stack([np.c_[P,z-.02],np.c_[P,z+.60]]),ed)
    g=P_("sk",(.16,.40,.37),.12,spec=.8) if not night else E_("skn",(1,.78,.46),5.0)
    for x,y,R,_,_ in GL: skylight(x,y,R,g)
def skylight(x,y,R,g,open_=0.0):
    z=float(RZ(x,y))+.55; fr=P_("alu",(.60,.61,.61),.35,.6); a=np.arange(6)*math.pi/3
    for r0,r1,h0,h1 in((R*.34,R*.30,.0,.55),): grid("sk",np.stack([np.stack([x+r*np.cos(a),y+r*np.sin(a),a*0+z+h],-1) for r,h in((r0,h0),(r1,h1))]),fr,wrap=True,smooth=False)
    r1=R*.30; P=[(x+r1*math.cos(q),y+r1*math.sin(q),z+.55) for q in a]; c=(x,y,z+.95)
    for i in range(6): mesh_obj("sg",[P[i],P[(i+1)%6],c],[(0,1,2)],g)
    B=Boxes(); [rod(B,p,c,.09) for p in P]; [rod(B,P[i],P[(i+1)%6],.12) for i in range(6)]; B.obj("sf",fr)
# ---- グローブ（天井から下がる、大きなかさ）
PR=[(1.0,0),(1.012,.05),(1.012,.14),(.985,.26),(.93,.38),(.84,.50),(.72,.605),(.585,.69),(.45,.755),(.335,.81),(.255,.865),(.215,.92),(.20,1.0)]
def prof(R,H,m=60):
    p=np.array(PR); s=np.r_[0,np.cumsum(np.hypot(*(np.diff(p,axis=0)*[R,H]).T))]; u=np.linspace(0,s[-1],m)
    from scipy.interpolate import PchipInterpolator as Q
    return Q(s,p[:,0])(u)*R,Q(s,p[:,1])(u)*H,s[-1]
def ptn(k,th,s,R,S):
    """もよう。1=厚い（暗い）所。"""
    n=max(6,int(round(2*math.pi*R/3.0))); f=(th/(2*math.pi)*n)%1; u=(f-.5)*2; v=s/3.0; w=(v%1-.5)*2; low=s<S*.60
    if k=="hexband": return (np.floor(s/1.0)%2<1)
    if k=="stripe": return (np.floor(s/.62)%2<1)&(s<S*.72)
    if k=="wave": return (np.sin(s*3.4+1.5*np.sin(th*n))>0.05)&(s<S*.66)
    if k=="zigzag": return (((s+np.abs(u)*1.1)/1.1)%1<.5)&(s<S*.62)
    if k=="circle": return (np.hypot(u*1.5,s-2.1)<1.22)&~(np.hypot(u*1.5,s-2.1)<.55)|(np.hypot((1-np.abs(u))*1.5,s-4.3)<.7)
    if k=="dots": return (np.hypot(((f*2)%1-.5)*1.5,((s/1.5+np.floor(f*2)*.5)%1-.5)*1.5)<.50)&low
    if k=="tri": return (np.abs(((f*2)%1-.5)*2)<(s/1.3)%1)&low
    if k=="diamond": return ((np.abs(u)+np.abs(w))%.8<.42)&low
    if k=="check": return ((np.floor(f*4)+np.floor(s/.8))%2<1)&low
    a=np.arctan2(s-2.2,u*1.5); r=np.hypot(u*1.5,s-2.2); p=(5,4)[k=="clover"]
    return (r<.62+.55*np.abs(np.cos(a*p/2)))|((np.hypot((1-np.abs(u))*1.5,s-3.9)<.6))
_T={}
def globetex(k,R,H):
    """六角や丸のうすい布を1枚ずつ貼った、ドームの絵。"""
    if (k,R) in _T: return _T[k,R]
    rr,_,S=prof(R,H,400); NW,NH=3200,max(640,int(3200*S/(2*math.pi*R))); a=.40 if R>4.6 else .36; th=(np.arange(NW)+.5)/NW*2*math.pi; ss=(np.arange(NH)+.5)/NH*S; out=np.zeros((NH,NW),np.float32); dy=a*.866; rng=np.random.default_rng(7); K=int(S/dy)+2; tone=[]
    cell=[]
    for j in range(K): sj=j*dy; rj=np.interp(min(sj,S),np.linspace(0,S,400),rr); nj=max(8,int(round(2*math.pi*rj/a))); cell.append((sj,rj,nj)); c=(np.arange(nj)+.5*(j%2))/nj*2*math.pi; tone.append(np.where(ptn(k,c%(2*math.pi),np.full(nj,sj),R,S),.42,.92)+rng.normal(0,.03,nj))
    for i,s in enumerate(ss):
        j0=int(round(s/dy)); best=np.full(NW,9.0); val=np.ones(NW)
        for j in(j0-1,j0,j0+1):
            if not 0<=j<K: continue
            sj,rj,nj=cell[j]; q=th/(2*math.pi)*nj-.5*(j%2); c=np.round(q); d=np.hypot((q-c)*2*math.pi*rj/nj,s-sj); m=d<best; best=np.where(m,d,best); val=np.where(m,tone[j][c.astype(int)%nj],val)
        out[i]=np.where(best<a*.485,val,1.25)
    ribs=np.zeros_like(out); nr=16 if R>5.2 else 12
    r_=np.interp(ss,np.linspace(0,S,400),rr); d=np.abs(((th[None]/(2*math.pi)*nr+.5)%1-.5)/nr*2*math.pi*r_[:,None]); out=np.where(d<.018,.12,out)
    for q in(.012,.22,.42,.60,.76,.90): out[np.abs(ss-q*S)<.022]=.12
    im=bpy.data.images.new("gt"+k,NW,NH,alpha=False,float_buffer=False); px=np.ones((NH,NW,4),np.float32); px[...,:3]=np.clip(out/1.25,0,1)[...,None]; im.colorspace_settings.name="Non-Color"; im.pixels.foreach_set(px.ravel()); im.pack(); _T[k,R]=im; return im
def globemat(k,R,H,warm=0.0):
    n=NT("gb"+k); uv=n.n("UVMap",uv_map="uv").outputs[0]; t=n.n("TexImage",{"Vector":uv}); t.image=globetex(k,R,H); v=t.outputs[0]; q=n.n("SeparateColor",{"Color":v}).outputs[0]
    c=n.ramp(q,[(0.0,(.05,.05,.05)),(.15,(.10,.10,.10)),(.34,(.33,.32,.30)),(.74,(.74,.735,.71)),(.86,(.86,.86,.84)),(1.0,(.93,.93,.92))]); d=n.n("BsdfDiffuse",{"Color":c}); tr=n.n("BsdfTranslucent",{"Color":n.mix(1.0,c,(1.0,.98,.95),"MULTIPLY")}); m=n.n("MixShader",{0:.60,1:d.outputs[0],2:tr.outputs[0]}); hole=n.n("BsdfTransparent",{"Color":(1,1,1,1)}); o=n.n("MixShader",{0:n.math("MULTIPLY",n.math("GREATER_THAN",q,.95),.34),1:m.outputs[0],2:hole.outputs[0]}).outputs[0]
    if warm: e=n.n("Emission",{"Color":n.mix(1.0,c,(1,.70,.38),"MULTIPLY"),"Strength":warm}); o=n.n("AddShader",{0:o,1:e.outputs[0]}).outputs[0]
    n.t.links.new(o,n.out.inputs[0]); n.m.cycles.emission_sampling="NONE"; return n.m
def GH(x,y): return float(RZ(x,y))-(ZF+RIM)+.1
def globe(i,warm=0.0,arc=None,zoff=0.0,light=1.0,lamp=True):
    """arc=(始,終) を渡すと、切った断面用に一部だけ作る。"""
    x,y,R,k,_=GL[i]; H=GH(x,y); r,h,S=prof(R,H); n=193; a=np.linspace(*(arc or (0,2*math.pi)),n); z0=ZF+RIM+zoff
    P=np.stack([np.stack([x+q*np.cos(a),y+q*np.sin(a),a*0+z0+hh],-1) for q,hh in zip(r,h)]); U=np.stack([np.stack([a/(2*math.pi),a*0+v],-1) for v in np.linspace(0,1,len(r))]); grid("gb",P,globemat(k,R,H,warm),uv=U); dk=P_("ringd",(.10,.085,.07),.45,.3)
    if not arc: tube("rimt",np.stack([x+R*np.cos(a),y+R*np.sin(a),a*0+z0],-1),.028,dk,8,cap=False)
    if lamp: ring(x,y,z0+.42,R*.43,arc,dk)
    if light: area((x,y,z0+H*.93),(0,0,0),R*.36,R*.36,light*150*(R/7)**2,(.95,.98,1) if not warm else (1,.76,.46))
def ring(x,y,z,r,arc,dk,w=.36,e=9.0):
    a=np.linspace(*(arc or (0,2*math.pi)),97); f=lambda q,h: np.stack([x+q*np.cos(a),y+q*np.sin(a),a*0+z+h],-1); grid("rl",np.stack([f(r-w,0),f(r-w,.14),f(r,.14),f(r,0)]),dk,smooth=False); grid("rle",np.stack([f(r-w,.0),f(r,.0)]),P_("ringu",(.22,.19,.16),.5),smooth=False); grid("rld",np.stack([f(r-w*.62,-.006),f(r-w*.38,-.006)]),E_("rlem",(1,.88,.70),e),smooth=False)
    B=Boxes(); [rod(B,(x+(r-w/2)*math.cos(q),y+(r-w/2)*math.sin(q),z+.1),(x+.7*math.cos(q),y+.7*math.sin(q),z+3.4),.012) for q in a[:-1:16]]; B.obj("rw",dk)
# ---- 2階の床・家具
def floormat():
    if "ccf" in eb._M: return eb._M["ccf"]
    n=NT("ccf"); p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":.42,"Detail":9.0,"Roughness":.70,"Distortion":.8}).outputs[0]; b=n.n("TexBrick",{"Vector":p,"Color1":(1,1,1,1),"Color2":(1,1,1,1),"Mortar":(.45,.45,.45,1),"Scale":1.0,"Mortar Size":.005,"Brick Width":5.0,"Row Height":5.0},offset=0.0)
    n.bsdf(color=n.mix(1.0,n.ramp(t,[(.28,(.205,.165,.125)),(.5,(.30,.25,.195)),(.72,(.39,.335,.27))]),b.outputs["Color"],"MULTIPLY"),rough=n.math("ADD",.12,n.math("MULTIPLY",t,.20)),spec=.55); eb._M["ccf"]=n.m; return n.m
CARP=dict(yellow=(.36,.27,.025),green=(.10,.25,.045),red=(.36,.07,.04),blue=(.06,.13,.20),grey=(.16,.155,.15))
def disc(x,y,z,r,m,n=96): a=np.linspace(0,2*math.pi,n,endpoint=False); return env.poly("dc",[(x+r*math.cos(q),y+r*math.sin(q)) for q in a],z,m)
def rug(c):
    if c=="wood":
        if "rgw" in eb._M: return eb._M["rgw"]
        n=NT("rgw"); p=n.n("NewGeometry").outputs["Position"]; b=n.n("TexBrick",{"Vector":p,"Color1":(.40,.225,.105,1),"Color2":(.50,.30,.15,1),"Mortar":(.17,.09,.04,1),"Scale":1.0,"Mortar Size":.002,"Brick Width":1.8,"Row Height":.12}); n.bsdf(color=b.outputs["Color"],rough=.32); eb._M["rgw"]=n.m; return n.m
    return P_("rug"+c,CARP[c],.95,noise=.18,scale=40,bump=.3)
def bay(v,w=1.0,h=1.16):
    """低い本棚の1区画（両面）。"""
    if v in _B: return _B[v]
    r=random.Random(v*13+1); co=bpy.data.collections.new(f"bay{v}"); S=Boxes(); K=Boxes(); T=Boxes(); S.add((0,0,h/2),(w,.018,h)); [S.add((s*w/2,0,h/2),(.022,.56,h)) for s in(-1,1)]; [S.add((0,0,z),(w,.55,.022)) for z in(.09,.45,.81)]; T.add((0,0,h+.02),(w+.02,.62,.04))
    for s in(-1,1):
        for z in(.10,.46,.82):
            q=.03; hb=r.uniform(.2,.28); cb=r.random(); wb=.02
            while q<w-.04:
                if r.random()<.22: hb=r.uniform(.19,.29); cb=r.random(); wb=r.uniform(.012,.036)
                if r.random()<.03: q+=r.uniform(.05,.2); continue
                hh=hb*r.uniform(.96,1)
                if q+wb>w-.03: break
                K.add((s*(q+wb/2-w/2),-s*.155,z+.01+hh/2),(wb*.94,.19,hh),rot=None if s>0 else math.pi,col=(cb if r.random()<.6 else r.random(),r.random(),r.random(),1)); q+=wb
    S.obj("bs",P_("shg",(.42,.42,.40),.5,.1),co); K.obj("bb",eb.M("book"),co); T.obj("bt",oak(),co); _B[v]=co; return co
def oak():
    if "oak" in eb._M: return eb._M["oak"]
    n=NT("oak"); g=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":n.n("TexCoord").outputs["Object"],"Scale":(1.2,14,14)}).outputs[0],"Scale":1.6,"Detail":7.0,"Distortion":.6}).outputs[0]; n.bsdf(color=n.ramp(g,[(.3,(.42,.25,.115)),(.7,(.60,.40,.21))]),rough=.38); eb._M["oak"]=n.m; return n.m
def inst(co,p,rot,s=1.0): e=bpy.data.objects.new("i",None); e.instance_type="COLLECTION"; e.instance_collection=co; e.location=p; e.rotation_euler[2]=rot; e.scale=(s,s,s); link(e); return e
def free(x,y,m=.4,skip=-1):
    if abs(x)>WX-1.6 or abs(y)>WY-1.6 or math.hypot(x-TC[0],y-TC[1])<TC[2]+1.4: return False
    return all(math.hypot(x-a,y-b)>R+m for i,(a,b,R,_,_) in enumerate(GL) if i!=skip)
KEEP=[]   # カメラと人の通り道 (x,y,半径)
def arcs(z,only=None):
    """かさを中心に、輪のようにならぶ本棚。"""
    r=random.Random(8)
    for i,(x,y,R,_,_) in enumerate(GL):
        if only and i not in only: continue
        for q,(d,gap) in enumerate(((1.5,.9),(3.5,1.3))):
            rr=R+d; n=int(2*math.pi*rr/1.04); ph=r.random()*6.28
            for j in range(n):
                a=j/n*2*math.pi; px,py=x+rr*math.cos(a),y+rr*math.sin(a); g=((a-ph)%(math.pi*2/3))*rr
                if g<gap+1.2 or not free(px,py,1.2 if q==0 else 1.3): continue
                if any(math.hypot(px-o[0],py-o[1])<R2+(1.9 if i>k else .0) for k,o in enumerate(GL) for R2 in[o[2]+1.1] if k!=i): continue
                if any(math.hypot(px-u,py-v)<w for u,v,w in KEEP): continue
                if any(math.hypot(px-u,py-v)<1.05 for u,v in _P): continue
                _P.append((px,py)); inst(bay(r.randrange(5)),(px,py,z),a+math.pi/2)
_P=[]
def lampcone(B,x,y,z,s=1.0):
    a=np.linspace(0,2*math.pi,33)[:-1]; m=P_("sh2",(.86,.82,.74),.8) ; m=E_("shd",(1,.83,.58),2.6); grid("cone",np.stack([np.stack([x+q*np.cos(a),y+q*np.sin(a),a*0+z+h],-1) for q,h in((.17*s,.34*s),(.10*s,.56*s))]),m,wrap=True); B.add((x,y,z+.22*s),(.018,.018,.44*s)); B.add((x,y,z+.008),(.13,.13,.016))
def chair(B,x,y,z,a):
    """a = 机の向き。"""
    R=Matrix.Rotation(a,3,'Z'); q=lambda u,v,w: tuple(R@Vector((u,v,w))+Vector((x,y,z))); B.add(q(0,0,.43),(.43,.43,.035),rot=a); B.add(q(-.20,0,.68),(.03,.42,.22),rot=a); [B.add(q(u*.18,v*.18,.21 if u>0 else .34),(.03,.03,.42 if u>0 else .68),rot=a) for u in(-1,1) for v in(-1,1)]
def arctable(x,y,z,r0,r1,m,segs,h=.71):
    for a0,a1 in segs:
        a=np.linspace(a0,a1,max(6,int((a1-a0)*14))); f=lambda q,w: np.stack([x+q*np.cos(a),y+q*np.sin(a),a*0+z+w],-1); grid("at",np.stack([f(r0,h),f(r1,h),f(r1,h-.05),f(r0,h-.05),f(r0,h)]),m,smooth=False); [mesh_obj("ate",[tuple(f(q,w)[k]) for q,w in((r0,h),(r1,h),(r1,h-.05),(r0,h-.05))],[(0,1,2,3)],m) for k in(0,-1)]
def readglobe(i,z):
    """丸い机を何重にも置いた席。"""
    x,y,R,_,_=GL[i]; r=random.Random(i); w=oak(); L=Boxes(); C=Boxes(); K=Boxes(); T=2*math.pi
    for r0,r1,segs,n,side in((1.15,1.85,[(0,T*.97)],7,1),(R*.57,R*.57+.8,[(T*.04,T*.44),(T*.54,T*.96)],22,0)):
        arctable(x,y,z,r0,r1,w,segs); rm=(r0+r1)/2
        for a0,a1 in segs:
            for a in np.linspace(a0+.08,a1-.08,max(3,int((a1-a0)*rm/1.5))): L.add((x+rm*math.cos(a),y+rm*math.sin(a),z+.33),(.09,.09,.66))
            m=max(2,int((a1-a0)*rm/1.7))
            for j in range(m): a=a0+(j+.5)*(a1-a0)/m; lampcone(L,x+(rm+.05)*math.cos(a),y+(rm+.05)*math.sin(a),z+.71,1.25)
        for j in range(n):
            a=(j+.5)/n*T
            if not any(a0+.05<a<a1-.05 for a0,a1 in segs): continue
            for s in((1,) if side else (-1,1)):
                if r.random()<.22: continue
                q=(r1+.32) if s>0 else (r0-.32); chair(C,x+q*math.cos(a),y+q*math.sin(a),z,a+(math.pi if s>0 else 0))
            if r.random()<.6: K.add((x+rm*math.cos(a+.05),y+rm*math.sin(a+.05),z+.725),(.2,.28,.025),rot=a+r.uniform(-.5,.5),col=(r.random(),r.random(),r.random(),1))
    L.obj("rgl",P_("leg",(.30,.30,.29),.4,.5)); C.obj("rgc",w); K.obj("rgk",eb.M("book"))
def meadow():
    n=NT("mdw"); p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":.55,"Detail":3.0,"Distortion":.8}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":55.0,"Detail":4.0}).outputs[0]; n.bsdf(color=n.mix(1.0,n.ramp(t,[(.32,(.060,.125,.040)),(.46,(.105,.190,.055)),(.58,(.185,.250,.070)),(.72,(.090,.170,.075))]),n.ramp(f,[(.3,(.72,.72,.72)),(.7,(1.2,1.2,1.2))]),"MULTIPLY"),rough=.96,spec=.1,normal=n.n("Bump",{"Height":f,"Strength":.8,"Distance":.02}).outputs[0]); return n.m
def kidglobe(i,z):
    """緑の草原のようなじゅうたん。ゆるい起伏と、小さな本だな。"""
    x,y,R,_,_=GL[i]; a=np.linspace(0,2*math.pi,97); q=np.linspace(0,1,34); A,Q=np.meshgrid(a,q); X,Y=Q*R*.93*np.cos(A),Q*R*.93*np.sin(A); h=lambda X,Y: .46*np.exp(-(((X-1.9)/1.6)**2+((Y-1.7)/1.5)**2))+.34*np.exp(-(((X+2.6)/1.5)**2+((Y+.4)/1.7)**2))+.30*np.exp(-(((X-.9)/1.4)**2+((Y+3.0)/1.2)**2)); Z=h(X,Y)*np.clip((1-Q)*5,0,1)+.03*np.clip((1-Q)*30,0,1); grid("kg",np.stack([x+X,y+Y,z+.012+Z],-1),meadow()); r=random.Random(4)
    kh=lambda u,v: z+.03+float(h(np.array(u),np.array(v))); K=Boxes()
    for _ in range(16): u,v=r.uniform(-3.8,3.8),r.uniform(-3.8,3.8); K.add((x+u,y+v,kh(u,v)+.02),(.24,.30,.02),rot=r.random()*6,col=(r.random(),r.random(),r.random(),1))
    K.obj("kk",eb.M("book"))
    for u,v,c,s in((-1.2,1.9,(.55,.09,.05),.42),(3.7,-.7,(.60,.36,.04),.36),(-3.6,-2.6,(.10,.20,.42),.38),(2.6,3.1,(.62,.60,.55),.36)):
        t=np.linspace(0,2*math.pi,33)[:-1]; b=kh(u,v)-.03; grid("pf",np.stack([np.stack([x+u+s*k*np.cos(t),y+v+s*k*np.sin(t),t*0+b+w],-1) for k,w in((.7,.02),(.95,.10),(1.0,.22),(.93,.34),(.7,.42),(.02,.44))]),P_("pf"+str(c),c,.85),wrap=True)
    D=[(x+(R-.55)*math.cos(t),y+(R-.55)*math.sin(t),t) for t in np.linspace(.3,2.8,9)]
    for px,py,t in D: inst(bay(r.randrange(5)),(px,py,z),t+math.pi/2,.72)
    return kh
def sofaglobe(i,z):
    """輪の形の木のベンチと、丸い机。"""
    x,y,R,_,_=GL[i]; w=oak(); T=2*math.pi; f=P_("cush",(.30,.25,.19),.9,noise=.08,scale=30); s=[(T*.06,T*.42),(T*.56,T*.92)]; arctable(x,y,z,R*.62,R*.62+.75,f,s,.42); arctable(x,y,z,R*.62+.62,R*.62+.86,w,s,.78); B=Boxes(); L=Boxes()
    for a0,a1 in s:
        for a in np.linspace(a0+.1,a1-.1,8): B.add((x+(R*.62+.35)*math.cos(a),y+(R*.62+.35)*math.sin(a),z+.19),(.5,.08,.36),rot=a)
    for u,v,q in((-1.0,.5,.62),(1.1,-.6,.5)): disc(x+u,y+v,z+.55,q,w,48); B.add((x+u,y+v,z+.27),(.10,.10,.54)); lampcone(L,x+u,y+v,z+.55,1.1)
    B.obj("sbl",w); L.obj("sll",P_("leg",(.30,.30,.29),.4,.5))
def showglobe(i,z):
    x,y,R,_,_=GL[i]; r=random.Random(i)
    for a in np.arange(-.9,1.0,.32): inst(bay(r.randrange(5)),(x+2.0*math.cos(a),y+2.0*math.sin(a),z),a+math.pi/2,.85)
    for a in np.arange(2.3,4.2,.34): inst(bay(r.randrange(5)),(x+2.4*math.cos(a),y+2.4*math.sin(a),z),a+math.pi/2,.85)
    B=Boxes(); [B.add((x+u,y+v,z+.2),(1.3,.6,.4),rot=q) for u,v,q in((-.3,3.0,.1),(.2,-3.1,.3),(3.6,.2,1.5))]; B.obj("bnc",oak())
KIND={0:"show",1:"read",2:"sofa",3:"read",4:"sofa",5:"show",6:"read",7:"kid",8:"sofa",9:"show",10:"read"}
def columns(z,only=None):
    B=[]; r=random.Random(3); m=P_("col",(.74,.74,.73),.4)
    for x in np.arange(-36,37,9.0):
        for y in np.arange(-31.5,32,9.0):
            if not free(x,y,.9) or (only and not only(x,y)): continue
            if any(math.hypot(x-u,y-v)<w for u,v,w in KEEP): continue
            _P.append((x,y)); tube("col",[(x,y,z),(x,y,(z+float(RZ(x,y)))/2),(x,y,float(RZ(x,y))+.1)],.115,m,20,cap=False)
def furnish(z=ZF,only=None,detail=None):
    for i,(x,y,R,_,c) in enumerate(GL):
        if only and i not in only: continue
        disc(x,y,z+.008,R*.95,rug(c)); {"read":readglobe,"kid":kidglobe,"sofa":sofaglobe,"show":showglobe}[KIND[i]](i,z)
def slab(ap=True):
    B=Boxes(); B.add((0,0,ZF-.23),(2*WX,2*WY,.44)); B.obj("slb",P_("slb",(.40,.385,.36),.7)); env.poly("flr",[(-WX,-WY),(WX,-WY),(WX,WY),(-WX,WY)],ZF+.001,floormat())
# ---- 外の壁（赤茶色の板とガラス）
RB=lambda: P_("rbr",(.062,.024,.022),.40,.35,noise=.10,scale=2)
def path2f():
    """2階の壁の道すじ（正面右は、まるくへこんだテラス）。"""
    cx,cy,r=TC; d=r; a=np.linspace(math.pi,0,25); P=[(-WX,-WY),(cx-r,-WY)]+[(cx+r*math.cos(q),-WY+r*.92*math.sin(q)) for q in a[1:-1]]+[(cx+r,-WY),(WX,-WY),(WX,WY),(-WX,WY),(-WX,-WY)]; return P
def wallrun(P,z0,top,seed,night=False,allglass=lambda x,y:False,M_=1.5):
    r=random.Random(seed); G=[[],[]]; D=[[],[]]; B=Boxes(); st=P_("mul",(.115,.055,.047),.4,.5); k=0; glass=True; left=0
    def quad(L,a,b,za,zb,ta,tb): n=len(L[0]); L[0].extend([(*a,za),(*b,zb),(*b,tb),(*a,ta)]); L[1].append((n,n+1,n+2,n+3))
    for a,b in zip(P,P[1:]):
        a,b=np.array(a),np.array(b); Ln=np.linalg.norm(b-a); m=max(1,round(Ln/M_)); u=(b-a)/Ln; nn=np.array([u[1],-u[0]]); ang=math.atan2(u[1],u[0])
        for i in range(m):
            p,q=a+(b-a)*i/m,a+(b-a)*(i+1)/m; c=(p+q)/2; tp,tq=float(top(*p)),float(top(*q))
            if left<=0: glass=not glass; left=r.choice((3,4,4,5)) if glass else r.choice((1,2,2))
            left-=1; g=glass or allglass(*c); quad(G if g else D,p,q,z0,z0,tp,tq); w=nn*.10
            B.add((p[0]+w[0],p[1]+w[1],(z0+tp)/2),(.055,.16,tp-z0),rot=ang)
            if Ln>1.6 or i==0:
                for z in np.arange(z0+.12,max(tp,tq),1.02):
                    if z<min(tp,tq): cc=c+nn*(.12 if g else .20); B.add((cc[0],cc[1],z),(Ln/m+.02,.05 if g else .16,.05),rot=ang)
    g=glass_mat("fg",(.70,.84,.83),1.0,.10) if not night else glass_mat("fg",(.92,.95,.93),.5,.03); mesh_obj("fgl",*G,g); D[0] and mesh_obj("fpn",*D,RB()); B.obj("mull",st)
def walls(night=False):
    tr=lambda x,y: math.hypot(x-TC[0],y-TC[1])<TC[2]+.6; wallrun(path2f(),ZF,lambda x,y: RZ(x,y)+.02,5,night,tr); wallrun([(-WX,-WY),(WX,-WY),(WX,WY),(-WX,WY),(-WX,-WY)],0,lambda x,y: ZF-.35,9,night,lambda x,y: y<-WY+.1 and 12<x<38 or abs(x+3)<5 and y<0)
    B=Boxes(); [B.add(c,s) for c,s in(((0,-WY-.12,ZF-.18),(2*WX+.5,.36,.46)),((0,WY+.12,ZF-.18),(2*WX+.5,.36,.46)),((-WX-.12,0,ZF-.18),(.36,2*WY+.5,.46)),((WX+.12,0,ZF-.18),(.36,2*WY+.5,.46)))]; B.add((-3,-WY-3.0,3.6),(13,6.2,.30)); [B.add((x,-WY-5.6,1.8),(.16,.16,3.6)) for x in(-8.6,2.6)]; B.obj("belt",RB())
    R=Boxes(); cx,cy,r=TC; [R.add((x,-WY+.1,ZF+.55),(.035,.035,1.1)) for x in np.arange(cx-r+.2,cx+r,.28)]; R.add((cx,-WY+.1,ZF+1.12),(2*r,.07,.05)); R.obj("trail",P_("mul",(.115,.055,.047),.4,.5)); E=Boxes()
    for x,y in((18,-34),(22.5,-31.5),(27.5,-32.4),(31.5,-34)): disc(x,y,ZF+.72,.42,oak(),32); E.add((x,y,ZF+.36),(.06,.06,.72)); [chair(E,x+.72*math.cos(a),y+.72*math.sin(a),ZF,a+math.pi) for a in(.4,2.4,4.6)]
    E.obj("tf",oak())
def lit(night=False):
    """1階と2階の、窓ごしのあかり。"""
    env.poly("g1",[(-WX+.2,-WY+.2),(WX-.2,-WY+.2),(WX-.2,WY-.2),(-WX+.2,WY-.2)],.02,P_("g1f",(.26,.245,.225),.25)); B=Boxes(); B.add((0,-WY+14,ZF/2),(2*WX-6,.3,ZF)); B.add((-WX+14,0,ZF/2),(.3,2*WY-24,ZF)); B.add((WX-14,0,ZF/2),(.3,2*WY-24,ZF)); B.obj("g1w",P_("g1w",(.42,.38,.33),.8)); L=Boxes(); [L.add((x,y,ZF-.50),(1.1,.12,.03)) for x in np.arange(-39,40,3.0) for y in(-35,-31,-27)]; [L.add((s*39,y,ZF-.50),(.12,1.1,.03)) for y in np.arange(-24,36,3.0) for s in(-1,1)]; L.obj("g1l",E_("g1l",(1,.80,.55),24 if not night else 30))
    if night: [area((x,-WY+6,ZF-.6),(0,0,0),14,9,420,(1,.76,.46)) for x in(-32,-16,0,16,32)]; [area((s*(WX-6),y,ZF-.6),(0,0,0),9,14,360,(1,.76,.46)) for s in(-1,1) for y in(-16,4,24)]
def cafe(night=False):
    """正面左の、茶色いドーム。"""
    x,y,R=-25.0,-50.5,8.6; n=NT("cfr"); p=n.n("UVMap",uv_map="uv").outputs[0]; s=n.n("SeparateXYZ",{0:p}).outputs[0]; w=n.math("GREATER_THAN",n.math("FRACT",n.math("MULTIPLY",s,24.0)),.94); n.bsdf(color=(.085,.048,.040),rough=.42,metal=.45,normal=n.n("Bump",{"Height":w,"Strength":.9,"Distance":.05}).outputs[0]); a=np.linspace(0,2*math.pi,121); pr=[(1.08,2.75),(1.10,2.95),(1.06,3.6),(.97,4.5),(.82,5.4),(.62,6.15),(.42,6.75),(.28,7.3),(.20,7.95),(.17,8.7),(.185,8.9),(.185,8.95),(.01,8.97)]
    grid("cfd",np.stack([np.stack([x+R*q*np.cos(a),y+R*q*np.sin(a),a*0+z],-1) for q,z in pr]),n.m,uv=np.stack([np.stack([a/(2*math.pi),a*0+z],-1) for _,z in pr])); g=glass_mat("cg",(.75,.86,.85),1.0,.10) if not night else glass_mat("cg",(.95,.95,.92),.5,.03); grid("cfg",np.stack([np.stack([x+R*.95*np.cos(a),y+R*.95*np.sin(a),a*0+z],-1) for z in(0,2.9)]),g); B=Boxes(); [B.add((x+R*.95*math.cos(q),y+R*.95*math.sin(q),1.45),(.10,.10,2.9),rot=q) for q in a[:-1:5]]; B.obj("cfm",P_("mul",(.115,.055,.047),.4,.5)); disc(x,y,.03,R*.95,P_("cff",(.22,.14,.08),.4)); disc(x,y,2.85,R*.95,P_("cfc",(.40,.30,.20),.7)); C=Boxes(); C.add((x,y+2.5,.55),(6,.9,1.1)); C.add((x,y+4.6,1.4),(6,.4,2.8)); C.obj("cfk",oak()); L=Boxes(); [L.add((x+q*math.cos(t),y+q*math.sin(t),2.78),(.22,.22,.05)) for q in(2.2,4.4,6.4) for t in np.arange(0,6.2,.7)]; L.obj("cfl",E_("cfl",(1,.76,.45),26)); T=Boxes()
    for q in np.arange(3.5,6.2,.42): rtab(T,x+6.3*math.cos(q),y+6.3*math.sin(q),.03)
    T.obj("cft",oak()); night and area((x,y,2.7),(0,0,0),11,11,900,(1,.72,.40))
def rtab(T,x,y,z): disc(x,y,z+.72,.36,oak(),24); T.add((x,y,z+.36),(.05,.05,.72)); [chair(T,x+.66*math.cos(a),y+.66*math.sin(a),z,a+math.pi) for a in(.6,3.7)]
# ---- まわり
def stone():
    n=NT("plz"); p=n.n("NewGeometry").outputs["Position"]; b=n.n("TexBrick",{"Vector":p,"Color1":(.43,.41,.375,1),"Color2":(.27,.258,.24,1),"Mortar":(.20,.195,.185,1),"Scale":1.0,"Mortar Size":.009,"Brick Width":.50,"Row Height":.25}); t=n.n("TexNoise",{"Vector":p,"Scale":.22,"Detail":9.0,"Roughness":.7}).outputs[0]; n.bsdf(color=n.mix(1.0,b.outputs["Color"],n.ramp(t,[(.3,(.80,.80,.80)),(.7,(1.12,1.11,1.09))]),"MULTIPLY"),rough=.7); return n.m
def ell(x,y,a,b,n=64): return [(x+a*math.cos(q),y+b*math.sin(q)) for q in np.linspace(0,2*math.pi,n,endpoint=False)]
def park(night=False,full=True):
    env.poly("gr",[(-6000,-6000),(6000,-6000),(6000,9000),(-6000,9000)],-.30,P_("gnd",(.13,.135,.115),.9,noise=.35,scale=.02)); env.poly("plz",[(-52,-98),(52,-98),(52,-WY),(52,46),(-52,46),(-52,-WY)],-.03,stone()); g=env.grass_mat(); env.poly("lw1",ell(-25,-52,17,12.5),.02,g); env.poly("lw2",ell(25,-47,15,8.5),.02,g); env.poly("stg",ell(25,-41.5,10,5.5),.05,P_("stg",(.62,.61,.58),.7)); env.poly("wlk",[(-92,-98),(-52,-98),(-52,112),(-92,112)],-.04,g)
    env.poly("prm",[(-73,-98),(-66,-98),(-66,112),(-73,112)],-.01,P_("prm",(.36,.31,.25),.85,noise=.1,scale=1)); env.poly("brk",[(-80.5,-98),(-78.6,-98),(-78.6,112),(-80.5,112)],-.005,env.water_mat(.8))
    for nm,x0,x1,y0,y1 in(("rds",-124,100,-116,-101),("rde",56,68,-101,112),("rdw",-108,-96,-101,112)): env.poly(nm,[(x0,y0),(x1,y0),(x1,y1),(x0,y1)],-.10,P_("road",(.075,.076,.08),.85,noise=.15,scale=.5))
    Q=Boxes(); [Q.add((x,-108.5,-.095),(3,.14,.01)) for x in range(-120,98,7)]; [Q.add((62,y,-.095),(.14,3,.01)) for y in range(-96,110,7)]; Q.obj("ln",P_("ln",(.62,.62,.60),.7))
    carpark(); r=random.Random(6); T=[(x+r.uniform(-1,1),y+r.uniform(-1.4,1.4)) for x in(-88,-76,-62,-56) for y in np.arange(-94,110,8.5)]; leaf(T,3,(8,11.5),5200 if full else 2600,.72); leaf([(-41,-54),(-36,-61),(-40,-47),(41,-47.5),(12,-52),(46.5,-66),(48,-80),(-47,-70)],4,(4.5,7),4200,.62)
    hd=[(x,y) for x,y in ell(-25,-50.5,10.8,10.8,60)]+[(x,-WY-1.3) for x in np.arange(-41,-14,1.0)]+[(x,-WY-1.3) for x in np.arange(6,14,1.0)]+[(x,-WY-1.3) for x in np.arange(36,42,1.0)]; leaf([p for p in hd if r.random()<.8],5,(.7,1.1),620,2.3)
    B=Boxes(); [B.add((x,y,.21),(1.9,.5,.42),rot=q) for x,y,q in((-2,-60,.2),(3,-66,1.2),(-8,-72,2.2),(9,-60,.8),(14,-70,.1))]; B.obj("bn",P_("bn",(.44,.29,.16),.5))
def carpark():
    env.poly("cp",[(-50,48),(52,48),(52,104),(-50,104)],-.02,P_("road",(.075,.076,.08),.85,noise=.15,scale=.5)); Q=Boxes(); r=random.Random(31); w=P_("ln",(.62,.62,.60),.7); G=glass_mat("cgl",(.10,.12,.13),1.0,.05); C=[Boxes() for _ in range(5)]; K=Boxes(); T=Boxes()
    for y in(56,72,80,96):
        for i in range(37):
            x=-46+i*2.6; Q.add((x,y,-.012),(.10,5.2,.01))
            if i<36 and r.random()<.62:
                c=C[r.randrange(5)]; X=x+1.3; c.add((X,y,.62),(1.74,4.35,.62)); K.add((X,y-.15,1.16),(1.52,2.3,.50),taper=.80); c.add((X,y-.15,1.43),(1.20,1.75,.05)); [T.add((X+a*.80,y+b*1.35,.31),(.20,.62,.62)) for a in(-1,1) for b in(-1,1)]
    Q.obj("cpl",w); K.obj("cpk",P_("cpk",(.02,.025,.03),.1,.0,spec=.8)); T.obj("cpt",P_("cpt",(.015,.015,.016),.8)); [c.obj(f"cp{i}",P_(f"cpb{i}",q,.25,.3)) for i,(c,q) in enumerate(zip(C,((.62,.62,.62),(.02,.02,.025),(.33,.34,.36),(.70,.69,.66),(.04,.09,.20))))]
def leaf(P,seed,h,n,ls):
    r=random.Random(seed); bark=plain("bark",(.10,.078,.058),.9,noise=.3,scale=6); lf=env.leaf_mat((.045,.095,.022),(.14,.22,.05)); pr=[]
    for k in range(3): c=bpy.data.collections.new(f"lv{seed}{k}"); env.tree_mesh(r,lf,bark,8.0,c,n,ls=ls); pr.append(c)
    for x,y in P: inst(r.choice(pr),(x,y,-.05),r.random()*6.28,r.uniform(*h)/8)
def vn2(x,y,seed):
    rg=np.random.default_rng(seed).random((64,64)); i,j=np.floor(x).astype(int),np.floor(y).astype(int); f,g=x-i,y-j; f=f*f*(3-2*f); g=g*g*(3-2*g); q=lambda a,b: rg[a%64,b%64]; return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g
def hills():
    """北がわの低い山なみと、お城のある山。"""
    X=np.linspace(-7000,7000,420); Y=np.linspace(900,8500,220); XX,YY=np.meshgrid(X,Y,indexing="ij"); z=0
    for f,a,s in((1/1500,1,1),(1/700,.5,2),(1/330,.26,3),(1/160,.13,4),(1/80,.06,5)): z=z+a*(1-np.abs(2*vn2(XX*f+9,YY*f+5,s)-1))
    m=np.clip((YY-2100)/1500,0,1); m=m*m*(3-2*m); Z=(z-.86)*430*m*np.clip(.55+(YY-2000)/5200,0,1.4)
    for cx,cy,h,w in((1050,1650,315,430),(1500,2050,250,520),(620,2150,180,420),(-1500,2600,190,520),(2300,1700,230,500)): d=np.hypot((XX-cx),(YY-cy)*.85)/w; Z=np.maximum(Z,h*np.exp(-d**1.7*1.5)*(.72+.33*z)-14)
    n=NT("hil"); p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":.018,"Detail":9.0,"Roughness":.75}).outputs[0]; n.bsdf(color=n.ramp(t,[(.32,(.020,.045,.018)),(.68,(.075,.115,.040))]),rough=.95,spec=.05,normal=n.n("Bump",{"Height":t,"Strength":.9,"Distance":14.0}).outputs[0]); grid("hil",np.stack([XX,YY,Z-3],-1),n.m)
    i,j=np.argmin(abs(X-1050)),np.argmin(abs(Y-1650)); zt=float(Z[i-3:i+4,j-3:j+4].max()); B=Boxes(); W=Boxes(); [W.add((1050,1650,zt+a),(b,b*.8,c)) for a,b,c in((2,20,9),(10,14,7),(16,9,5))]; [B.add((1050,1650,zt+a),(b,b*.8,1.6),taper=.6) for a,b in((6.8,24),(14,18),(19.4,13))]; W.obj("csw",P_("csw",(.70,.70,.68),.7)); B.obj("csr",P_("csr",(.06,.065,.07),.6))
def city(night=False):
    r=random.Random(9); B=[Boxes() for _ in range(3)]; T=Boxes(); TR=[]
    for gx in range(-16,17):
        for gy in range(-9,22):
            x,y=gx*26+r.uniform(-3,3),gy*26+r.uniform(-3,3)
            if -124<x<84 and -128<y<134: continue
            if y<-96 and abs(x)<130: continue
            d=math.hypot(x,y); h=r.choice((6,7,8,10,13,19,27)) if d<330 else r.choice((6,7,8,11)); 
            if d<175: h=min(h,13)
            if r.random()<.72: continue
            if r.random()<.10: TR.append((x,y)); continue
            w,dd=r.uniform(11,20),r.uniform(11,18); B[r.randrange(3)].add((x,y,h/2-.1),(w,dd,h),col=(r.random(),r.random(),0,1)); T.add((x,y,h+.2),(w*1.01,dd*1.01,.5)); T.add((x+w*.1,y,h+1.2),(w*.3,dd*.4,2.0))
    for i,(c,bw,rh) in enumerate((((.42,.40,.37),2.4,3.1),((.55,.54,.52),3.2,3.2),((.32,.27,.23),1.8,3.0))):
        n=NT(f"bl{i}"); uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0,0,0,1),"Color2":(1,1,1,1),"Mortar":(.5,.5,.5,1),"Scale":1.0,"Mortar Size":.62,"Mortar Smooth":0.0,"Brick Width":bw,"Row Height":rh,"Bias":0.0},offset=0.0); gl=n.math("LESS_THAN",b.outputs["Fac"],.5); li=n.math("MULTIPLY",gl,n.math("GREATER_THAN",b.outputs["Color"],.62)); n.bsdf(color=n.mix(gl,c,(.05,.07,.085)),rough=.55,emit=(1,.72,.42),estr=n.math("MULTIPLY",li,1.3 if night else 0.0)); n.m.cycles.emission_sampling="NONE"; B[i].obj("bl",n.m)
    T.obj("blt",P_("blt",(.34,.34,.33),.85)); leaf(TR,8,(6,10),1400,1.1); env.town(night=night,hole=(-14,-4,124,126))
# ---- 屋根を編む場面
def weave(kps,n0,sm,tsec):
    """細長い板が1枚ずつ飛んできて、三角の格子に重なる。"""
    r=random.Random(5); W=5.2; zf=lambda x,y: 1.5*np.cos(np.clip(np.hypot(x,y)/9.5,0,1)*math.pi/2)**2; p=.50; n=int(W/p); mat=hinoki("hin2",1.12,1.0); t0=0; jobs=[]
    for lay in range(4):
        for k in range(3):
            a=k*math.pi/3; d=np.array([math.cos(a),math.sin(a)]); q=np.array([-d[1],d[0]])
            for j in range(-n,n+1):
                v=j*p; L=math.sqrt(max(0,W*W-v*v)); 
                if L<.8: continue
                s=np.linspace(-L,L,40); P=s[:,None]*d+v*q; z=zf(P[:,0],P[:,1])+(lay*3+k)*.0235; R=[]
                for o,zz in((-.06,0),(.06,0),(.06,.02),(-.06,.02)): g=P+q*o; R.append(np.c_[g,z+zz])
                V=np.stack(R,1).reshape(-1,3); jj=np.arange(39)[:,None]*4; e=np.arange(4)[None]; F=np.stack([jj+e,jj+4+e,jj+4+(e+1)%4,jj+(e+1)%4],-1).reshape(-1,4); F=np.concatenate([F,[[0,1,2,3],[159,158,157,156]]]); U=np.stack([np.repeat(s,4),np.tile([0,.12,.14,.26],40)+v*7.3+lay],-1); o=npmesh("bd",V,F,mat,U,np.full((160,4),r.random())); jobs.append((lay,k,j,o,d))
    N=len(jobs)
    for i,(lay,k,j,o,d) in enumerate(jobs):
        st=tsec[lay*3+k]+(j+n)/(2*n+1)*tsec[-1]; off=Vector((d[0]*3.2,d[1]*3.2,2.6+.3*r.random()))
        for f in range(-1,n0+1): u=sm((f/kps-st)/.55); o.location=off*(1-u)+Vector((0,0,.0)); o.keyframe_insert("location",frame=f+1); o.hide_render=False; h=f/kps<st-.02; o.scale=(0,0,0) if h else (1,1,1); o.keyframe_insert("scale",frame=f+1)
def bench():
    env.poly("wb",[(-900,-900),(900,-900),(900,900),(-900,900)],-1.2,P_("wbf",(.120,.074,.042),.6,noise=.25,scale=.6))
# ---- 断面の模型
def section():
    """かさをまん中で切って、上の窓・2階の床・地面の下の水まで見せる。"""
    x,y,R,_,_=GL[6]; box=(x-13.5,x+13.5,y,y+13.5); cut=lambda X,Y: Y>=y
    for k in range(3): V,F,U,T=strips(k,box,z0=.02*k,step=.4); npmesh("lat",V,F,hinoki(),U,T)
    X=np.arange(box[0],box[1]+.01,.3); w=P_("shell",(.70,.70,.68),.5); hole=np.hypot(X-x,0)<R*.20
    Y=np.r_[y,np.arange(y+.3,box[3]+.01,.3)]; XX,YY=np.meshgrid(X,Y,indexing="ij"); Z=RZ(XX,YY); keep=np.hypot(XX-x,YY-y)>R*.20; V=np.stack([XX,YY,Z+.52],-1); a,b=XX.shape; i=np.arange(a-1)[:,None]; j=np.arange(b-1)[None]; F=np.stack([i*b+j,(i+1)*b+j,(i+1)*b+j+1,i*b+j+1],-1).reshape(-1,4); ok=keep.ravel()[F].all(1); npmesh("top",V.reshape(-1,3),F[ok],w,smooth=True); n=NT("dk2"); t=lightpatch(XX,YY); q=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="tint").outputs["Color"]}).outputs[0]; n.bsdf(color=n.mix(q,(.24,.13,.06),(.85,.85,.82)),rough=.8,emit=(.92,.97,1),estr=n.math("MULTIPLY",q,1.6)); npmesh("dk2",(V-[0,0,.16]).reshape(-1,3),F[ok],n.m,tint=np.repeat(t.reshape(-1,1),4,1),smooth=True)
    for s in(-1,1): m=(X-x)*s>=R*.20-.01; P=np.c_[X[m],X[m]*0+y]; z=RZ(P[:,0],P[:,1]); grid("ce",np.stack([np.c_[P-[0,.01],z+.36],np.c_[P-[0,.01],z+.52]]),P_("cutw",(.80,.79,.76),.6),smooth=False)
    globe(6,arc=(0,math.pi),light=1.0); z=float(RZ(x,y)); fr=P_("alu",(.60,.61,.61),.35,.6); th=np.linspace(0,math.pi,25)
    grid("nk",np.stack([np.stack([x+R*.21*np.cos(th),y+R*.21*np.sin(th),th*0+z+h],-1) for h in(-.4,1.15)]),fr); B=Boxes()   # 開いた水平の窓
    for s in(-1,1): B.add((x+s*R*.10,y+R*.10,z+1.75),(R*.21,R*.21,.05),rot=Matrix.Rotation(s*.12,3,'Y')); [B.add((x+s*R*.10+e*.4,y+f,z+1.45),(.03,.03,.62)) for e in(-1,1) for f in(.15,R*.18)]
    B.obj("wn",glass_mat("wng",(.72,.92,.90),1.0,.18))
    # 床・1階・地面
    x0,x1,y1=box[0],box[1],box[3]; C=Boxes(); C.add(((x0+x1)/2,(y+y1)/2,ZF-.23),(x1-x0,y1-y,.46)); C.add(((x0+x1)/2,(y+y1)/2,-.20),(x1-x0,y1-y,.40)); C.obj("sl",P_("slb",(.40,.385,.36),.7)); env.poly("f2",[(x0,y),(x1,y),(x1,y1),(x0,y1)],ZF+.004,floormat()); env.poly("f1",[(x0,y),(x1,y),(x1,y1),(x0,y1)],.004,P_("g1f",(.26,.245,.225),.25)); W=Boxes(); W.add(((x0+x1)/2,y1-.1,ZF/2),(x1-x0,.2,ZF)); [W.add((q,y+6,ZF/2),(.4,.4,ZF)) for q in(x0+4,x1-4)]; W.obj("w1",P_("g1w",(.42,.38,.33),.8)); [tube("co",[(q,p,ZF),(q,p,8),(q,p,float(RZ(q,p)))],.115,P_("col",(.74,.74,.73),.4),20,cap=False) for q,p in((x0+2.2,y+3),(x1-2.2,y+3),(x0+3,y+11),(x1-3,y+11))]
    L=Boxes(); [L.add((q,y+4+i*4,ZF-.5),(1.6,.12,.03)) for q in np.arange(x0+2,x1,3.4) for i in(0,1)]; L.obj("l1",E_("g1l",(1,.80,.55),24)); [area((q,y+5,ZF-.7),(0,0,0),6,8,150,(1,.84,.64)) for q in(x-7,x+7)]
    n=NT("soil"); s=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}); p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":.5,"Detail":9.0,"Roughness":.75}).outputs[0]; q=n.math("ADD",n.math("DIVIDE",s.outputs[2],-34.0),n.math("MULTIPLY",n.math("SUBTRACT",t,.5),.05)); st=n.n("TexVoronoi",{"Vector":p,"Scale":2.2}).outputs[0]; c=n.ramp(q,[(0,(.050,.033,.020)),(.05,(.085,.055,.032)),(.12,(.150,.098,.055)),(.24,(.175,.125,.075)),(.27,(.115,.085,.055)),(.44,(.135,.105,.070)),(.47,(.200,.165,.115)),(.70,(.165,.145,.115)),(.74,(.020,.100,.165)),(1.0,(.012,.065,.130))]); n.bsdf(color=n.mix(1.0,c,n.ramp(st,[(.1,(.72,.72,.72)),(.6,(1.12,1.12,1.12))]),"MULTIPLY"),rough=.9,normal=n.n("Bump",{"Height":t,"Strength":.6,"Distance":.1}).outputs[0]); G=Boxes(); G.add(((x0+x1)/2,(y+y1)/2,-17.4),(x1-x0,y1-y,34)); G.obj("soil",n.m)
    pp=P_("pipe",(.05,.33,.62),.28,.2); tube("well",[(x-9,y-.12,-30),(x-9,y-.12,-15),(x-9,y-.12,ZF-.20)],.20,pp); tube("hd",[(x-9.2,y-.12,ZF-.20),(x,y-.12,ZF-.20),(x+12.6,y-.12,ZF-.20)],.13,pp); H=Boxes(); [H.add((q,y-.02,ZF-.20),(.16,.05,.16)) for q in np.arange(x-12.8,x+13,.62)]; H.obj("loop",P_("pip2",(.10,.55,.85),.3)); S=Boxes(); S.add((x-9,y-.14,-30),(.62,.62,2.6)); S.obj("scr",P_("scr",(.55,.56,.56),.35,.7))
    disc_=np.linspace(0,math.pi,60); mesh_obj("rg",[(x+R*.95*math.cos(q),y+R*.95*math.sin(q),ZF+.012) for q in disc_],[tuple(range(60))],rug("yellow")); half(x,y,R)
def half(x,y,R):
    w=oak(); L=Boxes(); C=Boxes()
    for r0,r1 in((1.15,1.85),(R*.57,R*.57+.8)):
        arctable(x,y,ZF,r0,r1,w,[(.05,math.pi-.05)]); m=(r0+r1)/2
        for a in np.linspace(.3,math.pi-.3,max(2,int(m*1.7))): lampcone(L,x+m*math.cos(a),y+m*math.sin(a),ZF+.71,1.25); L.add((x+m*math.cos(a+.14),y+m*math.sin(a+.14),ZF+.33),(.09,.09,.66)); chair(C,x+(r1+.32)*math.cos(a),y+(r1+.32)*math.sin(a),ZF,a+math.pi)
    L.obj("hl",P_("leg",(.30,.30,.29),.4,.5)); C.obj("hc",w); r=random.Random(2)
    for d in(1.6,3.4):
        for a in np.arange(.12,3.05,1.04/(R+d)):
            if .9<(a*2.2)%2.2<1.2: continue
            inst(bay(r.randrange(5)),(x+(R+d)*math.cos(a),y+(R+d)*math.sin(a),ZF),a+math.pi/2)
