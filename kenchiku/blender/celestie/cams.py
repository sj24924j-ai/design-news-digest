"""16本目 AOI CELESTIE COFFEE ROASTERY のカット一覧とカメラ。"""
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
def part(f,a,b): return lambda u: f(a+(b-a)*u)
SHOTS={
 "A1":("fall",0.0,3.85,12,"vector",line((-31,-27,1.9),(-28.5,-25,1.9),(1.5,1,9.5),(2,2,8.4),26)),
 "A2":("day",3.85,6.5,6,"depth",line((-33,-26,25),(-25,-30,21),(2,0,7.0),(2,0,7.2),25)),
 "A3":("day",6.5,9.15,8,"depth",line((-9.5,8.5,9.9),(-5.5,4.5,10.6),(2.5,5.2,9.4),(5.0,5.2,12.0),22)),
 "B1":("day",9.15,12.7,6,"depth",line((-29.6,-27.6,2.1),(-26.6,-24.6,2.1),(2,2,8.0),(2,2,8.0),33)),
 "C1":("day",12.7,16.4,6,"depth",line((-17.4,-14.2,1.5),(-14.6,-11.9,1.5),(0,0,6.3),(.5,.5,7.0),21)),
 "C2":("tiles",16.4,19.9,14,"vector",line((.25,-1.15,.85),(-.15,-1.0,1.0),(0,.9,.06),(0,1.25,.12),25)),
 "C3":("day",19.9,25.2,5,"depth",line((-16,-15,33),(-8,-13,36),(.5,1.2,9),(1.2,1.6,9),31)),
 "D1":("gard",25.2,28.5,8,"depth",line((-10.2,-5.6,1.55),(-7.7,-4.2,1.60),(-3.5,-1.2,2.3),(-1.0,.8,2.7),17)),
 "D2":("lift",28.5,32.5,12,"vector",orbit(-136,-126,30,28,27,26,(-.8,.4,2.6),25)),
 "E1":("in1",32.5,36.05,7,"depth",line((2.5,-7.3,1.62),(1.75,-5.5,1.60),(1.6,.6,1.42),(.9,1.4,1.5),17)),
 "E2":("in1",36.05,40.45,7,"depth",line((1.9,-7.3,1.62),(2.5,-7.0,1.58),(5.0,-5.8,1.02),(5.1,-5.5,1.06),25)),
 "E3":("in1",40.45,44.95,7,"depth",line((1.05,1.6,1.62),(.35,.9,1.42),(-5.5,-4.2,1.62),(-5.5,-4.2,1.75),17)),
 "F1":("in2",44.95,49.25,7,"depth",line((3.9,-6.9,5.55),(3.1,-4.9,5.55),(-.6,3.4,5.45),(-2.2,4.4,5.55),16)),
 "G1":("pud",49.25,51.85,8,"depth",line((.18,-.40,.27),(.10,-.36,.20),(0,0,.045),(0,0,.050),33)),
 "G2":("bur",51.85,55.0,8,"depth",line((-.34,-.34,.24),(-.22,-.40,.20),(-.005,0,.055),(-.005,0,.060),33)),
 "G3":("toa",55.0,58.75,7,"depth",line((.30,-.36,.33),(.14,-.38,.27),(.02,.02,.022),(.01,.03,.03),31)),
 "H1":("gnight",58.75,63.4,7,"depth",line((-10.7,-6.3,1.6),(-8.3,-4.6,1.62),(-3.4,-.9,2.9),(-1.5,.8,3.2),16)),
 "H2":("night",63.4,66.6,5,"depth",line((-25,-20,1.9),(-22,-17.5,1.95),(0,0,5.9),(0,0,6.1),25)),
 "K1":("dusk",66.6,73.0,5,"depth",line((-27.0,-25.0,2.1),(-29.8,-27.8,2.1),(2,2,8.0),(2,2,8.0),33)),
}
def cam(n,t): s=SHOTS[n]; return s[5]((t-s[1])/(s[2]-s[1]))
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); p=np.asarray(p,float); f=np.asarray(l,float)-p; f=f/np.linalg.norm(f); up=[0,0,1]
    r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print({n:nkeys(n) for n in SHOTS},sum(nkeys(n) for n in SHOTS))
