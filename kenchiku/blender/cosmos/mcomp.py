import sys,os
os.environ.setdefault("KOUT","../keys9"); os.environ.setdefault("PUB","../pub9"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
D=(0.58,0.71,0.86)
C.EXPO.update(day=.42,open=.42,weave1=.42,weave2=.42,sect=.42,dusk=1.2); C.EXPO["in"]=.75; C.HAZE.clear(); C.HAZE.update({k:(D,2600) for k in("day","open")}); C.HAZE["dusk"]=((.30,.23,.28),3000)
C.DUAL={"A1","B2","D1","D5","E1","E2","E3","F1"}
Z=5.6; GX,GY=-8.4,-3.7
def curve(P,n=160):
    from scipy.interpolate import PchipInterpolator as Q
    P=np.array(P,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.linspace(0,s[-1],n); return np.stack([Q(s,P[:,i])(u) for i in range(3)],-1)
AIR=[curve([(GX+s*11.5,GY-.6,Z+1.0),(GX+s*8.0,GY-.6,Z+1.5),(GX+s*4.6,GY-.6,Z+3.6),(GX+s*2.0,GY-.6,Z+7.0),(GX+s*.75,GY-.6,Z+9.6),(GX+s*.7,GY-.6,Z+12.2),(GX+s*1.7,GY-.6,Z+15.0)]) for s in(-1,1)]
WAT=curve([(GX-9,GY-.35,-28),(GX-9,GY-.35,-14),(GX-9,GY-.35,Z-.3),(GX-8.6,GY-.35,Z-.18),(GX,GY-.35,Z-.18),(GX+12.4,GY-.35,Z-.18)],260)
def label(im,xy,s,al,size=54,col=WHT): put(im,text_img([(s,col)],GO,size),xy[0],xy[1],al)
def dimline(im,n,t,a,b,s,k,al,off):
    P=np.linspace(a,b,40); xy,_=pts(n,t,P); m=max(2,int(40*k)); glowline(im,xy[:m],AMB,9,al); c=xy[20]; label(im,(c[0]+off[0],c[1]+off[1]),s,al*min(1,max(0,k*2-1)),84,AMB)
def overlay(im,n,t,z):
    if n in("A2","B1","B2","C1","C4","F2","D5"): shade(im,660,{"A2":.34,"B1":.30,"B2":.25,"C1":.25,"C4":.42,"F2":.40,"D5":.25}[n])
    if n in("D3","A1","D1","E2","E3","E1","F1"): shade(im,660,{"D3":.42,"E2":.42,"E1":.42}.get(n,.34))
    title(im,t,0.15,3.75,"天井から…",[("大きなかさ！",AMB)],92,160,150,1.6)
    title(im,t,3.9,5.85,"ぜんぶで",[("11個！",AMB)],92,220,130,0.35)
    place(im,t,6.05,8.95,"岐阜県 岐阜市","ぎふメディアコスモス","みんなの森　2015年にできました",100)
    credit(im,t,9.15,11.4,"設計","伊東 豊雄",150)
    tag(im,t,11.7,14.75,"山のように波打つ屋根",190,92)
    big(im,t,15.2,18.9,"2","cm","地元のヒノキ　1枚の厚さ")
    tag(im,t,19.3,23.2,"重ねて、編む",190,120)
    if n=="C4":
        al=min(1,(28.3-t)/.2); k=smooth((t-24.1)/.8); k2=smooth((t-25.3)/.8); tag(im,t,23.5,28.3,"屋根の大きさ",170,96)
        if k>0: dimline(im,n,t,(45,-44.5,17),(45,-44.5,17),"",0,0,(0,0)) if False else dimline(im,n,t,(-48.5,-40,17),(-48.5,40,17),"約80m",k,al,(0,-42))
        if k2>0: dimline(im,n,t,(-45,-43.5,17),(45,-43.5,17),"約90m",k2,al,(0,28))
    title(im,t,28.55,30.9,"このかさ…",[("何のため？",AMB)],92,170,150,0.7)
    if n=="D2":
        tag(im,t,31.2,35.05,"空気がのぼる",190,120)
        for i,P in enumerate(AIR): path(im,n,t,z,P,smooth((t-31.7-.15*i)/2.0),min(1,(35.05-t)/.2),12,60)
    tag(im,t,35.4,38.7,"空の光を、やわらかく",190,92)
    if n=="D4":
        tag(im,t,39.1,42.75,"地下水で、夏も冬も",190,96); path(im,n,t,z,WAT,smooth((t-39.6)/2.6),min(1,(42.75-t)/.2),11,60)
        a=min(1,max(0,(t-40.5)/.3),(42.75-t)/.2); xy,_=pts(n,t,[(GX+1.5,GY-.4,-28.5)]); a>0 and label(im,(xy[0][0],xy[0][1]-40),"地下水",a,66)
    big(im,t,43.1,47.1,"半分","以下","使うエネルギーの目標")
    tag(im,t,47.4,50.35,"ひとつずつ、ちがう部屋",190,88)
    tag(im,t,50.65,52.85,"親子で、ごろん",190,116)
    title(im,t,53.15,56.25,"子どもの声は",[("未来の声",AMB)],96,180,150,1.0)
    tag(im,t,56.6,59.05,"夜は、あかりに",190,116)
    place(im,t,59.5,64.6,"岐阜県 岐阜市","ぎふメディアコスモス","みんなの森",100)
main(overlay,{0,1},{},64.68)
