"""11本目 大阪中之島美術館のカット一覧とカメラ。"""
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
 "A1":("day",0.0,4.16,5,"depth",line((-60,-66,1.7),(-57,-62.5,1.7),(-22,-22,20),(-22,-22,21),19)),
 "A2":("day",4.16,7.1,6,"depth",line((-24.0,-43,6.4),(-23.0,-37.0,7.2),(-10,-10,12.5),(-8,-10,10.5),18)),
 "B1":("day",7.1,11.72,4,"depth",orbit(-128,-116,178,164,104,112,(0,0,8),25)),
 "B2":("day",11.72,14.1,5,"depth",line((-20,74,1.8),(-18,71,1.8),(2,31,19),(2,31,20),20)),
 "B3":("day",14.1,18.4,4,"depth",orbit(-62,-52,112,104,82,90,(0,0,24),25)),
 "C1":("fly",18.4,652/30,30,"vector",orbit(-132,-120,118,108,46,52,(0,0,19),25)),
 "C2":("macro",652/30,24.86,6,"depth",line((-.34,-.62,-.30),(.02,-.46,-.02),(.02,0,.10),(.12,0,.22),30)),
 "C3":("day",24.86,29.34,5,"depth",line((-37.5,-37.0,12.5),(-36.5,-35.5,21),(-31.5,-8,23),(-31.5,-4,27),23)),
 "C4":("in",29.34,33.46,6,"depth",line((-5.5,-25,7.1),(-5.0,-20.5,7.1),(.5,8,11.6),(.5,8,12.6),19)),
 "D1":("in",33.46,38.07,6,"depth",line((-2.8,-9.8,7.1),(-3.4,-6.5,7.1),(1.5,5,17),(1.2,8,27),16)),
 "D2":("in",38.07,41.8,6,"depth",line((-2.4,-25,31.2),(-2.0,-19,31.2),(2.6,-2,18),(2.8,2,16),17)),
 "D3":("in",41.8,45.75,8,"depth",line((3.8,-17.6,8.1),(3.8,-3.6,16.2),(3.0,0,18.0),(2.6,14,23.6),18,18,.2)),
 "D4":("xray",45.75,50.25,5,"depth",orbit(-142,-122,112,104,72,78,(0,0,20),25)),
 "D5":("in",50.25,54.86,6,"depth",line((13.5,9.2,21.0),(20.5,9.5,21.0),(31,9.6,22.8),(31,9.6,22.9),19)),
 "E1":("day",54.86,58.52,5,"depth",line((-74,20,2.2),(-71,15,2.2),(-31,0,19),(-31,0,20),20)),
 "F1":("dusk",58.52,61.99,5,"depth",line((-62,-58,1.7),(-59,-55,1.8),(-24,-20,20),(-24,-20,20.5),20)),
 "F2":("dusk",61.99,67.4,5,"depth",orbit(-138,-124,104,140,42,84,(0,0,20),24)),
}
def cam(n,t): s=SHOTS[n]; return s[5]((t-s[1])/(s[2]-s[1]))
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); p=np.asarray(p,float); f=np.asarray(l,float)-p; f=f/np.linalg.norm(f); up=[0,0,1]
    r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print({n:nkeys(n) for n in SHOTS},sum(nkeys(n) for n in SHOTS))
