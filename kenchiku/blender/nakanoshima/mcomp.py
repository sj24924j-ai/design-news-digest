import sys,os
os.environ.setdefault("KOUT","../keys11"); os.environ.setdefault("PUB","../pub11"); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from shorts import *
D=(0.58,0.71,0.86)
C.EXPO.update({"in":.9,"fly":.42,"xray":.3,"macro":.9,"dusk":1.2,"day":.55}); C.HAZE.clear(); C.HAZE.update(day=(D,4200),dusk=((.30,.23,.28),3000))
C.DUAL={"A1","A2","B2","C2","C3","C4","D1","D2","D3","D5","E1","F1"}
S=31.9; Z=38.4
def ln(a,b,n=40): return np.linspace(a,b,n)
def label(im,xy,s,al,size=54,col=WHT): put(im,text_img([(s,col)],GO,size,4,14),xy[0],xy[1],al)
def mark(im,n,t,p,s,al,d=(0,0),size=54,col=WHT): xy,_=pts(n,t,[p]); label(im,(min(max(xy[0][0]+d[0],200),880),xy[0][1]+d[1]),s,al,size,col)
def overlay(im,n,t,z):
    A=dict(A1=.34,A2=.36,B1=.34,B2=.30,B3=.34,C1=.40,C2=.30,C3=.34,C4=.36,D1=.34,D2=.42,D3=.34,D4=.42,D5=.42,E1=.40,F1=.26,F2=.28)
    shade(im,660,A[n])
    title(im,t,0.15,4.1,"街に浮かぶ",[("黒い箱",AMB)],96,190,150,1.5)
    title(im,t,4.3,7.0,"この",[("中には？",AMB)],96,190,150,.4)
    place(im,t,7.4,11.6,"大阪市 北区","大阪中之島美術館","2022年 開館",124)
    credit(im,t,11.85,14.0,"設計","遠藤 克彦",160)
    if n=="B3":
        al=min(1,(18.35-t)/.2); big(im,t,14.3,18.35,"63","m","たても、よこも")
        for P,t0 in((ln((S,S,Z),(-S,S,Z)),14.7),(ln((-S,S,Z),(-S,-S,Z)),15.5)): path(im,n,t,z,P,smooth((t-t0)/.9),al,11,2.0)
    big(im,t,18.6,21.65,"609","枚","コンクリートの板")
    tag(im,t,21.95,24.75,"黒い石を、まぜこむ",190,104)
    title(im,t,25.0,29.25,"でこぼこで",[("より黒く",AMB)],96,170,150,1.9)
    title(im,t,29.5,33.35,"主役は、",[("中にいる人",AMB)],92,170,150,1.5)
    title(im,t,33.65,37.95,"5階まで続く",[("吹きぬけ！",AMB)],96,170,150,1.9)
    title(im,t,38.2,41.7,"パッサージュ",[("＝ 小道",AMB)],92,170,150,1.6)
    tag(im,t,41.95,45.65,"4階まで、ひと息に",190,104)
    if n=="D4":
        al=min(1,(50.2-t)/.2); tag(im,t,45.9,50.2,"たがいちがいの小道",170,100)
        for P,t0,a,s,c in((ln((-31,9.5,24.0),(31,9.5,24.0)),46.3,(-31,9.5,24.0),"4階は 東西",(255,190,130)),(ln((0,-31,35.3),(0,31,35.3)),48.3,(0,31,35.3),"5階は 南北",(150,210,255))):
            path(im,n,t,z,P,smooth((t-t0)/1.2),al,13,2.0); k=min(al,max(0,(t-t0)/.3)); k>0 and mark(im,n,t,a,s,k,(0,-70),56,c)
    title(im,t,50.45,54.75,"小道の先に",[("大阪の街",AMB)],96,170,150,1.9)
    big(im,t,55.0,58.4,"40","年","計画から開館まで およそ")
    tag(im,t,58.7,61.9,"夜は、窓だけが光る",190,104)
    place(im,t,62.25,67.35,"大阪市 北区","大阪中之島美術館","Nakanoshima Museum of Art, Osaka",124)
main(overlay,{0,1},{},67.40)
