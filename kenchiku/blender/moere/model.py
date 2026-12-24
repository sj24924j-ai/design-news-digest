"""モエレ沼公園。モエレ山52m・プレイマウンテン30m・ガラスのピラミッド 高さ32m/一辺51m・海の噴水 直径48m/最高25m・テトラマウンド13m。
高さと大きさは公表値、形は写真を見て似せたもの。配置は見せやすいように整理してあり、実際の地図どおりではない。"""
import math,os,random,sys
import numpy as np
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from lib import *
from common import *
import env
YAMA=(0,0); PLAY=(330,150); PYR=(250,-190); FUN=(-270,-150); TET=(10,-250)
def hill(x,y,c,H,faces,soft=1.2):
    """平らな面を組み合わせた、角のある山。"""
    d=[1-((x-c[0])*math.cos(math.radians(a))+(y-c[1])*math.sin(math.radians(a)))/R for a,R in faces]; k=H/soft; e=sum(np.exp(-k*q) for q in d); return np.maximum(0,-np.log(e)/k)*H
YF=((-78,150),(8,165),(98,150),(186,158)); PF=((-140,75),(-30,120),(60,100),(150,95))
def height(x,y):
    x=np.asarray(x,float); y=np.asarray(y,float); a=hill(x,y,YAMA,53.2,YF); b=hill(x,y,PLAY,31.2,PF); m=2.6*np.exp(-(((x-TET[0])**2+(y-TET[1])**2)/11.5**2)**2)*1.4; u=0.5*np.sin(x/61)*np.sin(y/47)+0.5; far=np.clip((np.hypot(x,y)-150)/200,0,1); return np.maximum(a,b)+m+0*u*far
