"""7本目（武蔵野プレイス）の仕上げ。使い方: (k3d フォルダで) python place/mcomp.py <始まり秒> <終わり秒> <出力.mp4> / --still <秒,…> <出力.jpg>"""
import sys,os
os.environ.setdefault("KOUT","../keys7"); os.environ.setdefault("PUB","../pub7"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
D=(0.58,0.71,0.86)
C.EXPO.update(day=0.42,rooms=0.42,plan=0.42,b1=0.72,b2=0.85,cafe=0.85,spiral=0.5,dusk=1.2); C.EXPO["in"]=0.65; C.HAZE.clear(); C.HAZE.update({k:(D,1700) for k in("day","rooms")}); C.HAZE["dusk"]=((0.34,0.27,0.34),2200)
C.DUAL={"A2","C1","C2","D3","E1","E2","E3","F2"}
X,Y=cams.CX,cams.CY
R_=[(X(0),Y(0)),(X(1),Y(0)),(X(2),Y(0)),(X(2),Y(1)),(X(2),Y(2)),(X(1),Y(2)),(X(0)+3.7,Y(2)-1.3),(X(0)-3.6,Y(2)-1.3),(X(0)-3.6,Y(3)-.2),(X(0),Y(3))]
def route():
    from scipy.interpolate import PchipInterpolator as Q
    P=np.array(R_); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.linspace(0,s[-1],260); q=np.stack([np.interp(u,s,P[:,k]) for k in(0,1)],-1)
    for _ in range(3): q[3:-3]=sum(q[3+k:len(q)-3+k] for k in range(-3,4))/7
    return np.c_[q,q[:,0]*0+1.1]
RT=route()
def overlay(im,n,t,z):
    title(im,t,0.15,2.95,"この建物…",[("角がない？",AMB)],100,170,150,0.9)
    title(im,t,3.1,4.8,"窓も…",[("まるい！",AMB)],92,190,150,0.35)
    place(im,t,5.1,8.0,"東京都 武蔵野市","武蔵野プレイス","2011年オープン",134)
    credit(im,t,8.3,11.95,"設計　kw+hg architects","川原田 康子・比嘉 武彦",88)
    tag(im,t,12.4,15.85,"壁も天井も、まるい",190,96); tag(im,t,16.2,19.45,"図書館が中心",190,112)
    title(im,t,19.75,23.55,"まるい部屋",[("ルーム",AMB)],84,170,140,0.5)
    if n=="D2": path(im,n,t,z,RT,smooth((t-24.1)/2.4),min(1,(27.0-t)/0.2),12,2.5); title(im,t,23.9,26.95,"この建物には",[("廊下がない",AMB)],80,150,140,0.9)
    tag(im,t,27.4,31.7,"思いがけない出会い",190,96)
    tag(im,t,32.05,33.85,"地下へ",190,120); tag(im,t,34.2,37.7,"地下1階",190,120); tag(im,t,38.0,41.4,"地下2階 10代の場所",190,92)
    tag(im,t,41.7,43.35,"1階の カフェ",190,112); tag(im,t,44.0,47.5,"音も香りも、そのまま",190,88)
    if n=="G1": big(im,t,48.2,51.8,f"約{int(round(158*smooth((t-48.2)/1.7)))}","万人","1年の来館者（令和5年度）")
    tag(im,t,52.3,54.75,"夜の武蔵野プレイス",190,92)
    place(im,t,55.3,59.3,"東京都 武蔵野市","武蔵野プレイス","武蔵境駅のすぐ近く",134)
main(overlay,{0,1},{},59.455)
