import sys,os
os.environ.setdefault("KOUT","../keys19"); os.environ.setdefault("PUB","../pub19"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
from render_expo import X
C.EXPO.update(X); C.HAZE.clear()
C.DUAL={"A1","D1","D2"}
import cv2
_r=np.random.default_rng(5); FL=np.stack([_r.uniform(-9,9,1500),1.0+17*_r.random(1500)**.8,_r.uniform(0,15,1500)],-1); FS=_r.uniform(.8,1.7,1500); FP=_r.uniform(0,6.28,1500)
def snow(im,n,t,z):
    """ふりつづく雪：カメラの前の空間に、本当に置いてある粒を写す。"""
    a=np.array(im.convert("RGB")).astype(np.float32); M,f=cams.mat(n,t); pos,R,f=M[:3,3],M[:3,:3],f*OW/W; q=FL.copy(); q[:,2]=(q[:,2]-t*.95*FS)%15-3; q[:,0]+=.22*np.sin(t*1.3+FP)+.18*t; q[:,0]=(q[:,0]+9)%18-9
    fw=-R[:,2]; fw=np.array([fw[0],fw[1],0]); fw/=np.linalg.norm(fw); rt=np.array([fw[1],-fw[0],0]); P=np.array([pos[0],pos[1],0])+q[:,:1]*rt+q[:,1:2]*fw+q[:,2:3]*np.array([0,0,1.]); c=(P-pos)@R; d=-c[:,2]; ok=d>.9; u=OW/2+f*c[:,0]/np.maximum(d,.01); v=OH/2-f*c[:,1]/np.maximum(d,.01); L=np.zeros((OH,OW),np.float32)
    for x,y,dd,s,o in zip(u,v,d,FS,ok):
        if not o or not(-20<x<OW+20 and -20<y<OH+20): continue
        ix,iy=int(min(max(x,0),OW-1)),int(min(max(y,0),OH-1)); 
        if z is not None and z[iy*z.shape[0]//OH,ix*z.shape[1]//OW]<dd: continue
        r=min(9.0,f*.014*s/dd); cv2.circle(L,(int(x*16),int(y*16)),int(max(.9,r)*16),float(min(1,.85 if dd>2.4 else .45)),-1,cv2.LINE_AA,4)
    L=cv2.GaussianBlur(L,(0,0),1.1)[...,None]*.85; a=a*(1-L)+np.array([235,240,250],np.float32)*L; im.paste(Image.fromarray(a.clip(0,255).astype(np.uint8)))
def overlay(im,n,t,z):
    if n in("G1","G2","K2"): snow(im,n,t,z)
    A=dict(A1=.30,A2=.18,C1=.22,C2=.20,C3=.18,D1=.22,D2=.34,E1=.18,E2=.42,F1=.46,F2=.36,F3=.40,G1=.22,G2=.20,H1=.18)
    if n in A: shade(im,660,A[n])
    title(im,t,.2,3.85,"時計塔から",[("お菓子の職人！",AMB)],88,132,150,1.1)
    title(im,t,4.1,7.5,"ここは、外国？",[("北海道",AMB),("です",WHT)],88,170,150,1.5)
    cover(im,t,7.8,11.45,"北海道・札幌","白い恋人パーク","SHIROI KOIBITO PARK",122)
    title(im,t,11.7,15.1,"あのおみやげの",[("お菓子工場",AMB)],88,170,150,1.0)
    title(im,t,15.35,18.15,"れんがの塔に",[("緑のツタ",AMB)],88,170,150,.9)
    title(im,t,18.4,23.45,"黒い木組みは",[("イギリスの古い様式",AMB)],88,103,150,1.8)
    title(im,t,23.7,26.9,"1時間ごとに",[("からくり時計",AMB)],88,155,150,1.0)
    title(im,t,27.1,29.95,"人形たちの",[("パレード",AMB)],88,170,150,.9)
    title(im,t,30.15,34.25,"噴水と",[("2階建てバス",AMB)],88,155,150,1.6)
    title(im,t,34.5,38.4,"庭もお店も",[("入場無料",AMB)],88,170,150,1.7)
    title(im,t,38.65,43.55,"工場見学は",[("2026年夏に一新",AMB)],88,103,150,1.6)
    title(im,t,43.8,47.2,"さくさくの生地に",[("ホワイトチョコ",AMB)],88,132,150,1.1)
    title(im,t,47.5,51.55,"まるで",[("巨大な缶の中",AMB)],88,155,150,.3)
    title(im,t,51.9,57.1,"冬の夕方は",[("光の国",AMB)],88,170,150,2.6)
    title(im,t,57.35,60.7,"雪の上に",[("金色のあかり",AMB)],88,155,150,1.3)
    title(im,t,60.95,63.8,"地下鉄の",[("宮の沢駅",AMB),("から",WHT)],88,155,150,.6)
    if n=="K1" or (n=="K2" and t<66.0): title(im,t,64.1,65.9,"夏？",[("それとも…",WHT)],88,170,150,.9)
    cover(im,t,66.3,69.9,"北海道・札幌","白い恋人パーク","SHIROI KOIBITO PARK",122)
main(overlay,{2},{},69.95)