def hz(x,y): return float(height(x,y))
def ground(kind):
    snow=kind=="winter"; clay=kind=="clay"
    n=NT("lawn"); p=n.n("NewGeometry").outputs["Position"]; at=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="tint").outputs["Color"]})
    t=n.n("TexNoise",{"Vector":p,"Scale":0.06,"Detail":10.0,"Roughness":0.72}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":7.0,"Detail":5.0}).outputs[0]
    g=n.ramp(t,[(0.30,(0.050,0.088,0.022)),(0.52,(0.095,0.140,0.036)),(0.72,(0.155,0.180,0.058))]); g=n.mix(1.0,g,n.ramp(f,[(0.3,(0.72,0.72,0.72)),(0.7,(1.22,1.22,1.22))]),"MULTIPLY"); g=n.mix(at.outputs[0],g,(0.215,0.170,0.070)); zw=n.math("SINE",n.math("MULTIPLY",n.n("SeparateXYZ",{0:p}).outputs[2],2.05)); band=n.math("MULTIPLY",n.math("GREATER_THAN",zw,0.0),at.outputs[2]); g=n.mix(1.0,g,n.mix(band,(0.94,0.94,0.94),(1.24,1.20,1.10)),"MULTIPLY"); st=n.mix(f,(0.30,0.29,0.27),(0.46,0.45,0.42)); c=n.mix(at.outputs[1],g,st)
    if snow: c=n.mix(n.math("MULTIPLY",n.math("GREATER_THAN",t,0.33),0.97),(0.30,0.28,0.24),(0.80,0.84,0.90))
    if clay: n.bsdf(color=(0.74,0.72,0.68),rough=0.75)
    else: n.bsdf(color=c,rough=0.9,spec=0.15,normal=n.n("Bump",{"Height":f,"Strength":0.55,"Distance":0.10}).outputs[0])
    xs=np.arange(-620,621,2.5); ys=np.arange(-520,521,2.5); X,Y=np.meshgrid(xs,ys); Z=height(X,Y)
    dx=X-YAMA[0]; dy=Y-YAMA[1]; hy=hill(X,Y,YAMA,53.2,YF); hp=hill(X,Y,PLAY,31.2,PF); d=np.stack([1-(dx*math.cos(math.radians(a))+dy*math.sin(math.radians(a)))/R for a,R in YF]); face=d.argmin(0); tan=np.where((hy>0.3)&(face==0),0.34,0)+np.where((hy>0.3)&(face==2),0.16,0)
    e=np.stack([1-((X-PLAY[0])*math.cos(math.radians(a))+(Y-PLAY[1])*math.sin(math.radians(a)))/R for a,R in PF]); stf=(hp>0.4)&(e.argmin(0)==0); Z=np.where(stf,np.round(Z/1.0)*1.0,Z); A=np.stack([tan,stf*1.0,np.clip(np.maximum(hy,hp)/1.5,0,1)*(~stf),np.ones_like(X)],-1); grid("park",np.stack([X,Y,Z],-1),n.m,attr=A)
    far=NT("far"); p=far.n("NewGeometry").outputs["Position"]; v=far.n("TexVoronoi",{"Vector":far.n("Mapping",{"Vector":p,"Scale":(1,1.7,1),"Rotation":(0,0,0.4)}).outputs[0],"Scale":0.0052},distance="CHEBYCHEV"); r=far.n("SeparateColor",{"Color":v.outputs["Color"]}).outputs[0]; q=far.n("TexNoise",{"Vector":p,"Scale":0.02,"Detail":8.0}).outputs[0]
    c=far.ramp(r,[(0.0,(0.055,0.095,0.030)),(0.3,(0.10,0.14,0.045)),(0.55,(0.17,0.16,0.07)),(0.8,(0.07,0.11,0.04)),(1.0,(0.21,0.18,0.10))]); c=far.mix(1.0,c,far.ramp(q,[(0.3,(0.75,0.75,0.75)),(0.7,(1.2,1.2,1.2))]),"MULTIPLY")
    far.bsdf(color=(0.74,0.72,0.68) if clay else ((0.76,0.80,0.87) if snow else c),rough=0.9); env.poly("farland",[(-9000,-9000),(9000,-9000),(9000,9000),(-9000,9000)],-0.35,far.m)
def marsh(kind):
    a=np.linspace(-2.75,1.05,140); w=36+12*np.sin(a*3.1); r=505+26*np.sin(a*2.3); P=np.stack([np.stack([(r+s*w)*np.cos(a)*1.12,(r+s*w)*np.sin(a)*0.90,np.full(140,0.12)],-1) for s in(-1,1)]); m=plain("ice",(0.7,0.76,0.83),0.35) if kind=="winter" else (plain("claywater",(0.30,0.30,0.30),0.2) if kind=="clay" else env.water_mat(0.8)); grid("marsh",P,m,flip=True)
def strip(name,pts,w,mat,z=0.22,n=60):
    z+=0.014*int(name[1:])
    P=np.array(pts,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.linspace(0,s[-1],n); Q=np.stack([np.interp(u,s,P[:,i]) for i in(0,1)],-1); ker=np.ones(7)/7; R=Q.copy()
    for i in(0,1): R[3:-3,i]=np.convolve(Q[:,i],ker,"valid")
    T=np.gradient(R,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); S=np.stack([-T[:,1],T[:,0]],-1); G=[]
    for k in(-1,1): e=R+S*k*w/2; G.append(np.stack([e[:,0],e[:,1],height(e[:,0],e[:,1])+z],-1))
    grid(name,np.stack(G),mat,flip=True)
def stairs(kind,m):
    """モエレ山の階段と、プレイマウンテンの道。"""
    B=Boxes(); a=math.radians(-35)
    for s in(math.radians(-128),math.radians(-35)):
        P=[]
        for k in range(330):
            r=205-k*0.62; x,y=r*math.cos(s),r*math.sin(s); z=hz(x,y)
            if z>0.2 and z<51.4: B.add((x,y,z+0.12),(0.40,2.6,0.34),rot=s)
    B.obj("steps",m); C=Boxes(); C.add((0,0,51.7),(11,11,1.0)); C.obj("top",m); R=Boxes(); J=Boxes()
    if kind!="clay":
        rng=random.Random(2); T=[Boxes(),Boxes(),Boxes()]   # 頂上の石畳
        for i in range(12):
            for j in range(12): T[rng.randrange(3)].add((-5.04+i*0.917,-5.04+j*0.917,52.21),(0.895,0.895,0.03))
        for q,c in zip(T,(0.20,0.235,0.265)): q.obj("pave",plain("pave",(c,c*0.97,c*0.91),0.85,noise=0.2,scale=1.5))
        dk=plain("paveg",(0.09,0.09,0.08),0.9); J.add((0,0,52.196),(11,11,0.012)); J.obj("joint",dk)
    rm=plain("railm",(0.32,0.33,0.34),0.35,0.8) if kind!="clay" else m
    for i in range(12):
        b=i*math.pi/6; e=(i+1)*math.pi/6; R.add((5.1*math.cos(b),5.1*math.sin(b),52.75),(0.07,0.07,1.1))
        for z in(53.3,52.85): rod(R,(5.1*math.cos(b),5.1*math.sin(b),z),(5.1*math.cos(e),5.1*math.sin(e),z),0.06,0.06)
    R.obj("toprail",rm)
def glasspyr(kind,m):
    cx,cy=PYR; h=25.6; H=32.3; clay=kind=="clay"; gm=plain("clayg",(0.62,0.62,0.60),0.4) if clay else glass_mat("pglass",(0.66,0.86,0.86),1.0,0.09); fr=plain("frame",(0.10,0.12,0.13) if not clay else (0.7,0.68,0.65),0.4,0.5 if not clay else 0); c=[Vector((cx+sx*h,cy+sy*h,1.0)) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]; ap=Vector((cx,cy,1.0+H)); mesh_obj("pyr",[*c,ap],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],gm); B=Boxes(); N=20
    for i in range(4):
        a,b=c[i],c[(i+1)%4]; rod(B,a,ap,0.42); rod(B,a,b,0.45); o=(((a+b)/2)-Vector((cx,cy,1))).normalized()*0.05
        for k in range(1,N):
            u=k/N; rod(B,a.lerp(b,u)+o,a.lerp(ap,u)+o,0.10,0.16); rod(B,a.lerp(b,u)+o,b.lerp(ap,1-u)+o,0.10,0.16)
            if k%2==0: rod(B,a.lerp(ap,u)+o,b.lerp(ap,u)+o,0.12,0.18)
    B.obj("pframe",fr)
    if not clay:
        I=Boxes(); [I.add((cx+x,cy+y,1+z+d/2),(sx,sy,d)) for x,y,z,sx,sy,d in((4,6,0,26,20,4.2),(5,7,4.2,22,15,4.0),(6,8,8.2,16,10,4.0),(-10,-6,0,8,10,3.0),(6,9,12.2,7,7,9))]; I.obj("pin",plain("pin",(0.66,0.65,0.62),0.7)); L=Boxes(); [L.add((cx+x,cy+y,z),(5,0.25,0.12)) for x in(-6,2,10) for y in(-8,0,8) for z in(4.9,)]; L.obj("plamp",emit("plamp",(1,0.80,0.52),9 if kind=="sunset" else 3))
    S=Boxes(); S.add((cx,cy,0.45),(74,72,1.1)); S.add((cx-62,cy+16,3.2),(66,1.2,6.4)); S.add((cx-58,cy+26,2.2),(58,18,4.4)); S.obj("pbase",m); D=Boxes(); D.add((cx+31,cy+24,7),(15,17,14)); D.obj("pbox",plain("pbox",(0.13,0.135,0.14) if not clay else (0.74,0.72,0.68),0.5))
def fountain(kind,kps=None):
    cx,cy=FUN; st=plain("fst",(0.33,0.315,0.29),0.8,noise=0.3,scale=0.5,bump=0.4) if kind!="clay" else plain("clay2",(0.74,0.72,0.68),0.75); a=np.linspace(0,2*math.pi,160,endpoint=False)
    def ring(prof,m): grid("fr",np.stack([np.stack([cx+r*np.cos(a),cy+r*np.sin(a),np.full(160,z)],-1) for r,z in prof]),m,wrap=True,flip=True,smooth=False)
    ring([(30,0.12),(27.2,0.13),(27.2,1.0),(26.4,1.0),(24.2,0.5),(10.5,-0.9)][::-1],st); dk=plain("fdk",(0.10,0.095,0.09),0.6); B=Boxes(); nr=5
    for i in range(nr):   # 中央の黒っぽい石の輪
        r=10.4-i*0.75; z=-0.6+i*0.42
        for k in range(46): b=(k+0.5*(i%2))*2*math.pi/46; B.add((cx+r*math.cos(b),cy+r*math.sin(b),z),(0.95,2*math.pi*r/46*0.97,0.44),rot=b)
    B.obj("fblocks",dk if kind!="clay" else st); ring([(7.3,1.25),(7.3,-1.0)],dk); R=Boxes(); k=80
    for i in range(k): b=i*2*math.pi/k; e=(i+1)*2*math.pi/k; rod(R,(cx+26.2*math.cos(b),cy+26.2*math.sin(b),1.75),(cx+26.2*math.cos(e),cy+26.2*math.sin(e),1.75),0.16,0.16); (i%4==0) and R.add((cx+26.2*math.cos(b),cy+26.2*math.sin(b),1.3),(0.09,0.09,0.9))
    R.obj("frail",plain("frm",(0.5,0.5,0.5),0.3,0.8))
    if kind in("winter","clay"): return
    wm=env.water_mat(2.2); [setattr(x.inputs["Base Color"],"default_value",(0.03,0.16,0.14,1)) for x in wm.node_tree.nodes if x.type=="BSDF_PRINCIPLED"]; ring([(23.8,0.12),(10.0,0.12)],wm); ring([(7.3,0.95),(0.02,0.95)],wm)
    # 水のつぶ：1つずつ打ち上がって落ちる（時刻から位置が決まる）
    rng=np.random.default_rng(3); N=110000; g=9.8; k=np.zeros(N,int); k[int(N*.80):]=1; v0=np.where(k==0,np.sqrt(2*g*24.6)*(1-0.16*rng.random(N)**2.2),rng.uniform(3,8,N)); sp=np.where(k==0,0.27*np.abs(rng.normal(size=N))+0.02,rng.uniform(0.8,3.4,N)); b=rng.random(N)*2*math.pi; ph=rng.random(N); r0=np.where(k==0,0.5*np.sqrt(rng.random(N)),rng.uniform(1,6.4,N)); sp=np.where(k==0,sp*0.85,sp); hh=np.clip(1-0.24*((r0+sp*2.2)/1.2)**1.5*(0.5+rng.random(N))-0.09*(0.5+0.5*np.sin(ph*2*math.pi*6+1.5*np.sin(b))),0.3,1); v0=np.where(k==0,np.sqrt(2*g*24.6*hh)*(1-0.10*rng.random(N)**2.5),v0); life=2*v0/g;   # まん中ほど高く、外側は早く落ちる（てっぺんが丸くくずれる）
    sz=np.where(k==0,rng.uniform(0.025,0.085,N),rng.uniform(0.025,0.075,N))
    O=np.array([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1.9),(0,0,-1.9)],float); V=np.zeros((N,6,3)); FO=np.array([(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)]); F=(FO[None]+np.arange(N)[:,None,None]*6).reshape(-1,3); me=bpy.data.meshes.new("drops"); me.from_pydata(((O[None]*sz[:,None,None])).reshape(-1,3).tolist(),[],F.tolist()); o=link(bpy.data.objects.new("drops",me)); n=NT("spray"); d=n.n("BsdfDiffuse",{"Color":(0.93,0.95,0.97,1)}); t=n.n("BsdfTranslucent",{"Color":(0.93,0.95,0.97,1)}); m=n.n("MixShader",{0:0.5,1:d.outputs[0],2:t.outputs[0]}); n.t.links.new(m.outputs[0],n.out.inputs[0]); me.materials.append(n.m)
    for nm,ty,val in(("st","FLOAT_VECTOR",np.stack([cx+r0*np.cos(b),cy+r0*np.sin(b),np.full(N,1.0)],-1)),("ve","FLOAT_VECTOR",np.stack([sp*np.cos(b),sp*np.sin(b),v0],-1)),("lf","FLOAT",life),("ph","FLOAT",ph)):
        A=me.attributes.new(nm,ty,"POINT"); A.data.foreach_set("vector" if ty!="FLOAT" else "value",np.repeat(val,6,0).astype(np.float32).ravel())
    T=bpy.data.node_groups.new("spray","GeometryNodeTree"); T.interface.new_socket("G",in_out="INPUT",socket_type="NodeSocketGeometry"); T.interface.new_socket("G",in_out="OUTPUT",socket_type="NodeSocketGeometry"); I=T.nodes.new("NodeGroupInput"); Ou=T.nodes.new("NodeGroupOutput"); lk=T.links.new
    def at(k,vec): x=T.nodes.new("GeometryNodeInputNamedAttribute"); x.data_type="FLOAT_VECTOR" if vec else "FLOAT"; x.inputs[0].default_value=k; return next(s for s in x.outputs if s.enabled and s.name=="Attribute")
    def ma(op,a,b=0.0):
        x=T.nodes.new("ShaderNodeMath"); x.operation=op
        for i,v in enumerate((a,b)): lk(v,x.inputs[i]) if isinstance(v,bpy.types.NodeSocket) else setattr(x.inputs[i],"default_value",v)
        return x.outputs[0]
    def ve(op,a,b=None,sc=None):
        x=T.nodes.new("ShaderNodeVectorMath"); x.operation=op; lk(a,x.inputs[0]); b is not None and lk(b,x.inputs[1]); sc is not None and lk(sc,x.inputs["Scale"]); return x.outputs[0]
    time=ma("DIVIDE",ma("ADD",T.nodes.new("GeometryNodeInputSceneTime").outputs["Frame"],200.0),float(kps or 4)); L=at("lf",0); u=ma("FRACT",ma("ADD",ma("DIVIDE",time,L),at("ph",0))); tt=ma("MULTIPLY",u,L); cz=T.nodes.new("ShaderNodeCombineXYZ"); lk(ma("MULTIPLY",ma("MULTIPLY",tt,tt),-g/2),cz.inputs[2]); grow=ma("MULTIPLY",ma("MINIMUM",ma("MULTIPLY",u,14.0),ma("MINIMUM",ma("MULTIPLY",ma("SUBTRACT",1.0,u),14.0),1.0)),ma("ADD",0.65,ma("MULTIPLY",u,1.5)))
    p=ve("ADD",ve("ADD",ve("ADD",ve("SCALE",T.nodes.new("GeometryNodeInputPosition").outputs[0],sc=grow),at("st",1)),ve("SCALE",at("ve",1),sc=tt)),cz.outputs[0]); S=T.nodes.new("GeometryNodeSetPosition"); lk(I.outputs[0],S.inputs["Geometry"]); lk(p,S.inputs["Position"]); lk(S.outputs[0],Ou.inputs[0]); md=o.modifiers.new("spray","NODES"); md.node_group=T
