"""角川武蔵野ミュージアム（外観）。61枚の三角形に、石を1枚ずつ貼って作る。寸法は報道の値（高さ約36m・石 約70×50cm）に合わせ、形は写真を見て似せたもの。"""
import math, random
import numpy as np
from lib import *

STONE_W, STONE_H = 0.72, 0.50

def shape():
    """三角形のリスト [(a,b,c)]（外から見て反時計回り）と、割れ目の側面。"""
    V=lambda *p: np.array(p,float)
    # 帯（いちばん張り出すところ）の角。P0 が正面の舳先
    belt=[V(5,-27.5,21.5),V(-13,-23,18.5),V(-25.5,-13.5,18.0),V(-28.5,3,20),V(-20,19,22),V(-3,26,20),V(15,24,23),V(26.5,12,20),V(27.5,-5,22),V(18,-20,19)]
    base=[V(5.5,-26.5,0),V(-9.5,-19.5,0),V(-18.5,-11,0),V(-21,2,0),V(-15,14,0),V(-2,20,0),V(12,18.5,0),V(20,10,0),V(21,-4,0),V(15,-16.5,0)]
    N=len(belt); T=[]; side=[]
    for i in range(N):
        j=(i-1)%N if False else (i+1)%N
        a,b,c,d=base[i],base[j],belt[j],belt[i]   # i→j は上から見て時計回り
        # 向きを外にする（時計回りなので裏返す）
        if i==0:   # 正面左の足もとに、小さな三角の入口
            m=b+(a-b)*0.42; k=b+(c-b)*0.36
            T+=[(a,m,k),(a,k,d),(d,k,c)]; side.append((b,m,k))
        elif i%2: T+=[(a,d,b)[::-1],(b,d,c)[::-1]]
        else: T+=[(a,d,c)[::-1],(a,c,b)[::-1]]
    # 上の部分：1辺につき2枚の板。段々に高さを変え、互い違いに前後へずらす
    tops=[(36.0,33.6),(30.8,30.0),(28.0,27.2),(26.0,28.4),(29.5,31.0),(30.0,31.8),(30.6,29.4),(29.0,31.0),(31.4,30.2),(32.4,34.4)]
    cen=V(0,0,0); panels=[]
    for i in range(N):
        j=(i+1)%N; P,Q=belt[i],belt[j]
        d=(Q-P)[:2]; L=np.hypot(*d); nrm=np.array([-(Q-P)[1],(Q-P)[0]])/L
        mid=(P+Q)[:2]/2
        if nrm@mid<0: nrm=-nrm
        cut=0.52 if i%2==0 else 0.46
        for s,(t0,t1) in enumerate([(0,cut),(cut,1)]):
            h=tops[i][s]
            # 片側だけ奥に引っこめて、割れ目を作る
            o0,o1=((0.0,-0.35) if s==0 else (-2.3,-0.15))
            if i not in (0,): 
                if s==0: o0=-1.7 if i in (1,2,4,6,8) else 0.0
            if i==9 and s==1: o1=0.0
            A=P+(Q-P)*t0; B=P+(Q-P)*t1
            A[:2]+=nrm*o0; B[:2]+=nrm*o1
            lean=0.035*(h-20)
            h0=h+ (0 if (i+s)%2==0 else -1.0); h1=h-(1.6 if (i+s)%2==0 else 0.2)
            if i==0 and s==0: h0,h1,lean=36.0,33.0,0.0
            if i==9 and s==1: h0,h1,lean=33.2,36.0,0.0
            D=np.array([A[0]-nrm[0]*lean,A[1]-nrm[1]*lean,h0]); C=np.array([B[0]-nrm[0]*lean,B[1]-nrm[1]*lean,h1])
            panels.append((A,B,C,D,nrm))
            T+= [(A,D,B)[::-1],(B,D,C)[::-1]] if (i+s)%2 else [(A,D,C)[::-1],(A,C,B)[::-1]]
    return T,panels,belt,base,side

def orient(t):
    a,b,c=t; n=np.cross(b-a,c-a); m=(a+b+c)/3
    return t if n[0]*m[0]+n[1]*m[1]>0 else (a,c,b)

def clip(poly,tri):
    """長方形を三角形で切り抜く（2次元）。"""
    out=poly
    for i in range(3):
        a,b=tri[i],tri[(i+1)%3]; ex,ey=b[0]-a[0],b[1]-a[1]; inp=out; out=[]
        if not inp: return out
        side=[ex*(p[1]-a[1])-ey*(p[0]-a[0]) for p in inp]
        for k in range(len(inp)):
            p,q=inp[k],inp[(k+1)%len(inp)]; s0,s1=side[k],side[(k+1)%len(inp)]
            if s0>=0: out.append(p)
            if (s0>=0)!=(s1>=0):
                t=s0/(s0-s1); out.append((p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t))
    return out

