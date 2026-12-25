"""頭大仏殿。丘・円形の空間・トンネル・水の庭。
高さ13.5m（台座こみ）・穴の直径約14m・深さ約11m・トンネル約40m・水の庭 16.2×61.2m は公表・報道の値、形は写真を見て似せたもの。丘の広がりや林は架空。
正面（参道がわ）は -y。大仏の中心が原点、トンネルの床が z=0。"""
import sys,os,math,random
import numpy as np
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from lib import *
from common import *
import env,statue
ZP=1.2; ZB=ZP+2.5; RT,RB,HT=7.0,12.6,11.0; Y0,Y1=-52.5,-12.0   # 段の高さ、像の底、穴の半径（上・下）、穴の深さ、トンネルの口と奥
WY=(-141.0,-79.8); WX=8.1
def concrete(name="conc",mode="xz",pw=1.8,ph=0.9,col=0.40,streak=1.0):
    """打ちっぱなしのコンクリート：型わくの目地、丸い穴、しみ。uv は m 単位。"""
    n=NT(name); uv=n.n("UVMap",uv_map="uv").outputs[0]; p=n.n("NewGeometry").outputs["Position"]; sp=n.n("SeparateXYZ",{0:uv}); u,v=sp.outputs[0],sp.outputs[1]
    def saw(x,k): return n.math("MULTIPLY",n.math("FRACT",n.math("DIVIDE",x,k)),k)
    def near(x,k): q=saw(x,k); return n.math("MINIMUM",q,n.math("SUBTRACT",k,q))
    seam=n.math("MINIMUM",near(u,pw),near(v,ph)); s=n.ramp(n.math("MULTIPLY",seam,40.0),[(0.18,(0,0,0)),(0.42,(1,1,1))])
    hu=n.math("SUBTRACT",near(u,pw/2),0.0); a=n.math("SUBTRACT",near(n.math("ADD",u,pw/4),pw/2),0.0); b=near(n.math("ADD",v,ph/2),ph); d=n.math("SQRT",n.math("ADD",n.math("MULTIPLY",a,a),n.math("MULTIPLY",b,b))); hole=n.ramp(n.math("MULTIPLY",d,10.0),[(0.15,(0,0,0)),(0.20,(1,1,1))])
    big=n.n("TexNoise",{"Vector":p,"Scale":0.45,"Detail":8.0,"Roughness":0.65}).outputs[0]; st=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(1,1,0.10)}).outputs[0],"Scale":1.1,"Detail":7.0,"Roughness":0.65}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":26.0,"Detail":4.0}).outputs[0]
    pn=n.n("TexWhiteNoise",{"Vector":n.n("CombineXYZ",{0:n.math("FLOOR",n.math("DIVIDE",u,pw)),1:n.math("FLOOR",n.math("DIVIDE",v,ph))}).outputs[0]},noise_dimensions="2D").outputs[0]
    c=n.ramp(big,[(0.30,(col*0.82,col*0.795,col*0.735)),(0.70,(col*1.12,col*1.09,col*1.02))]); c=n.mix(1.0,c,n.ramp(st,[(0.34,(1-0.36*streak,)*3),(0.60,(1.05,1.05,1.05))]),"MULTIPLY"); c=n.mix(1.0,c,n.ramp(pn,[(0,(0.90,0.90,0.89)),(1,(1.08,1.08,1.08))]),"MULTIPLY"); c=n.mix(1.0,c,n.ramp(f,[(0.3,(0.93,0.93,0.93)),(0.7,(1.05,1.05,1.05))]),"MULTIPLY")
    c=n.mix(1.0,c,n.mix(s,(0.62,0.62,0.61),(1,1,1)),"MULTIPLY"); c=n.mix(1.0,c,n.mix(hole,(0.30,0.30,0.30),(1,1,1)),"MULTIPLY")
    hgt=n.math("ADD",n.math("MULTIPLY",s,0.5),n.math("ADD",n.math("MULTIPLY",hole,0.8),n.math("MULTIPLY",f,0.10))); n.bsdf(color=c,rough=0.72,spec=0.3,normal=n.n("Bump",{"Height":hgt,"Strength":0.5,"Distance":0.02}).outputs[0]); return n.m
# ---- 地形
def hill(r): r=np.asarray(r,float); return HT*(1-np.clip((r-8.4)/92,0,1)**1.0*1.0)*0+np.where(r<8.4,HT-0.15,(HT-0.15)*(1-np.clip((r-8.4)/96,0,1))**1.12)
def roof(x): """トンネルの屋根の上面。""" ; return np.where(np.abs(x)<8.3,6.35-0.0605*np.asarray(x,float)**2,-9.0)
def height(x,y,k=1.0):
    x=np.asarray(x,float); y=np.asarray(y,float); r=np.hypot(x,y); H=hill(r)*k; ax=np.abs(x); d2=np.hypot(np.maximum(ax-14.0,0),np.maximum(y+66,0)); f=np.clip((y+53.0)/1.4,0,1)
    bank=np.minimum(0.62*np.hypot(np.maximum(ax-8.5,0),np.maximum(y+53.0,0))+2.15*f,np.where(y>-53.0,99,0.62*d2)); cover=np.where((ax<8.5)&(y>-51.9),np.maximum(6.42-0.0605*x*x,2.15)+0.55*np.maximum(y+51.9,0)**1.0-0.35*np.clip(-50.4-y,0,1.5),0)
    base=0.9*np.sin(x/57+1)*np.sin(y/43)*np.clip((r-178)/60,0,1); return np.minimum(H,np.maximum(bank,cover))+base