def lawn(spots,seed=5):
    """カメラの近くだけ、草を1本ずつ生やす。"""
    rng=np.random.default_rng(seed); V=[];C=[]
    for x,y,r,n in spots:
        a=rng.random(n)*2*math.pi; q=r*np.sqrt(rng.random(n))**1.3; px,py=x+q*np.cos(a),y+q*np.sin(a); pz=height(px,py); h=rng.uniform(0.05,0.13,n); b=rng.random(n)*2*math.pi; w=rng.uniform(0.004,0.009,n); l=rng.normal(size=(n,2))*0.035; p=np.stack([px,py,pz-0.01],-1); s=np.stack([np.cos(b)*w,np.sin(b)*w,0*w],-1); V.append(np.stack([p-s,p+s,p+np.stack([l[:,0],l[:,1],h],-1)],1).reshape(-1,3)); C.append(rng.random(n))
    V=np.concatenate(V); C=np.concatenate(C); k=len(V)//3; o=mesh_obj("blades",V.tolist(),np.arange(k*3).reshape(-1,3).tolist(),env.leaf_mat((0.050,0.095,0.020),(0.15,0.20,0.055)),col=np.stack([C,C,C,np.ones(k)],-1)); o.data.materials[0].name="blade"; m=rng.random(k)<0.0045; q=V[2::3][m]; B=Boxes(); [B.add(tuple(p),(0.028,0.028,0.018)) for p in q]; B.obj("clover",plain("clover",(0.80,0.79,0.72),0.8))
