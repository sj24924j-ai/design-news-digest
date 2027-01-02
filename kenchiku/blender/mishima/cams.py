"""13本目 三島スカイウォークのカット一覧とカメラ。"""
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
def dz(y): return 2.6*(1-min(1,(y/200)**2))
def fujipan(u):
    """橋の先を見てから、左へふり向いて富士山へ。"""
    y=64+2.2*u; p=np.array([-.25,y,dz(y)+1.66]); k=smooth((u-.12)/.55); a=math.radians(92+33.5*k); e=math.radians(-3+7.4*k); return p,p+np.array([math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)])*50,23+45*smooth((u-.2)/.7),0.0
def grate(u):
    y=-95+1.5*u; p=np.array([.0,y,dz(y)+1.55]); k=smooth(u/.8); e=math.radians(-34-36*k); return p,p+np.array([0,math.cos(e),math.sin(e)])*5,20,0.0
SHOTS={
 "A1":("day",0.0,4.27,7,"depth",line((-.25,-150,dz(-150)+1.75),(-.25,-144,dz(-144)+1.75),(0,0,4.5),(0,0,5.5),21)),
 "A2":("day",4.27,8.16,5,"depth",line((92,-276,64),(74,-246,56),(0,-62,2),(0,-50,3),19)),
 "B1":("day",8.16,11.48,6,"depth",line((12.5,-232,1.75),(11,-228,1.75),(-3,-170,12.5),(-3,-165,13.5),19)),
 "B2":("shin",11.48,16.45,5,"depth",line((20.5,-210.5,3.6),(38,-236,27),(9,-150,3.2),(7.5,-70,-1),20)),
 "B3":("day",16.45,20.67,10,"depth",orbit(-72,-50,94,84,58,50,(0,-145,15),21)),
 "B4":("bld",20.67,26.8,4,"depth",line((-112,-56,-36),(-98,-20,-10),(9,4,-27),(9,6,-25),22)),
 "C1":("day",26.8,32.51,5,"depth",line((-15,-231,1.7),(-9,-226,1.9),(-1,-200,16),(0,-200,24),17)),
 "C2":("day",32.51,36.16,7,"depth",line((7.5,-186,42),(6.0,-142,27),(-.5,-96,6),(0,-60,3),21)),
 "C3":("day",36.16,40.88,7,"depth",line((.35,-38,dz(38)+1.66),(.35,-33,dz(33)+1.66),(-30,-6,7.4),(-30,4,8.4),22)),
 "D1":("day",40.88,44.58,10,"depth",grate),
 "D2":("day",44.58,47.87,12,"depth",fujipan),
 "D3":("day",47.87,51.84,5,"depth",line((-.3,-34,dz(34)+1.72),(-.3,-30,dz(30)+1.72),(-36,-64,2.6),(-36,-61,2.9),27,46)),
 "E1":("day",51.84,56.01,5,"depth",line((-23,-240,5.6),(-16,-231,4.8),(2,-196,9),(2,-190,10),19)),
 "E2":("day",56.01,59.78,5,"depth",line((66,-378,46),(54,-356,50),(0,-240,5),(0,-215,8),21)),
 "E3":("hana",59.78,64.6,6,"depth",line((.5,-13.0,1.6),(.3,-8.8,1.6),(-.2,0,3.3),(-.2,4,3.5),18)),
 "F1":("dusk",64.6,69.79,5,"depth",line((.35,-78,dz(78)+1.72),(.35,-71,dz(71)+1.72),(-15.5,-30,4.6),(-15.5,-23,5.2),22)),
}
def cam(n,t): s=SHOTS[n]; return s[5]((t-s[1])/(s[2]-s[1]))
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); p=np.asarray(p,float); f=np.asarray(l,float)-p; f=f/np.linalg.norm(f); up=[0,0,1]
    r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print({n:nkeys(n) for n in SHOTS},sum(nkeys(n) for n in SHOTS))
