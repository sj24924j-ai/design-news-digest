"""使い方: python gap.py <合成スクリプト> <カット,…|all>   前後の元絵のどちらにも写っていない部分（引きのばしになる所）の広さを、カットごとに測る。"""
import sys,os,re
import numpy as np
S=sys.argv[1]; sys.path[:0]=[os.path.dirname(os.path.abspath(S)),os.path.dirname(os.path.abspath(__file__))]
src=open(S).read().split("def overlay" if "def overlay" in open(S).read() else "def render")[0]; g={"__file__":os.path.abspath(S),"__name__":"x"}; sys.argv=[S,"--still","0","x"]
exec(src,g); import comp as C,cams
W,H=C.W,C.H
def gap(n,i,s):
    k=C.SHOTS[n]; kps=k[3]; t=k[1]+(i+s)/kps; Mt,ft=cams.mat(n,t); M=np.ones((H,W),bool)
    for j in(i,i+1):
        x,y,e,_=C.warp(n,j,k[1]+j/kps,t,Mt,ft); M&=(x<-1)|(x>W)|(y<-1)|(y>H)|(e>25)&((np.minimum(x,W-x)<30)|(np.minimum(y,H-y)<30))
    return M
ONLY=os.environ.get("ONLY","").split(",")
for n,k in C.SHOTS.items():
    if ONLY!=[""] and n not in ONLY: continue
    if len(sys.argv)>9 or k[4]!="depth" or not os.path.isdir(f"{C.KEYS}/{n}"): continue
    N=cams.nkeys(n); r=[]
    for i in range(0,N-1,max(1,(N-1)//5)):
        try: m=gap(n,i,0.5)
        except Exception as e: r.append(-1); continue
        r.append(round(100*m.mean(),2)); 
    print(n,k[3],"kps  max%",max(r),r,flush=True)