def stones(tri,rng,w=STONE_W,h=STONE_H,gap=0.010,depth=0.045):
    """三角形1枚分の石。[(頂点(2次元,石の面), 出っぱり, 乱数3つ)] と座標系を返す。"""
    a,b,c=tri; n=np.cross(b-a,c-a); n/=np.linalg.norm(n)
    # 段の向き：いちばん水平に近い辺にそろえる
    E=[(b-a),(c-b),(a-c)]; e=min(E,key=lambda k:abs(k[2])/np.linalg.norm(k)); u=e/np.linalg.norm(e)
    v=np.cross(n,u)
    if v[2]<0: u,v=-u,-v
    O=a; loc=[((p-O)@u,(p-O)@v) for p in (a,b,c)]
    if (loc[1][0]-loc[0][0])*(loc[2][1]-loc[0][1])-(loc[1][1]-loc[0][1])*(loc[2][0]-loc[0][0])<0: loc=[loc[0],loc[2],loc[1]]
    x0,x1=min(p[0] for p in loc),max(p[0] for p in loc); y0,y1=min(p[1] for p in loc),max(p[1] for p in loc)
    res=[]; y=y0; 
    while y<y1:
        x=x0-rng.random()*w
        while x<x1:
            ww=w*(0.62+0.76*rng.random()); 
            r=[(x+gap/2,y+gap/2),(x+ww-gap/2,y+gap/2),(x+ww-gap/2,y+h-gap/2),(x+gap/2,y+h-gap/2)]
            p=clip(r,loc)
            if len(p)>=3:
                A=0.5*abs(sum(p[k][0]*p[(k+1)%len(p)][1]-p[(k+1)%len(p)][0]*p[k][1] for k in range(len(p))))
                if A>0.004: res.append((p,rng.random()**1.6*depth,(rng.random(),rng.random(),rng.random())))
            x+=ww
        y+=h
    return res,(O,u,v,n)

def stone_mat(detail=1.0):
    n=NT("granite"); uv=n.n("UVMap",uv_map="uv").outputs[0]
    at=n.n("Attribute",attribute_name="rnd"); sep=n.n("SeparateColor",{"Color":at.outputs["Color"]})
    r1,r2,r3=sep.outputs[0],sep.outputs[1],sep.outputs[2]
    off=n.n("CombineXYZ",{"X":n.math("MULTIPLY",r2,37.0),"Y":n.math("MULTIPLY",r3,53.0),"Z":n.math("MULTIPLY",r1,19.0)}).outputs[0]
    p=n.n("VectorMath",{0:uv,1:off},operation="ADD").outputs[0]
    st=n.n("Mapping",{"Vector":p,"Scale":(2.2,11.0,1.0)}).outputs[0]     # 横に流れる割れ肌
    streak=n.n("TexNoise",{"Vector":st,"Scale":1.6,"Detail":7.0,"Roughness":0.68,"Distortion":0.6}).outputs[0]
    fine=n.n("TexNoise",{"Vector":p,"Scale":34.0,"Detail":4.0,"Roughness":0.75}).outputs[0]
    big=n.n("TexNoise",{"Vector":p,"Scale":2.4,"Detail":3.0}).outputs[0]
    tone=n.ramp(r1,[(0.0,(0.075,0.080,0.088)),(0.40,(0.125,0.130,0.138)),(0.78,(0.19,0.195,0.20)),(1.0,(0.33,0.33,0.325))])
    vein=n.ramp(streak,[(0.36,(0.45,0.45,0.46)),(0.55,(1.0,1.0,1.0)),(0.72,(2.0,2.0,1.95))])
    c=n.mix(1.0,tone,vein,"MULTIPLY")
    c=n.mix(1.0,c,n.ramp(fine,[(0.35,(0.72,0.72,0.72)),(0.68,(1.3,1.3,1.3))]),"MULTIPLY")
    warm=n.mix(n.math("MULTIPLY",r3,0.5),(1,1,1),(1.12,1.0,0.86)); c=n.mix(1.0,c,warm,"MULTIPLY")
    h=n.math("ADD",n.math("MULTIPLY",streak,1.0),n.math("ADD",n.math("MULTIPLY",fine,0.22),n.math("MULTIPLY",big,0.8)))
    b=n.n("Bump",{"Height":h,"Strength":0.85*detail,"Distance":0.055}).outputs[0]
    n.bsdf(color=c,rough=0.78,normal=b,spec=0.35); return n.m

def build_stones(tris,seed=3,coll=None,mat=None,split=False,name="stones"):
    rng=random.Random(seed); mat=mat or stone_mat(); obs=[]; total=0
    V,F,C,UV=[],[],[],[]
    for ti,t in enumerate(tris):
        if split: V,F,C,UV=[],[],[],[]
        S,(O,u,v,n)=stones(orient(t),rng); total+=len(S)
        for p,d,r in S:
            b=len(V); k=len(p); P3=[O+u*q[0]+v*q[1] for q in p]
            V+= [q+n*(0.06+d) for q in P3]+[q-n*0.03 for q in P3]
            col=(*r,1); F.append(tuple(range(b,b+k))); C.append(col); UV+=[q for q in p]
            for i in range(k):
                j=(i+1)%k; F.append((b+j,b+i,b+k+i,b+k+j)); C.append((r[0]*0.6,r[1],r[2],1)); UV+=[p[j],p[i],p[i],p[j]]
        if split: obs.append(mesh_obj(f"{name}{ti}",V,F,mat,coll,uv=UV,col=C))
    if not split: obs.append(mesh_obj(name,V,F,mat,coll,uv=UV,col=C))
    return obs,total

