import sys,os
os.environ.setdefault("KOUT","../keys14"); os.environ.setdefault("PUB","../pub14"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
import importlib.util as _iu
D=(0.60,0.73,0.87); FH=4.2; N=14
C.EXPO.update({"day":.6,"young":.6,"near":1.05,"climb":1.25,"north":.5,"step":.35,"cut":.42,"atrium":.7,"hall":.7,"dusk":1.2}); C.HAZE.clear(); C.HAZE.update(day=(D,9000),young=(D,9000),north=(D,9000),dusk=((.42,.30,.32),9000))
C.DUAL={"A1","B1","B3","D3","E1","E3","F1","F2","G1"}
def climb(s,t0=0,t1=14):
    P=[]
    for t in range(t0,t1):
        x=(31.0,-31.0)[s]; d=(1 if t%2==0 else -1)*(1 if s==0 else -1); y=-34+4.6*t-.85; P+=[(x-d*4.5,y,t*FH+.6),(x+d*4.5,y,(t+1)*FH+.6)]
    Q=[]
    for a,b in zip(P,P[1:]): Q+=[tuple(np.array(a)+(np.array(b)-np.array(a))*i/8) for i in range(8)]
    return np.array(Q+[P[-1]],float)
def overlay(im,n,t,z):
    A=dict(A1=.26,A2=.28,B1=.32,B2=.34,B3=.30,C1=.30,C2=.32,C3=.32,D1=.34,D2=.34,D3=.46,E1=.34,E2=.34,E3=.28,F1=.46,F2=.50,G1=.34)
    shade(im,660,A[n])
    title(im,t,0.15,3.45,"街のまん中に",[("大きな山",AMB),("？",WHT)],96,150,150,1.2)
    title(im,t,3.6,6.9,"じつは",[("ビルの屋根",AMB)],96,160,150,1.1)
    place(im,t,7.1,10.3,"福岡県 福岡市・天神","アクロス福岡","アクロス ふくおか",140)
    if n=="B2":
        big(im,t,10.55,15.05,f"{int(round(60*ease(t-12.4,1.3)))}","m","地上14階の高さは、およそ") if t>12.3 else title(im,t,10.55,12.3,"ビルとしては",[("14階建て",AMB)],96,160,150,.1)
        if t>12.4: k=ease(t-12.4,1.3); al=min(1,(15.05-t)/.2); xy,_=pts(n,t,np.array([(50.6,40.6,z_) for z_ in np.linspace(0,58.8*k,50)])); glowline(im,xy,AMB,9,al); [glowline(im,np.array([xy[q]-[26,0],xy[q]+[26,0]]),AMB,9,al) for q in(0,-1)]
    title(im,t,15.3,18.85,"反対がわは",[("ガラスのビル",AMB)],92,160,150,1.4)
    title(im,t,19.1,23.85,"公園の緑が、",[("屋根までつづく",AMB)],92,150,150,2.0)
    title(im,t,24.1,27.9,"1階ずつ、後ろへ",[("階段のように",AMB)],92,150,150,1.1)
    title(im,t,28.15,32.4,"段に入れたのは",[("人工の土",AMB)],92,180,150,.5)
    title(im,t,32.7,38.1,"1995年、はじめの木は",[("約3万7千本",AMB)],76,160,150,2.9)
    title(im,t,38.35,42.05,"それが、いまは",[("約5万本",AMB)],92,200,150,1.0)
    title(im,t,42.3,47.4,"木の種類は",[("76 → 約200",AMB)],92,150,150,1.9)
    title(im,t,47.7,49.95,"この山、",[("登れます",AMB)],96,200,150,.95)
    if n=="E2":
        big(im,t,50.2,53.65,f"{int(round(400*ease(t-51.3,1.4)))}","段","頂上までの階段は、約"); al=min(1,(53.65-t)/.2); path(im,n,t,z+500,climb(0),smooth((t-50.35)/2.4),al*.95,9,2.5)
    title(im,t,53.9,56.5,"展望台は",[("土日と祝日",AMB)],96,160,150,.9); title(im,t,56.55,58.5,"ビルの上から",[("海も見える",AMB)],92,160,150,.05)
    title(im,t,58.8,62.55,"山の中には",[("大きな吹きぬけ",AMB)],92,150,150,1.6)
    title(im,t,62.8,65.1,"さらに",[("コンサートホール",AMB)],92,126,150,.05)
    place(im,t,65.5,71.15,"福岡県 福岡市・天神","アクロス福岡","ACROS Fukuoka",140)
main(overlay,{0,1},{},71.25)
