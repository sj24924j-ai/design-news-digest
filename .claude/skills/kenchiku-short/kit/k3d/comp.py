"""本描画のコマの間を補い、色を整え、字幕と寸法線を重ねて動画にする。
使い方: comp.py <始まり秒> <終わり秒> <出力.mp4>   /  comp.py --still <秒,秒…> <出力.jpg>"""
import sys,os,math,json,subprocess,random
import numpy as np, cv2, OpenEXR
import PyOpenColorIO as OCIO
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import cams
from cams import SHOTS,W,H,smooth
cv2.setNumThreads(1)
KEYS=os.environ.get("KOUT","../keys"); PUB=os.environ.get("PUB","../pub"); FONTS=os.environ.get("FONTS","../fonts"); OW,OH,FPS=1080,1920,30
TL=json.load(open(f"{PUB}/timeline.json")); LINES=[l for s in TL["scenes"] for l in s["lines"]]
XX,YY=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32)); CX,CY=(W-1)/2,(H-1)/2
CFG=OCIO.Config.CreateFromFile(os.environ.get("OCIO_CFG") or __import__("glob").glob("../bl/lib/python3*/site-packages/bpy/*/datafiles/colormanagement/config.ocio")[0])
EXPO={"day":0.42,"asm":0.42,"wall":0.35,"sunset":0.55,"rise":0.55,"night":0.85,"macro":0.45,"int":0.28,"proj":0.35}
_cpu={}
def view(img,ex):
    if ex not in _cpu:
        g=OCIO.GroupTransform(); g.appendTransform(OCIO.ExposureContrastTransform(exposure=ex,style=OCIO.EXPOSURE_CONTRAST_LINEAR)); g.appendTransform(OCIO.DisplayViewTransform(src="Linear Rec.709",display="sRGB",view="AgX",looksBypass=False)) if False else None
        lv=OCIO.LegacyViewingPipeline(); lv.setDisplayViewTransform(OCIO.DisplayViewTransform(src="Linear Rec.709",display="sRGB",view="AgX")); lv.setLooksOverrideEnabled(True); lv.setLooksOverride("AgX - Medium High Contrast"); _cpu[ex]=lv.getProcessor(CFG,CFG.getCurrentContext()).getDefaultCPUProcessor()
    a=np.ascontiguousarray(np.maximum(img,0)*2**ex,dtype=np.float32); _cpu[ex].applyRGB(a); return np.clip(a,0,1)
_k={}
def key(n,i):
    if (n,i) in _k: return _k[n,i]
    with OpenEXR.File(f"{KEYS}/{n}/{i:04d}.exr",separate_channels=True) as f: c={k:np.array(v.pixels) for q in f.parts for k,v in q.channels.items()}
    g=lambda s: next(np.asarray(v,np.float32) for k,v in c.items() if k.endswith(s))
    rgb=np.stack([g("Combined."+x) for x in "RGB"],-1); z=g("Depth.Z"); z=np.where(np.isfinite(z)&(z<6e4),z,6e4)
    if SHOTS[n][0] in HAZE:   # 遠くのかすみは、補間の前にかける
        hc,hd=HAZE[SHOTS[n][0]]; q=(1-np.exp(-np.maximum(z-90,0)/hd)); q=np.where(z>5e4,0,q)[...,None]; rgb=(rgb*(1-q)+np.array(hc,np.float32)*q).astype(np.float32)
    v=np.stack([g("Vector."+x) for x in "XYZW"],-1)
    while len(_k)>5: _k.pop(next(iter(_k)))
    _k[n,i]=(rgb,z,v); return _k[n,i]
def unproj(M,f,x,y,z): return np.stack([(x-CX)/f*z,-(y-CY)/f*z,-z],-1)@M[:3,:3].T.astype(np.float32)+M[:3,3].astype(np.float32)
def proj(M,f,P):
    c=(P-M[:3,3].astype(np.float32))@M[:3,:3].astype(np.float32); z=np.maximum(-c[...,2],1e-3); return c[...,0]/z*f+CX,-c[...,1]/z*f+CY,z
