"""3本目（モエレ沼公園）の仕上げ。使い方: (k3d フォルダで) python moere/mcomp.py <始まり秒> <終わり秒> <出力.mp4> / --still <秒,…> <出力.jpg>"""
import sys,os
os.environ.setdefault("KOUT","../keys3"); os.environ.setdefault("PUB","../pub3"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
D=(0.56,0.70,0.86)
C.EXPO.update(day=0.42,under=0.42,spray=0.42,clay=0.30,winter=0.35,sunset=0.55); C.HAZE.clear(); C.HAZE.update({k:(D,4200) for k in("day","spray","under")}); C.HAZE["sunset"]=((0.62,0.40,0.28),3600); C.HAZE["winter"]=((0.66,0.74,0.86),3600)
def _vd(n,M,f,z):
    """近くの芝は、葉ではなく地面の奥行きで動かす（葉のこまかい凹凸で計算が乱れるため）。"""
    if n not in("A1","B1","C1","F1"): return z
    q=cv2.morphologyEx(z,cv2.MORPH_CLOSE,np.ones((15,9),np.uint8)); q=np.where((q-z<0.5+0.03*z)&(z<30)&(C.YY>H*0.55),q,z); s=cv2.GaussianBlur(q,(0,0),3); return np.where((np.abs(s-q)<0.1*q)&(z<30)&(C.YY>H*0.55),s,z).astype(np.float32)
C.vdepth=_vd
def snow(im,t,al):
    r=np.random.default_rng(5); n=170; x=r.random(n)*OW; y=r.random(n)*OH; s=r.uniform(2,8,n); v=60+s*34; ov=Image.new("RGBA",(OW,OH)); d=ImageDraw.Draw(ov)
    for i in range(n): Y=(y[i]+v[i]*t)%(OH+20)-10; X=(x[i]+26*math.sin(t*0.9+i)+t*30)%OW; d.ellipse([X-s[i]/1.3,Y-s[i]/1.3,X+s[i]/1.3,Y+s[i]/1.3],fill=(255,255,255,int((120+12*s[i])*al)))
    im.alpha_composite(ov)
_y=np.arange(OH)[:,None]
def shade(im,k,c,w,m):
    """文字の後ろを、横長の帯の形にふんわり暗くする。"""
    if k<=0: return
    o=np.zeros((OH,OW,4),np.uint8); o[...,:3]=(8,10,16); o[...,3]=np.exp(-((_y-c)/w)**4)*m*255*k; im.alpha_composite(Image.fromarray(o,"RGBA"))
def overlay(im,n,t,z):
    if n=="A2": e=min(1,(6.85-t)/0.15); shade(im,ease(t-2.5,0.5)*min(1,max(0,(4.45-t)/0.2)),1450,150,0.42); shade(im,ease(t-4.3,0.4)*e,400,330,0.48)
    if n=="F2": snow(im,t,min(1,(t-44.3)/0.5) if t>44.3 else 0)
    title(im,t,0.15,2.1,"この、",[("美しい公園",WHT)],96,150)
    if 4.35<=t<6.85: k=min(1,(6.85-t)/0.15); q=ease(t-4.35,0.3)*k; put(im,text_img([(f"{int(270*ease(t-4.35,0.9))}",WHT),("万トン",AMB)],GO,170,sh=18),OW/2,190,q,1.2-0.2*q); q=ease(t-5.2,0.3)*k; put(im,text_img([("のごみ！",WHT)],MI,120,4,16),OW/2,410,q)
    place(im,t,7.0,12.6,"北海道 札幌市","モエレ沼公園","ごみの埋め立て地から生まれた公園",148)
    credit(im,t,13.1,16.0,"デザイン","イサム・ノグチ",128)
    if n=="C3": tag(im,t,19.6,23.4,"1988年")
    tag(im,t,23.7,27.3,"2005年 完成")
    if n=="D1" and t>=27.75:   # ふもとの高さの線
        k=ease(t-27.75,0.6)*min(1,(30.55-t)/0.15); x,y,_=C.P2(n,t,(0,0,0.2)); o=Image.new("RGBA",(OW,OH)); d=ImageDraw.Draw(o); r=330*k
        for j in range(-12,12):
            if abs(j*28+14)<r: d.line([(x+j*28+5,y),(x+j*28+23,y)],fill=(255,255,255,int(235*k)),width=5)
        put(im,text_img([("ふもとの高さ",WHT)],GO,36,1,8),x-215,y+12,k); im.alpha_composite(o)
    if n=="D1": dim(im,n,t,(0,0,0.2),52,27.9,30.55,"52m",1)
    if n=="E1": dim(im,n,t,(-262.5,-152,0.6),25,34.9,38.05,"25m",1,vh=22.9)
    if n=="F1": dim(im,n,t,(250,-190,1.0),32.3,40.4,42.7,"32m",1)
    tag(im,t,42.9,44.35,"夏"); tag(im,t,44.5,46.6,"冬")
main(overlay,{0,2},{"C4":(22.95,1.1),"F2":(43.95,0.9)},54.0)
