"""使い方: python streak.py <動画>   画面のふちに「引きのばし」が出ているコマを探す（前後のコマより急に模様が平らになる所）。"""
import sys,cv2,numpy as np
v=cv2.VideoCapture(sys.argv[1]); R=[]
B={"下":(slice(1800,1920),slice(None)),"上":(slice(60,140),slice(None)),"左":(slice(None),slice(0,70)),"右":(slice(None),slice(1010,1080)),"左下":(slice(1760,1920),slice(0,110)),"右下":(slice(1760,1920),slice(970,1080))}
while True:
    ok,f=v.read()
    if not ok: break
    g=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY).astype(np.float32); r=[]
    for k,(a,b) in B.items():
        q=g[a,b]; gy=np.abs(np.diff(q,axis=0)).mean(); gx=np.abs(np.diff(q,axis=1)).mean(); r.append((gy if k in("下","上","左下","右下") else gx)+0.15)
    R.append(r)
R=np.array(R); n=len(R); out=[]
for j,k in enumerate(B):
    x=R[:,j]
    for i in range(2,n-2):
        nb=np.median([x[i-2],x[i-1],x[i+1],x[i+2]]); 
        if nb>0.8 and x[i]<0.72*nb and x[i]<0.8*max(x[i-1],x[i+1]) : out.append((i,round(i/30,2),k,round(x[i]/nb,2)))
print(sys.argv[1],n,"コマ 疑い",len(out)); print(out[:60])