def hz(x,y): return float(height(x,y))
def ground_mat(kind):
    n=NT("soil"); p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":0.10,"Detail":10.0,"Roughness":0.72}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":7.0,"Detail":5.0}).outputs[0]; at=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="tint").outputs["Color"]})
    g=n.ramp(t,[(0.30,(0.055,0.090,0.024)),(0.52,(0.095,0.135,0.038)),(0.72,(0.15,0.165,0.060))]); e=n.ramp(f,[(0.3,(0.095,0.095,0.050)),(0.7,(0.165,0.145,0.092))]); c=n.mix(at.outputs[0],g,e); c=n.mix(1.0,c,n.ramp(f,[(0.3,(0.72,0.72,0.72)),(0.7,(1.22,1.22,1.22))]),"MULTIPLY")
    if kind=="winter": sn=n.n("TexNoise",{"Vector":p,"Scale":0.9,"Detail":6.0}).outputs[0]; n.bsdf(color=(0.80,0.84,0.90),rough=0.7,spec=0.3,normal=n.n("Bump",{"Height":sn,"Strength":0.5,"Distance":0.35}).outputs[0]); return n.m
    n.bsdf(color=c,rough=0.92,spec=0.12,normal=n.n("Bump",{"Height":f,"Strength":0.6,"Distance":0.10}).outputs[0]); return n.m
def ground(kind):
    m=ground_mat(kind); a=np.linspace(0,2*math.pi,577); r=np.r_[np.linspace(8.35,60,130),np.linspace(60.6,130,110),np.geomspace(131,520,60)]; R,A=np.meshgrid(r,a,indexing="ij"); X,Y=R*np.sin(A),-R*np.cos(A); Z=height(X,Y)-(0.05 if kind!="winter" else -0.30*np.clip((R-8.35)/1.5,0,1)*(height(X,Y)>0.05))
    cut=(np.abs(X)<15.5)&(Y<-51.6); lv=np.clip((100-R)/6,0,1)*(Z>0.35)*(R>9)*(kind not in('rise','field')); T=np.stack([lv,lv*0,lv*0,np.ones_like(X)],-1)
    o=grid("hill",np.stack([X,Y,Z],-1),m,flip=False,attr=T); me=o.data
    import bmesh; bm=bmesh.new(); bm.from_mesh(me); dl=[f for f in bm.faces if any(abs(v.co.x)<8.2 and -53.6<v.co.y<-49 for v in f.verts) and min(v.co.y for v in f.verts)<-51.85 and max(v.co.z for v in f.verts)>0.005 and abs(f.calc_center_median().x)<7.75]; bmesh.ops.delete(bm,geom=dl,context="FACES"); bm.to_mesh(me); bm.free() 
    if me.polygons[4000].normal.z<0: me.flip_normals()
    if kind not in("rise","field"):   # 入口の帯と丘のすき間をうめる、細かい面
        for x0,x1,y0,y1 in((-8.32,8.32,-51.89,-48.6),(-9.4,-8.28,-53.4,-48.6),(8.28,9.4,-53.4,-48.6)):
            u,v=np.meshgrid(np.linspace(x0,x1,int((x1-x0)/0.08)+2),np.linspace(y0,y1,48),indexing="ij"); z=height(u,v)+(-0.042 if kind!="winter" else 0.255); q=grid("patch",np.stack([u,v,z],-1),m,attr=np.stack([u*0+1,u*0,u*0,u*0+1],-1)); [q.data.flip_normals() for _ in(0,) if q.data.polygons[0].normal.z<0]
    far=NT("far"); p=far.n("NewGeometry").outputs["Position"]; q=far.n("TexNoise",{"Vector":p,"Scale":0.012,"Detail":9.0,"Roughness":0.7}).outputs[0]; far.bsdf(color=(0.76,0.80,0.87) if kind=="winter" else far.ramp(q,[(0.3,(0.05,0.085,0.028)),(0.5,(0.09,0.125,0.04)),(0.7,(0.15,0.15,0.065))]),rough=0.95); V=[(520*math.sin(t),-520*math.cos(t),-0.9) for t in a[:-1:8]]; k=len(V); W=[(7000*math.sin(t),-7000*math.cos(t),-0.9) for t in a[:-1:8]]; mesh_obj("far",V+W,[((i+1)%k,i,k+i,k+(i+1)%k)[::-1] for i in range(k)],far.m)
    return o
def mountains(kind):
    a=np.linspace(0,2*math.pi,900); rs=np.random.default_rng(8)
    for d,hh,b0,cl in((1700,85,0.9,(0.030,0.060,0.026)),(3300,430,0.80,(0.036,0.064,0.040)),(5200,950,0.80,(0.045,0.072,0.060))):
        h=np.zeros(900)
        for f,m in((3,1.0),(7,.55),(17,.28),(43,.13),(97,.06),(211,.03)):
            T=rs.random(f+1); T[-1]=T[0]; q=a/(2*math.pi)*f; i=np.minimum(q.astype(int),f-1); w=q-i; w=w*w*(3-2*w); h+=m*(T[i]*(1-w)+T[i+1]*w)
        h=(h-h.min())/(h.max()-h.min()); h=hh*(0.12+0.88*h**1.6); P=np.stack([np.stack([d*k*np.sin(a),-d*k*np.cos(a),h*u-6],-1) for k,u in((1,0),(1.06,0.55),(1.12,0.85),(1.18,1.0))]); m=NT("mt"); p=m.n("NewGeometry").outputs["Position"]; t=m.n("TexNoise",{"Vector":p,"Scale":0.02 if d<2000 else 0.008,"Detail":10.0,"Roughness":0.75}).outputs[0]
        m.bsdf(color=m.ramp(t,[(0.35,tuple(c*0.6 for c in cl)),(0.65,tuple(c*1.5 for c in cl))]) if kind!="winter" else m.ramp(t,[(0.42,(0.16,0.17,0.19)),(0.6,(0.60,0.65,0.74))]),rough=0.95); o=grid("mt",P,m.m,smooth=True)
        if o.data.polygons[0].normal.dot(Vector((0,1,0)))<0: o.data.flip_normals()