def tetra(kind):
    m=plain("steel",(0.62,0.63,0.64),0.24,0.95) if kind!="clay" else plain("clay3",(0.74,0.72,0.68),0.75); cx,cy=TET; ap=np.array([cx,cy,13.0])
    for k in range(3): b=math.radians(-150+120*k); f=np.array([cx+25.5*math.cos(b),cy+25.5*math.sin(b),0.4]); u=np.linspace(0,1,12)[:,None]; tube("leg",f*(1-u)+(ap+(ap-f)/np.linalg.norm(ap-f)*0.6)*u,1.0,m,32)
    B=Boxes(); 
    for k in range(3): b=math.radians(-150+120*k); B.add((cx+25*math.cos(b),cy+25*math.sin(b),0.25),(5.5,4,0.9),rot=b)
    B.obj("tfoot",plain("tf",(0.25,0.25,0.24),0.8) if kind!="clay" else m)
def places(seed=4):
    rng=random.Random(seed); P=[]; 
    def ok(x,y): return (x-YAMA[0])**2+(y-YAMA[1])**2>235**2 and math.hypot(x-PLAY[0],y-PLAY[1])>150 and max(abs(x-PYR[0]),abs(y-PYR[1]))>78 and math.hypot(x-FUN[0],y-FUN[1])>46 and math.hypot(x-TET[0],y-TET[1])>70 and math.hypot(x,y)<470
    for _ in range(4200):   # 噴水のまわりの林
        r=rng.uniform(47,112); a=rng.random()*6.283; x,y=FUN[0]+r*math.cos(a),FUN[1]+r*math.sin(a); d=(a-0.35)%6.283
        if ok(x,y) and 0.13<(a%1.571)<1.44 and abs((a-5.25+3.1416)%6.2832-3.1416)>0.42 and rng.random()<0.21: P.append((x,y))
    for _ in range(1500):
        a=rng.random()*6.283; r=rng.uniform(385,460); x,y=r*math.cos(a)*1.1,r*math.sin(a)*0.93
        if ok(x,y) and vn(a*5)>0.42: P.append((x,y))
    return P