def vdepth(n,M,f,z):
    """水面に映った像は、鏡の向こうの建物として動かす。"""
    if SHOTS[n][0] not in("day","sunset","night","rise"): return z
    P=unproj(M,f,XX,YY,z); w=(np.abs(P[...,2]+0.15)<0.03+0.0012*z)&(P[...,0]>-62.5)&(P[...,0]<30.5)&(P[...,1]<10.5)&(P[...,1]>-92.5)&(z<400); w=cv2.morphologyEx(w.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))>0
    d=unproj(M,f,XX,YY,np.ones_like(z))-M[:3,3].astype(np.float32); d2=np.where(d[...,1]>1e-3,(-21-M[1,3])/np.maximum(d[...,1],1e-3),900); d2=np.clip(d2,1,900); top=M[2,3]+d[...,2]*d2; d2=np.where((top<-38),900,d2)
    return np.where(w,np.maximum(d2,z),z).astype(np.float32)
_vz={}
def rm(a,x,y,i=cv2.INTER_LINEAR): return cv2.remap(a,x.astype(np.float32),y.astype(np.float32),i,borderMode=cv2.BORDER_REPLICATE)
def warp(n,i,tk,t,Mt,ft):
    rgb,z,v=key(n,i); Mk,fk=cams.mat(n,tk)
    if (n,i) not in _vz: 
        while len(_vz)>5: _vz.pop(next(iter(_vz)))
        _vz[n,i]=vdepth(n,Mk,fk,z)
    vz=_vz[n,i]
    def solve(near):
        x,y=XX.copy(),YY.copy(); vn=cv2.erode(vz,np.ones((81,3),np.uint8)) if near else None
        for it in range(10):
            a,b,zz=proj(Mt,ft,unproj(Mk,fk,x,y,rm(vn if near and it<5 else vz,x,y,cv2.INTER_NEAREST if it>7 or near else cv2.INTER_LINEAR))); ex,ey=XX-a,YY-b; q=0.75 if it<8 else 1.0; x+=np.clip(ex*q,-90,90); y+=np.clip(ey*q,-90,90)
        return x,y,np.hypot(ex,ey),zz
    x,y,e,d=solve(False)
    if n in DUAL:   # 手前の物から探した答えも求めて、正しく合うなら手前を採用（速く動く物の輪かくがずれないように）
        x2,y2,e2,d2=solve(True); m=(e2<1.0)&((e>1.0)|(d2<d*0.97)); x,y,e=np.where(m,x2,x),np.where(m,y2,y),np.where(m,e2,e)
    return x,y,e,vz