# ---- 円形の空間
def R(u): return RB+(RT-RB)*(u-0.10*np.sin(math.pi*np.asarray(u)))
def rotunda(kind,N=60):
    c=concrete("rot",pw=1.32,ph=1.35,streak=0.8,col=0.52); S=N*4; Q=48; a=np.arange(S+1)*2*math.pi/S; zs=np.linspace(0,1,Q); tri=np.abs(((np.arange(S+1)/4.0)%1.0)*2-1)   # ぎざぎざの折れ板
    P=np.zeros((Q,S+1,3)); UV=np.zeros((Q,S+1,2)); am=0.40
    for i,u in enumerate(zs): r=R(u)+am*(tri-0.5)*(0.62+0.38*(1-u)); P[i]=np.c_[r*np.sin(a),-r*np.cos(a),np.full(S+1,HT*u)]; UV[i]=np.c_[a/(2*math.pi)*N*1.32,np.full(S+1,u*HT*1.12)]
    # トンネルの口をあける
    k=np.arange(S); j=np.arange(Q-1); F=[]
    for i in j:
        for q in k:
            x=(P[i,q,0]+P[i+1,q+1,0])/2; y=P[i,q,1]; z=(P[i,q,2]+P[i+1,q,2])/2
            if y<0 and abs(x)<7.62 and z<5.40-0.056*x*x: continue
            F.append((i*(S+1)+q,i*(S+1)+q+1,(i+1)*(S+1)+q+1,(i+1)*(S+1)+q))
    u2=UV.reshape(-1,2); mesh_obj("rot",P.reshape(-1,3).tolist(),F,c,uv=[u2[v] for f in F for v in f])
    # 上のふち（丘の上に、少しだけ出る輪）
    rm=concrete("rim",pw=2.2,ph=3,col=0.50,streak=0.6); r0=np.hypot(P[-1,:,0],P[-1,:,1]); pr=[(r0,HT),(r0,HT+0.30),(np.full(S+1,8.25),HT+0.30),(np.full(S+1,8.45),HT-0.6)]; Q=np.stack([np.c_[r*np.sin(a),-r*np.cos(a),np.full(S+1,z)] for r,z in pr]); grid("rim",Q,rm,uv=np.stack([np.c_[a*8,np.full(S+1,i*0.9)] for i in range(4)]),smooth=False,flip=False)
    # 床と段
    fl=NT("floor"); p=fl.n("NewGeometry").outputs["Position"]; br=fl.n("TexBrick",{"Vector":p,"Color1":(0.34,0.335,0.32,1),"Color2":(0.29,0.285,0.275,1),"Mortar":(0.15,0.15,0.145,1),"Scale":1.0,"Mortar Size":0.010,"Brick Width":0.9,"Row Height":0.9},offset=0.0); t=fl.n("TexNoise",{"Vector":p,"Scale":0.5,"Detail":8.0,"Roughness":0.7}).outputs[0]; fl.bsdf(color=fl.mix(1.0,br.outputs["Color"],fl.ramp(t,[(0.3,(0.78,0.78,0.78)),(0.7,(1.1,1.1,1.1))]),"MULTIPLY"),rough=0.6)
    b=np.linspace(0,2*math.pi,121)[:-1]; env.poly("rfloor",[(13.5*math.cos(t),13.5*math.sin(t)) for t in b],0.0,fl.m)
    st=plain("graystone",(0.27,0.27,0.262),0.75,noise=0.22,scale=1.5,bump=0.2); oc=[(8.1*math.cos(math.pi/8+i*math.pi/4)*1.0,8.1*math.sin(math.pi/8+i*math.pi/4)) for i in range(8)]; env.poly("deck",oc,ZP,st,thick=ZP)
    B=Boxes(); n=8; h=ZP/n
    for i in range(n): B.add((0,-7.48-0.36*(n-1-i)-0.18+0.0,h*(i+1)/2),(6.6,0.36,h*(i+1)))
    for s in(-1,1): B.add((s*3.55,-8.95,0.36),(0.5,2.9,0.72),rot=Matrix.Rotation(0,3,'X')); 
    B.obj("steps",st)
    for s in(-1,1):
        mesh_obj("cheek",[(s*3.3,-7.5,0),(s*3.8,-7.5,0),(s*3.8,-10.6,0),(s*3.3,-10.6,0),(s*3.3,-7.5,ZP+.16),(s*3.8,-7.5,ZP+.16),(s*3.8,-10.6,.2),(s*3.3,-10.6,.2)],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],st)
    return c