def vn(x): i=math.floor(x); f=x-i; r=lambda k: random.Random(k*7+1).random(); f=f*f*(3-2*f); return r(i%31)*(1-f)+r((i+1)%31)*f
def park(kind,kps=None):
    clay=kind=="clay"; ground(kind); marsh(kind); st=plain("stone",(0.42,0.41,0.385),0.8,noise=0.2,scale=0.4) if not clay else plain("clay1",(0.74,0.72,0.68),0.75); stairs(kind,st); glasspyr(kind,st); fountain(kind,kps); tetra(kind)
    road=plain("road",(0.36,0.35,0.33) if not clay else (0.50,0.48,0.45),0.85,noise=0.15,scale=0.3) if kind!="winter" else plain("road",(0.55,0.57,0.60),0.8)
    strip("r1",[(-205,-165),(-60,-232),(-24,-250)],7,road); strip("r2",[(44,-248),(150,-215),(212,-196)],7,road); strip("r3",[(-126,-162),(-110,-205),(-60,-232)],5,road); strip("r4",[(168,-118),(205,-150),(250,-150)],5,road); strip("r5",[(250,-150),(300,-20),(250,60),(262,110)],6,road); strip("r6",[(10,-280),(0,-360),(-90,-430)],8,road); strip("r7",[(-270,-196),(-230,-300),(-90,-430)],6,road); strip("r8",[(-270,-104),(-300,60),(-170,260),(60,290),(230,230)],6,road)
    B=Boxes(); 
    for i in range(-3,4):
        for j in range(-3,4):
            if (i+j)%2==0 and math.hypot(i*9,j*9)<30: B.add((TET[0]+i*9,TET[1]+j*9,0.15),(9,9,0.05))
    B.obj("tplaza",st); a=np.linspace(0,2*math.pi,60,endpoint=False); env.poly("tpl",[(TET[0]+36*math.cos(q),TET[1]+36*math.sin(q)) for q in a],0.12,road)
    if clay:   # 模型の木は、小さな円すい
        rng=random.Random(5); V=[];F=[]
        for x,y in places():
            h=rng.uniform(8,13); r=h*0.24; k=len(V); q=rng.random(); V+=[(x+r*math.cos(q+i*math.pi/6),y+r*math.sin(q+i*math.pi/6),0.2) for i in range(12)]+[(x,y,h)]; F+=[(k+i,k+(i+1)%12,k+12) for i in range(12)]
        mesh_obj("cones",V,F,plain("clay4",(0.76,0.74,0.70),0.75))
    else: conifers(places(),5,(9,15),4,2600,snow=0.8 if kind=="winter" else 0)
    if clay: return
    if kind!="winter":
        rng=random.Random(5); D=[]
        while len(D)<330:
            x,y=rng.uniform(-440,440),rng.uniform(-400,380)
            if math.hypot(x,y)>240 and math.hypot(x-PLAY[0],y-PLAY[1])>150 and max(abs(x-PYR[0]),abs(y-PYR[1]))>85 and math.hypot(x-FUN[0],y-FUN[1])>120 and math.hypot(x-TET[0],y-TET[1])>95 and math.hypot(x/1.1,y/0.9)<440 and vn(x/40+y/57)>0.55: D.append((x,y))
        for cx,cy,k in((-112,-300,14),(112,-300,14),(62,-176,9),(-62,-184,9),(126,-168,12),(-168,-262,14),(196,-92,10),(310,-96,14),(330,-250,16),(150,-330,12)): D+=[(cx+rng.gauss(0,11),cy+rng.gauss(0,7)) for _ in range(k)]
        env.forest(D,seed=9,h=(7,12),n=2200)
    env.town(seed=3,hole=(0,-10,640,560)) if False else town()
    # 遠くの山なみ
    a=np.linspace(-0.2,3.6,500); h=np.zeros(500); rs=np.random.default_rng(8)
    for f,m in((5,1.0),(11,.5),(27,.25),(60,.12),(140,.05)): q=a*f; i=np.floor(q).astype(int)%600; w=q-np.floor(q); w=w*w*(3-2*w); T=rs.random(601); h+=m*(T[i]*(1-w)+T[i+1]*w)
    h=np.clip(h-0.72,0.02,None)*330; P=np.stack([np.stack([7600*np.cos(a),7600*np.sin(a),np.zeros(500)-5],-1),np.stack([8300*np.cos(a),8300*np.sin(a),h*0.8],-1),np.stack([8800*np.cos(a),8800*np.sin(a),h],-1)]); grid("mts",P,plain("mts",(0.05,0.08,0.06) if kind!="winter" else (0.6,0.66,0.75),0.95),flip=True)
