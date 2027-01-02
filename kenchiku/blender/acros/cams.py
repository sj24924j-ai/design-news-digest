"""14本目 アクロス福岡のカット一覧とカメラ。"""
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
GROW=orbit(-112,-76,118,98,58,66,(4,-4,22),21,ease=.0)
SHOTS={
 "A1":("day",0.0,3.5,6,"depth",line((5,-113,1.75),(4,-103,1.75),(3,-20,27),(3,-20,28),20)),
 "A2":("day",3.5,6.94,6,"depth",line((60,-118,46),(88,-92,62),(0,0,24),(0,2,24),19)),
 "B1":("day",6.94,10.39,5,"depth",line((-62,-176,92),(-44,-160,84),(2,0,14),(2,0,16),22)),
 "B2":("day",10.39,15.13,5,"depth",line((150,-74,68),(146,-50,62),(12,2,24),(12,2,26),20)),
 "B3":("north",15.13,18.9,5,"depth",line((-52,69.3,1.9),(-46,70.3,2.4),(-4,40,27),(0,40,28),16)),
 "C1":("day",18.9,23.93,6,"depth",line((2,-112,5),(-15,-64,48),(3,-30,14),(4,8,41),20)),
 "C2":("step",23.93,27.97,12,"vector",orbit(-58,-46,150,142,74,66,(0,2,26),22)),
 "C3":("cut",27.97,32.51,12,"vector",line((-4.2,-31.6,10.5),(-8.2,-36.8,14.0),(1.2,-26.6,9.1),(2.2,-25.0,10.2),23)),
 "D1":("young",32.51,38.19,5,"depth",part(GROW,0,.6)),
 "D2":("day",38.19,42.12,5,"depth",part(GROW,.6,1)),
 "D3":("near",42.12,47.52,7,"depth",line((20,-37,27),(30,-35,28.5),(25,-16,21.5),(37,-14,23),24)),
 "E1":("climb",47.52,50.05,8,"depth",line((21.9,-16.75,18.45),(23.4,-16.7,18.55),(33,-16.5,21.2),(34,-16.5,22.2),20)),
 "E2":("day",50.05,53.73,5,"depth",line((62,-96,40),(56,-88,52),(28,-8,27),(28,-6,29),24)),
 "E3":("day",53.73,58.6,6,"depth",line((4.5,35.6,60.62),(1.5,38.3,60.78),(-4,80,56.6),(-14,90,56.0),30)),
 "F1":("atrium",58.6,62.65,7,"depth",line((7.5,-16.5,2.1),(4.5,-12.5,7.5),(-2,4,8.5),(-2.5,6,10.5),15)),
 "F2":("hall",62.65,65.18,8,"depth",line((1.2,-17.5,7.6),(.6,-13.2,6.3),(0,8,6.4),(0,9,5.6),17)),
 "G1":("dusk",65.18,71.25,5,"depth",line((-8,-126,2.6),(3,-121,17),(3,-20,25),(3,-14,27),20)),
}
def cam(n,t): s=SHOTS[n]; return s[5]((t-s[1])/(s[2]-s[1]))
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); p=np.asarray(p,float); f=np.asarray(l,float)-p; f=f/np.linalg.norm(f); up=[0,0,1]
    r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print({n:nkeys(n) for n in SHOTS},sum(nkeys(n) for n in SHOTS))