def lotus(mat):
    """蓮の台座：下向きの花びら。"""
    def blob(name,n,r0,z0,hh,ww,dp,up,off=0.0):
        V=[];F=[]; U=13; W=11
        for k in range(n):
            a=2*math.pi*(k+off)/n; ca,sa=math.cos(a),math.sin(a); q=len(V)
            for i in range(U):
                u=i/(U-1); w=ww*math.sin(math.pi*min(1,0.18+0.74*u))**0.75
                for j in range(W):
                    s=(j/(W-1)*2-1); r=r0+dp*(math.sin(math.pi*(0.10+0.72*u))*(1-0.55*s*s))+0.10*math.exp(-((abs(s)-0.45)/0.16)**2)*math.sin(math.pi*u); z=z0+hh*((1-u) if not up else u); t=s*w; V.append((r*ca-t*sa,(r*sa+t*ca)*0.82,z))
            for i in range(U-1):
                for j in range(W-1): f=(q+i*W+j,q+i*W+j+1,q+(i+1)*W+j+1,q+(i+1)*W+j); F.append(f if not up else f[::-1])
        return mesh_obj(name,V,F,mat,smooth=True)
    def drum(pts): a=np.linspace(0,2*math.pi,96,endpoint=False); grid("drum",np.stack([np.stack([r*np.cos(a),r*np.sin(a)*0.82,np.full(96,z)],-1) for r,z in pts]),mat,wrap=True,flip=True,smooth=False)
    drum([(5.9,ZP),(5.9,ZP+0.30),(5.6,ZP+0.36),(4.9,ZP+0.5),(4.9,ZP+1.9),(5.55,ZP+2.12),(5.62,ZP+2.36),(5.55,ZB),(0.02,ZB)]); blob("pet1",18,5.02,ZP+0.36,1.62,0.98,0.72,True); blob("pet2",18,4.85,ZP+0.5,1.66,0.98,0.72,True,0.5)
def altar():
    st=plain("altar",(0.09,0.09,0.088),0.5,noise=0.2,scale=3); B=Boxes(); B.add((0,-6.35,ZP+0.45),(3.0,0.8,0.9)); B.add((0,-6.35,ZP+0.94),(3.3,1.0,0.10)); [B.add((s*2.45,-6.35,ZP+0.45),(0.55,0.55,0.9),taper=0.75) for s in(-1,1)]; [B.add((s*2.45,-6.35,ZP+0.93),(0.7,0.7,0.08)) for s in(-1,1)]; B.obj("altar",st); vs=plain("vase",(0.33,0.31,0.27),0.4); rng=random.Random(3); V=[];F=[];C=[]
    for s in(-1,1):
        tube("vase",[(s*2.45,-6.35,ZP+0.97+0.1*i) for i in range(8)],[.16,.2,.23,.24,.21,.16,.15,.2],vs,18)
        for _ in range(420):
            d=Vector((rng.gauss(0,1),rng.gauss(0,1),abs(rng.gauss(0,.9)))).normalized()*rng.uniform(.2,.52); p=Vector((s*2.45,-6.35,ZP+1.72))+d; u=Vector((rng.gauss(0,1),rng.gauss(0,1),rng.gauss(0,1))).normalized()*rng.uniform(.03,.06); w=u.cross(d).normalized()*rng.uniform(.03,.05); b=len(V); V+=[p-u,p+w,p+u,p-w]; F.append((b,b+1,b+2,b+3)); C.append((rng.random(),0,0,1))
    mesh_obj("flowers",V,F,env.leaf_mat((0.42,0.012,0.02),(0.60,0.06,0.05)),col=C)
# ---- トンネル
def section(n=28,g=0.0,lift=0.0):
    """断面の内がわ：床から外へかたむく壁と、浅い円の天井。"""
    x=np.linspace(-7.35,7.35,n); z=5.05-0.056*x*x+lift; return np.r_[[[-5.0,0.0]],np.c_[x,z],[[5.0,0.0]]]