def town():
    rng=random.Random(2); W=Boxes(); R=[]; F=[]; C=[]; m=NT("tw"); r=m.n("SeparateColor",{"Color":m.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; m.bsdf(color=m.ramp(r,[(0,(0.30,0.28,0.25)),(0.5,(0.46,0.45,0.43)),(1,(0.60,0.60,0.59))]),rough=0.7)
    for i in range(9000):
        a=rng.uniform(0.2,3.4) if i<7200 else rng.uniform(-3.1,0.2); d=rng.uniform(720,3600)**1.0; x,y=d*math.cos(a),d*math.sin(a)
        if vn(x/330+3)*0.5+vn(y/290+9)*0.5<0.36: continue
        tall=rng.random()<0.05 and d>1300; h=rng.uniform(14,46) if tall else rng.uniform(5,8.5); s=(rng.uniform(16,34),rng.uniform(12,18)) if tall else (rng.uniform(8,15),rng.uniform(8,12)); W.add((x,y,h/2),(s[0],s[1],h),rot=rng.choice((0.1,1.67)),col=(rng.random(),0,0,1))
    W.obj("tw",m.m)
def section():
    """地面を切った断面：芝生 → 土 → 埋まったごみ。y=0 が切り口、奥に公園。"""
    rng=random.Random(6); Y0=-330.0; soil=NT("soil"); p=soil.n("NewGeometry").outputs["Position"]; z=soil.n("SeparateXYZ",{0:p}).outputs[2]; t=soil.n("TexNoise",{"Vector":p,"Scale":0.9,"Detail":10.0,"Roughness":0.7}).outputs[0]; zz=soil.math("ADD",z,soil.math("MULTIPLY",t,1.4)); k=soil.n("MapRange",{0:zz,1:-26.0,2:1.0}).outputs[0]; c=soil.ramp(k,[(0.0,(0.030,0.026,0.024)),(0.84,(0.060,0.050,0.042)),(0.885,(0.17,0.105,0.055)),(0.955,(0.11,0.070,0.040)),(0.985,(0.045,0.040,0.022))]); c=soil.mix(1.0,c,soil.ramp(t,[(0.3,(0.6,0.6,0.6)),(0.7,(1.4,1.4,1.4))]),"MULTIPLY"); soil.bsdf(color=c,rough=0.95,normal=soil.n("Bump",{"Height":t,"Strength":0.9,"Distance":0.3}).outputs[0]); mesh_obj("cut",[(-60,Y0,0),(60,Y0,0),(60,Y0,-40),(-60,Y0,-40)],[(3,2,1,0)],soil.m)
    cols=[(0.45,0.43,0.40),(0.30,0.05,0.035),(0.05,0.12,0.26),(0.42,0.30,0.08),(0.06,0.17,0.09),(0.22,0.20,0.19),(0.52,0.52,0.50),(0.16,0.10,0.06),(0.30,0.33,0.36)]; mt=NT("junk"); q=mt.n("SeparateColor",{"Color":mt.n("Attribute",attribute_name="rnd").outputs["Color"]}); g=mt.n("TexNoise",{"Vector":mt.n("NewGeometry").outputs["Position"],"Scale":3.0,"Detail":8.0}).outputs[0]; cc=mt.ramp(q.outputs[0],[((i+0.01)/len(cols),c) for i,c in enumerate(cols)]); mt.t.nodes[-1].color_ramp.interpolation="CONSTANT"; mt.bsdf(color=mt.mix(mt.ramp(g,[(0.42,(0,0,0)),(0.62,(1,1,1))]),cc,(0.085,0.065,0.05)),rough=mt.math("ADD",0.35,mt.math("MULTIPLY",g,0.5)),metal=q.outputs[1]); B=Boxes()
    for _ in range(6500):
        x=rng.uniform(-26,26); z=-3.4-rng.random()**0.9*24; ty=rng.random(); s=(rng.uniform(.5,1.7),rng.uniform(.4,1.2),rng.uniform(.04,.10)) if ty<.42 else (rng.uniform(.3,.95),rng.uniform(.3,.8),rng.uniform(.3,.75)) if ty<.78 else (rng.uniform(1.2,3.2),.07,.07); R=Matrix.Rotation(rng.random()*6.28,3,'X')@Matrix.Rotation(rng.uniform(-.5,.5),3,'Y')@Matrix.Rotation(rng.random()*6.28,3,'Z'); B.add((x,Y0-rng.uniform(-.3,.42),z),s,rot=R,col=(rng.random(),1.0 if rng.random()<.25 else 0.0,0,1),taper=rng.choice((1,1,.8)))
    B.obj("junk",mt.m); ty=plain("tyre",(0.018,0.018,0.019),0.7); dr=[plain(f"dr{i}",c,0.45,0.4) for i,c in enumerate(((0.05,0.15,0.30),(0.33,0.09,0.03),(0.32,0.32,0.30)))]
    for _ in range(70):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.36,minor_radius=0.13,major_segments=28,minor_segments=10,location=(rng.uniform(-13,13),Y0-.35,-3.8-rng.random()*20),rotation=(rng.uniform(.6,2.4),rng.uniform(-.7,.7),0)); bpy.context.object.data.materials.append(ty)
    for _ in range(60):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.33,depth=0.95,vertices=24,location=(rng.uniform(-13,13),Y0-.3,-3.8-rng.random()*20),rotation=(rng.random()*3,rng.random()*3,0)); bpy.context.object.data.materials.append(rng.choice(dr))
    # 切り口より手前の地面は消す
    for nme in("park","farland"):
        o=bpy.data.objects.get(nme)
        if o:
            import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); ge=list(bm.verts)+list(bm.edges)+list(bm.faces); bmesh.ops.bisect_plane(bm,geom=ge,plane_co=(0,Y0,0),plane_no=(0,-1,0),clear_outer=True); bm.to_mesh(o.data); bm.free()
    for o in list(bpy.context.scene.objects):
        if o.type=="EMPTY" and o.location.y<Y0+2: bpy.data.objects.remove(o)
        elif o.name.startswith(("r6","r7","marsh")): bpy.data.objects.remove(o)
