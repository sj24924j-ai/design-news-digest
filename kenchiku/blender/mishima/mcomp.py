import sys,os
os.environ.setdefault("KOUT","../keys13"); os.environ.setdefault("PUB","../pub13"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
D=(0.58,0.71,0.86); HT=43.5
C.EXPO.update({"day":.45,"shin":.45,"bld":.45,"hana":.7,"dusk":1.1}); C.HAZE.clear(); C.HAZE.update(day=(D,15000),shin=(D,15000),bld=(D,9000),dusk=((.42,.27,.27),14000))
C.DUAL={"A1","B1","B2","C1","C2","C3","D1","D2","D3","E1","E3","F1"}
dz=cams.dz
def zc(y): return 4.45+(HT-4.45)*(y/200)**2
def xc(y): return 1.55+.6*(y/200)**2
def cable(s): return np.array([(s*xc(y),y,zc(y)) for y in np.linspace(-198,198,160)])
def overlay(im,n,t,z):
    A=dict(A1=.30,A2=.30,B1=.34,B2=.30,B3=.32,B4=.30,C1=.34,C2=.32,C3=.30,D1=.50,D2=.28,D3=.28,E1=.34,E2=.32,E3=.46,F1=.34)
    shade(im,660,A[n])
    title(im,t,0.15,4.2,"車は",[("1台も",AMB),("通れない",WHT)],96,138,150,1.5)
    title(im,t,4.4,8.05,"人が",[("歩くためだけ",AMB)],96,160,150,.55)
    place(im,t,8.3,11.4,"静岡県 三島市","三島スカイウォーク","みしま スカイウォーク",104)
    if n=="B2": big(im,t,11.65,16.35,f"{int(round(400*ease(t-11.75,1.3)))}","m","新幹線16両と、ほぼ同じ")
    title(im,t,16.6,20.6,"2015年、できたとき",[("日本一",AMB),("の長さ",WHT)],84,150,150,1.3)
    if n=="B4":
        big(im,t,20.85,26.7,"約70","m","谷からの高さ"); k=ease(t-21.6,1.2); al=min(1,(26.65-t)/.2)
        P=np.array([(27-9.6,-2.4,z_) for z_ in np.linspace(-68.5,-68.5+70*k,60)]); xy,_=pts(n,t,P)
        if t>21.6: glowline(im,xy,AMB,9,al); [glowline(im,np.array([xy[q]-[26,0],xy[q]+[26,0]]),AMB,9,al) for q in(0,-1)]
        if t>23.6: k2=min(al,(t-23.6)/.3); xy,_=pts(n,t,[(27,6,-30)]); put(im,text_img([("20階建て",WHT)],GO,58,4,14),min(880,xy[0][0]+230),xy[0][1]-40,k2)
    if n=="C1":
        big(im,t,27.05,32.4,f"{int(round(44*ease(t-28.2,1.2)))}","m","白い塔の高さ")
        if t>28.1: k=ease(t-28.2,1.4); al=min(1,(32.4-t)/.2); xy,_=pts(n,t,np.array([(5.9+2.6-(5.9-2.15)*min(1,(z_/26)) if False else 8.6,-200,z_) for z_ in np.linspace(0,44*k,50)])); glowline(im,xy,AMB,9,al); [glowline(im,np.array([xy[q]-[26,0],xy[q]+[26,0]]),AMB,9,al) for q in(0,-1)]
    if n=="C2":
        al=min(1,(36.05-t)/.2); tag(im,t,32.75,36.05,"道をつるすケーブル",190,92)
        for s in(-1,1): path(im,n,t,z,cable(s)[3:],smooth((t-33.0)/1.9),al*.95,9,2.5)
    title(im,t,36.4,40.8,"ロープの間が広いのは",[("景色",AMB),("のため",WHT)],76,150,150,2.1)
    title(im,t,41.1,44.5,"足もとは",[("あみ目",AMB)],92,180,150,.55)
    title(im,t,46.45,47.8,"橋の上から",[("富士山",AMB)],84,180,150,.05)
    tag(im,t,48.9,51.75,"駿河湾",190,140)
    title(im,t,52.1,55.9,"作ったのは",[("地元の会社",AMB)],92,170,150,1.9)
    title(im,t,56.25,59.7,"三島を",[("通り道",AMB),("にしない",WHT)],92,136,136,1.0)
    title(im,t,60.0,64.5,"入り口に、",[("花の天井",AMB)],92,180,150,1.7)
    place(im,t,64.9,69.7,"静岡県 三島市","三島スカイウォーク","Mishima Skywalk",104)
main(overlay,{0,1},{},69.79)