def tunnel():
    c=concrete("tun",pw=1.35,ph=1.5,col=0.50,streak=0.7); m=30; pit=(Y1-Y0)/m; Y=[];L=[]
    for i in range(m): y=Y0+pit*i; Y+=[y,y+pit*0.5]; L+=[0.0,0.36]
    Y.append(Y1); L.append(0.0); P=[];UV=[]
    for y,l in zip(Y,L):
        s=section(28,0,0); s[1:-1,1]+=l*np.clip((7.35-np.abs(s[1:-1,0]))/1.2,0,1); P.append(np.c_[s[:,0],np.full(len(s),y),s[:,1]]); q=np.r_[0,np.cumsum(np.hypot(*np.diff(section(28),axis=0).T))]; UV.append(np.c_[np.full(len(s),(y-Y0)),q])
    s=section(28); wy=lambda q,z: -np.sqrt(np.maximum(R(np.clip(z,0,HT)/HT)**2-q*q,1)); P[-1]=np.c_[s[:,0],wy(s[:,0],s[:,1])-0.9,s[:,1]]; P.append(np.c_[s[:,0],wy(s[:,0],s[:,1])+0.55,s[:,1]]); UV.append(UV[-1]+[1.4,0]); UV[-2]=UV[-2]
    o2=np.c_[s[:,0]*1.13,s[:,1]*1.0+np.r_[0,0.72+0*s[1:-1,0],0]]; o2[0]=[-6.3,0]; o2[-1]=[6.3,0]; e=np.c_[o2[:,0],wy(o2[:,0],o2[:,1])+0.55,o2[:,1]]; e2=e-[0,1.6,0]; ca=concrete("arch",pw=1.8,ph=3,col=0.50,streak=0.5); uu=np.linspace(0,18,len(s)); grid("rotA",np.stack([P[-1],e]),ca,uv=np.stack([np.c_[uu,0*uu],np.c_[uu,0*uu+.7]]),smooth=False); grid("rotB",np.stack([e,e2]),ca,uv=np.stack([np.c_[uu,0*uu],np.c_[uu,0*uu+1.6]]),smooth=False)
    grid("tun",np.stack(P),c,uv=np.stack(UV),smooth=False,flip=False)
    # 口のふち（丘から顔を出す、弓なりの帯）
    s=section(28); x=np.linspace(-8.3,8.3,28); top=np.c_[x,6.35-0.0605*x*x]; cf=concrete("face",pw=2.7,ph=3.3,col=0.50,streak=0.7); fr=[np.c_[s[1:-1,0],np.full(28,Y0-0.6),s[1:-1,1]],np.c_[top[:,0],np.full(28,Y0-0.6),top[:,1]],np.c_[top[:,0],np.full(28,Y0+1.6),top[:,1]]]
    grid("face",np.stack(fr[:2]),cf,uv=np.stack([np.c_[x,np.zeros(28)],np.c_[x,np.full(28,1.2)]]),smooth=False); grid("faceT",np.stack(fr[1:]),cf,uv=np.stack([np.c_[x,np.zeros(28)],np.c_[x,np.full(28,2.2)]]),smooth=False); grid("faceB",np.stack([np.c_[s[1:-1,0],np.full(28,Y0+0.1),s[1:-1,1]],fr[0]]),cf,uv=np.stack([np.c_[x,np.zeros(28)],np.c_[x,np.full(28,.7)]]),smooth=False)
    for sg in(-1,1):   # 両わきの、かたむいた壁
        A=np.array([[[sg*5.0,Y0+0.1,0],[sg*7.35,Y0+0.1,2.03]],[[sg*5.0,Y0-0.6,0],[sg*7.35,Y0-0.6,2.03]]]); grid("wl",A,cf,smooth=False,uv=np.array([[[0,0],[0,3]],[[.7,0],[.7,3]]])); mesh_obj("wf",[(sg*5.0,Y0-0.6,0),(sg*7.35,Y0-0.6,2.03),(sg*8.3,Y0-0.6,2.18),(sg*8.3,Y0-0.6,0)],[(0,1,2,3)],cf,uv=[(0,0),(2.3,2),(3.3,2.2),(3.3,0)]); mesh_obj("ws",[(sg*8.3,Y0-0.6,0),(sg*8.3,Y0-0.6,2.18),(sg*8.3,Y0+1.6,2.18),(sg*8.3,Y0+1.6,0)],[(0,1,2,3)],cf,uv=[(0,0),(0,2),(2.2,2),(2.2,0)])
    env.poly("tf",[(-5.2,Y0-0.6),(5.2,Y0-0.6),(5.2,-9),(-5.2,-9)],0.004,concrete("tfloor",pw=5.2,ph=4.05,col=0.42,streak=0.0)); o=bpy.data.objects["tf"]; l=o.data.uv_layers.new(name="uv"); [setattr(l.data[i],"uv",(o.data.vertices[o.data.loops[i].vertex_index].co.x,o.data.vertices[o.data.loops[i].vertex_index].co.y)) for i in range(len(l.data))]
def approach(kind):
    """入口前の広場と、水の庭。"""
    w=kind=="winter"; pv=plain("pvs",(0.62,0.65,0.70),0.8,noise=0.12,scale=0.6) if w else env.pave_mat(); B=Boxes(); B.add((0,-65.9,-0.20),(17.2,28.2,0.4)); B.add((0,-72.9,-0.205),(27.6,14.2,0.4)); B.add((0,-113,-0.21),(27.6,68,0.4)); B.add((0,-156,-0.22),(27.6,22,0.4)); B.obj("plaza",pv); wt=env.water_mat(0.35) if not w else plain("wice",(0.72,0.77,0.84),0.5,noise=0.1,scale=0.4)
    [setattr(x.inputs["Base Color"],"default_value",(0.018,0.022,0.024,1)) for x in wt.node_tree.nodes if x.type=="BSDF_PRINCIPLED"]; env.poly("water",[(-WX,WY[0]),(WX,WY[0]),(WX,WY[1]),(-WX,WY[1])],0.06,wt)
    ed=plain("edge",(0.13,0.13,0.13),0.6); E=Boxes(); [E.add((s*(WX+0.15),sum(WY)/2,0.02),(0.3,WY[1]-WY[0]+0.6,0.12)) for s in(-1,1)]; [E.add((0,y,0.02),(2*WX+0.6,0.3,0.12)) for y in(WY[0]-.15,WY[1]+.15)]; E.obj("edge",ed)
    c=concrete("wall",pw=1.8,ph=0.9,col=0.44,streak=0.9)
    def wall(x0,y0,x1,y1,h,t=0.35,name="w"):
        L=math.hypot(x1-x0,y1-y0); a=math.atan2(y1-y0,x1-x0); b=Boxes(); b.add(((x0+x1)/2,(y0+y1)/2,h/2-0.2),(L,t,h+0.4),rot=a); b.obj(name,c)
    for s in(-1,1): wall(s*11.4,-147,s*11.4,-112,2.9); wall(s*11.4,-108.5,s*11.4,-77.5,2.9)
    wall(-11.4,-147,-4.6,-147,2.9); wall(4.6,-147,11.4,-147,2.9); wall(-8.8,-77.2,8.8,-77.2,2.7); 
    # 木の屋根の門（水の庭の入口がわ）
    wd=plain("wood",(0.24,0.14,0.075),0.6,noise=0.25,scale=5); G=Boxes(); [G.add((0,-147.6-1.0*i,3.55),(9.6,0.12,0.34)) for i in range(5)]; G.add((0,-149.6,3.8),(10.4,5.6,0.10)); [G.add((s*2.0,-149.6,3.3),(0.2,5.2,0.28)) for s in(-1,1)]; G.obj("gate",wd); P=Boxes(); [P.add((s*4.7,-149.6,1.6),(0.35,5,3.4)) for s in(-1,1)]; P.obj("gw",c)
