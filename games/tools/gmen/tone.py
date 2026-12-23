# 焼き込んだ明るさを、面ごとにならして画像にする。使い方: tone.py <bake.npzとout/storeのあるフォルダ>
import numpy as np,os,json,struct,sys
from PIL import Image
D=sys.argv[1]+'/';z=np.load(D+'bake.npz');M={'light-floor':1.25,'light-room':2.0}
raw=open(D+'out/store/room.bin','rb').read();n=struct.unpack('<I',raw[:4])[0];head=json.loads(raw[4:4+n]);base=4+n
def blur(a,s,sr):  # 明るさの近い画素だけでならす（影の縁は残す）
    r=int(s*2.2)+1;h,w=a.shape[:2];p=np.pad(a,((r,r),(r,r),(0,0)),'edge');g=a.mean(2);pg=p.mean(2);o=np.zeros_like(a);W=np.zeros((h,w),'f4')
    for dy in range(-r,r+1):
        for dx in range(-r,r+1):
            k=np.exp(-(dx*dx+dy*dy)/(2*s*s));q=p[r+dy:r+dy+h,r+dx:r+dx+w];v=pg[r+dy:r+dy+h,r+dx:r+dx+w];ww=k*np.exp(-((v-g)/(sr*(g+.05)))**2/2);o+=q*ww[...,None];W+=ww
    return o/W[...,None]
for k in z:
    a=z[k].copy();H,W=a.shape[:2]
    for part,h in head['parts'].items():
        if (part=='floor')!=(k=='light-floor') or not h['n']: continue
        l=np.frombuffer(raw,'u2',h['n']*2,base+h['at']['l']).reshape(-1,4,2)/65535*[W,H]
        for q in l:
            x0,y0=np.round(q.min(0)-.5).astype(int);x1,y1=np.round(q.max(0)+.5).astype(int)
            if min(x1-x0,y1-y0)<3: 
                if (x1-x0)*(y1-y0)>8: # 細長い面は長い方向だけならす
                    c=a[y0:y1,x0:x1].mean(axis=0 if x1-x0>=y1-y0 else 1,keepdims=True);a[y0:y1,x0:x1]=c
                continue
            s=(5,.5) if part=='ceil' else (3.5,.4) if part=='wall' else (1.6,.16) if part=='floor' else (2.2,.35)
            r=a[y0:y1,x0:x1]
            # まず飛び抜けて明るい・暗い点を消す
            q5=np.pad(r,((2,2),(2,2),(0,0)),'edge');r=np.median(np.stack([q5[i:i+r.shape[0],j:j+r.shape[1]] for i in range(5) for j in range(5)]),axis=0)
            for _ in range(2): r=blur(r,*s)
            a[y0:y1,x0:x1]=r; a[y0-2:y0,x0:x1]=r[:1];a[y1:y1+2,x0:x1]=r[-1:];a[y0-2:y1+2,x0-2:x0]=a[y0-2:y1+2,x0:x0+1];a[y0-2:y1+2,x1:x1+2]=a[y0-2:y1+2,x1-1:x1]
    a=np.clip(a/M[k],0,1);a=np.where(a<.0031308,a*12.92,1.055*a**(1/2.4)-.055)[::-1]
    d=(np.random.default_rng(1).random(a.shape[:2])-.5)[...,None]
    im=Image.fromarray(np.clip(a*255+.5+d*.8,0,255).astype('u1'));im.save(D+'out/store/'+k+'.webp',quality=88,method=6);print(k,im.size,os.path.getsize(D+'out/store/'+k+'.webp')//1024,'KB')
