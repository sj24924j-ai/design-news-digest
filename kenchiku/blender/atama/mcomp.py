"""5本目（頭大仏殿）の仕上げ。使い方: (k3d フォルダで) python atama/mcomp.py <始まり秒> <終わり秒> <出力.mp4> / --still <秒,…> <出力.jpg>
名前は、見る人を引きつけるために最後（その名も…）まで画面に出さない。"""
import sys,os
os.environ.setdefault("KOUT","../keys5"); os.environ.setdefault("PUB","../pub5"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
D=(0.56,0.70,0.86); K=("day","dayA","dayG","field","rise")
C.EXPO.update({k:0.42 for k in K},winter=0.32,sunset=0.55,tun=1.3); C.EXPO["in"]=0.35; C.HAZE.clear(); C.HAZE.update({k:(D,3600) for k in K}); C.HAZE["winter"]=((0.66,0.74,0.86),3000); C.HAZE["sunset"]=((0.62,0.42,0.34),3200)
C.DUAL={"D2","A2","B3","D1","E1","E2","E3"}
def _vd(n,M,f,z):
    """水面に映った空は、ずっと遠くのものとして動かす。"""
    if n not in("C1","C2"): return z
    P=C.unproj(M,f,C.XX,C.YY,z); w=(np.abs(P[...,2]-0.06)<0.03+0.0006*z)&(np.abs(P[...,0])<8.05)&(P[...,1]>-140.95)&(P[...,1]<-79.85); return np.where(w,900.0,z).astype(np.float32)
C.vdepth=_vd
def snow(im,t,al):
    r=np.random.default_rng(5); n=170; x=r.random(n)*OW; y=r.random(n)*OH; s=r.uniform(2,8,n); v=60+s*34; ov=Image.new("RGBA",(OW,OH)); d=ImageDraw.Draw(ov)
    for i in range(n): Y=(y[i]+v[i]*t)%(OH+20)-10; X=(x[i]+26*math.sin(t*0.9+i)+t*30)%OW; d.ellipse([X-s[i]/1.3,Y-s[i]/1.3,X+s[i]/1.3,Y+s[i]/1.3],fill=(255,255,255,int((120+12*s[i])*al)))
    im.alpha_composite(ov)
def way():
    """水の庭を、ぐるりと回る道。"""
    p=[(0,-150),(0,-144),(9.75,-143.5),(9.75,-78.8),(9.9,-74.5),(3.4,-70),(1.5,-57),(0,-50)]; o=[]
    for a,b in zip(p,p[1:]): a,b=np.array(a,float),np.array(b,float); n=max(2,int(np.linalg.norm(b-a)/0.5)); o+=[a+(b-a)*i/n for i in range(n)]
    o=np.array(o); k=np.ones(7)/7; q=o.copy(); [q.__setitem__((slice(3,-3),i),np.convolve(o[:,i],k,"valid")) for i in(0,1)]; return np.c_[q,np.full(len(q),0.25)]
WAY=way()
def overlay(im,n,t,z):
    title(im,t,0.15,2.75,"この丘、てっぺんに",[("なにか",AMB),("いる",WHT)],88,150)
    title(im,t,2.9,5.05,"よく見ると…",[("大きな頭！",AMB)],92,170,150,0.55)
    if 5.4<=t<7.85: k=ease(t-5.4,0.4)*min(1,(7.85-t)/0.15); put(im,text_img([("北海道 札幌市",WHT)],MI,120,8,18),OW/2,190+20*(1-k),k)
    credit(im,t,8.1,11.15,"設計","安藤 忠雄",150); tag(im,t,11.6,14.05,"体は、どこに？",190,100)
    tag(im,t,14.5,16.65,"水の庭",190,116)
    if n=="C2": path(im,n,t,z,WAY,smooth((t-17.1)/2.4),min(1,(20.0-t)/0.2),13,2.5)
    if n in("D1","D2"): big(im,t,20.6,25.8,f"約{int(round(40*smooth((t-20.6)/2.0)))}","m","トンネルの長さ")
    title(im,t,26.35,28.15,"正体は…",[("大仏！",AMB)],84,190,150,0.35)
    if n=="E2": big(im,t,28.5,30.45,f"{13.5*smooth((t-28.5)/0.9):.1f}","m","大仏の高さ"); big(im,t,30.6,32.95,f"約{int(round(1500*smooth((t-30.6)/1.2))):,}","トン","大仏の重さ")
    tag(im,t,33.9,36.35,"まるい空",190,116)
    tag(im,t,36.9,42.1,"丘ができる前",190,100); tag(im,t,42.8,45.5,"丘で、かくす",190,100)
    tag(im,t,46.4,49.35,"見えるのは、頭だけ",190,92)
    if n=="G1": big(im,t,50.2,52.4,f"約{int(round(15*smooth((t-50.2)/1.0)))}","万株","夏のラベンダー")
    if n=="G2": snow(im,t,1.0); tag(im,t,52.9,55.3,"冬",190,120)
    place(im,t,55.72,62.4,"その名も","頭大仏","北海道 札幌市 ｜ 真駒内滝野霊園",220)
main(overlay,{0,1},{"F3":(45.35,0.6)},62.5)