def lantern(x=0.0,y=-61.0,kind="day"):
    """入口前の、金属のとうろう。"""
    m=plain("bronze",(0.055,0.06,0.052),0.45,0.7,noise=0.3,scale=4,bump=0.2); a=np.linspace(0,2*math.pi,48,endpoint=False)
    def lathe(pr,n=48,wob=0): b=np.linspace(0,2*math.pi,n,endpoint=False); o=grid("ln",np.stack([np.stack([x+r*(1+wob*np.cos(6*b))*np.cos(b),y+r*(1+wob*np.cos(6*b))*np.sin(b),np.full(n,z)],-1) for r,z in pr]),m,wrap=True,flip=True)
    lathe([(0.55,0),(0.55,0.12),(0.42,0.2),(0.34,0.55),(0.62,0.80),(0.66,1.0),(0.62,1.12),(0.02,1.12)]); lathe([(0.02,2.12),(0.92,2.02),(0.96,2.07),(0.55,2.30),(0.40,2.34),(0.40,2.42)],96,0.05); lathe([(0.40,2.62),(0.62,2.60),(0.66,2.64),(0.30,2.84),(0.10,2.88),(0.13,2.98),(0.06,3.06),(0.10,3.14),(0.01,3.28)],96,0.05); B=Boxes()
    for k in range(6): t=k*math.pi/3; B.add((x+0.50*math.cos(t),y+0.50*math.sin(t),1.6),(0.07,0.07,1.0)); B.add((x+0.36*math.cos(t),y+0.36*math.sin(t),2.5),(0.05,0.05,0.3)); u=t+math.pi/6; [B.add((x+0.42*math.cos(u)-0.09*q*math.sin(u),y+0.42*math.sin(u)+0.09*q*math.cos(u),1.6),(0.02,0.03,1.0),rot=u) for q in(-2,-1,0,1,2)]
    B.obj("lb",m)
