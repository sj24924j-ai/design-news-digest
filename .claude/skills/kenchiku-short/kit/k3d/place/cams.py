"""7本目 武蔵野プレイスのカット一覧とカメラ。"""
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
CX=lambda i: (i-1.5)*9; CY=lambda j: 5.4+9*j
SHOTS={
 "A1":("day",0.0,3.05,6,"depth",line((36,-22,1.7),(32,-20,1.9),(14,4,7.4),(14,4,7.8),20)),
 "A2":("day",3.05,4.9,8,"depth",line((8.5,-9.5,5.0),(6.8,-8.0,6.4),(4.5,1,6.6),(4.5,1,6.9),24)),
 "B1":("day",4.9,8.1,5,"depth",orbit(-103,-95,86,78,30,34,(0,6,3),23)),
 "B2":("day",8.1,12.05,5,"depth",line((-8.2,-27.6,1.35),(-6.0,-26.4,1.45),(1,0,5.6),(1,0,5.8),20)),
 "C1":("in",12.05,15.95,9,"depth",line((CX(0)-1.5,CY(0)+.1,1.6),(CX(1)-1.5,CY(0)+.1,1.6),(CX(2),CY(0),1.9),(CX(3),CY(0),1.9),15)),
 "C2":("in",15.95,19.55,6,"depth",line((CX(0)+1.0,CY(1)-1.4,1.55),(CX(0)+2.6,CY(1)-1.3,1.6),(CX(1),CY(1)-.1,1.35),(CX(1),CY(1),1.35),18)),
 "D1":("rooms",19.55,23.7,10,"vector",orbit(-58,-48,72,64,30,25,(0,17,5.5),24,0.4)),
 "D2":("plan",23.7,27.0,5,"depth",orbit(-103,-95,17,14,46,43,(0,15.5,0),21,0.3)),
 "D3":("in",27.0,31.85,10,"depth",line((CX(2)-.2,CY(0)-2.8,1.6),(CX(2),CY(1)+1.2,1.6),(CX(2),CY(2),2.0),(CX(2),CY(2)+3,2.7),18)),
 "E1":("spiral",31.85,33.95,12,"depth",None),
 "E2":("b1",33.95,37.8,6,"depth",line((CX(1)-.9,CY(0)+3.0,1.5),(CX(1)-.3,CY(1)-3.6,1.5),(CX(1)+.3,CY(1)+2.2,2.6),(CX(1)+.3,CY(1)+1.4,3.9),14)),
 "E3":("b2",37.8,41.55,6,"depth",line((CX(1)-2.6,CY(1)-3.1,1.55),(CX(1)-1.7,CY(1)-3.3,1.5),(CX(1)+.6,CY(1)+1.2,.95),(CX(1)+1.0,CY(1)+1.4,1.0),17)),
 "F1":("cafe",41.55,43.4,8,"depth",line((CX(1)+1.86,CY(1)-1.50,1.02),(CX(1)+1.76,CY(1)-1.47,1.07),(CX(1)+1.60,CY(1)-1.05,.735),(CX(1)+1.60,CY(1)-1.05,.735),30)),
 "F2":("cafe",43.4,47.6,6,"depth",line((CX(1)-3.4,CY(1)-3.9,1.6),(CX(1)-2.2,CY(1)-4.1,1.6),(CX(1)+.6,CY(1)+2,1.3),(CX(1)+.8,CY(1)+2,1.3),16)),
 "G1":("day",47.6,51.85,5,"depth",line((-15,-33,10.5),(-12,-27,8.0),(0,0,4.4),(0,0,4.8),19)),
 "H1":("dusk",51.85,54.85,5,"depth",line((19,-25,1.6),(16,-22.5,1.7),(3,0,6.4),(3,0,6.6),19)),
 "H2":("dusk",54.85,59.5,5,"depth",orbit(-72,-84,66,78,16,24,(0,6,5.0),23)),
}
def cam(n,t):
    s=SHOTS[n]; u=(t-s[1])/(s[2]-s[1])
    if n=="E1": a=math.radians(200+75*u); return np.array([1.45*math.cos(a),1.45*math.sin(a),2.75-1.0*u]),np.array([.25*math.cos(a+2.6),.25*math.sin(a+2.6),-6.0]),15,0.0
    return s[5](u)
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); p=np.asarray(p,float); f=np.asarray(l,float)-p; f=f/np.linalg.norm(f)
    if n=="E1": a=math.radians(200+75*(t-SHOTS[n][1])/2.1); up=[-math.cos(a),-math.sin(a),0]
    else: up=[0,0,1]
    r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print({n:nkeys(n) for n in SHOTS},sum(nkeys(n) for n in SHOTS))
