"""試し描きを1枚の一覧にする。使い方: python sheet.py <試し描きのフォルダ> <出力.jpg> <カット,…> [横に並べる数]"""
import sys,glob
from PIL import Image,ImageDraw
d,out,names=sys.argv[1:4]; c=int(sys.argv[4]) if len(sys.argv)>4 else 5; L=[]
for n in names.split(","):
    for f in sorted(glob.glob(f"{d}/{n}/*.jpg")): a=Image.open(f).convert("RGB"); ImageDraw.Draw(a).text((6,6),n+" "+f[-8:-4],fill=(255,0,0)); L.append(a)
if not L: sys.exit("試し描きがありません: "+d)
w=max(i.width for i in L); h=max(i.height for i in L); o=Image.new("RGB",(c*(w+4),-(-len(L)//c)*(h+4)))
for i,a in enumerate(L): o.paste(a,(i%c*(w+4),i//c*(h+4)))
o.save(out,quality=92)