# ---- ラベンダー
def bush(name,rng,n,bloom=1.0,fine=False,snow=False):
    """1株：灰緑の葉と、まっすぐ立つ紫の穂。"""
    co=bpy.data.collections.new(name); V=[];F=[];C=[]
    for i in range(int(n*0.55)):   # 葉
        a=rng.random()*6.283; r=0.30*math.sqrt(rng.random()); z=rng.uniform(0.02,0.30)*(1-(r/0.36)**2); p=Vector((r*math.cos(a),r*math.sin(a),z)); d=(Vector((math.cos(a)*0.7,math.sin(a)*0.7,1.0))+Vector((rng.gauss(0,.3),rng.gauss(0,.3),0))).normalized()*rng.uniform(.06,.13); w=d.cross(Vector((rng.gauss(0,1),rng.gauss(0,1),rng.gauss(0,1)))).normalized()*rng.uniform(.012,.022)*(1 if fine else 1.8); b=len(V); V+=[p-w,p+w,p+d]; F.append((b,b+1,b+2)); C.append((rng.random()*0.45,0,0,1))
    for i in range(int(n*0.45*bloom)):   # 穂
        a=rng.random()*6.283; r=0.26*math.sqrt(rng.random()); d=Vector((math.cos(a)*r*1.5,math.sin(a)*r*1.5,1)).normalized(); L=rng.uniform(.36,.50); p=Vector((r*math.cos(a)*.8,r*math.sin(a)*.8,.06)); q=p+d*L; s=Vector((-math.sin(a),math.cos(a),0)); b=len(V); V+=[p-s*.003,p+s*.003,q+s*.002,q-s*.002]; F.append((b,b+1,b+2,b+3)); C.append((0.3,0,0,1)); m=5 if fine else 2
        for k in range(m if not fine else 6):
            u=(k+0.5)/(6 if fine else m); c=q+d*(0.11*u*(1.0)); rr=(0.019-0.009*u) if fine else 0.024-0.010*u; hh=0.011 if fine else 0.034
            for j in range(2):
                e=Vector((math.cos(a+j*1.571+k),math.sin(a+j*1.571+k),0)); b=len(V); V+=[c-e*rr,c+d*hh*-1,c+e*rr,c+d*hh]; F.append((b,b+1,b+2,b+3)); C.append((0.55+0.45*rng.random(),0,0,1))
    n_=bpy.data.materials.get("lav")
    if not n_:
        k=NT("lav"); r=k.n("SeparateColor",{"Color":k.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; oi=k.n("ObjectInfo").outputs["Random"]; c=k.ramp(r,[(0.0,(0.055,0.080,0.045)),(0.47,(0.13,0.17,0.085)),(0.53,(0.17,0.065,0.30)),(1.0,(0.42,0.22,0.60))]); c=k.mix(1.0,c,k.ramp(oi,[(0,(0.80,0.82,0.85)),(1,(1.15,1.1,1.1))]),"MULTIPLY"); d=k.n("BsdfDiffuse",{"Color":c}); t=k.n("BsdfTranslucent",{"Color":c}); m=k.n("MixShader",{0:0.35,1:d.outputs[0],2:t.outputs[0]}); k.t.links.new(m.outputs[0],k.out.inputs[0]); n_=k.m
    mesh_obj(name,V,F,n_,co,col=C); return co
def scatter(name,P,S,cols,seed=1):
    """点の表にそって、株を置く（ジオメトリノードの複製なので軽い）。"""
    me=bpy.data.meshes.new(name); me.from_pydata(P.tolist(),[],[]); rng=np.random.default_rng(seed)
    for k,ty,v in(("sc","FLOAT",S),("rz","FLOAT",rng.random(len(P))*6.283),("ix","INT",rng.integers(0,len(cols),len(P)))): a=me.attributes.new(k,ty,"POINT"); a.data.foreach_set("value",np.asarray(v,np.float32 if ty=="FLOAT" else np.int32))
    o=link(bpy.data.objects.new(name,me)); T=bpy.data.node_groups.new(name,"GeometryNodeTree"); T.interface.new_socket("G",in_out="INPUT",socket_type="NodeSocketGeometry"); T.interface.new_socket("G",in_out="OUTPUT",socket_type="NodeSocketGeometry"); I=T.nodes.new("NodeGroupInput"); Ou=T.nodes.new("NodeGroupOutput"); lk=T.links.new; par=bpy.data.collections.new(name+"_c"); [par.children.link(c) for c in cols]
    def at(k,ty): x=T.nodes.new("GeometryNodeInputNamedAttribute"); x.data_type=ty; x.inputs[0].default_value=k; return next(s for s in x.outputs if s.enabled and s.name=="Attribute")
    ci=T.nodes.new("GeometryNodeCollectionInfo"); ci.inputs[0].default_value=par; ci.inputs["Separate Children"].default_value=True; ci.inputs["Reset Children"].default_value=True; ip=T.nodes.new("GeometryNodeInstanceOnPoints"); lk(I.outputs[0],ip.inputs["Points"]); lk(ci.outputs[0],ip.inputs["Instance"]); ip.inputs["Pick Instance"].default_value=True; lk(at("ix","INT"),ip.inputs["Instance Index"]); cz=T.nodes.new("ShaderNodeCombineXYZ"); lk(at("rz","FLOAT"),cz.inputs[2]); er=T.nodes.new("FunctionNodeEulerToRotation"); lk(cz.outputs[0],er.inputs[0]); lk(er.outputs[0],ip.inputs["Rotation"]); lk(at("sc","FLOAT"),ip.inputs["Scale"]); lk(ip.outputs[0],Ou.inputs[0]); md=o.modifiers.new("i","NODES"); md.node_group=T; return o
def rows(near=None,rad=0):
    """丘をぐるりとかこむ植え込みの列。"""
    rng=np.random.default_rng(4); P=[]
    for r in np.arange(10.2,99,1.12):
        if any(abs(r-q)<1.0 for q in(24.5,40.5,70.5)): continue   # 通路
        n=int(2*math.pi*r/0.62); a=(np.arange(n)+rng.random())*2*math.pi/n+rng.normal(0,0.10,n)/r; q=r+rng.normal(0,0.07,n); P.append(np.c_[q*np.sin(a),-q*np.cos(a)])
    P=np.concatenate(P); z=height(P[:,0],P[:,1]); x,y=P.T; r=np.hypot(x,y); ok=(z>0.30)&~((np.abs(x)<8.9)&(y<-50.9))&~((np.abs(x)<14.3)&(y<-66)); ok&=np.where(y<-51.6,hill(r)-z<6.5,True); P=np.c_[P,z-0.05][ok]; S=rng.uniform(1.0,1.45,len(P)); return P,S
def lavender(kind,near=None,rad=0,bloom=1.0):
    rng=random.Random(6); P,S=rows(); C=[bush(f"bA{i}",rng,150,bloom) for i in range(5)]
    if near is not None:
        d=np.hypot(P[:,0]-near[0],P[:,1]-near[1])<rad; D=[bush(f"bB{i}",rng,620,bloom,True) for i in range(4)]; scatter("lavN",P[d],S[d]*1.0,D,2); P,S=P[~d],S[~d]
    scatter("lav",P,S,C,1); return len(P)
def woods(kind):
    rng=random.Random(9); L=[];K=[]
    for _ in range(5200):
        a=rng.random()*6.283; r=rng.uniform(116,430)**1.0; x,y=r*math.sin(a),-r*math.cos(a)
        if y<-40 and abs(x)<38+0.05*abs(y): continue
        v=math.sin(x/61+2)*math.sin(y/47+1)+0.5*math.sin(x/23)*math.cos(y/29); 
        if v>-0.10+0.5*max(0,(170-r)/54): (K if rng.random()<0.45 else L).append((x,y))
    if kind!="winter": env.forest(L,seed=21,h=(9,16),n=1500,kinds=3); conifers(K,7,(10,17),3,1500,snow=0)
    else: conifers(K+L[::3],7,(10,17),3,1500,snow=0.8)
    [e.location.__setitem__(2,-0.3) for e in bpy.context.scene.objects if e.name.startswith("t") and e.type=="EMPTY"]
def snowcap():
    """像に積もった雪：上を向いた面だけ、白くする。"""
    m=bpy.data.materials["stone"]; t=m.node_tree; b=next(x for x in t.nodes if x.type=="BSDF_PRINCIPLED"); l=b.inputs["Base Color"].links[0]; src=l.from_socket; g=t.nodes.new("ShaderNodeNewGeometry"); s=t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Normal"],s.inputs[0]); ns=t.nodes.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value=1.6; a=t.nodes.new("ShaderNodeMath"); a.operation="MULTIPLY_ADD"; t.links.new(ns.outputs[0],a.inputs[0]); a.inputs[1].default_value=0.35; t.links.new(s.outputs[2],a.inputs[2]); r=t.nodes.new("ShaderNodeValToRGB"); t.links.new(a.outputs[0],r.inputs[0]); r.color_ramp.elements[0].position=0.72; r.color_ramp.elements[1].position=0.80; ps=t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Position"],ps.inputs[0]); fy=t.nodes.new("ShaderNodeMath"); fy.operation="GREATER_THAN"; t.links.new(ps.outputs[1],fy.inputs[0]); fy.inputs[1].default_value=-0.75; fz=t.nodes.new("ShaderNodeMath"); fz.operation="LESS_THAN"; t.links.new(ps.outputs[2],fz.inputs[0]); fz.inputs[1].default_value=ZB+6.9; mxx=t.nodes.new("ShaderNodeMath"); mxx.operation="MAXIMUM"; t.links.new(fy.outputs[0],mxx.inputs[0]); t.links.new(fz.outputs[0],mxx.inputs[1]); ml=t.nodes.new("ShaderNodeMath"); ml.operation="MULTIPLY"; t.links.new(r.outputs[0],ml.inputs[0]); t.links.new(mxx.outputs[0],ml.inputs[1]); mx=t.nodes.new("ShaderNodeMix"); mx.data_type="RGBA"; t.links.new(ml.outputs[0],mx.inputs[0]); t.links.new(src,mx.inputs[6]); mx.inputs[7].default_value=(0.82,0.85,0.90,1); t.links.new(mx.outputs[2],b.inputs["Base Color"])
    # 頭の上の、雪のぼうし
    V=[];F=[]; n=40; k=9
    for i in range(k):
        u=i/(k-1); r=1.02*math.sin(u*math.pi/2)
        for j in range(n): a=2*math.pi*j/n; w=1+0.10*math.sin(3*a+1)+0.06*math.sin(7*a); x,y=r*w*math.cos(a),0.24+r*w*math.sin(a); z=10.88+0.30*(1-u**3)+0.05*math.sin(2.3*x+1)+0.04*math.sin(3.1*y)-0.62*(r*w)**2-(0.06 if i==k-1 else 0); V.append((x,y,z+ZB))
    for i in range(k-1):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j)[::-1])
    s=plain("snow",(0.86,0.89,0.94),0.7,bump=0.3,scale=5); mesh_obj("cap",V,F,s,smooth=True)
    a=np.linspace(0,2*math.pi,241); w=0.10*np.sin(5*a+1)+0.07*np.sin(13*a); pr=[(7.35+w*0.6,HT+0.28),(7.42+w*0.6,HT+0.52+w*0.3),(7.95,HT+0.62+w*0.3),(8.6+w,HT+0.45),(9.5+w*2,HT+0.0),(10.6+w*2,HT-0.55)]; grid("rsnow",np.stack([np.stack([q*np.sin(a),-q*np.cos(a),np.broadcast_to(z,241)],-1) for q,z in pr]),s)
