"""8本目 ぐりんぐりんのカット一覧とカメラ。"""
import math,sys,os
import numpy as np
W,H=900,1600
def smooth(x): x=min(1,max(0,x)); return x*x*(3-2*x)
def L(a,b,u): return np.array(a,float)*(1-u)+np.array(b,float)*u
def line(p0,p1,l0,l1,lens0,lens1=None,ease=0.35):
    def f(u): v=u*(1-ease)+smooth(u)*ease; return L(p0,p1,v),L(l0,l1,v),lens0+((lens1 or lens0)-lens0)*v,0.0
    return f
def orbit(a0,a1,r0,r1,z0,z1,look,lens,ease=0.4):
    def f(u): v=u*(1-ease)+smooth(u)*ease; a=math.radians(a0+(a1-a0)*v); r=r0+(r1-r0)*v; return np.array([look[0]+r*math.cos(a),look[1]+r*math.sin(a),z0+(z1-z0)*v]),np.array(look,float),lens,0.0
    return f
def wp(x,l):
    """屋根の座標（長手, よこ）→ 平面の位置。"""
    d=9*math.pi/92*math.cos(math.pi*x/92); h=math.hypot(1,d); return np.array([x-d/h*l,9*math.sin(math.pi*x/92)+l/h])
PATH=lambda x: -2.2+2.0*math.sin(x*.13+.6)
def D1(u): v=u*.6+smooth(u)*.4; a=-20+8*v; b=a+17; return np.array([*wp(a,PATH(a)),1.65]),np.array([*wp(b,PATH(b)+2.5),2.6+1.2*v]),16,0.0
def D3(u): v=smooth(u); B=np.array([*wp(.35,-4.35),0]); return B+L((-.72,-1.42,1.72),(-.42,-1.38,1.66),v),B+L((.03,-.05,1.27),(.01,-.05,1.24),v),72+12*v,0.0
SHOTS={
 "A1":("day",0.0,3.3,6,"depth",line((-92,-47,1.6),(-86,-43,2.4),(-58,-8,6.2),(-57,-8,6.6),29)),
 "A2":("day",3.3,5.5,8,"depth",line((8,-39,1.7),(5,-32,1.8),(0,-12,4.2),(0,-12,4.4),21)),
 "B1":("day",5.5,8.9,5,"depth",orbit(-30,-23,158,142,64,70,(10,-3,1),21)),
 "B2":("day",8.9,11.4,7,"depth",line((-43,17,1.6),(-46,13.6,1.6),(-61,3,4.4),(-62,2,4.7),17)),
 "C1":("cloth",11.4,17.2,10,"vector",orbit(-36,-27,158,150,56,62,(14,-4,1),21,0.3)),
 "C3":("day",17.2,20.2,5,"depth",orbit(-160,-153,140,144,86,90,(4,0,0),21)),
 "C4":("day",20.2,24.15,6,"depth",line((14,-30,3.2),(9,-27.5,4.2),(2,-19,6.6),(0,-19,6.9),30)),
 "D1":("in",24.15,27.35,10,"depth",D1),
 "D2":("in",27.35,31.65,8,"depth",line((-7,-4.5,1.6),(-4,-3.8,1.6),(3,1,8.5),(6,2,4.6),15)),
 "D3":("fly",31.65,36.1,15,"vector",D3),
 "E1":("day",36.1,38.95,14,"depth",None),
 "E2":("day",38.95,42.55,8,"depth",None),
 "F1":("day",42.55,46.35,5,"depth",line((-6,-2,222),(4,0,200),(-4,0,0),(2,0,0),24)),
 "F2":("day",46.35,48.85,6,"depth",line((-70,-38,3.0),(-64,-36,4.2),(-52,0,7),(-52,0,7.2),22)),
 "G1":("dusk",48.85,53.25,5,"depth",line((14,-44,1.8),(9,-37,2.0),(-1,-10,5.0),(-1,-10,5.2),20)),
 "G2":("dusk",53.25,59.33,5,"depth",orbit(-36,-47,136,156,46,62,(10,-3,1),21)),
}
def cam(n,t):
    s=SHOTS[n]; u=(t-s[1])/(s[2]-s[1])
    if s[5]: return s[5](u)
    import json; K=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"deck.json"))); D=np.array(K["deck"])   # 屋上の道の中心線（x の順）
    at=lambda x: np.array([np.interp(x,K["x"],D[:,i]) for i in range(3)])
    if n=="E1": x=-86+13*u; p=at(x)+[0,0,1.62]; q=at(x+11)+[0,0,1.5]; return p,q,18,0.0
    if n=="E2": p=at(-2)+[0,0,1.75]; a=math.radians(150-125*(u*.7+smooth(u)*.3)); return p,p+[math.cos(a),math.sin(a),-.05],16,0.0
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); p=np.asarray(p,float); f=np.asarray(l,float)-p; f=f/np.linalg.norm(f); up=[1,.12,0] if n=="F1" else [0,0,1]; r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print({n:nkeys(n) for n in SHOTS},sum(nkeys(n) for n in SHOTS))
