"""カットの一覧とカメラの動き（bpy なしで読める。描画と仕上げの両方で使う）。"""
import math
import numpy as np
W,H=900,1600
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
# 名前: (場面, 始まり, 終わり, 1秒あたりの本描画, 補い方, カメラ)
SHOTS={
 "A1":("day",0.0,2.6,4,"depth",line((-31,-86,1.5),(-21,-71,1.9),(1,0,16),(1,-4,18),22)),
 "A2":("day",2.6,5.55,5,"depth",line((40,-68,3),(27,-92,36),(4,0,15),(4,0,12),25)),
 "B1":("day",5.55,7.55,4,"depth",line((-15,-104,5),(-11,-93,5),(0,0,20),(0,0,20),25)),
 "B2":("day",7.55,12.4,4,"depth",orbit(-140,-98,108,112,56,64,(4,0,7),25,0.3)),
 "C1":("day",12.4,15.65,4,"depth",line((-9,-47,1.7),(0,-43,1.7),(2,-20,21),(4,-20,22),19)),
 "C2":("day",15.65,20.5,4,"depth",line((47,-80,4),(36,-90,8),(8,-8,17),(7,-8,17),25)),
 "D1":("asm",20.5,25.15,16,"vector",orbit(-108,-76,112,104,30,24,(2,0,17),25,0.3)),
 "D2":("day",25.15,28.85,18,"depth",orbit(-84,-226,96,94,30,54,(1,0,13),25,0.7)),
 "E1":("wall",28.85,31.2,18,"vector",line((-4.6,-10.5,0.9),(-3.2,-9.2,1.4),(0.5,0,5.6),(0.8,0,6.0),22)),
 "E2":("day",31.2,33.95,4,"depth",line((-20,-40,2.0),(-13,-39,9.0),(-7,-18,18),(-5,-20,25),20)),
 "E3":("macro",33.95,41.0,6,"vector",line((-1.25,-1.55,0.75),(0.50,-1.95,1.16),(-0.45,0,1.15),(0.24,0,1.25),30,30,0.5)),
 "F1":("rise",41.0,45.1,8,"vector",line((-36,-100,10),(-29,-91,8),(2,0,13),(2,0,16),25)),
 "F2":("sunset",45.1,48.3,4,"depth",line((-60,-60,2.2),(-48,-70,2.6),(1,0,14),(1,0,16),23)),
 "G1":("int",48.3,50.25,5,"depth",line((0,-17.5,1.6),(0,-9.2,1.6),(0,5,2.4),(0,5,3.7),20)),
 "G2":("int",50.25,54.2,4,"depth",line((-0.6,-6.9,1.5),(0.4,-3.2,1.6),(-0.4,6,3.6),(0.6,6,6.0),17)),
 "G3":("proj",54.2,58.4,5,"depth",line((0.9,-7.0,1.6),(-0.5,-5.4,2.7),(0,5,5.2),(0,5,5.0),18)),
 "H1":("proj",58.4,60.4,5,"depth",line((0,-1.2,1.0),(0,-0.2,1.0),(0,5.0,6.4),(0,4.4,7.2),17,17,0.2,(-0.10,0.10))),
 "H2":("day",60.4,63.6,4,"depth",line((-27,-88,2.0),(-20.6,-78.4,2.24),(1,0,16),(1,0,16.6),23,None,0)),
 "N2":("night",62.4,65.65,4,"depth",None),
}
def cam(name,t):
    s=SHOTS[name]
    if name in("H2","N2"): return SHOTS["H2"][5]((t-60.4)/(65.6-60.4)*1.0 if True else 0)
    p,l,lens,roll=s[5]((t-s[1])/(s[2]-s[1]))
    if name=="D2" and t<26.15:   # D1 の終わりから、なめらかにつなぐ
        w=smooth((t-25.15)/1.0); q,m,_,_=SHOTS["D1"][5](1.0); p,l=q*(1-w)+p*w,m*(1-w)+l*w
    return p,l,lens,roll
def nkeys(name): s=SHOTS[name]; return int(math.ceil((s[2]-s[1])*s[3]-1e-6))+1
def mat(name,t):
    """カメラ → 世界の行列（列が 右・上・後ろ・位置）と焦点距離(px)。"""
    p,l,lens,roll=cam(name,t); f=l-p; f=f/np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f)
    c,s=math.cos(roll),math.sin(roll); r,u=r*c+u*s,-r*s+u*c
    M=np.eye(4); M[:3,0]=r; M[:3,1]=u; M[:3,2]=-f; M[:3,3]=p; return M,lens/36*H