def base(kind):
    """大仏と、まわりのすべて（ラベンダーは別）。"""
    st=statue.stone(); statue.buddha(ZB,st); lotus(st); rotunda(kind); altar(); tunnel(); ground(kind); approach(kind); lantern(); mountains(kind); woods(kind)
def tunnel_and_wall(): rotunda("rise"); tunnel()

def fills_day():
    for p,sx,sy,e in(((0,-32,0.1),7,38,420),((0,-9.5,0.15),12,6,500)): ld=bpy.data.lights.new('fill','AREA'); ld.shape='RECTANGLE'; ld.size=sx; ld.size_y=sy; ld.energy=e; o=link(bpy.data.objects.new('fill',ld)); o.location=p; o.rotation_euler=(math.pi,0,0); o.visible_camera=False; o.visible_glossy=False
def fills(kind):
    """空の光の回りこみを補う、写らない面光源。"""
    def area(p,rot,sx,sy,e,col=(1,1,1)): ld=bpy.data.lights.new("fill","AREA"); ld.shape="RECTANGLE"; ld.size=sx; ld.size_y=sy; ld.energy=e; ld.color=col; o=link(bpy.data.objects.new("fill",ld)); o.location=p; o.rotation_euler=rot; o.visible_camera=False; o.visible_glossy=False
    area((0,0,16.5),(0,0,0),13,13,2000,(0.92,0.96,1)); area((0,-9.5,0.15),(math.pi,0,0),12,6,420,(1,0.93,0.82)); area((0,9.5,0.15),(math.pi,0,0),14,5,300,(1,0.93,0.82)); area((0,-32,0.1),(math.pi,0,0),7,38,150 if kind=="in" else 170,(0.95,0.97,1)); area((0,-55,3),(-math.pi/2,0,0),9,4,500,(0.95,0.98,1))