DUAL=set()
def frame(n,t):
    kind,t0,t1,kps,mode,_=SHOTS[n]; u=max(0,(t-t0)*kps); i=min(int(u),cams.nkeys(n)-2); s=u-i; Mt,ft=cams.mat(n,t); a,za,va=key(n,i)
    if s<1e-3: return a,za
    b,zb,vb=key(n,i+1)
    if mode=="depth":
        x0,y0,e0,q0=warp(n,i,t0+i/kps,t,Mt,ft); x1,y1,e1,q1=warp(n,i+1,t0+(i+1)/kps,t,Mt,ft)
    else:
        q0,q1=za,zb; x0,y0=XX.copy(),YY.copy(); x1,y1=XX.copy(),YY.copy(); fa=va[...,2:]*VS[1]; fb=vb[...,:2]*VS[0]
        for _ in range(6):
            f0=rm(fa,x0,y0); f1=rm(fb,x1,y1); e0=np.hypot(XX-s*f0[...,0]-x0,YY-s*f0[...,1]-y0); e1=np.hypot(XX-(1-s)*f1[...,0]-x1,YY-(1-s)*f1[...,1]-y1)
            x0=XX-s*f0[...,0]; y0=YY-s*f0[...,1]; x1=XX-(1-s)*f1[...,0]; y1=YY-(1-s)*f1[...,1]
    out=lambda x,y: (x<-1)|(x>W)|(y<-1)|(y>H)
    w0=np.exp(-(e0/1.2)**2)*(1-s)+1e-4*(1-s); w1=np.exp(-(e1/1.2)**2)*s+1e-4*s; w0=np.where(out(x0,y0),1e-6,w0); w1=np.where(out(x1,y1),1e-6,w1)
    fe=lambda x,y: 3e-4+np.sin(np.clip(np.minimum(np.minimum(x,W-x),np.minimum(y,H-y))/(260 if kind=="ramp" else 110),0,1)*np.pi/2)**2; w0=w0*fe(x0,y0); w1=w1*fe(x1,y1)   # 片方の絵の端が、四角い境目として見えないように
    d0,d1=rm(q0,x0,y0,cv2.INTER_NEAREST),rm(q1,x1,y1,cv2.INTER_NEAREST); r=d0/np.maximum(d1,1e-3); w1=np.where((r<0.93)&(e0<2),w1*0.03,w1); w0=np.where((r>1.075)&(e1<2),w0*0.03,w0)
    k=(w1/(w0+w1)).astype(np.float32); k=cv2.GaussianBlur(k,(0,0),0.8)[...,None]
    c0,c1=(cv2.remap(np.minimum(q,40),x.astype(np.float32),y.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT_101) for q,x,y in((a,x0,y0),(b,x1,y1))); return c0*(1-k)+c1*k,np.where(k[...,0]<0.5,rm(za,x0,y0,cv2.INTER_NEAREST),rm(zb,x1,y1,cv2.INTER_NEAREST))
