"""5本目 頭大仏殿のカット一覧とカメラ。"""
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
g=lambda f: f/30-1e-6   # 全コマ描くカットは、動画のコマに合わせて始める
SHOTS={
 "A1":("dayA",g(0),2.85,30,"depth",line((13.5,52,7.0),(12.3,47,7.75),(0,0,13.4),(0,0,13.4),30)),
 "A2":("day",2.85,5.15,10,"depth",line((-9,-27,13.0),(-7.0,-20,14.4),(0,0,13.3),(0,0,13.2),26)),
 "B1":("day",5.15,7.9,5,"depth",orbit(-62,-76,96,90,29,33,(0,0,9),24,0.3)),
 "B2":("day",7.9,11.2,5,"depth",line((-5,-79,7.6),(-2.5,-73,9.4),(0,-20,8.6),(0,-20,9.2),23)),
 "B3":("day",11.2,14.1,8,"depth",orbit(160,195,23,20,14.0,13.4,(0,0,12.6),24,0.3)),
 "C1":("day",14.1,16.7,15,"depth",line((-1.2,-145.5,1.6),(-0.4,-142.2,1.6),(0,-80,1.6),(0,-80,2.2),20)),
 "C2":("day",16.7,20.0,5,"depth",line((26,-172,40),(16,-164,47),(0,-103,0),(0,-100,0),25)),
 "D1":("day",20.0,23.3,15,"depth",line((3.4,-70,1.7),(1.5,-57.5,1.7),(0.6,-30,3.4),(0,-14,3.2),20)),
 "D2":("tun",23.3,25.95,10,"depth",line((0.3,-47,1.65),(0.0,-27,1.7),(0,-6,3.2),(0,-6,3.6),18)),
 "E1":("in",25.95,28.2,12,"depth",line((0,-20.0,1.6),(0,-11.2,2.0),(0,0,4.9),(0,0,9.3),17,ease=0.9)),
 "E2":("in",28.2,33.0,5,"depth",orbit(-151,-137,11.3,11.2,1.75,2.2,(0.0,0,7.9),16,0.3)),
 "E3":("in",33.0,36.4,8,"depth",line((1.6,-10.3,1.5),(0.2,-9.6,1.5),(0,0,11.0),(0,0,12.2),16)),
 "F1":("field",36.4,42.2,4,"depth",line((-28,-44,3.0),(-21,-36,2.4),(0,0,7.8),(0,0,8.4),27)),
 "F2":("rise",42.2,45.95,12,"vector",None),
 "F3":("day",45.35,49.4,5,"depth",None),
 "G1":("dayG",g(1482),52.4,30,"depth",line((-16.0,-34.0,8.95),(-19.0,-41.0,17.0),(0,0,12.6),(0,0,8.0),25)),
 "G2":("winter",52.4,55.35,6,"depth",line((-6.5,-20,18.5),(-4.0,-16.5,17.5),(0,0,11.6),(0,0,12.0),23)),
 "H1":("sunset",55.35,57.5,8,"depth",line((0,-86,9),(0,-74,13),(0,0,11.0),(0,0,11.4),27)),
 "H2":("sunset",57.5,62.5,5,"depth",orbit(-98,-122,62,84,24,31,(0,0,10.0),24,0.3)),
}
RO=orbit(-128,-112,70,64,18.5,24.5,(0,0,7.0),25,0.3)
def cam(n,t):
    if n in("F2","F3"): return RO((t-42.2)/(49.4-42.2))
    s=SHOTS[n]; return s[5]((t-s[1])/(s[2]-s[1]))
def nkeys(n): s=SHOTS[n]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(n,t):
    p,l,lens,roll=cam(n,t); p=np.asarray(p,float); f=np.asarray(l,float)-p; f=f/np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f); M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
if __name__=="__main__": print({n:nkeys(n) for n in SHOTS},sum(nkeys(n) for n in SHOTS))
