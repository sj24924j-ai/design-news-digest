import sys,os
os.environ.setdefault("KOUT","../keys10"); os.environ.setdefault("PUB","../pub10"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
D=(0.58,0.71,0.86)
C.EXPO.update(day=.62,old=.42,kumi=.42,sect=.25,dusk=1.1); C.HAZE.clear(); C.HAZE.update(day=(D,4200),old=(D,2500),dusk=((.30,.23,.28),3000))
C.DUAL={"A1","B2","C1","C2","D1","D3","D4","D5","E2","F1","F2"}
_g=C.grade
def grade(n,rgb,z):
    """100年前の場面は、古い写真の色にする。"""
    g=_g(n,rgb,z)
    if n!="A2": return g
    l=(g@np.array([.30,.59,.11],np.float32))[...,None]; l=.5+(l-.5)*.92; return (l*np.array([1.03,.92,.74],np.float32)+np.array([.045,.030,.010],np.float32)).astype(np.float32)
C.grade=grade
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from scipy.interpolate import splprep,splev
def spl(P,n=200): t,_=splprep(np.array(P,float).T,s=0,k=min(3,len(P)-1)); return np.stack(splev(np.linspace(0,1,n),t),-1)
N_=spl([(21,54,.5),(21,40,.5),(21,27,.5),(21.4,22.5,.6),(25.5,18.6,.8),(31,17.2,.8),(36,14.0,.8)])
W_=spl([(-16,-5,.5),(-4,-5,.5),(8,-3,.5),(17,1,.5),(24,6,.6),(31,10.5,.8),(36,14.0,.8)])
E_=spl([(92,12.6,.5),(78,12.6,.5),(66,12.6,.5),(57,12.6,.6),(50,11.6,.8),(43,11.0,.8),(36,14.0,.8)])
def label(im,xy,s,al,size=54,col=WHT): put(im,text_img([(s,col)],GO,size,4,14),xy[0],xy[1],al)
def overlay(im,n,t,z):
    A=dict(A1=.36,A2=.30,B1=.34,B2=.30,B3=.30,C1=.36,C2=.36,C3=.25,C4=.5,D1=.30,D2=.40,D3=.30,D4=.45,D5=.46,E1=.50,E2=.42,E3=.34,E4=.34,F1=.44,F2=.30)
    shade(im,660,A[n])
    title(im,t,0.15,3.58,"この建物の",[("正体は？",AMB)],96,180,150,1.5)
    title(im,t,3.75,7.1,"およそ100年前の",[("電話局！",AMB)],92,180,150,1.7)
    place(im,t,7.35,10.3,"京都市 烏丸御池","新風館","2020年に新しくなりました",170)
    credit(im,t,10.5,13.3,"れんがの建物の設計","吉田 鉄郎",150)
    big(im,t,13.9,17.95,"第1","号","京都市の登録文化財")
    title(im,t,18.15,20.2,"アーチの",[("その先は…",AMB)],96,140,150,.5)
    tag(im,t,20.35,22.15,"緑の中庭！",180,140)
    tag(im,t,22.4,26.1,"京都の山を、小さく",190,96)
    credit(im,t,26.45,29.6,"新しい建物の監修","隈 研吾",160)
    tag(im,t,30.0,32.75,"たてよこに、木を組む",190,98)
    tag(im,t,33.0,34.85,"銅のひさし",190,124); tag(im,t,35.0,36.9,"銅色の格子",190,124)
    title(im,t,37.25,41.3,"木と、れんがの",[("新しい会話",AMB)],92,160,150,1.8)
    if n=="E1":
        al=min(1,(46.1-t)/.2); tag(im,t,41.7,46.1,"3つの通りから",170,110)
        for P,t0,s,q,o in((N_,42.0,"姉小路通",70,(230,0)),(W_,42.5,"烏丸通",0,(-40,-70)),(E_,43.0,"東洞院通",0,(70,-70))):
            path(im,n,t,z,P,smooth((t-t0)/1.5),al,13,2.0); k=min(al,max(0,(t-t0)/.3)); xy,_=pts(n,t,[P[14+q]]); k>0 and label(im,(min(max(xy[0][0]+o[0],190),890),xy[0][1]+o[1]),s,k,56)
    title(im,t,46.4,50.2,"工事中に見つかった",[("室町時代の石",AMB)],84,140,150,1.0)
    tag(im,t,50.55,52.2,"上は、ホテル",190,116); tag(im,t,52.3,54.4,"地下に、映画館",190,116)
    tag(im,t,54.7,57.25,"地下鉄の駅へ",190,120)
    tag(im,t,57.6,60.9,"夜は、木の天井が光る",190,90)
    place(im,t,61.25,65.9,"京都市 烏丸御池","新風館","ShinPuhKan",170)
main(overlay,{0,1},{},65.95)
