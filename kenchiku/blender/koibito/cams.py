"""19本目 白い恋人パーク のカット一覧とカメラ。"""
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
 "A1":("pop",0.0,3.97,12,"vector",line((1.0,1.9,9.2),(.35,3.9,9.9),(0,11,10.95),(0,11,10.9),31)),
 "A2":("day",3.97,7.63,6,"depth",line((-3.4,-24,1.7),(-2.6,-18.5,1.7),(8,4,6.6),(7,6,7.0),16)),
 "B1":("day",7.63,11.52,6,"depth",line((-6.3,-15.4,1.5),(-5.6,-12.9,1.5),(0,14,17.0),(0,14,16.6),17)),
 "C1":("day",11.52,15.2,6,"depth",line((-26,-34,30),(-14,-38,31),(3,22,8),(3,22,8),21)),
 "C2":("day",15.2,18.25,8,"depth",line((7.2,5.4,1.5),(6.2,5.0,1.8),(3.6,13,5.0),(2.0,13,13.5),16)),
 "C3":("day",18.25,23.56,6,"depth",line((8.6,-19.5,1.7),(8.9,-12.0,1.7),(18,-10,6.2),(18,-3,6.4),16)),
 "D1":("clock",23.56,26.98,12,"vector",line((-3.0,-4.5,3.2),(-1.9,-.6,5.0),(0,13,14.5),(0,13,13.2),21)),
 "D2":("clock",26.98,30.02,12,"vector",line((-4.6,5.6,10.4),(-3.5,5.1,10.5),(-.9,10.4,10.6),(.2,10.2,10.6),24)),
 "E1":("day",30.02,34.36,6,"depth",line((5.0,.3,1.65),(4.2,-.9,1.75),(-3.0,-5.8,2.0),(-5.0,-7.6,2.0),17)),
 "E2":("day",34.36,38.5,6,"depth",orbit(-118,-96,33,18,31,18,(0,2,6.0),18)),
 "F1":("fac",38.5,43.66,5,"depth",line((-3.6,1.5,1.72),(-1.2,1.5,1.66),(.6,4.6,.92),(2.6,4.6,.95),19)),
 "F2":("sand",43.66,47.34,13,"vector",line((-.20,-.34,.27),(-.03,-.28,.21),(-.10,.02,.02),(.10,.02,.02),29)),
 "F3":("can",47.34,51.67,6,"depth",line((-1.3,-3.6,1.6),(-.4,-2.7,1.5),(0,4,1.75),(0,4,1.6),20)),
 "G1":("night",51.67,57.21,5,"depth",line((.3,-31,1.6),(.1,-21,1.6),(0,2,4.8),(0,4,6.4),17)),
 "G2":("night",57.21,60.83,6,"depth",line((1.2,-13.6,1.1),(2.4,-13.1,1.15),(6.2,-7,2.3),(5.4,-5,2.8),18)),
 "H1":("day",60.83,63.91,6,"depth",line((-2.6,-31,1.7),(-2.0,-27.5,1.7),(1.2,0,5.2),(1.0,0,5.6),19)),
 "K1":("day",63.91,65.95,4,"depth",line((-5.9,-14.0,1.5),(-5.75,-13.5,1.5),(0,14,16.8),(0,14,16.8),17)),
 "K2":("night",65.95,69.98,5,"depth",line((-5.75,-13.5,1.5),(-5.9,-14.8,1.5),(0,14,16.8),(0,14,16.8),17)),
}
def cam(n,t): s=SHOTS[n]; return s[5]((t-s[1])/(s[2]-s[1]))
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); p=np.asarray(p,float); f=np.asarray(l,float)-p; f=f/np.linalg.norm(f); up=[0,0,1]
    r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print({n:nkeys(n) for n in SHOTS},sum(nkeys(n) for n in SHOTS))
