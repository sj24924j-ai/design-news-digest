"""描き忘れのコマを探す。使い方: (k3d フォルダで) python missing.py <動画のフォルダ> <コマのフォルダ>   足りなければ終了コード1"""
import sys,os
v,k=sys.argv[1:3]; h=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.join(h,v),h]
import cams
bad=0
for n in cams.SHOTS:
    N=cams.nkeys(n); m=[i for i in range(N) if not os.path.exists(f"{k}/{n}/{i:04d}.exr") or os.path.getsize(f"{k}/{n}/{i:04d}.exr")<1000]
    if m: bad+=len(m); print(n,f"{N}枚のうち",len(m),"枚ない:",m[:12])
print("足りないコマ",bad); sys.exit(bad>0)
