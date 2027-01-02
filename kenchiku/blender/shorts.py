"""3本目からの仕上げの共通部品（補間と色は comp.py）。各動画の mcomp.py が overlay() を渡して main() を呼ぶ。"""
import sys,os,math,subprocess
import numpy as np, cv2
from PIL import Image,ImageDraw
import cams, comp as C
from comp import W,H,OW,OH,FPS,AMB,GO,MI,put,text_img,ease,smooth,marks,big,dim,LINES,proj
WHT=(255,255,255)
C.vdepth=lambda n,M,f,z: z
def pts(n,t,P): M,f=cams.mat(n,t); x,y,z=proj(M,f,np.asarray(P,np.float32)); return np.stack([x*OW/W,y*OW/W],-1),z
def glowline(im,xy,col,w,al,shadow=True,glow=0.8):
    if len(xy)<2 or al<=0.01: return
    ov=np.zeros((OH,OW),np.uint8); cv2.polylines(ov,[np.round(np.clip(xy,-4000,6000)*8).astype(np.int32)],False,255,int(w),cv2.LINE_AA,3); g=cv2.GaussianBlur(ov,(0,0),w*1.7).astype(np.float32)
    if shadow: o=np.zeros((OH,OW,4),np.uint8); o[...,:3]=(8,10,16); o[...,3]=np.clip(g*0.8*al,0,170); im.alpha_composite(Image.fromarray(o,"RGBA"))
    o=np.zeros((OH,OW,4),np.uint8); o[...,:3]=col; o[...,3]=np.clip(np.maximum(ov.astype(np.float32),g*glow),0,255)*al; im.alpha_composite(Image.fromarray(o,"RGBA"))
def path(im,n,t,z,P,k,al,w=11,tol=0.9):
    """道すじを光らせる。かくれた所はうすく。"""
    P=np.asarray(P); m=int(len(P)*k)
    if m<3 or al<=0.01: return
    xy,d=pts(n,t,P); x,y=np.clip(xy[:,0]*W/OW,0,W-1).astype(int),np.clip(xy[:,1]*W/OW,0,H-1).astype(int); vis=z[y,x]>d-tol; glowline(im,xy[:m],AMB,max(3,w-5),0.28*al,False,0.2); ov=np.zeros((OH,OW),np.uint8); q=np.round(np.clip(xy,-4000,6000)*8).astype(np.int32)
    for i in range(m-1):
        if vis[i] and vis[i+1]: cv2.line(ov,tuple(map(int,q[i])),tuple(map(int,q[i+1])),255,w,cv2.LINE_AA,3)
    g=cv2.GaussianBlur(ov,(0,0),w*1.5).astype(np.float32); o=np.zeros((OH,OW,4),np.uint8); o[...,:3]=AMB; o[...,3]=np.clip(np.maximum(ov.astype(np.float32),g*0.8),0,255)*al; im.alpha_composite(Image.fromarray(o,"RGBA")); e=xy[m-1]; o=Image.new("RGBA",(OW,OH)); ImageDraw.Draw(o).ellipse([e[0]-14,e[1]-14,e[0]+14,e[1]+14],fill=(255,255,255,int(255*al))) if k<1 else None; im.alpha_composite(o)
def shade(im,h=660,a=0.4):  # 上の文字が背景にまぎれるカットで、画面の上を暗くする
    g=Image.new("L",(1,h)); g.putdata([int(255*a*(1-(y/h)**2)) for y in range(h)]); im.paste(Image.new("RGB",(OW,h),(8,14,24)),(0,0),g.resize((OW,h)))
def title(im,t,a,b,l1,l2,s1,s2,y=170,gap=0.55):
    if not a<=t<b: return
    e=min(1,max(0,(b-t)/0.15)); k=ease(t-a,0.35)*e; put(im,text_img([(l1,WHT)],MI,s1,4,14),OW/2,y+20*(1-k),k); k2=ease(t-a-gap,0.3)*e; put(im,text_img(l2,MI,s2,2,18),OW/2,y+s1*1.42,k2,1.22-0.22*k2)
def place(im,t,a,b,pre,name,sub,size=150):
    if not a<=t<b: return
    e=min(1,(b-t)/0.2); k=ease(t-a,0.4)*e; put(im,text_img([(pre,WHT)],MI,84,8,16),OW/2,140+20*(1-k),k); put(im,text_img([(name,WHT)],MI,size,2,18),OW/2,255+20*(1-k),k); k=ease(t-a-0.5,0.4)*e; put(im,text_img([(sub,AMB)],GO,44,3),OW/2,275+size*1.38,k)
