"""6本目 江別 蔦屋書店のカット一覧とカメラ。"""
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
SHOTS={
 "A1":("day",0.0,3.5,5,"depth",line((27,-26,1.7),(23.5,-23,1.9),(8.5,0,6.6),(8.5,0,7.0),20)),
 "A2":("in",3.5,5.1,8,"depth",line((0,6.2,5.7),(0,8.6,5.5),(0,33,4.6),(0,33,4.3),17)),
 "B1":("day",5.1,8.95,5,"depth",orbit(-44,-53,84,76,24,28,(1,10,2.5),25)),
 "B2":("day",8.95,12.25,5,"depth",line((-13,-20.5,1.7),(-8.5,-19.8,1.9),(1.5,0,6.6),(1.5,0,6.8),18)),
 "B3":("day",12.25,15.0,10,"depth",line((14.4,-1.25,1.35),(13.3,-1.05,1.7),(11.7,0.1,1.9),(12.2,0.1,2.1),26)),
 "B4":("day",15.0,19.6,6,"depth",line((12.6,-2.2,1.5),(11.5,-4.6,1.5),(12.6,0,6.8),(10.2,0,8.6),18)),
 "C1":("day",19.6,23.1,5,"depth",line((98,-46,30),(92,-52,36),(6,8,0),(2,8,0),24)),
 "C2":("split",23.1,27.4,10,"vector",None),
 "C3":("day",26.9,30.2,5,"depth",None),
 "D1":("in",30.2,33.7,8,"depth",line((0.9,0.9,1.6),(0.25,6.0,1.7),(0,16,1.8),(0,20,2.6),18)),
 "E1":("in",33.7,35.4,14,"depth",line((0.25,6.0,1.7),(0.1,8.0,1.75),(0,20,2.6),(0,24,7.6),15,ease=0.9)),
 "E2":("in",35.4,37.8,8,"depth",line((-3.6,12.6,1.9),(-3.2,13.4,2.3),(5.6,19.6,4.6),(5.6,19.6,4.7),14)),
 "E3":("in",37.8,41.05,12,"depth",line((3.0,12.4,1.5),(3.0,18.6,1.6),(5.2,27,5.8),(4.6,31,6.2),15)),
 "E4":("in",41.05,44.5,5,"depth",line((0,33.4,6.5),(0,30.6,6.9),(0,12,2.9),(0,11,2.6),17)),
 "F1":("in",44.5,47.1,6,"depth",line((3.6,34.2,1.5),(2.3,33.9,1.45),(0,38.0,1.45),(0,38.0,1.4),19)),
 "F2":("in",47.1,49.7,8,"depth",line((-3.9,36.9,1.5),(-3.5,39.4,1.55),(-2,60,2.6),(-1.6,60,3.2),18)),
 "G1":("wood",49.7,51.7,12,"depth",line((-3,58,1.7),(-1.5,64.5,1.8),(6,85,8.0),(8,85,11.0),17)),
 "G2":("wood",51.7,55.3,7,"depth",line((9.5,65,1.9),(6.5,60,1.8),(-0.5,42,3.7),(-0.5,42,3.5),22)),
 "H1":("dusk",55.3,58.8,5,"depth",line((-6.5,-24,1.7),(-4.5,-19.5,1.8),(0.8,0,5.9),(0.8,0,6.0),18)),
 "H2":("dusk",58.8,63.6,5,"depth",orbit(-58,-72,68,82,17,25,(2,8,3.0),24)),
}
RO=orbit(-124,-110,112,104,58,66,(0,14,0),24,0.3)
def cam(n,t):
    if n in("C2","C3"): return RO((t-23.1)/(30.2-23.1))
    s=SHOTS[n]; return s[5]((t-s[1])/(s[2]-s[1]))
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); p=np.asarray(p,float); f=np.asarray(l,float)-p; f=f/np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print({n:nkeys(n) for n in SHOTS},sum(nkeys(n) for n in SHOTS))
