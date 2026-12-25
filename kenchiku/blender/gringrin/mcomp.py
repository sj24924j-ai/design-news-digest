"""8本目（ぐりんぐりん）の仕上げ。使い方: (k3d フォルダで) python gringrin/mcomp.py <始まり秒> <終わり秒> <出力.mp4> / --still <秒,…> <出力.jpg>"""
import sys,os
os.environ.setdefault("KOUT","../keys8"); os.environ.setdefault("PUB","../pub8"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
D=(0.58,0.71,0.86)
C.EXPO.update(day=0.42,cloth=0.42,fly=0.85,dusk=1.75); C.EXPO["in"]=0.85; C.HAZE.clear(); C.HAZE.update({k:(D,1900) for k in("day","cloth")}); C.HAZE["dusk"]=((0.42,0.30,0.32),2600)
C.DUAL={"A2","B2","C4","D1","D2","E1","E2"}
def roofpt(x,l): b=math.cos(math.pi*(((x+30)%60)-30)/60)**2; H=4.3+4.9*b; return (*cams.wp(x,l),H*(1-(abs(l)/(5.6+13.2*b))**2.3)+.3)
SPINE=np.array([roofpt(x,0) for x in np.linspace(-89,89,240)])
WAVE=np.array([roofpt(x,(11.2*(math.cos(math.pi*(((x+30)%60)-30)/60)**2)**1.15)*(1 if abs(x)<30 else -1))for x in np.linspace(-86,86,300)])
def nums(im,n,t,al):
    for s,x in(("1",-60),("2",0),("3",60)): p,_=pts(n,t,[(*cams.wp(x,0),20)]); put(im,text_img([(s,WHT)],MI,130,4,20),p[0][0],p[0][1],al)
def shade(im,h,a):  # 上の文字が読みやすいように、画面の上を暗くする
    g=Image.new("L",(1,h)); g.putdata([int(255*a*(1-(y/h)**2)) for y in range(h)]); im.paste(Image.new("RGB",(OW,h),(8,14,24)),(0,0),g.resize((OW,h)))
def overlay(im,n,t,z):
    if n in("B1","F1","G2"): shade(im,660,{"B1":.16,"F1":.6,"G2":.42}[n])
    title(im,t,0.15,3.2,"この緑の丘…",[("じつは建物",AMB)],100,170,136,0.9)
    title(im,t,3.4,5.4,"しかも…",[("入れる！",AMB)],92,190,150,0.3)
    place(im,t,5.7,8.8,"福岡県 福岡市","ぐりんぐりん","2005年にできました",150)
    credit(im,t,9.1,11.3,"設計","伊東 豊雄",150)
    tag(im,t,11.7,14.6,"1枚の布のように",190,104)
    if n=="C1" and t>14.8: nums(im,n,t,min(1,(t-14.8)/.3,(17.2-t)/.2))
    if n=="C3": k=smooth((t-17.4)/1.7); path(im,n,t,z,SPINE,k,min(1,(20.2-t)/.2),12,6); big(im,t,17.4,20.15,f"約{int(round(190*k))}","m","全体の長さ")
    big(im,t,21.6,24.05,"約40","cm","屋根の厚さ")
    title(im,t,24.4,27.2,"中は…",[("南の島の森！",AMB)],92,170,134,0.9)
    tag(im,t,27.9,31.5,"空が見える天井",190,104); tag(im,t,33.2,36.0,"オオゴマダラ",190,120)
    title(im,t,36.3,38.85,"屋根の上も…",[("歩ける！",AMB)],92,190,150,0.5); tag(im,t,39.3,42.4,"360度のながめ",190,110)
    if n=="F1": path(im,n,t,z,WAVE,smooth((t-43.2)/2.4),min(1,(46.35-t)/.2),12,4); title(im,t,42.8,46.25,"グリーン ＋ ぐりん",[("＝ ぐりんぐりん",AMB)],80,112,150,1.7)
    tag(im,t,49.3,53.1,"建物？ それとも丘？",190,96)
    place(im,t,54.0,59.2,"福岡県 福岡市","ぐりんぐりん","アイランドシティ中央公園",150)
main(overlay,{0,1},{},59.33)
