"""背景の絵に、チャンネル名を重ねる。"""
import sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter
bg,out,fd=sys.argv[1:4]; im=Image.open(bg).convert("RGB").resize((2560,1440),3); W,H=im.size; assert (W,H)==(2560,1440)
MI=lambda s:ImageFont.truetype(f"{fd}/ShipporiMincho-ExtraBold.ttf",s); GO=lambda s:ImageFont.truetype(f"{fd}/ZenKakuGothicNew-Bold.ttf",s)
L=Image.new("RGBA",im.size); d=ImageDraw.Draw(L)
def line(parts,f,y,tr):
    w=sum(d.textlength(c,font=f)+tr for s,_ in parts for c in s)-tr; x=W/2-w/2
    for s,col in parts:
        for c in s: d.text((x,y),c,font=f,fill=col,anchor="ls"); x+=d.textlength(c,font=f)+tr
    return w
A=(255,205,92,255); WH=(255,255,255,255)
w1=line([("なに",A),("この建物",WH)],MI(122),634,4); w2=line([("ふしぎな形には、わけがある。",WH)],GO(35),690,4)
sh=Image.new("RGBA",im.size,(6,8,20,0)); sh.putalpha(L.getchannel("A").filter(ImageFilter.GaussianBlur(9)).point(lambda v:min(255,int(v*1.5))))
o=Image.alpha_composite(Image.alpha_composite(im.convert("RGBA"),sh),L).convert("RGB"); o.save(out+".png"); o.save(out+".jpg",quality=95,subsampling=0); print(w1,w2)
g=o.copy(); q=ImageDraw.Draw(g); q.rectangle([507,508,2053,931],outline=(255,60,60),width=4); g.crop((0,440,2560,1000)).save(out+"_check.png")
