"""2本目（富士山世界遺産センター）の仕上げ。補間・色・字幕の部品は1本目の comp.py を使う。
使い方: (k3d フォルダで) python fuji/fcomp.py <始まり秒> <終わり秒> <出力.mp4>  /  --still <秒,…> <出力.jpg>"""
import sys,os,math,subprocess
os.environ.setdefault("KOUT","../keys2"); os.environ.setdefault("PUB","../pub2")
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
import numpy as np, cv2
from PIL import Image,ImageDraw
import cams, comp as C
from comp import W,H,OW,OH,FPS,AMB,GO,MI,XX,YY,put,text_img,ease,smooth,marks,big,P2,LINES,proj,unproj,rm
WHT=(255,255,255)
C.EXPO.update(drip=0.42,asm=0.42,cut=0.25,hall=0.42,ramp=0.4,dusk=0.95)
C.HAZE.clear(); C.HAZE.update({k:((0.50,0.66,0.86),6500) for k in("day","drip","asm","cut","hall")}); C.HAZE["dusk"]=((0.24,0.13,0.20),9000)
_s=np.linspace(0,1,401); _g=np.interp(_s,[0,.1,.25,.5,.75,.9,1],[0,.062,.19,.485,.80,.945,1.0])
def rad(s): q=np.interp(s,_s,_g); return 5+18*q,5+11*q
def vdepth(n,M,f,z):
    """水面に映った像を、鏡の向こうの建物として動かすための奥行き。"""
    k=C.SHOTS[n][0]
    if k=="ramp": return z
    h,w=H//2,W//2; x,y,zz=XX[::2,::2],YY[::2,::2],z[::2,::2]; P=unproj(M,f,x,y,zz); cam=M[:3,3].astype(np.float32); d=unproj(M,f,x,y,np.ones_like(zz))-cam
    if k=="hall": m=(np.abs(P[...,2]-12.97)<0.04+0.001*zz)&(zz<60); v=np.where(m,4000,zz)
    else:
        m=(np.abs(P[...,2]+0.12)<0.04+0.0012*zz)&(P[...,0]>-36.2)&(P[...,0]<44.2)&(P[...,1]>-72.2)&(P[...,1]<-2.8)&(zz<300); m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))>0
        p=P[m]; r=d[m]*np.array([1,1,-1],np.float32); hit=np.full(len(p),4000,np.float32); live=np.ones(len(p),bool)
        for t in np.arange(0.4,110,0.8):
            q=p+r*t; a,b=rad(np.clip(q[:,2]/13.6,0,1)); X,Y,Z=q[:,0],q[:,1],q[:,2]; box=(X>-27)&(X<27.5)&(Y>-18.5)&(Y<25)
            I=((Z<13.7)&((X/a)**2+(Y/b)**2<1))|((Z>13.7)&(Z<16)&box)&(k!="cut")|((Z<14)&(np.abs(X)<25.2)&(Y>-3)&(Y<23)&(k!="cut"))|((Z<12)&(np.hypot(X-39,Y+15)<5.2)&(np.abs((X-39)*0.65+(Y+15)*0.76)<0.7))|((Y>38)&(Z<7))|((X>57)&(Z<6)&(Y<60))
            hit[live&I]=t; live&=~I
            if not live.any(): break
        v=zz.copy(); v[m]=zz[m]+hit
    o=cv2.resize(v.astype(np.float32),(W,H),interpolation=cv2.INTER_NEAREST); mm=cv2.resize(m.astype(np.uint8),(W,H),interpolation=cv2.INTER_NEAREST)>0; return np.where(mm,o,z).astype(np.float32)
