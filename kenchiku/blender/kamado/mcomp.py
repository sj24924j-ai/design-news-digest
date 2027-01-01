import sys,os
os.environ.setdefault("KOUT","../keys12"); os.environ.setdefault("PUB","../pub12"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
D=(0.58,0.71,0.86)
C.EXPO.update({"in":1.0,"cut":.34,"mt":.5,"dusk":1.2,"day":.62,"haru":.58,"aki":.62}); C.HAZE.clear(); C.HAZE.update(day=(D,2600),haru=(D,2600),aki=(D,2600),mt=(D,9000),dusk=((.30,.23,.28),2000))
C.DUAL={"A1","A2","B1","B2","B4","C1","C2","C3","C4","C6","C7","D1","D2","E1","E2","F1"}
_q=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),"mt.npz")); HM,GX,GY=_q["h"],_q["x"],_q["y"]
def hz(x,y): return float(HM[int(np.argmin(abs(GX-x))),int(np.argmin(abs(GY-y)))])
def _trail():
    P=[]; n=160                                              # 山道：ふもとから頂上まで、ゆるく曲がる線
    for k in range(n): u=k/(n-1); x=(1-u)*(-60)+u*TOP[0]+150*math.sin(u*9)*(1-u)*min(1,u*6); y=(1-u)*120+u*TOP[1]; P.append((x,y,hz(x,y)+16))
    return np.array(P)
_m=HM.copy(); _m[:,(GY<1300)|(GY>2150)]=0; _m[abs(GX)>420]=0; _i=np.unravel_index(_m.argmax(),_m.shape); TOP=(float(GX[_i[0]]),float(GY[_i[1]])); TR=_trail()
def mark(im,n,t,p,s,al,d=(0,0),size=54,col=WHT): xy,_=pts(n,t,[p]); put(im,text_img([(s,col)],GO,size,4,14),min(max(xy[0][0]+d[0],200),880),xy[0][1]+d[1],al)
def dot(im,n,t,p,al): xy,_=pts(n,t,[p]); glowline(im,np.array([xy[0]-[1,0],xy[0]+[1,0]]),AMB,30,al)
def overlay(im,n,t,z):
    A=dict(A1=.34,A2=.36,B1=.34,B2=.40,B3=.34,B4=.26,C1=.40,C2=.44,C3=.46,C4=.46,C5=.34,C6=.46,C7=.42,D1=.36,D2=.34,D3=.34,E1=.30,E2=.30,F1=.28)
    shade(im,660,A[n])
    title(im,t,0.15,4.1,"古い神社に",[("ガラスの建物",AMB)],96,166,150,1.6)
    title(im,t,4.3,7.1,"何をする",[("ところ？",AMB)],96,180,150,.5)
    place(im,t,7.35,11.4,"福岡県 太宰府市","宝満宮竈門神社","ほうまんぐう かまどじんじゃ",140)
    big(im,t,11.65,15.35,"1350","年","はじまりは およそ")
    if n=="B3":
        al=min(1,(21.15-t)/.2); big(im,t,15.65,21.15,"829","m","頂上の高さ"); path(im,n,t,z,TR,smooth((t-16.6)/2.6),al,11,60.0)
        for p,t0,s,d in((TR[0],15.9,"ふもとのお宮",(150,46)),(TR[-1],18.9,"頂上のお宮",(0,-96))): k=min(al,max(0,(t-t0)/.3)); k>0 and (dot(im,n,t,p,k),mark(im,n,t,p,s,k,d,56))
    title(im,t,21.45,25.0,"神さまは、",[("縁結び",AMB)],92,190,150,.6)
    title(im,t,25.3,28.5,"ここは、",[("お守りの部屋",AMB)],92,160,150,.9)
    title(im,t,28.8,32.6,"壁は、",[("桜色の石",AMB)],92,180,150,1.3)
    tag(im,t,32.9,35.0,"ポルトガルの大理石",190,104)
    credit(im,t,35.35,38.6,"部屋のデザイン","片山 正通",160)
    tag(im,t,39.0,42.2,"かまどを囲む、土間",190,104)
    title(im,t,42.5,46.0,"まるい台に",[("色とりどり",AMB)],92,170,150,1.4)
    title(im,t,46.4,50.9,"天井に、",[("桜のもよう",AMB)],92,170,150,1.2)
    title(im,t,51.2,54.45,"街を見わたす",[("石のいす",AMB)],92,180,150,1.7)
    credit(im,t,54.75,57.55,"いすのデザイン","ジャスパー・モリソン",100)
    title(im,t,57.85,60.75,"めざすのは",[("100年後",AMB)],92,190,150,.8)
    tag(im,t,60.95,62.3,"春",190,170); tag(im,t,62.4,63.7,"秋",190,170)
    place(im,t,64.0,69.05,"福岡県 太宰府市","宝満宮竈門神社","Homangu Kamado Shrine",140)
main(overlay,{0,1},{},69.10)