def build(coll=None,split=False):
    T,panels,belt,base,side=shape(); T=[orient(t) for t in T]
    obs,total=build_stones(T,split=split,coll=coll)
    dark=plain("joint",(0.012,0.013,0.015),0.9)
    # 目地の奥（石のすきまから見える暗い下地）
    V=[];F=[]
    for t in T:
        b=len(V); n=np.cross(t[1]-t[0],t[2]-t[0]); n/=np.linalg.norm(n); V+=[p-n*0.01 for p in t]; F.append((b,b+1,b+2))
    back=mesh_obj("backing",V,F,dark,coll)
    # 板の横（割れ目）と上のふち、屋根
    rng=random.Random(9); walls=[]
    for k,(A,B,C,D,nrm) in enumerate(panels):
        n3=np.array([nrm[0],nrm[1],0]); 
        for lo,hi in ((A,D),(B,C)):
            a2,b2=lo-n3*3.2,hi-n3*3.2
            walls+= [(lo,a2,hi),(a2,b2,hi)]
    ws,_=build_stones(walls+[(t[0],t[2],t[1]) for t in []],seed=5,coll=coll,mat=bpy.data.materials["granite"],name="slits")
    V=[];F=[]
    for t in walls: b=len(V); V+=list(t); F.append((b,b+1,b+2))
    mesh_obj("slitback",V,F,dark,coll)
    V=[];F=[]
    for k,(A,B,C,D,nrm) in enumerate(panels):
        i=k//2; P,Q=belt[i],belt[(i+1)%len(belt)]; t0,t1=((0,0.5) if k%2==0 else (0.5,1)); n3=np.array([nrm[0],nrm[1],0])
        cut=0.52 if i%2==0 else 0.46; t0,t1=((0,cut) if k%2==0 else (cut,1)); b=len(V)
        V+=[P+(Q-P)*t0+n3*0.02,P+(Q-P)*t1+n3*0.02,P+(Q-P)*t1-n3*3.2,P+(Q-P)*t0-n3*3.2]; F.append((b,b+1,b+2,b+3))
    n=NT("ledge"); n.bsdf(color=(0.10,0.103,0.108),rough=0.85); mesh_obj("ledges",V,F,n.m,coll)
    b0,m0,k0=side[0]; inn=np.array([3.0,5.0,0.0]); dk=plain("inner",(0.02,0.021,0.023),0.35)
    mesh_obj("door",[b0,m0,k0,b0+inn,m0+inn,k0+inn*0.9],[(3,4,5),(0,2,5,3),(1,4,5,2),(0,3,4,1)],dk,coll)
    V=[];F=[]   # 上の板の裏（屋上側）
    for A,B,C,D,nrm in panels:
        b=len(V); n3=np.array([nrm[0],nrm[1],0]); V+=[p-n3*0.55 for p in (A,B,C,D)]; F.append((b+3,b+2,b+1,b))
    mesh_obj("parapet",V,F,plain("parapet",(0.33,0.335,0.34),0.7),coll)
    cap=Boxes(); steel=plain("cap",(0.10,0.105,0.11),0.45,0.6)
    for A,B,C,D,nrm in panels:
        v=Vector(C-D); L=v.length; m=(Vector(C)+Vector(D))/2; q=v.to_track_quat('X','Z').to_matrix()
        off=Vector((nrm[0],nrm[1],0))
        cap.add(m-off*0.25+Vector((0,0,0.03)),(L+0.1,0.8,0.09),rot=q)
    cap.obj("caps",steel,coll)
    # 屋上（内側）
    white=plain("roofw",(0.55,0.56,0.57),0.7)
    ring=[p.copy() for p in belt]; V=[(p[0]*0.93,p[1]*0.93,24.5) for p in ring]; mesh_obj("roof",V,[tuple(range(len(V)))[::-1]],white,coll)
    rb=Boxes()
    for x,y,sx,sy,sz in ((-6,2,16,12,3.2),(9,8,9,8,2.6),(8,-9,8,7,2.4),(-15,-4,6,9,1.8)): rb.add((x,y,24.5+sz/2),(sx,sy,sz),rot=0.2)
    rb.obj("roofbox",white,coll)
    return obs,T,total
if __name__=="__main__":
    T,*_=shape(); print(len(T)); r=random.Random(1); print(sum(len(stones(orient(t),r)[0]) for t in T))
