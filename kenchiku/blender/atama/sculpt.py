"""大仏を、式だけで彫る（写真を見て似せたもの。測った形ではない）。使い方: python sculpt.py → body.npz head.npz curls.npy
座標: 台座の上面が z=0、てっぺんが z=11、正面は -y。"""
import os,sys
import numpy as np
from skimage.measure import marching_cubes
HERE=os.path.dirname(os.path.abspath(__file__)); f4=np.float32
def smin(a,b,k): h=np.clip(0.5+0.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(P,c,r):
    x,y,z=[(P[i]-c[i])/r[i] for i in range(3)]; k0=np.sqrt(x*x+y*y+z*z); k1=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2)+1e-6; return k0*(k0-1)/k1
def cap(P,a,b,ra,rb=None,sq=(1,1,1)):
    """a から b への丸い棒。sq でつぶす。"""
    rb=ra if rb is None else rb; a=np.array(a,f4); b=np.array(b,f4); s=np.array(sq,f4); d=(b-a)*s; q=[(P[i]-a[i])*s[i] for i in range(3)]; h=np.clip((q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/(d@d),0,1); r=ra+(rb-ra)*h
    return (np.sqrt(sum((q[i]-h*d[i])**2 for i in range(3)))-r)/max(s),h
def curve(P,pts,r,k=0.0):
    """折れ線にそった丸い棒（r は点ごと）。"""
    o=None
    for i in range(len(pts)-1):
        e,_=cap(P,pts[i],pts[i+1],r[i],r[i+1]); o=e if o is None else (smin(o,e,k) if k else np.minimum(o,e))
    return o
def sstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def ridge(p): """ひだ：山は丸く、谷は細い。""" ; return np.abs(np.cos(np.pi*p))**0.75
def grid(lo,hi,h): return np.meshgrid(*[np.arange(l,u+h/2,h,dtype=f4) for l,u in zip(lo,hi)],indexing="ij",sparse=False)
def mesh(D,lo,h,name):
    V,F,_,_=marching_cubes(D,0.0,spacing=(h,)*3); V+=np.array(lo); np.savez_compressed(f"{HERE}/{name}.npz",V=V.astype(f4),F=F[:,::-1].astype(np.int32)); print(name,len(V),len(F))
def body(h=0.034):
    lo,hi=(-5.6,-4.3,-0.3),(0.0+h*3,3.0,8.2); P=grid(lo,hi,h); X,Y,Z=P; ax=np.sqrt(X*X+0.012)   # 左半分だけ彫って、鏡写しにする
    A=[ax,Y,Z]
    # 胴
    t=np.clip(Z/6.2,0,1); hw=2.45+0.62*sstep(0.35,0.95,t)-0.18*np.sin(np.pi*np.clip(t*1.15,0,1)); dp=1.75-0.10*t+0.12*np.sin(np.pi*t)
    tor=ell(A,(0,0.25,3.2),(2.75,1.75,4.1)); tor=smin(tor,ell(A,(1.15,0.15,5.35),(1.95,1.42,1.45)),0.7); belly=ell(A,(0,-0.55,2.3),(1.75,1.35,1.55)); tor=smin(tor,belly,0.6)
    # うで（衣ごし）
    ua,uh=cap(A,(2.45,0.30,5.55),(3.30,0.05,2.55),1.02,1.02); fa,fh=cap(A,(3.25,-0.15,2.35),(0.95,-2.35,1.75),0.98,0.60); arm=smin(ua,fa,0.55)
    # あし（結跏趺坐）
    th,_=cap(A,(1.7,0.5,0.95),(3.95,-1.25,0.86),1.30,1.02,(1,1,1.25)); sh,shh=cap(A,(4.05,-1.40,0.80),(0.3,-2.35,0.76),0.98,0.92,(1,1,1.2)); leg=smin(th,sh,0.45); back=ell(A,(0,0.9,0.8),(3.4,1.9,1.5)); leg=smin(smin(leg,back,0.6),ell(A,(0,-1.75,0.78),(3.0,1.52,0.98)),0.55)
    neck,_=cap(A,(0,0.25,6.0),(0,0.05,7.7),1.0,0.88); 
    trap,_=cap(A,(0.3,0.35,6.35),(2.1,0.35,5.75),0.82,0.85)
    B=smin(smin(tor,trap,0.6),arm,0.38); C=smin(B,leg,0.35)
    # 胸のあいた衣：U字のふち
    wu=1.16+0.10*np.clip((6.3-Z)/3,0,1); zl=2.75; q=np.where(Z>4.3,ax/wu,np.sqrt((ax/wu)**2+((4.3-Z)/(4.3-zl))**2)); front=sstep(0.1,-0.7,Y); up=sstep(2.0,2.5,Z)
    skin=ell(A,(0,0.25,3.2),(2.55,1.60,4.1)); skin=smin(skin,ell(A,(0.78,-0.42,5.02),(0.98,0.98,0.74)),0.28); skin=smin(skin,ell(A,(0,-0.52,3.05),(1.45,1.22,1.05)),0.30); skin=smin(skin,ell(A,(0.95,0.05,5.55),(1.5,1.1,0.95)),0.5)
    skin=skin+0.045*np.exp(-((Z-3.95+0.10*ax*ax)/0.06)**2)*sstep(1.3,0.6,ax)*front+0.035*np.exp(-((Z-3.45+0.08*ax*ax)/0.05)**2)*sstep(1.2,0.5,ax)*front+0.05*np.exp(-(ax/0.07)**2)*sstep(5.7,5.2,Z)*sstep(4.2,4.6,Z)*front
    # ひだ
    fold=np.zeros_like(X); w=sstep(0.98,1.10,q)*sstep(2.6,1.6,q)*front*sstep(1.6,2.4,Z); fold+=0.10*w*ridge(1.0+(q-1.06)/0.26+0.05*np.sin(Z*1.7))
    # うでの外がわ：肩からひじへ、ななめに流れる
    wa=sstep(0.35,0.0,ua)*sstep(1.75,2.5,ax)*sstep(6.1,5.2,Z); ph=(Z*0.95+0.55*(Y+0.4)-0.75*np.clip(ax-1.5,0,2.0))/0.62; fold+=0.075*wa*ridge(ph)*(0.45+0.55*sstep(4.8,3.0,Z))
    wf=sstep(0.35,0.0,fa)*sstep(0.9,1.5,ax)*sstep(3.4,2.6,Z); ph=(ax*0.75+0.35*Y+0.65*Z)/0.42; fold+=0.075*wf*ridge(ph)
    # あし：すねにそって流れる
    an=np.arctan2(Z-0.85,-(Y+2.2-0.38*(ax-2.1))*1.0); wl=sstep(0.4,0.0,sh)*sstep(1.55,1.15,Z*0+np.clip(Z,0,3))*0+sstep(0.4,0.0,smin(sh,th,0.3))*sstep(4.9,3.4,ax); fold+=0.070*wl*ridge(an/0.36+0.10*ax)*sstep(0.10,0.45,Z)
    cl=C-fold*0.9; 
    # 肌を、衣より少しだけ奥に
    inside=sstep(1.03,0.99,q)*front*up; hem=0.07*np.exp(-((q-1.05)/0.06)**2)*front*up*sstep(6.9,6.4,Z)
    D=cl-hem; D=np.where(inside>0.5,smax(skin+0.02,np.minimum(C+0.30,skin+0.02),0.05),D); D=smin(D,neck+0.03*sum(np.exp(-((Z-z0-0.10*(-Y))/0.05)**2) for z0 in(6.62,6.92)),0.22)
    # 腰の結び目と、手（定印）
    belt=curve(A,[(0,-2.02,2.72),(0.8,-1.92,2.74),(1.5,-1.55,2.85)],[0.16,0.16,0.16]); D=smin(D,belt,0.08)
    # そで口が、もものうえに垂れる
    slv=curve(A,[(1.05,-2.35,1.95),(1.95,-2.35,1.55),(2.9,-2.2,1.35)],[0.42,0.62,0.55],0.3)-0.06*ridge((ax*0.8+Z*0.7)/0.40); D=smin(D,slv,0.25)
    hz=1.98; pal=ell(A,(0.42,-2.62,hz),(0.78,0.60,0.20)); D=np.minimum(D,smin(pal,ell(A,(1.0,-2.45,hz),(0.55,0.45,0.28)),0.2))
    for i in range(4): y0=-3.12+0.21*i; D=np.minimum(D,curve(A,[(0.95,y0+0.10,hz+0.03),(0.45,y0-0.02,hz+0.13),(-0.05,y0,hz+0.15)],[0.13,0.125,0.115],0.04))
    D=np.minimum(D,curve(A,[(0.95,-2.45,hz+0.20),(0.62,-2.62,hz+0.48),(0.22,-2.68,hz+0.66),(-0.02,-2.70,hz+0.69)],[0.15,0.14,0.125,0.11],0.05))
    # 組んだ足の裏が、少し見える
    D=smin(D,curve(A,[(0.55,-3.05,1.25),(1.5,-2.95,1.42)],[0.34,0.36]),0.18)
    D=smax(D,-Z,0.08); D=smax(D,ell([X,Y,Z],(0,-0.4,1.0),(5.5,4.0,40)),0.1)
    from scipy.ndimage import gaussian_filter; D=gaussian_filter(D,0.9)
    # 鏡写し
    n=int(round((0-lo[0])/h)); D=np.concatenate([D[:n+1],D[:n][::-1]],0); return D,lo,h
def skull(P):
    """頭の土台：額・ほお・あご・後ろ頭。"""
    x,y,z=P; ax=np.abs(x); A=[ax,y,z]
    s=ell(A,(0,0.12,8.95),(1.30,1.52,1.42)); s=smin(s,ell(A,(0,-0.30,8.15),(1.09,1.05,1.12)),0.35); s=smin(s,ell(A,(0.52,-0.62,8.05),(0.62,0.62,0.62)),0.35); s=smin(s,ell(A,(0,-0.86,7.38),(0.50,0.42,0.36)),0.32); return smin(s,ell(A,(0,0.15,7.75),(1.02,1.05,0.75)),0.3)
def head(h=0.018):
    lo,hi=(-1.62,-2.1,6.7),(0.0,1.9,11.1); lo=(-90*h,-2.1,6.7); P=grid(lo,(h*0.4,1.9,11.1),h); X,Y,Z=P; ax=np.abs(X); A=[ax,Y,Z]; D=skull(P)
    f=sstep(-0.2,-0.8,Y)
    # 眉の弓から鼻すじへ
    brow=curve(A,[(0.10,-1.44,8.62),(0.34,-1.42,8.84),(0.66,-1.24,8.88),(0.98,-0.93,8.70)],[0.075,0.085,0.075,0.04],0.05); D=smin(D,brow+0.015,0.10)
    D=smax(D,-ell(A,(0.50,-1.62,8.45),(0.42,0.30,0.17)),0.16)   # 目のくぼみ
    nose=curve(A,[(0,-1.38,8.66),(0,-1.45,8.35),(0,-1.55,8.03)],[0.115,0.125,0.165],0.05); nose=smin(nose,ell(A,(0,-1.55,7.99),(0.175,0.16,0.135)),0.06); nose=smin(nose,ell(A,(0.185,-1.42,7.96),(0.12,0.15,0.10)),0.06); D=smin(D,nose,0.10)
    D=smax(D,-ell(A,(0.095,-1.52,7.865),(0.05,0.07,0.045)),0.02)
    # 目：ふせた、切れ長のまぶた
    eye=ell(A,(0.50,-1.19,8.40),(0.40,0.26,0.185)); D=smin(D,eye,0.035)
    lid=lambda x: 8.325+0.045*np.sin(np.clip((x-0.14)/0.74,0,1)*np.pi*2)*-1+0.02
    sl=np.sqrt(((Z-lid(ax)))**2+0); D=np.where((ax>0.13)&(ax<0.90),D+0.050*np.exp(-(sl/0.018)**2)*sstep(0.13,0.22,ax)*sstep(0.90,0.76,ax)*f,D)
    D=D-0.030*np.exp(-((Z-lid(ax)-0.045)/0.028)**2)*sstep(0.13,0.24,ax)*sstep(0.92,0.74,ax)*f; D=D+0.022*np.exp(-((Z-8.555-0.06*np.sin(np.clip((ax-0.12)/0.8,0,1)*np.pi))/0.022)**2)*sstep(0.14,0.25,ax)*sstep(0.95,0.75,ax)*f
    # 口
    mw=0.40; u=np.clip(ax/mw,0,1); my=-1.40+0.16*u*u; D=smin(D,ell(A,(0,-1.18,7.62),(0.50,0.27,0.27)),0.12)
    up=curve(A,[(0.0,-1.440,7.665),(0.10,-1.445,7.695),(0.26,-1.375,7.665),(0.41,-1.255,7.635)],[0.050,0.058,0.048,0.020],0.02); lw=curve(A,[(0,-1.415,7.545),(0.16,-1.390,7.550),(0.38,-1.265,7.625)],[0.070,0.064,0.018],0.02); D=smin(D,np.minimum(up,lw),0.035)
    D=D+0.045*np.exp(-((Z-7.615-0.03*u**2)/0.014)**2)*sstep(0.47,0.36,ax)*f; D=D+0.03*np.exp(-(ax/0.045)**2)*sstep(7.70,7.76,Z)*sstep(7.90,7.84,Z)*f
    D=D+0.05*np.exp(-((Z-7.40-0.05*u)/0.06)**2)*sstep(0.45,0.2,ax)*f   # 口の下のくぼみ
    D=D-0.02*np.exp(-((ax-0.40-(8.0-Z)*0.30)/0.05)**2)*0
    # 白毫
    D=np.minimum(D,ell(A,(0,-1.435,8.90),(0.075,0.06,0.075)))
    # 耳：長い耳たぶ
    E=[ax,Y-0.12*(Z-8.2)*0.3,Z]; rim=curve(E,[(1.20,-0.10,8.55),(1.34,-0.02,8.86),(1.40,0.18,9.00),(1.42,0.36,8.80),(1.38,0.36,8.40),(1.29,0.20,8.00),(1.25,0.06,7.62),(1.24,0.02,7.28),(1.21,-0.06,7.15),(1.20,-0.13,7.32),(1.19,-0.12,7.75),(1.19,-0.12,8.15)],[0.085,0.09,0.095,0.095,0.09,0.10,0.115,0.10,0.09,0.075,0.085,0.09],0.05); plate=curve(E,[(1.24,0.12,8.75),(1.22,0.08,8.2),(1.20,0.0,7.75)],[0.16,0.15,0.09],0.05); inn=curve(E,[(1.31,0.20,8.72),(1.30,0.22,8.45),(1.25,0.08,8.25)],[0.05,0.055,0.06],0.03); D=smin(D,smin(np.minimum(rim,inn),plate,0.05),0.05)
    # 肉髻（にっけい）と、髪の土台
    hair=smin(ell(A,(0,0.14,9.02),(1.42,1.62,1.46)),ell(A,(0,0.24,10.16),(0.80,0.86,0.70)),0.16)
    zl=9.11-0.10*np.clip(ax/1.0,0,1)**2; hl=np.where(Y<0.0,zl-0.75*sstep(-0.95,-0.15,Y),7.75); D=np.minimum(D,smax(hair,hl-Z,0.05))
    D=smin(D,cap(A,(0,0.25,6.2),(0,0.10,7.8),0.96,0.86)[0]+0.03*sum(np.exp(-((Z-z0-0.10*(-Y))/0.045)**2) for z0 in(6.92,7.16)),0.10); D=np.minimum(D,ell(A,(0,-0.80,10.12),(0.20,0.16,0.20)))
    n=D.shape[0]-1; D=np.concatenate([D,D[:n][::-1]],0); return D,lo,h
def curls():
    """らほつ：髪のつぶを、同じ高さの輪にならべる。"""
    from scipy.optimize import brentq
    def sd(p): A=[np.array([abs(p[0])],f4),np.array([p[1]],f4),np.array([p[2]],f4)]; return float(smin(ell(A,(0,0.14,9.02),(1.42,1.62,1.46)),ell(A,(0,0.24,10.16),(0.80,0.86,0.70)),0.16)[0])
    out=[]; st=0.178; c=np.array([0,0.16,9.0])
    # 断面の輪かくを、上から等間隔でたどる
    def rad(z,a,o=0.16):
        d=np.array([np.cos(a),np.sin(a)]); g=lambda r: sd((d[0]*r,o+d[1]*r,z)); return brentq(g,0.0,2.4) if g(0.0)<0 else 0.0
    prof=[(z,rad(z,0.0)) for z in np.linspace(10.845,7.8,400)]; s=np.r_[0,np.cumsum([np.hypot(prof[i+1][0]-prof[i][0],prof[i+1][1]-prof[i][1]) for i in range(399)])]; out.append((0,0.24,10.86,0,0,1,1.0)); k=0
    for v in np.arange(st*0.95,s[-1],st*0.93):
        z=np.interp(v,s,[p[0] for p in prof]); r0=max(np.interp(v,s,[p[1] for p in prof]),0.05); n=max(5,int(round(2*np.pi*r0*1.06/st))); k+=1
        for i in range(n):
            a=2*np.pi*(i+0.5*(k%2))/n-np.pi/2; r=rad(z,a); x,y=r*np.cos(a),0.16+r*np.sin(a); ax=abs(x); hl=9.11-0.10*min(ax,1)**2-0.75*float(sstep(-0.95,-0.15,np.array(y))) if y<0 else 7.75
            if z<hl+0.06 or (ax>1.16 and -0.3<y<0.50 and z<9.02) : continue
            if np.hypot(x,z-10.12)<0.27 and y<0: continue
            e=0.02; g=np.array([sd((x+e,y,z))-sd((x-e,y,z)),sd((x,y+e,z))-sd((x,y-e,z)),sd((x,y,z+e))-sd((x,y,z-e))]); g/=np.linalg.norm(g); out.append((x,y,z,*g,1.0 if z<10.2 else 0.92))
    np.save(f"{HERE}/curls.npy",np.array(out,f4)); print("curls",len(out))
if __name__=="__main__":
    a=sys.argv[1:] or ["body","head","curls"]
    if "body" in a: mesh(*body(),"body")
    if "head" in a: mesh(*head(),"head")
    if "curls" in a: curls()
