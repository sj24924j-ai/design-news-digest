"""カットの一覧とカメラの動き（bpy なしで読める）。"""
import math, os, sys
import numpy as np
W,H=900,1600; AZ=math.radians(36)
def smooth(x): x=min(1,max(0,x)); return x*x*(3-2*x)
def L(a,b,u): return np.array(a,float)*(1-u)+np.array(b,float)*u
def line(p0,p1,l0,l1,lens0,lens1=None,ease=0.35,roll=(0,0)):
    def f(u):
        v=u*(1-ease)+smooth(u)*ease; return L(p0,p1,v),L(l0,l1,v),lens0+((lens1 or lens0)-lens0)*v,roll[0]+(roll[1]-roll[0])*v
    return f
def orbit(a0,a1,r0,r1,z0,z1,look,lens,ease=0.6):
    def f(u):
        v=u*(1-ease)+smooth(u)*ease; a=math.radians(a0+(a1-a0)*v); r=r0+(r1-r0)*v; return np.array([look[0]+r*math.cos(a),look[1]+r*math.sin(a),z0+(z1-z0)*v]),np.array(look,float),lens,0.0
    return f
def ahead(p,d,az=AZ,z=0): return (p[0]+d*math.cos(az),p[1]+d*math.sin(az),z)
def rampcam(u):   # 坂道を歩く目線
    v=u; a=-1.25+1.05*v; r=12.3; z=1.6+r*1.05*v/11; b=a+0.62; return np.array([r*math.cos(a),r*math.sin(a),z]),np.array([13.6*math.cos(b),13.6*math.sin(b),z+0.75]),19,0.0
HP=(-44,-83)
def hall(u):
    v=smooth(u*1.05); d=-11+7.5*v; p=np.array([d*math.cos(AZ),d*math.sin(AZ),1.6+13]); e=0.0+0.085*v; return p,p+np.array([math.cos(AZ),math.sin(AZ),e]),24+27*smooth((u-0.42)/0.52),0.0
SHOTS={
 "A1":("day",0,2.35,4,"depth",line((-6,-71,2.6),(-1.5,-69.5,2.5),(0,0,5.5),(0,0,4.0),19)),
 "A2":("day",2.35,4,8,"depth",None),
 "A3":("day",4,6.2,5,"depth",line((0,-69,2.6),(0,-67.5,2.7),(0,0,-7.2),(0,0,-7.6),27,28.5,0)),
 "B1":("day",6.2,9.05,5,"depth",line((4.5,-41,1.4),(13.5,-34,1.5),(39,-13,7.4),(39.5,-13.5,8.6),19)),
 "B2":("day",9.05,13.1,5,"depth",line((-70,-92,30),(-52,-96,42),(16,-8,8),(22,-6,9),24)),
 "C1":("day",13.1,16.2,5,"depth",line((-15,-31,1.0),(-7,-29,1.0),(0,-9,9.5),(1,-9,10.5),18)),
 "C2":("day",16.2,19.2,5,"depth",None),"C3":("day",19.2,21.6,15,"depth",None),"C4":("day",21.6,23.6,5,"depth",None),   # 3つでひと続き。速く引く所だけ元絵を増やす
 "D1":("day",23.6,26.9,9,"depth",line((-9.5,-14.2,3.4),(-4.6,-16.0,4.6),(-4.2,-6.5,5.4),(0.2,-7.5,6.7),24)),
 "D2":("asm",26.9,30.9,15,"vector",line((-15,-58,5),(-8,-55,7),(0,0,8.0),(0,0,7.6),22)),
 "E1":("drip",30.9,33.8,15,"depth",line((-7.5,-49.0,0.9),(-6.6,-48.3,0.95),(38,-15.5,2.2),(38,-15.5,2.4),23)),
 "E2":("day",33.8,37.8,4,"depth",line((-40,-66,17),(-33,-68,18),(-3,-6,3.5),(-2,-6,3.5),23)),
 "F1":("cut",37.8,41.6,5,"depth",line((-14,-56,21),(4,-54,25),(0,0,5.0),(0,0,5.6),25)),
 "F2":("ramp",41.6,45.2,7,"depth",rampcam),
 "G1":("hall",45.2,49.55,7,"depth",hall),
 "H1":("day",49.55,51.9,4,"depth",line((-35,-71,2.6),(-33,-69,2.6),(13,0,6.5),(13,0,6.5),21)),
 "H2":("day",51.9,54.55,4,"depth",line((-31,-70,2.2),(-26.5,-63,2.6),(13,0,6.5),(14,0,7.0),20,None,0)),
 "N2":("dusk",53.35,56.85,4,"depth",None),
}
def cam(name,t):
    s=SHOTS[name]
    if name in("H2","N2"): return SHOTS["H2"][5]((t-51.9)/(56.85-51.9))
    if name=="A2":   # 建物から水面へ見下ろす
        v=smooth((t-2.35)/1.65); return L((-1.5,-69.5,2.5),(0,-69,2.6),v),L((0,0,4.0),(0,0,-7.2),v),19+8*v,0.0
    if name in("C2","C3","C4"):   # 足もと → 上のはし
        v=smooth((t-19.25)/2.3); d=(t-16.2)/7.4; return L((-2.5+3*d,-27,1.9),(1.5*d,-73+4*d,8.5),v),L((0,0,2.4),(0,0,9.5),v),22-1.5*v,0.0
    return s[5]((t-s[1])/(s[2]-s[1]))
def nkeys(name): s=SHOTS[name]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(name,t):
    p,l,lens,roll=cam(name,t); f=l-p; f=f/np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f)
    c,s=math.cos(roll),math.sin(roll); r,u=r*c+u*s,-r*s+u*c
    M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print(sum(nkeys(n) for n in SHOTS),{n:nkeys(n) for n in SHOTS})
