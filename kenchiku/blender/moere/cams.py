"""3本目 モエレ沼公園のカット一覧とカメラ。"""
import math
import numpy as np
W,H=900,1600
def smooth(x): x=min(1,max(0,x)); return x*x*(3-2*x)
def L(a,b,u): return np.array(a,float)*(1-u)+np.array(b,float)*u
def line(p0,p1,l0,l1,lens0,lens1=None,ease=0.35):
    def f(u): v=u*(1-ease)+smooth(u)*ease; return L(p0,p1,v),L(l0,l1,v),lens0+((lens1 or lens0)-lens0)*v,0.0
    return f
def orbit(a0,a1,r0,r1,z0,z1,look,lens,ease=0.6):
    def f(u): v=u*(1-ease)+smooth(u)*ease; a=math.radians(a0+(a1-a0)*v); r=r0+(r1-r0)*v; return np.array([look[0]+r*math.cos(a),look[1]+r*math.sin(a),z0+(z1-z0)*v]),np.array(look,float),lens,0.0
    return f
SHOTS={
 "A1":("day",0,2.1,15,"depth",line((40,-300,1.1),(32,-295,1.3),(9,-220,15),(8,-220,16),24)),
 "A2":("under",2.1,6.85,9,"depth",None),
 "B1":("day",6.85,9.3,5,"depth",line((184,-254,1.6),(196,-246,2.2),(248,-190,16),(248,-190,16),19)),
 "B2":("day",9.3,12.75,4,"depth",orbit(-118,-100,430,410,120,140,(20,-60,8),24)),
 "C1":("day",12.75,16.05,5,"depth",line((-22,-290,1.2),(-12,-287,1.3),(10,-245,12.0),(10,-245,12.5),18)),
 "C2":("day",16.05,19.35,4,"depth",orbit(-150,-128,520,560,270,330,(30,-40,0),24)),
 "C3":("clay",19.35,24.1,4,"depth",None),
 "C4":("day",22.95,27.4,4,"depth",None),
 "D1":("day",27.4,30.55,4,"depth",line((-150,-238,5),(-138,-228,12),(0,0,30),(0,0,31),20)),
 "D2":("day",30.55,34.1,5,"depth",line((-3.0,-4.0,54.1),(-1.2,-1.4,54.5),(60,95,44),(75,90,46),20)),
 "E1":("spray",34.1,38.05,15,"vector",line((-238,-203,2.7),(-243,-197,3.0),(-270,-150,11.0),(-270,-150,11.8),25)),
 "F1":("day",38.05,42.7,4,"depth",line((194,-250,1.6),(208,-248,2.4),(249,-190,17),(249,-190,17),20)),
 "F3":("day",42.7,45.05,4,"depth",None),
 "F2":("winter",43.95,46.65,4,"depth",None),
 "G1":("sunset",46.65,49.35,4,"depth",line((60,-330,16),(52,-316,22),(10,-110,20),(10,-110,20),23)),
 "G2":("sunset",49.35,54.05,4,"depth",orbit(-104,-70,440,470,90,120,(40,-60,14),24)),
}
CO=orbit(-112,-86,470,430,235,200,(20,-50,0),25); PO=line((192,-262,14),(205,-268,16),(247,-190,14.5),(247,-190,14.5),23)
def cam(n,t):
    s=SHOTS[n]
    if n in("C3","C4"): return CO((t-19.35)/(27.4-19.35))
    if n in("F2","F3"): return PO((t-42.7)/(46.65-42.7))
    if n=="A2":   # 芝生の上から、地面の中へ
        v=smooth((t-2.3)/2.7); d=(t-2.1)/4.75; z=5.5-19.5*v; return np.array([2.0-2*d,-352+2.0*d,z]),np.array([2.0-2*d,-330,z+3.0*(1-v)-0.4*v]),23,0.0
    return s[5]((t-s[1])/(s[2]-s[1]))
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); f=l-p; f=f/np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print(sum(nkeys(n) for n in SHOTS))