def cover(im,t,a,b,pre,nm,sub,size,y0=300,ps=58,col=WHT,sz=42):
    """切り取って使う場面：名前を、正方形や 3:4 に切っても残る高さに置く。"""
    if not a<=t<b: return
    e=min(1,(b-t)/0.2); k=ease(t-a,0.4)*e; put(im,text_img([(pre,WHT)],MI,ps,8,14),OW/2,y0+16*(1-k),k); put(im,text_img([(nm,col)],MI,size,2,16),OW/2,y0+ps*1.45+16*(1-k),k); k=ease(t-a-0.35,0.4)*e; put(im,text_img([(sub,AMB)],GO,sz,4),OW/2,y0+ps*1.72+size*1.38,k)
def credit(im,t,a,b,role,name,size=140): 
    if a<=t<b: k=ease(t-a,0.35)*min(1,(b-t)/0.15); put(im,text_img([(role,AMB)],GO,46,8),OW/2,170,k); put(im,text_img([(name,WHT)],MI,size,6,18),OW/2,235+20*(1-k),k)
def tag(im,t,a,b,s,y=190,size=92,col=WHT):
    if a<=t<b: k=ease(t-a,0.3)*min(1,(b-t)/0.15); put(im,text_img([(s,col)],MI,size,6,16),OW/2,y+16*(1-k),k)
def caption(im,t,skip):
    for i,l in enumerate(LINES):
        a=l["start"]-0.06; e=min(l["start"]+l["duration"]+0.32,LINES[i+1]["start"]-0.08 if i+1<len(LINES) else 1e9)
        if not a<=t<e or i in skip: continue
        k=ease(t-a)*min(1,(e-t)/0.1); on=False; R=[]
        for r in l["text"].split("\n"): q=("*" if on else "")+r; on=(q.count("*")%2==1); R.append(q)
        size=70 if max(len(r.replace("*","")) for r in R)<=13 else 62; y=1395-(len(R)-1)*size*0.66
        for j,r in enumerate(R): put(im,text_img(marks(r),GO,size),OW/2,y+j*size*1.36+14*(1-k),k)
def render(t,overlay,skip,XF,end,note=""):
    """XF: {次のカット:(溶けはじめ,長さ)}"""
    ns=[n for n,s in cams.SHOTS.items() if s[1]<=t<s[2]] or [list(cams.SHOTS)[-1]]; ns.sort(key=lambda n:cams.SHOTS[n][1]); n=ns[0]; rgb,z=C.frame(n,t); g=C.grade(n,rgb,z)
    if len(ns)>1:
        m=ns[1]; r2,z2=C.frame(m,t); a,d=XF[m]; k=smooth((t-a)/d); g=g*(1-k)+C.grade(m,r2,z2)*k
        if k>0.5: n,z=m,z2
    if t>end-0.4: g=g*(1-0.6*smooth((t-end+0.4)/0.35))
    b=cv2.resize(g.astype(np.float32),(OW,OH),interpolation=cv2.INTER_LANCZOS4); b=b+(b-cv2.GaussianBlur(b,(0,0),1.3))*0.45; b=b+np.random.default_rng(int(t*1000)).standard_normal((OH,OW,1)).astype(np.float32)*0.008
    im=Image.fromarray((np.clip(b,0,1)*255+0.5).astype(np.uint8)).convert("RGBA"); overlay(im,n,t,z); put(im,text_img([("3DCGによる再現イメージ",WHT)],GO,25,1,5),40,40,0.72,left=True); caption(im,t,skip); return im.convert("RGB")
def main(*a):
    if sys.argv[1]=="--still":
        L=[render(float(x),*a).resize((540,960)) for x in sys.argv[2].split(",")]; o=Image.new("RGB",(sum(i.width+6 for i in L),960)); x=0
        for i in L: o.paste(i,(x,0)); x+=i.width+6
        o.save(sys.argv[3],quality=90)
    else:
        s,e=int(round(float(sys.argv[1])*FPS)),int(round(float(sys.argv[2])*FPS)); p=subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{OW}x{OH}","-r",str(FPS),"-i","-","-c:v","libx264","-preset","medium","-crf","15","-pix_fmt","yuv420p","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-vf","scale=out_color_matrix=bt709",sys.argv[3]],stdin=subprocess.PIPE)
        for i in range(s,e): p.stdin.write(render(i/FPS,*a).tobytes())
        p.stdin.close(); p.wait()
