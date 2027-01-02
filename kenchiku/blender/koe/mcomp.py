import sys,os
os.environ.setdefault("KOUT","../keys17"); os.environ.setdefault("PUB","../pub17"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
from render_expo import X
C.EXPO.update(X); C.HAZE.clear()
C.DUAL={"C2","E4"}
def overlay(im,n,t,z):
    A=dict(A1=.52,A2=.50,B1=.25,C1=.55,C2=.55,D1=.52,D2=.48,D3=.42,D4=.55,E1=.42,E2=.30,E3=.45,E4=.28,F1=.52,F2=.50,G1=.18,G2=.35,K1=.25)
    if n in A: shade(im,660,A[n])
    title(im,t,.15,2.9,"見上げると",[("竹かごだらけ！",AMB)],92,132,150,.75)
    title(im,t,3.1,6.0,"じつはここ",[("ドーナツ屋",AMB)],108,186,150,.5)
    cover(im,t,6.25,9.65,"京都・新京極","koé donuts","KYOTO",146)
    title(im,t,9.9,13.25,"内装",[("隈研吾",AMB),("さん",WHT)],112,180,150,.9)
    if 13.45<=t<17.85: k=smooth((t-13.7)/2.9); big(im,t,13.45,17.85,f"{max(1,int(round(572*k)))}","個","竹かごの数")
    title(im,t,18.05,20.55,"昔からの編み方",[("六つ目編み",AMB)],104,160,150,.5)
    if n=="D2":
        title(im,t,20.75,24.45,"三方向の竹で",[("六角形",AMB)],120,170,150,1.5); k=ease(t-23.0,.6); al=min(1,(24.5-t)/.2)
        if k>.02:
            r=.049
            P=[]   # 六角形の角を順につなぐ
            for i in range(61): q=i/60*6*k; j=int(min(q,5.999)); u=q-j; a0,a1=j*math.pi/3,(j+1)*math.pi/3; P.append((r*(math.cos(a0)*(1-u)+math.cos(a1)*u),r*(math.sin(a0)*(1-u)+math.sin(a1)*u),.008))
            xy,_=pts(n,t,np.array(P)); glowline(im,xy,AMB,9,al)
    title(im,t,24.65,27.65,"竹は、京都の",[("嵐山",AMB)],124,180,150,.9)
    title(im,t,27.85,32.9,"天井から壁へ",[("ゆるい丸屋根",AMB)],96,155,150,2.3)
    title(im,t,33.1,36.65,"その下に",[("色とりどり",AMB)],108,180,150,1.5)
    title(im,t,36.85,39.9,"抹茶・いちご",[("チョコ・きなこ",AMB)],92,132,150,1.4)
    title(im,t,40.1,42.9,"作るところも",[("まる見え",AMB)],112,170,150,.9)
    title(im,t,43.1,46.75,"揚げたてに",[("とろり",AMB)],124,180,150,1.0)
    title(im,t,46.95,50.2,"木のカウンターで",[("コーヒーと",AMB)],104,146,150,.9)
    title(im,t,50.4,54.55,"もれる光が",[("木もれ日みたい",AMB)],92,132,150,1.9)
    title(im,t,54.75,58.8,"朝ごはんにも",[("朝8時",AMB),("から",WHT)],108,170,150,.4)
    title(im,t,59.0,61.8,"河原町駅から",[("歩いて1分",AMB)],104,170,150,.9)
    cover(im,t,62.15,67.0,"京都・新京極","koé donuts","KYOTO",146)
main(overlay,{2},{},67.05)
