# 床・天井・壁・木・値札の画像を作る
import numpy as np,os
from PIL import Image,ImageDraw,ImageFilter,ImageFont
O=os.path.dirname(os.path.abspath(__file__))+'/out/store/'; os.makedirs(O,exist_ok=True); rng=np.random.default_rng(3)
def noise(n,oct=6,p=.5):
    a=np.zeros((n,n));w=1;t=0
    for o in range(oct):
        k=2**(o+2)
        if k>n: break
        g=rng.random((k,k)); im=Image.fromarray((np.pad(g,((0,1),(0,1)),'wrap')*255).astype('u1')).resize((n+n//k,n+n//k),Image.BICUBIC); a+=np.asarray(im,float)[:n,:n]/255*w; t+=w; w*=p
    return a/t
def save(a,name,q=78): Image.fromarray(np.clip(a,0,255).astype('u1')).save(O+name+'.webp',quality=q,method=6)
# 床: 45cm角のビニルタイル。4x4枚で1枚の画像
n=1024;c=n//4;b=noise(n,7,.6);f=noise(n,8,.85);im=np.zeros((n,n,3))
for i in range(4):
    for j in range(4):
        t=rng.normal(0,3.2,3)*.4+rng.normal(0,3.0); base=np.array([205,201,188]) if (i+j)%2 else np.array([194,191,180]); im[i*c:i*c+c,j*c:j*c+c]=base+t
im+=((b-.5)*46+(f-.5)*44)[...,None]*[1,1,1.08]
sp=rng.random((n,n)); im[sp>.985]-=26; im[sp<.012]+=16
g=Image.new('L',(n,n),0);d=ImageDraw.Draw(g)
for k in range(4): d.line([(0,k*c),(n,k*c)],fill=120,width=2);d.line([(k*c,0),(k*c,n)],fill=120,width=2)
im-=np.asarray(g,float)[...,None]*.55
s=Image.new('L',(n,n),0);d=ImageDraw.Draw(s)
for _ in range(46):
    x,y=rng.random(2)*n;a=rng.random()*6.28;l=20+rng.random()*110;d.arc([x-l,y-l,x+l,y+l],np.degrees(a),np.degrees(a)+8+rng.random()*24,fill=int(30+rng.random()*80),width=1+int(rng.random()*3))
im-=np.asarray(s.filter(ImageFilter.GaussianBlur(1.1)),float)[...,None]*.35
save(im,'floor',84)
r=np.clip(120+(noise(n,7,.8)-.5)*190+np.asarray(s.filter(ImageFilter.GaussianBlur(2)),float)*.6+np.asarray(g,float)*.5,30,255); save(np.asarray(Image.fromarray(r.astype('u1')).resize((512,512))),'floor-r')
# 天井: 60cm角の吸音板。2x2枚
n=512;im=np.full((n,n,3),216.)+((noise(n,6,.7)-.5)*14)[...,None]; h=rng.random((n,n)); h=np.asarray(Image.fromarray((h*255).astype('u1')).filter(ImageFilter.GaussianBlur(.8)),float); im-=((h>150)*34)[...,None]
for k in range(2):
    for w,v in ((5,238),(1,150)): im[max(0,k*256-w):k*256+w+1,:]=v; im[:,max(0,k*256-w):k*256+w+1]=v
im[-5:,:]=238; im[:,-5:]=238; save(im,'ceil')
# 壁
n=512;im=np.array([214,208,190.])+((noise(n,6,.6)-.5)*22+(noise(n,8,.95)-.5)*16)[...,None]; save(im,'wall')
# 木箱
x=np.linspace(0,1,n)[None]*np.ones((n,1));y=x.T;b=noise(n,5);w=np.sin((y*26+b*7+np.sin(x*3+b*4)*.6)*6.28)*.5+.5; im=np.array([150,104,62.])+((w-.5)*44+(noise(n,8,.9)-.5)*46)[...,None]*[1,.85,.65]
for k in range(4): im[k*128:k*128+4]*=.4
save(im,'wood')
# 値札の列（1m分）
W,H=1024,64;p=Image.new('RGB',(W,H),(236,236,230));d=ImageDraw.Draw(p);F=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',s)
for i,(nm,pr) in enumerate([('徳用','298'),('新商品','158'),('定番','98'),('お買得','448'),('人気','198')]):
    x0=8+i*204;hot=i in(1,3);d.rectangle([x0,5,x0+150,59],fill=(255,228,60) if hot else (252,252,250),outline=(120,120,120));d.text((x0+6,9),nm,font=F(17),fill=(40,40,40));t=F(38);wd=d.textlength(pr,font=t);d.text((x0+134-wd,20),pr,font=t,fill=(200,16,32),stroke_width=1);d.text((x0+135,42),'円',font=F(13),fill=(200,16,32))
    for k in range(14): d.line([(x0+7+k*2.6,40),(x0+7+k*2.6,54)],fill=(30,30,30),width=1+(k%3==0))
p.save(O+'price.webp',quality=84,method=6)
# 白タイル
n=256;im=np.full((n,n,3),232.)+((noise(n,5)-.5)*10)[...,None]
for i in range(4):
    im[i*64:i*64+64]+=rng.normal(0,2.2); im[i*64:i*64+3]=176; 
for i in range(2): im[:,i*128:i*128+3]=176
save(im,'tiles')
print({f:os.path.getsize(O+f)//1024 for f in sorted(os.listdir(O))})
