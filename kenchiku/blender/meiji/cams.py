"""4本目 明治公園のカット一覧とカメラ。"""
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
def way(t):   # 空中の道の中心線（model.loop と同じ式）
    return np.array([-9.5+23.0*math.cos(t),0.3+15.6*math.sin(t)*(1-0.20*math.cos(t))+1.1*math.sin(3*t),4.35-0.55*(1-math.cos(t))/2+0.18*math.sin(2*t)])
def walk(u):   # 道を歩く目線
    t=2.55-1.0*u; return way(t)+[0,0,1.6],way(t-0.42)+[0,0,1.75+0.5*u],18,0.0
def climb(u): v=u; return L((9.0,-13.5,9.6),(12.2,-10.0,14.0),v),L((17.5,2,11.8),(20.0,4,16.2),v),18,0.0
# 30 と書いたカットは、手すりや草が近いので、間を補わず全コマを描く（始まりは動画のコマに合わせる）
SHOTS={
 "A1":("day",0,3.05,5,"depth",line((-33.5,-5.2,1.3),(-25.5,-4.2,1.5),(6,0.5,4.6),(8,0.5,6.0),18)),
 "A2":("day",3.05,5.35,10,"depth",orbit(-150,-120,46,44,13,30,(-4,0,4.5),22,0.3)),
 "B1":("day",5.35,7.65,5,"depth",line((-14,-9,1.5),(-9,-7.5,1.6),(24,1,8.5),(24,1,9),17)),
 "B2":("day",7.65,12.55,4,"depth",orbit(-122,-96,92,98,70,84,(0,0,6),25,0.3)),
 "C1":("day",377/30-1e-6,16.5,30,"depth",line((4,-19,1.6),(8,-19.5,1.6),(22,-2,10.5),(22,-2,11),17)),
 "C2":("stack",16.5,21.75,12,"vector",line((-24,-38,17),(-18,-41,20),(8,0,6.0),(9,0,7.0),20)),
 "D1":("day",653/30-1e-6,24.1,30,"depth",walk),
 "D2":("day",24.1,28.75,5,"depth",orbit(-118,-92,64,62,44,50,(3,0,5),21,0.3)),
 "E1":("grow",28.75,31.45,12,"vector",orbit(-172,-160,46,44,24,26,(0,0,3.5),20,0.3)),
 "E2":("day",944/30-1e-6,34.65,30,"depth",line((-8,-32,1.6),(-5,-32,1.6),(5,-22,4.4),(7.5,-22,4.8),19)),
 "F1":("day",1040/30-1e-6,37.55,30,"depth",line((-6,-20,6.5),(-3,-20,7.5),(24.5,1,8.6),(24.5,1,8.8),19)),
 "F2":("sauna",37.55,40.05,5,"depth",line((0.25,-2.75,1.35),(-0.1,-1.75,1.3),(0,2.6,1.35),(0,2.6,1.3),18)),
 "G1":("day",1202/30-1e-6,42.05,30,"depth",climb),
 "G2":("day",42.05,44.8,5,"depth",line((33.5,-7.5,17.3),(31,-6.8,17.9),(8,4,16.6),(8,4,16.4),18)),
 "H1":("night",44.8,47.05,5,"depth",line((-30,-5,1.4),(-24.5,-4.2,1.6),(8,0.5,5.4),(8,0.5,6.2),18)),
 "H2":("night",47.05,51.85,5,"depth",orbit(-126,-104,60,68,34,44,(4,0,5),21,0.3)),
}
def cam(n,t): s=SHOTS[n]; return s[5]((t-s[1])/(s[2]-s[1]))
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); p=np.asarray(p,float); f=np.asarray(l,float)-p; f=f/np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print(sum(nkeys(n) for n in SHOTS))