VS=[(np.array([1,-1],np.float32)),(np.array([-1,1],np.float32))]   # Blender の速度の向き → 画像の向き（次のコマへ動く量, 前のコマへ動く量）
HAZE={"day":((0.56,0.70,0.86),1500),"asm":((0.56,0.70,0.86),1500),"sunset":((0.70,0.42,0.27),1100),"rise":((0.70,0.42,0.27),1100),"night":((0.20,0.10,0.09),900)}
VIG=(1-0.20*np.clip(np.hypot((XX-CX)/W*1.05,(YY-CY)/H*1.15)*1.35-0.35,0,1)**1.5)[...,None].astype(np.float32)
def grade(n,rgb,z):
    kind=SHOTS[n][0]
    bl=np.minimum(np.maximum(rgb-(0.9 if kind in("int","proj","night") else 1.4),0),6); sm=cv2.resize(bl,(W//4,H//4),interpolation=cv2.INTER_AREA); g=cv2.GaussianBlur(sm,(0,0),4)*0.6+cv2.GaussianBlur(sm,(0,0),16)*0.4
    rgb=rgb+cv2.resize(g,(W,H))*(0.28 if kind in("int","proj","night") else 0.10)
    im=view(rgb.astype(np.float32)*VIG,EXPO[kind]); l=im.mean(-1,keepdims=True); return np.clip(l+(im-l)*(1.16 if kind not in("macro",) else 1.05),0,1)
def shot_at(t):
    c=[n for n,s in SHOTS.items() if s[1]<=t<s[2]]; return c or ["N2"]
# ---- 文字
def font(f,s): return ImageFont.truetype(f"{FONTS}/{f}.ttf",int(s))
GO,MI="ZenKakuGothicNew-Black","ShipporiMincho-ExtraBold"; AMB=(255,205,96); _t={}
def text_img(parts,f,size,spacing=0,sh=10,stroke=0):
    """[(文字,色)…] を影つきの1枚の絵にする。"""
    k=(tuple(parts),f,size,spacing,sh)
    if k in _t: return _t[k]
    fo=font(f,size); w=sum(sum(fo.getlength(ch)+spacing for ch in p) for p,_ in parts); pad=60; im=Image.new("RGBA",(int(w)+pad*2,int(size*1.5)+pad*2)); d=ImageDraw.Draw(im); s=Image.new("L",im.size,0); ds=ImageDraw.Draw(s); x=pad
    for p,c in parts:
        for ch in p: d.text((x,pad),ch,font=fo,fill=(*c,255)); ds.text((x,pad),ch,font=fo,fill=255,stroke_width=int(size*0.05)); x+=fo.getlength(ch)+spacing
    b=s.filter(ImageFilter.GaussianBlur(sh)).point(lambda v:min(255,int(v*1.25))); b2=s.filter(ImageFilter.GaussianBlur(2.5)); a=np.maximum(np.asarray(b,float)*0.72,np.asarray(b2,float)*0.62); bg=np.zeros((*a.shape,4),np.uint8); bg[...,3]=a; bg[...,:3]=(8,10,16)
    o=Image.alpha_composite(Image.fromarray(bg,"RGBA"),im); 
    if len(_t)>400: _t.clear()
    _t[k]=o; return o
def put(im,o,cx,y,a=1.0,sc=1.0,left=False):
    if a<=0.01: return
    if abs(sc-1)>0.004: o=o.resize((max(1,int(o.width*sc)),max(1,int(o.height*sc))),Image.BILINEAR)
    if a<1: o=o.copy(); o.putalpha(o.getchannel("A").point(lambda v:int(v*a)))
    im.alpha_composite(o,(0,0)) if False else im.paste(o,(int((cx-60*sc) if left else cx-o.width/2),int(y-60*sc)),o)
def marks(s):
    out=[]; 
    for i,p in enumerate(s.split("*")):
        if p: out.append((p,AMB if i%2 else (255,255,255)))
    return out
def ease(t,d=0.2): u=min(1,max(0,t/d)); return 1-(1-u)**3
def caption(im,t):
    for i,l in enumerate(LINES):
        a=l["start"]-0.06; e=min(l["start"]+l["duration"]+0.32,LINES[i+1]["start"]-0.08 if i+1<len(LINES) else 1e9)
        if not a<=t<e or i in(0,2): continue
        k=ease(t-a)*min(1,(e-t)/0.1); rows=l["text"].split("\n"); on=False; R=[]
        for r in rows:   # 改行をまたいで強調が続くとき
            q=("*" if on else "")+r; on=(q.count("*")%2==1); R.append(q)
        size=70 if max(len(r.replace("*","")) for r in rows)<=13 else 62; y=1395-(len(R)-1)*size*0.66
        for j,r in enumerate(R): put(im,text_img(marks(r),GO,size),OW/2,y+j*size*1.36+14*(1-k),k)
def P2(n,t,p):
    M,f=cams.mat(n,t); x,y,z=proj(M,f,np.array(p,np.float32)[None]); return x[0]*OW/W,y[0]*OW/W,z[0]
def big(im,t,a,b,num,unit,sub,y=185):
    if not a<=t<b: return
    k=ease(t-a,0.3)*min(1,(b-t)/0.15); put(im,text_img([(num,(255,255,255)),(unit,AMB)],GO,150,sh=16),OW/2,y+20*(1-k),k); put(im,text_img([(sub,(255,255,255))],GO,46,4),OW/2,y+192,k)
def dim(im,n,t,p,h,a,b,label,side,ticks=0,tick_t=0,vh=None):
    """建物にくっつく寸法線。"""
    if not a<=t<b: return
    g=ease(t-a,1.0); x0,y0,_=P2(n,t,p); x1,y1,_=P2(n,t,(p[0],p[1],p[2]+(vh or h)*g)); ov=Image.new("RGBA",(OW*2,OH*2)); d=ImageDraw.Draw(ov); q=lambda *v:[c*2 for c in v]; al=int(255*min(1,(b-t)/0.15))
    for col,w in(((8,10,16,int(al*0.5)),30),((255,255,255,al),14)):
        d.line(q(x0,y0,x1,y1),fill=col,width=w); d.line(q(x0-24,y0,x0+24,y0),fill=col,width=w); d.line(q(x1-24,y1,x1+24,y1),fill=col,width=w)
        for k in range(1,ticks):
            if t>tick_t+k*0.07: xa,ya,_=P2(n,t,(p[0],p[1],p[2]+h*k/ticks)); d.line(q(xa,ya,xa+side*34,ya),fill=col if w<20 else (8,10,16,60),width=max(8,w-5))
    im.alpha_composite(ov.resize((OW,OH),Image.LANCZOS)); num=f"{h*g:.0f}m"; o=text_img([(num,(255,255,255))],GO,104,sh=14); put(im,o,x1+side*(o.width/2-20),(y0+y1)/2-90,al/255)
TRI=None
def edges(im,n,t,z,al):
    """61枚の三角形のふちを光らせる（手前に見えている所だけ）。"""
    global TRI
    if al<=0.01: return
    if TRI is None: TRI=np.load(f"{os.path.dirname(os.path.abspath(__file__))}/tris.npy")
    M,f=cams.mat(n,t); ov=np.zeros((H,W),np.uint8); s=np.linspace(0,1,41)[:,None]
    for tr in TRI:
        nn=np.cross(tr[1]-tr[0],tr[2]-tr[0]); nn/=np.linalg.norm(nn)
        if nn@(M[:3,3]-tr[0])<0: continue
        for a,b in((0,1),(1,2),(2,0)):
            p=(tr[a]*(1-s)+tr[b]*s+nn*0.12).astype(np.float32); x,y,d=proj(M,f,p); xi,yi=np.clip(x,0,W-1).astype(int),np.clip(y,0,H-1).astype(int); ok=(z[yi,xi]>d*0.985-0.4)&(x>0)&(x<W)&(y>0)&(y<H)
            for k in range(40):
                if ok[k] and ok[k+1]: cv2.line(ov,(int(x[k]*8),int(y[k]*8)),(int(x[k+1]*8),int(y[k+1]*8)),255,2,cv2.LINE_AA,3)
    g=cv2.GaussianBlur(ov,(0,0),5).astype(np.float32)*1.3; A=cv2.resize(np.clip(np.maximum(ov.astype(np.float32),g*0.8),0,255),(OW,OH))*al; o=np.zeros((OH,OW,4),np.uint8); o[...,:3]=(255,222,150); o[...,3]=A; im.alpha_composite(Image.fromarray(o,"RGBA"))
def overlay(im,n,t,z):
    if t<2.62:   # 冒頭
        k=ease(t-0.15,0.35)*min(1,max(0,(2.62-t)/0.15)); put(im,text_img([("埼玉の町に、",(255,255,255))],MI,92,4,14),OW/2,170+20*(1-k),k); k2=ease(t-0.75,0.3)*min(1,max(0,(2.62-t)/0.15)); put(im,text_img([("巨大な岩",AMB),("？",(255,255,255))],MI,168,2,18),OW/2,300,k2,1.25-0.25*k2)
    a=5.75
    if a<=t<12.3:
        k=ease(t-a,0.4)*min(1,(12.3-t)/0.2); put(im,text_img([("角川武蔵野",(255,255,255))],MI,138,6,18),OW/2,150+20*(1-k),k); put(im,text_img([("ミュージアム",(255,255,255))],MI,138,0,18),OW/2,310+20*(1-k),k)
        k=ease(t-a-0.5,0.4)*min(1,(12.3-t)/0.2); put(im,text_img([("埼玉県 所沢市 ｜ 2020年開館",AMB)],GO,42,3),OW/2,492,k)
    if n=="C1": k=ease(t-12.9,0.35)*min(1,(15.65-t)/0.15); put(im,text_img([("設計",AMB)],GO,46,8),OW/2,170,k); put(im,text_img([("隈 研吾",(255,255,255))],MI,150,8,18),OW/2,235+20*(1-k),k)
    if n=="C2": dim(im,n,t,(5.5,-28.4,0),36,16.5,20.5,"36m",1,10,18.55)
    if n in("D1","D2"):
        c=int(61*min(1,max(0,(t-20.75)/3.6))); 
        if n=="D1": big(im,t,20.75,25.15,str(c),"枚","の三角形でできている")
        edges(im,n,t,z,(smooth((t-24.2)/0.5) if n=="D1" else 1)*(1-smooth((t-26.6)/1.0))*0.9)
    big(im,t,28.95,31.2,f"{int(20000*ease(t-29.1,1.5)):,}","枚","割ったままの花こう岩")
    big(im,t,31.35,33.95,f"{int(1200*ease(t-31.9,1.0)):,}","トン","石だけの重さ")
    if n=="E3" and t>38.5:
        k=ease(t-38.55,0.3)*min(1,(41.0-t)/0.15); big(im,t,38.55,41.0,"±1","mm","石をはる位置の誤差"); ov=Image.new("RGBA",(OW,OH)); d=ImageDraw.Draw(ov); cx,cz,hw,hh=0.2404,1.25,0.366,0.25
        for sx in(-1,1):
            for sz in(-1,1):
                x,y,_=P2(n,t,(cx+sx*hw,-0.07,cz+sz*hh)); m=70
                for col,w in(((8,10,16,110),16),((*AMB,255),7)): d.line([(x-sx*m,y),(x,y),(x,y+sz*m)],fill=tuple(int(c*(k if i==3 else 1)) for i,c in enumerate(col)),width=w,joint="curve")
        im.alpha_composite(ov)
    if n=="G2": dim(im,n,t,(-2.6,6.5,0.02),8,50.75,54.2,"8m",1)
    put(im,text_img([("3DCGによる再現イメージ",(255,255,255))],GO,25,1,5),40,40,0.72,left=True)
def render(t):
    ns=shot_at(t); n=ns[0]; rgb,z=frame(n,t); g=grade(n,rgb,z)
    if len(ns)>1 and "N2" in ns: r2,z2=frame("N2",t); g2=grade("N2",r2,z2); k=smooth((t-62.45)/1.1); n="N2" if k>0.5 else n; g=g*(1-k)+g2*k
    if n=="G1": g=g*smooth((t-48.3)/0.25)
    if t>65.2: g=g*(1-0.6*smooth((t-65.2)/0.4))
    big_=cv2.resize(g.astype(np.float32),(OW,OH),interpolation=cv2.INTER_LANCZOS4); bl=cv2.GaussianBlur(big_,(0,0),1.3); big_=big_+(big_-bl)*0.45; rng=np.random.default_rng(int(t*1000)); big_=big_+rng.standard_normal((OH,OW,1)).astype(np.float32)*0.008
    im=Image.fromarray((np.clip(big_,0,1)*255+0.5).astype(np.uint8)).convert("RGBA"); overlay(im,n,t,z); caption(im,t); return im.convert("RGB")
if __name__=="__main__":
    if sys.argv[1]=="--still":
        L=[render(float(x)).resize((540,960)) for x in sys.argv[2].split(",")]; o=Image.new("RGB",(sum(i.width+6 for i in L),960)); x=0
        for i in L: o.paste(i,(x,0)); x+=i.width+6
        o.save(sys.argv[3],quality=90)
    else:
        a,b=int(round(float(sys.argv[1])*FPS)),int(round(float(sys.argv[2])*FPS)); p=subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{OW}x{OH}","-r",str(FPS),"-i","-","-c:v","libx264","-preset","medium","-crf","15","-pix_fmt","yuv420p","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-vf","scale=out_color_matrix=bt709",sys.argv[3]],stdin=subprocess.PIPE)
        for i in range(a,b): p.stdin.write(render(i/FPS).tobytes())
        p.stdin.close(); p.wait()
