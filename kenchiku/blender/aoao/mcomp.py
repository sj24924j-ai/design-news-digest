import sys,os
os.environ.setdefault("KOUT","../keys15"); os.environ.setdefault("PUB","../pub15"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
from render_expo import X
C.EXPO.update(X); C.HAZE.clear()
C.DUAL={"A1","C1","C2","J2"}
def name(im,t,a,b,pre,nm,sub,size,y0=300):
    """切り取って使う場面：名前を、正方形や 3:4 に切っても残る高さに置く。"""
    if not a<=t<b: return
    e=min(1,(b-t)/0.2); k=ease(t-a,0.4)*e; put(im,text_img([(pre,WHT)],MI,58,8,14),OW/2,y0+16*(1-k),k); put(im,text_img([(nm,WHT)],MI,size,2,16),OW/2,y0+84+16*(1-k),k); k=ease(t-a-0.35,0.4)*e; put(im,text_img([(sub,AMB)],GO,42,4),OW/2,y0+100+size*1.38,k)
def overlay(im,n,t,z):
    A=dict(A1=.42,A2=.20,C1=.50,C2=.34,C3=.40,D1=.2,E1=.5,E2=.55,G2=.2,H1=.55,G3=.50,J2=.46)
    if n in A: shade(im,660,A[n])
    title(im,t,0.15,1.95,"街のビルの",[("6階",AMB),("に",WHT)],96,200,150,.45)
    if n=="A1":
        P=np.array([(-28.6,y,z_) for y,z_ in((30,24.2),(30,28.6))]+[(x,-.5,28.6) for x in(-28.6,10)][:1]); k=ease(t-.75,.5)*min(1,(2.0-t)/.15)
        if k>0:
            for zz in(24.1,28.7): xy,_=pts(n,t,np.array([(-28.7,y,zz) for y in np.linspace(40,-.6,24)]+[(x,-.6,zz) for x in np.linspace(-28.7,27,30)])); glowline(im,xy,AMB,7,k)
    title(im,t,2.1,3.65,"すんでいます",[("ペンギン",AMB)],84,190,150,.05)
    title(im,t,3.8,5.7,"しかも",[("クジラ",AMB),("まで",WHT)],96,170,150,.35)
    name(im,t,5.95,9.64,"北海道・札幌の水族館","AOAO SAPPORO","ア オ ア オ  サ ッ ポ ロ",108)
    title(im,t,9.85,12.05,"海ではなく",[("街のまん中",AMB)],96,170,150,.75); title(im,t,12.15,14.4,"入口は",[("商店街のビル",AMB)],92,146,150,.3)
    if n=="C3":
        title(im,t,14.6,18.6,"4階から6階",[("まるごと水族館",AMB)],96,132,150,1.5)
        k=smooth((t-14.5-.45)/1.1); al=ease(t-15.6,.4)*min(1,(18.6-t)/.2)
        if al>0:
            for f,s in enumerate(("4階","5階","6階")): xy,_=pts(n,t,np.array([(-15,-10,f*(3.3+6.4*k)+1.3)])); put(im,text_img([(s,WHT)],GO,58,2,14),max(95,xy[0][0]-70),xy[0][1]-34,al)
    title(im,t,18.9,21.9,"5階には",[("水の中の森",AMB)],96,170,150,.9)
    title(im,t,22.15,24.7,"水そうが",[("本だなのよう",AMB)],92,146,150,1.0); title(im,t,24.95,28.5,"本を選ぶように",[("のぞきこむ",AMB)],92,170,150,1.2)
    title(im,t,28.8,32.55,"6階は",[("光るクラゲ",AMB)],96,170,150,1.5)
    title(im,t,32.75,34.2,"そして",[("ペンギン！",AMB)],96,180,150,.4)
    title(im,t,34.45,37.4,"岩から岩へ",[("ぴょんっ",AMB)],92,190,150,.5)
    title(im,t,37.7,41.8,"水の中では",[("空を飛ぶよう",AMB)],92,146,150,1.7)
    title(im,t,42.0,45.15,"となりのカフェ",[("パンもお酒も",AMB)],92,146,150,1.3); title(im,t,45.4,49.0,"ペンギンの前で",[("ひと休み",AMB)],92,190,150,1.5)
    if n=="I1":
        if t<49.9: title(im,t,49.2,49.9,"さらに",[("映像の海",AMB)],96,180,150,.1)
        else:
            k=ease(t-50.0,1.3); al=min(1,(53.2-t)/.2); big(im,t,49.95,53.2,f"約{int(round(20*k))}","m","まるい画面の幅"); aa=np.linspace(-1.117,-1.117+2.234*k,60); xy,_=pts(n,t,np.stack([9*np.sin(aa),9*np.cos(aa),np.full(60,4.42)],-1)); glowline(im,xy,AMB,9,al)
    title(im,t,53.45,57.9,"シャチもクジラも",[("本物の大きさ",AMB)],92,146,150,.3)
    title(im,t,58.25,61.4,"夕方5時からは",[("月明かりの色",AMB)],92,146,150,1.6)
    title(im,t,61.65,64.05,"しかも",[("夜10時",AMB),("まで",WHT)],96,155,150,.1)
    title(im,t,64.3,68.4,"仕事や旅のあとに",[("寄り道",AMB)],92,200,150,2.4)
    name(im,t,68.9,73.4,"北海道・札幌の水族館","AOAO SAPPORO","ア オ ア オ  サ ッ ポ ロ",108,262)
main(overlay,{2},{},73.5)