C.vdepth=vdepth; C.DUAL={"C3"}
def pts(n,t,P): M,f=cams.mat(n,t); x,y,z=proj(M,f,np.asarray(P,np.float32)); return np.stack([x*OW/W,y*OW/W],-1),z
def glowline(im,xy,col,w,al,shadow=True,glow=0.8):
    if len(xy)<2 or al<=0.01: return
    ov=np.zeros((OH,OW),np.uint8); cv2.polylines(ov,[np.round(np.clip(xy,-4000,6000)*8).astype(np.int32)],False,255,int(w),cv2.LINE_AA,3); g=cv2.GaussianBlur(ov,(0,0),w*1.7).astype(np.float32)
    if shadow: o=np.zeros((OH,OW,4),np.uint8); o[...,:3]=(8,10,16); o[...,3]=np.clip(g*0.8*al,0,170); im.alpha_composite(Image.fromarray(o,"RGBA"))
    o=np.zeros((OH,OW,4),np.uint8); o[...,:3]=col; o[...,3]=np.clip(np.maximum(ov.astype(np.float32),g*glow),0,255)*al; im.alpha_composite(Image.fromarray(o,"RGBA"))
def hdim(im,n,t,p0,p1,a,b,L,dy):
    """横の寸法線。まん中から左右にのびる。"""
    if not a<=t<b: return
    k=ease(t-a,0.9); al=min(1,(b-t)/0.15); p0,p1=np.array(p0,float),np.array(p1,float); m=(p0+p1)/2; q,_=pts(n,t,[m+(p0-m)*k,m+(p1-m)*k]); ov=Image.new("RGBA",(OW*2,OH*2)); d=ImageDraw.Draw(ov)
    for col,w in(((8,10,16,int(130*al)),30),((255,255,255,int(255*al)),14)):
        d.line([tuple(q[0]*2),tuple(q[1]*2)],fill=col,width=w)
        for e in q: d.line([(e[0]*2,e[1]*2-52),(e[0]*2,e[1]*2+52)],fill=col,width=w)
    im.alpha_composite(ov.resize((OW,OH),Image.LANCZOS)); put(im,text_img([(f"{L*k:.0f}m",WHT)],GO,116,sh=14),(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2+dy,al)
def mirror(im,n,t):
    """水に映った建物の輪郭を、富士山として光らせる。"""
    k=ease(t-4.35,1.0); al=min(1,(6.2-t)/0.2); S=np.linspace(0.02,0.985,60); th=np.linspace(0,2*math.pi,121); Lf,Rt=[],[]
    for s in S:
        a,b=rad(s); xy,_=pts(n,t,np.stack([a*np.cos(th),b*np.sin(th),np.full(121,-0.24-13.6*s)],-1)); Lf.append(xy[np.argmin(xy[:,0])]); Rt.append(xy[np.argmax(xy[:,0])])
    Lf,Rt=np.array(Lf),np.array(Rt); i=20; cap=ease(t-5.0,0.5)*al
    if cap>0:   # 雪のぼうし
        a,b=Lf[i],Rt[i]; zz=[]; m=13
        for j in range(m+1): u=j/m; zz.append(a*(1-u)+b*u+np.array([0,(26 if j%2 else -30)*(1 if 0<j<m else 0)+(math.sin(j*2.3)*8)]))
        ov=Image.new("L",(OW*2,OH*2),0); ImageDraw.Draw(ov).polygon([tuple(p*2) for p in list(Lf[:i+1])+zz+list(Rt[:i+1][::-1])],fill=215); ov=ov.resize((OW,OH),Image.LANCZOS).point(lambda v:int(v*cap)); im.paste(Image.new("RGBA",(OW,OH),(250,252,255,255)),(0,0),ov)
    path=np.concatenate([Lf[::-1],Rt]); glowline(im,path[:max(2,int(len(path)*k))],AMB,11,al)
def flow(im,n,t):
    """わき水 → 冷暖房 → 池 の流れ（模式図）。"""
    a,b=33.95,37.8; al=min(1,(b-t)/0.15)*ease(t-a,0.3); R=[(-30,-46,-7),(-30,-46,-7)]; key=[(-31,-40,-6.5),(-24,-20,-6.5),(-20,-1,-5),(-19,3,2),(-19,3,9)]+[(-19+dx,3,9.0-0.9*i) for i in range(6) for dx in((0,9.5) if i%2==0 else (9.5,0))]+[(-19,1,1.5),(-15,-6,0.4),(-13,-14,-0.1)]
    P=np.array(key,float); seg=np.linalg.norm(np.diff(P,axis=0),axis=1); cu=np.r_[0,np.cumsum(seg)]; u=np.linspace(0,cu[-1],500); Q=np.stack([np.interp(u,cu,P[:,c]) for c in range(3)],-1); ker=np.ones(9)/9
    for c in range(3): Q[4:-4,c]=np.convolve(Q[:,c],ker,"valid")
    xy,_=pts(n,t,Q); k=ease((t-a)/2.3,1.0) if t<a+2.3 else 1; k=min(1,(t-a)/2.2); m=max(2,int(500*k)); glowline(im,xy[:m],(70,175,255),15,al)
    ph=(t*26)%14; idx=[i for i in np.arange(ph,500,14) if i<m]; ov=Image.new("RGBA",(OW*2,OH*2)); d=ImageDraw.Draw(ov)
    for i in idx: x,y=xy[int(i)]*2; d.ellipse([x-11,y-11,x+11,y+11],fill=(255,255,255,int(255*al)))
    im.alpha_composite(ov.resize((OW,OH),Image.BILINEAR))
    for i,(tx,at,dx,dy) in enumerate((("わき水",0.15,120,20),("冷暖房",1.15,60,-150),("池へ",2.15,130,40))):
        p,_=pts(n,t,[[(-31,-40,-6.5),(-14,3,9.6),(-13,-14,-0.1)][i]]); q=ease(t-a-at,0.3)*al; put(im,text_img([(tx,(150,214,255) if i!=1 else AMB)],GO,66,2,12),p[0][0]+dx,p[0][1]+dy+16*(1-q),q)
RP=None
def ramp(im,n,t,z):
    global RP
    if RP is None: RP=np.load("../work2/ramp.npy")+np.array([0,0,0.5])
    a=38.1; k=smooth((t-a)/2.6); xy,d=pts(n,t,RP); m=int(len(RP)*k); al=min(1,(41.6-t)/0.15)
    if m>2:
        x,y=np.clip(xy[:,0]*W/OW,0,W-1).astype(int),np.clip(xy[:,1]*W/OW,0,H-1).astype(int); vis=z[y,x]>d-0.9
        glowline(im,xy[:m],AMB,7,0.30*al,False,0.2); i=0
        while i<m:
            if vis[i]:
                j=i
                while j<m and vis[j]: j+=1
                glowline(im,xy[i:j],AMB,12,al,False) if j-i>3 else None; i=j
            else: i+=1
        e=xy[m-1]; ov=Image.new("RGBA",(OW,OH)); ImageDraw.Draw(ov).ellipse([e[0]-15,e[1]-15,e[0]+15,e[1]+15],fill=(255,255,255,int(255*al))); im.alpha_composite(ov)
    big(im,t,38.0,41.6,str(int(round(193*k))),"m","らせんの坂道の長さ")
def title(im,t,a,b,l1,l2,s1,s2,y=170):
    if not a<=t<b: return
    e=min(1,max(0,(b-t)/0.15)); k=ease(t-a,0.35)*e; put(im,text_img([(l1,WHT)],MI,s1,4,14),OW/2,y+20*(1-k),k); k2=ease(t-a-0.55,0.3)*e; put(im,text_img(l2,MI,s2,2,18),OW/2,y+s1*1.42,k2,1.22-0.22*k2)
SKIP={0,2,3}
def caption(im,t):
    for i,l in enumerate(LINES):
        a=l["start"]-0.06; e=min(l["start"]+l["duration"]+0.32,LINES[i+1]["start"]-0.08 if i+1<len(LINES) else 1e9)
        if not a<=t<e or i in SKIP: continue
        k=ease(t-a)*min(1,(e-t)/0.1); R=l["text"].split("\n"); size=70 if max(len(r.replace("*","")) for r in R)<=13 else 62; y=1395-(len(R)-1)*size*0.66
        for j,r in enumerate(R): put(im,text_img(marks(r),GO,size),OW/2,y+j*size*1.36+14*(1-k),k)
def overlay(im,n,t,z):
    title(im,t,0.15,2.3,"この建物、",[("逆さま",AMB),("です",WHT)],96,160)
    if n=="A3": mirror(im,n,t); 
    title(im,t,4.15,6.2,"水に映ると…",[("富士山",AMB),("に！",WHT)],80,150,100)
    a=6.4
    if a<=t<9.35:
        e=min(1,(9.35-t)/0.2); k=ease(t-a,0.4)*e; put(im,text_img([("静岡県",WHT)],MI,84,8,16),OW/2,140+20*(1-k),k); put(im,text_img([("富士山世界遺産",WHT)],MI,128,2,18),OW/2,255+20*(1-k),k); put(im,text_img([("センター",WHT)],MI,128,2,18),OW/2,408+20*(1-k),k); k=ease(t-a-0.5,0.4)*e; put(im,text_img([("富士宮市 ｜ 2017年オープン",AMB)],GO,44,3),OW/2,588,k)
    if n=="C1": k=ease(t-13.35,0.35)*min(1,(16.2-t)/0.15); put(im,text_img([("設計",AMB)],GO,46,8),OW/2,170,k); put(im,text_img([("坂 茂",WHT)],MI,150,8,18),OW/2,235+20*(1-k),k)
    if n in("C2","C3","C4"): hdim(im,n,t,(-5,-1.5,0.35),(5,-1.5,0.35),17.0,19.4,10,-190); hdim(im,n,t,(-23,0,13.6),(23,0,13.6),20.5,23.6,46,40)
    if n=="D2": big(im,t,27.05,30.9,f"約{int(7000*smooth((t-27.0)/2.9)):,}","個","富士ヒノキの木の部品")
    if n=="E2": flow(im,n,t)
    if n=="F1": ramp(im,n,t,z)
    put(im,text_img([("3DCGによる再現イメージ",WHT)],GO,25,1,5),40,40,0.72,left=True)
def render(t):
    ns=C.shot_at(t); n=ns[0]; rgb,z=C.frame(n,t); g=C.grade(n,rgb,z)
    if len(ns)>1 and "N2" in ns: r2,z2=C.frame("N2",t); g2=C.grade("N2",r2,z2); k=smooth((t-53.45)/1.0); g=g*(1-k)+g2*k
    if n=="A3":   # 水の上の本物の建物を少し暗くして、映り込みを主役に
        y0=pts(n,t,[(0,-5,-0.12)])[0][0,1]*W/OW; m=1-0.55*smooth((t-4.1)/0.6)*np.clip((y0-YY)/14,0,1)[...,None]; g=g*m
    if n=="G1": g=g*smooth((t-45.2)/0.25)
    if t>56.45: g=g*(1-0.6*smooth((t-56.45)/0.35))
    b=cv2.resize(g.astype(np.float32),(OW,OH),interpolation=cv2.INTER_LANCZOS4); b=b+(b-cv2.GaussianBlur(b,(0,0),1.3))*0.45; b=b+np.random.default_rng(int(t*1000)).standard_normal((OH,OW,1)).astype(np.float32)*0.008
    im=Image.fromarray((np.clip(b,0,1)*255+0.5).astype(np.uint8)).convert("RGBA"); overlay(im,n,t,z); caption(im,t); return im.convert("RGB")
if __name__=="__main__":
    if sys.argv[1]=="--still":
        L=[render(float(x)).resize((540,960)) for x in sys.argv[2].split(",")]; o=Image.new("RGB",(sum(i.width+6 for i in L),960)); x=0
        for i in L: o.paste(i,(x,0)); x+=i.width+6
        o.save(sys.argv[3],quality=90)
    else:
        a,b=int(round(float(sys.argv[1])*FPS)),int(round(float(sys.argv[2])*FPS)); p=subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{OW}x{OH}","-r",str(FPS),"-i","-","-c:v","libx264","-preset","medium","-crf","15","-pix_fmt","yuv420p","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-vf","scale=out_color_matrix=bt709",sys.argv[3]],stdin=subprocess.PIPE)
        for i in range(a,b): p.stdin.write(render(i/FPS).tobytes())
        p.stdin.close(); p.wait()
