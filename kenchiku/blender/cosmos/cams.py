"""9本目 ぎふメディアコスモスのカット一覧とカメラ。"""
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
Z=5.6                       # 2階の床
G6=(-8.4,-3.7); G7=(26.04,-3.7); G5=(10.92,5.18); G8=(3.36,-17.76); G0=(-20.16,27.38)
def rel(g,p,l,p2,l2,lens,lens2=None): f=lambda a: (g[0]+a[0],g[1]+a[1],Z+a[2]); return line(f(p),f(p2),f(l),f(l2),lens,lens2)
SHOTS={
 "A1":("in",0.0,3.85,7,"depth",rel(G6,(2.6,-13.0,1.5),(-.2,0,4.6),(1.4,-9.6,1.5),(-.1,0,4.9),17)),
 "A2":("open",3.85,5.95,7,"depth",orbit(-108,-99,104,96,80,72,(-2,1,2),24)),
 "B1":("day",5.95,9.05,5,"depth",orbit(-101,-93,150,138,50,56,(2,14,8),24)),
 "B2":("day",9.05,11.5,6,"depth",line((-3,-62,1.7),(-6,-59.5,1.8),(-20.5,-37,5.8),(-21.5,-37,6.2),19)),
 "C1":("day",11.5,445/30,5,"depth",line((-14,-82,23),(-6,-79,23.5),(18,0,11.0),(24,0,11.4),24)),
 "C2":("weave1",445/30,19.0,30,"vector",orbit(-74,-56,3.5,4.1,3.5,4.0,(0,0,1.2),24)),
 "C3":("weave2",19.0,23.3,30,"vector",orbit(-56,-28,7.6,12.6,6.8,11.0,(0,0,.7),26)),
 "C4":("day",23.3,28.4,4,"depth",line((-3,-14,196),(3,-6,176),(0,-2,0),(0,-1,0),24)),
 "D1":("in",28.4,31.0,7,"depth",rel(G5,(-8.2,-6.6,1.5),(0,0,5.6),(-6.6,-6.6,1.5),(.2,0,6.0),17)),
 "D2":("sect",31.0,35.15,5,"depth",line((-6.0,-31,10.2),(-7.6,-28.6,10.6),(-8.4,-3.7,10.0),(-8.4,-3.7,10.4),21)),
 "D3":("in",35.15,38.8,6,"depth",None),
 "D4":("sect",38.8,42.85,6,"depth",line((-10.0,-44,2.0),(-10.0,-41,-6.5),(-9.0,-3.7,1.0),(-9.0,-3.7,-9.0),21)),
 "D5":("day",42.85,47.2,5,"depth",line((34,-60,1.7),(31,-55,1.8),(22,-37,6.2),(21,-37,7.2),19)),
 "E1":("in",47.2,50.45,7,"depth",rel(G6,(-5.6,-3.2,1.55),(1.6,1.2,1.55),(-3.4,-4.4,1.5),(1.6,1.0,1.7),16)),
 "E2":("in",50.45,52.95,7,"depth",rel(G7,(-5.4,-6.6,1.35),(.6,.8,1.7),(-4.6,-5.0,1.25),(.6,.8,1.8),16)),
 "E3":("in",52.95,56.35,8,"depth",line((-36,10,Z+2.0),(-30,8.8,Z+1.9),(0,2,Z+2.3),(4,2,Z+2.5),18)),
 "F1":("dusk",56.35,59.15,5,"depth",line((-1,-34,Z+1.75),(-.2,-31,Z+1.75),(2.4,-10,Z+4.0),(2.4,-10,Z+4.4),17)),
 "F2":("dusk",59.15,64.7,5,"depth",orbit(-112,-98,104,92,30,44,(0,-8,7),23)),
}
def cam(n,t):
    s=SHOTS[n]; u=(t-s[1])/(s[2]-s[1])
    if n=="D3": a=math.radians(200+50*u); return np.array([G6[0]+1.0*math.cos(a),G6[1]+1.0*math.sin(a),Z+1.5+.7*u]),np.array([G6[0]+.15*math.cos(a+2.4),G6[1]+.15*math.sin(a+2.4),Z+9.2]),16,0.0
    return s[5](u)
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); p=np.asarray(p,float); f=np.asarray(l,float)-p; f=f/np.linalg.norm(f); up=[0,0,1]
    if n=="C4": up=[0,1,0]
    if n=="D3": a=math.radians(200+50*(t-SHOTS[n][1])/3.65); up=[-math.cos(a),-math.sin(a),0]
    r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print({n:nkeys(n) for n in SHOTS},sum(nkeys(n) for n in SHOTS))
