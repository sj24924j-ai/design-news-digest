import sys,os
os.environ.setdefault("KOUT","../keys16"); os.environ.setdefault("PUB","../pub16"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
import model_light as L
from render_expo import X
C.EXPO.update(X); C.HAZE.clear()
C.DUAL={"A1","D2"}
def overlay(im,n,t,z):
    A=dict(A1=.32,A3=.30,C1=.34,C3=.36,D2=.50,E1=.5,E2=.5,E3=.40,F1=.45,D1=.40,H1=.40,G1=.34,G2=.34,G3=.34)
    if n in A: shade(im,660,A[n])
    title(im,t,.2,3.7,"空から、ふわり。",[("屋根",AMB),("が来た",WHT)],96,186,150,1.0)
    if 3.95<=t<9.05:
        k=ease(t-4.3,2.2); v=int(round(28000*k/100)*100); big(im,t,3.95,9.05,f"約{v//10000}万{v%10000//1000}千" if v>=10000 else f"約{max(1,v//1000)}千","枚","青いタイルの数")
    cover(im,t,9.3,12.65,"愛知・名古屋のカフェ","AOI CELESTIE","COFFEE ROASTERY",118)
    title(im,t,12.85,16.3,"設計",[("永山祐子",AMB),("さん",WHT)],100,155,150,.5)
    title(im,t,16.55,19.8,"岐阜・多治見の",[("タイル",AMB)],104,190,150,.6)
    if n=="C3":
        title(im,t,20.1,25.1,"1枚ずつちがう",[("6色の青",AMB)],104,146,150,.7)
        for i,c in enumerate(L.BLUES[::-1]):
            k=ease(t-21.3-i*.28,.35)*min(1,(25.1-t)/.2)
            if k>0: put(im,chip(c,118),OW/2+(i-2.5)*146,1010-int(40*(1-k)),k)
    title(im,t,25.4,28.4,"屋根の下は",[("オリーブの庭",AMB)],96,155,150,.9)
    if n=="D2":
        title(im,t,28.7,32.4,"庭をぐるりと",[("だきかかえる",AMB)],96,150,150,1.3); k=ease(t-30.1,1.5); al=min(1,(32.4-t)/.2)
        if k>.02: a=np.linspace(0,np.pi/2*k,50); xy,_=pts(n,t,np.stack([-11+11.0*np.cos(a),-9+11.0*np.sin(a),np.full(50,4.9)],-1)); glowline(im,xy,AMB,9,al)
    title(im,t,32.7,35.95,"1階は",[("れんがのカウンター",AMB)],78,103,150,.5)
    title(im,t,36.25,40.35,"すぐ横で",[("豆を焼く香り",AMB)],96,150,150,1.0)
    title(im,t,40.65,44.85,"一段低い",[("特等席",AMB)],108,170,150,.8)
    title(im,t,45.1,49.15,"2階は",[("曲がるガラス",AMB)],96,155,150,1.0)
    title(im,t,49.45,51.75,"かための",[("プリン",AMB)],112,190,150,.3); title(im,t,52.05,54.9,"名古屋らしく",[("八丁味噌",AMB)],104,190,150,.3)
    title(im,t,55.2,58.65,"モーニングは",[("朝7時半",AMB),("から",WHT)],92,155,150,.5)
    title(im,t,58.95,63.3,"夜は、庭に",[("あかりの実",AMB)],100,170,150,1.5)
    title(im,t,63.6,66.5,"新栄町駅から",[("歩いて1分",AMB)],100,186,150,1.0)
    cover(im,t,66.85,72.9,"愛知・名古屋のカフェ","AOI CELESTIE","COFFEE ROASTERY",118)
def chip(c,s):
    """青いタイルの見本。"""
    from PIL import Image,ImageDraw,ImageFilter
    im=Image.new("RGBA",(s+40,s+40),(0,0,0,0)); d=ImageDraw.Draw(im); d.rounded_rectangle((20,24,20+s,24+s),10,fill=(0,0,0,110)); im=im.filter(ImageFilter.GaussianBlur(8)); d=ImageDraw.Draw(im); q=tuple(int(255*min(1,1.15*v)**(1/2.2)) for v in c); d.rounded_rectangle((20,20,20+s,20+s),10,fill=(*q,255)); d.line((32,26,8+s,26),fill=(255,255,255,120),width=4); return im
main(overlay,{2},{},73.0)
