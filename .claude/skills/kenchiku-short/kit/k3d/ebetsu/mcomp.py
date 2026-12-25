"""6本目（江別 蔦屋書店）の仕上げ。使い方: (k3d フォルダで) python ebetsu/mcomp.py <始まり秒> <終わり秒> <出力.mp4> / --still <秒,…> <出力.jpg>"""
import sys,os
os.environ.setdefault("KOUT","../keys6"); os.environ.setdefault("PUB","../pub6"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
D=(0.56,0.70,0.86)
C.EXPO.update(day=0.42,split=0.42,wood=0.62,dusk=1.35); C.EXPO["in"]=0.95; C.HAZE.clear(); C.HAZE.update({k:(D,1700) for k in("day","split","wood")}); C.HAZE["dusk"]=((0.42,0.27,0.26),2200)
C.DUAL={"A2","B3","D1","E1","E2","E3","F2","G1"}
LONG=np.array([(x,-8.2,0.3) for x in np.linspace(-70,70,160)])
def name3(im,n,t,al):
    for s,x,y,z in(("食",-48,20,13),("知",0,20,18),("暮らし",45,20,13)): p,zz=pts(n,t,[(x,y,z)]); put(im,text_img([(s,WHT)],MI,96,7,18),p[0][0],p[0][1],al)
def overlay(im,n,t,z):
    title(im,t,0.15,3.4,"れんがの大きな家",[("じつは、",WHT),("これ…",AMB)],100,130)
    title(im,t,3.55,5.05,"中は…",[("本屋さん！",AMB)],92,170,150,0.05)
    place(im,t,5.35,8.85,"北海道 江別市","江別 蔦屋書店","2018年オープン",134)
    credit(im,t,9.2,12.15,"設計","小西 彦仁",150)
    tag(im,t,12.6,14.95,"れんがの町",190,116); tag(im,t,15.3,19.5,"地元 3社のれんが",190,92)
    if n=="C1": path(im,n,t,z,LONG,smooth((t-20.0)/1.8),min(1,(23.1-t)/0.2),13,2.0); big(im,t,20.0,23.05,f"約{int(round(140*smooth((t-20.0)/1.8)))}","m","全体の長さ")
    tag(im,t,24.1,26.75,"3つに分ける",190,110)
    if n=="C3" and t>27.05: name3(im,n,t,min(1,(t-27.05)/0.35,(30.2-t)/0.2))
    title(im,t,33.95,35.4,"そこは…",[("本の森！",AMB)],92,190,150,0.05)
    if n=="E2": dim(im,n,t,(5.62,18.2,0.0),9.0,35.75,37.75,"9m",-1)
    tag(im,t,41.4,44.4,"森の中の図書館",190,104); tag(im,t,44.9,47.05,"暖炉のある席",190,104)
    title(im,t,49.85,51.6,"今度は…",[("本物の森！",AMB)],92,170,150,0.05)
    tag(im,t,55.8,58.7,"夕暮れの本屋さん",190,96)
    place(im,t,59.3,63.4,"北海道 江別市","江別 蔦屋書店","設計 小西彦仁",134)
main(overlay,{0,1},{"C3":(26.9,0.5)},63.52)
