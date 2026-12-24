"""4本目（福岡市・明治公園）の仕上げ。使い方: (k3d フォルダで) python meiji/mcomp.py <始まり秒> <終わり秒> <出力.mp4> / --still <秒,…> <出力.jpg>"""
import sys,os
os.environ.setdefault("KOUT","../keys4"); os.environ.setdefault("PUB","../pub4"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
D=(0.56,0.70,0.86)
C.EXPO.update(day=0.42,stack=0.42,grow=0.42,night=0.75,sauna=0.30); C.HAZE.clear(); C.HAZE.update({k:(D,1500) for k in("day","stack","grow")}); C.HAZE["night"]=((0.14,0.09,0.13),1500)
C.DUAL={"A2","D1","G1"}
PA=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),"path.npy"))+np.array([0,0,0.5]); LO=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),"loop.npy"))+np.array([0,0,0.5])
def overlay(im,n,t,z):
    title(im,t,0.15,3.0,"この公園、",[("地面だけ",AMB),("じゃない",WHT)],96,140)
    if n=="A2": path(im,n,t,z,LO,min(1,(t-3.15)/1.5),min(1,(5.35-t)/0.2)); title(im,t,3.1,5.3,"道が、空中を",[("ぐるり！",AMB)],92,170,150,0.8)
    place(im,t,5.6,12.3,"福岡市","明治公園","博多駅のすぐ近く ｜ 2026年リニューアル",168)
    credit(im,t,12.9,16.4,"デザイン監修","藤本 壮介",140)
    if n=="C2": f=1+sum(t-16.5>q for q in(1.35,2.15,2.95)); big(im,t,17.0,21.7,str(f),"階建て" if f==4 else "階","上へ、上へ")
    if n=="D2": k=smooth((t-24.4)/3.4); path(im,n,t,z,PA,k,min(1,(28.75-t)/0.2)); big(im,t,24.3,28.75,str(int(round(226*k))),"m","空中の道と階段をあわせた長さ")
    if n=="E1": big(im,t,28.9,31.45,f"約{int(160*smooth((t-28.9)/1.9))}","本","公園の木")
    if n=="F1": big(im,t,35.6,37.55,str(max(1,int(round(7*smooth((t-35.6)/0.9))))),"つのお店","4階建ての建物に")
    if n=="F2": put(im,text_img([("※内装はイメージです",WHT)],GO,30,1,6),OW/2,1560,0.85)
main(overlay,{0,1},{},51.8)
