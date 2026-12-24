"""福岡市・明治公園（2026年）。広場をかこむ白い立体園路と、階段が巻きつく4階建ての店舗棟。
敷地 約3572平方メートル・4階建て・園路 226m は公表値、形は写真を見て似せたもの。まわりのビルは架空。"""
import math,os,random,sys
import numpy as np
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from lib import *
from common import *
import env
FH=[0.0,4.4,8.2,11.9,15.6]          # 各階の床の高さ（最後は屋上）
# 各階の床の形：中心x, 中心y, 半径x, 半径y, 角ばり具合, 回転
SL={1:(25.5,0.5,13.2,19.0,2.6,0.05),2:(26.0,0.8,11.8,17.6,2.7,0.05),3:(26.8,1.4,10.8,16.0,2.7,0.02),4:(27.4,1.8,9.9,14.8,2.7,0.0)}
GL=(26.6,1.6,8.6,14.0,2.8,0.02)
def oval(p,t,off=0.0):
    cx,cy,a,b,n,r=p; t=np.asarray(t,float); c,s=np.cos(t),np.sin(t); x=(a+off)*np.sign(c)*np.abs(c)**(2/n); y=(b+off)*np.sign(s)*np.abs(s)**(2/n); return np.stack([cx+x*math.cos(r)-y*math.sin(r),cy+x*math.sin(r)+y*math.cos(r)],-1)
def loop(n=400):
    """空中の道の中心線（しずく形の輪）。建物の2階の西側から出て、もどる。"""
    t=np.linspace(0,2*math.pi,n,endpoint=False); x=-9.5+23.0*np.cos(t); y=0.3+15.6*np.sin(t)*(1-0.20*np.cos(t))+1.1*np.sin(3*t); z=4.35-0.55*(1-np.cos(t))/2+0.18*np.sin(2*t); return np.stack([x,y,z],-1)
def side(P,closed):
    T=(np.roll(P,-1,0)-np.roll(P,1,0)) if closed else np.gradient(P,axis=0); T=T/np.linalg.norm(T[:,:2],axis=1,keepdims=True); return np.stack([T[:,1],-T[:,0],0*T[:,0]],-1)
def ribbon(name,P,w0,w1,z0,z1,m,closed=False,flip=False):
    S=side(P,closed); up=np.array([0,0,1.0]); return grid(name,np.stack([P+S*w0+up*z0,P+S*w1+up*z1]),m,wrap=closed,flip=flip,smooth=True)
def rail(B,P,h=1.12,step=0.13,closed=False):
    """白い縦格子の手すり。"""
    Q=np.vstack([P,P[:1]]) if closed else P; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; n=max(2,int(s[-1]/step)); u=np.linspace(0,s[-1],n); R=np.stack([np.interp(u,s,Q[:,i]) for i in range(3)],-1); 
    for p in R: B.add((p[0],p[1],p[2]+h/2),(0.018,0.018,h))
    k=max(2,int(s[-1]/0.6)); u=np.linspace(0,s[-1],k); R=np.stack([np.interp(u,s,Q[:,i]) for i in range(3)],-1)
    for a,b in zip(R[:-1],R[1:]): rod(B,(*a[:2],a[2]+h),(*b[:2],b[2]+h),0.045,0.035); rod(B,(*a[:2],a[2]+0.08),(*b[:2],b[2]+0.08),0.03,0.02)
STAIRS=[(1,2,3.75,2.30,1.30),(2,3,2.45,3.95,1.30),(3,4,4.10,2.70,1.25)]   # 何階→何階, 始まりと終わりの角度, はみ出し
def stairpath(k,n=70):
    f0,f1,a0,a1,o=STAIRS[k]; t=np.linspace(a0,a1,n); u=np.linspace(0,1,n); p0=oval(SL[f0],t,o*0.35); p1=oval(SL[f1],t,o); w=u[:,None]; P=p0*(1-w)+p1*w; z=FH[f0]+(FH[f1]-FH[f0])*np.clip((u-0.06)/0.88,0,1); return np.concatenate([P,z[:,None]],1)
GST=[((-9.0,21.5,0.0),(1.2,17.4,4.1),2.6),((9.5,-22.5,0.0),(12.6,-13.2,4.3),2.8),((-39.5,-6.5,0.0),(-31.6,-1.5,3.75),2.4)]    # 地上からの階段
def fullpath():
    """226m として光らせる道すじ：空中の輪を1周 → 2階のテラス → 3本の外階段 → 屋上。"""
    L=loop(400); t=np.linspace(3.1,3.75,20); return [L,np.c_[oval(SL[1],t,-0.9),np.full(20,FH[1]+.1)],*[stairpath(k) for k in range(3)]]
def mats(night):
    w=plain("white",(0.80,0.805,0.81),0.45); s=plain("soffit",(0.82,0.82,0.81),0.6); c=plain("deck",(0.46,0.455,0.44),0.8,noise=0.14,scale=1.5); return w,s,c
def building(night=False,anim=False):
    w,sf,dk=mats(night); G={i:[] for i in range(5)}; t=np.linspace(0,2*math.pi,220,endpoint=False); gm=glass_mat("bglass",(0.80,0.88,0.87),0.9,0.06)
    for f in range(0,4):   # 1〜4階：ガラスの箱と室内
        z0,z1=FH[f],FH[f+1]; o=[]; g=GL if f else (25.5,1.0,9.6,15.0,2.8,0.03); P=oval(g,t,-0.25*f); o.append(grid("bglass",np.stack([np.c_[P,np.full(220,z0+0.02)],np.c_[P,np.full(220,z1-0.36)]]),gm,wrap=True)); B=Boxes()
        for p in oval(g,np.linspace(0,2*math.pi,54,endpoint=False),-0.25*f): B.add((*p,(z0+z1)/2-.18),(0.07,0.07,z1-z0-.36))
        o.append(B.obj("mull",w)); I=Boxes(); I.add((29.5,3,(z0+z1)/2-.2),(6,13,z1-z0-.5),rot=0.05); o.append(I.obj("core",plain("core",(0.58,0.52,0.45),0.7))); Lp=Boxes(); rng=random.Random(f)
        for _ in range(16): a=rng.random()*6.28; q=rng.uniform(.45,.88); Lp.add((g[0]+g[2]*q*math.cos(a),g[1]+g[3]*q*math.sin(a),z1-0.75),(0.22,0.22,0.16))
        o.append(Lp.obj("lamps",emit("lamp",(1,0.72,0.40),60 if night else 14))); T=Boxes()
        for _ in range(12): a=rng.random()*6.28; q=rng.uniform(.66,.90); x,y=g[0]+g[2]*q*math.cos(a),g[1]+g[3]*q*math.sin(a); T.add((x,y,z0+.74),(.75,.75,.04)); T.add((x,y,z0+.37),(.06,.06,.72)); [T.add((x+d,y,z0+.44),(.4,.4,.05)) for d in(-.65,.65)]
        o.append(T.obj("tables",plain("tab",(0.42,0.27,0.14),0.5))); fl=oval(g,t,-0.02-0.25*f); m=mesh_obj("infl",[(*p,z0+0.015) for p in fl],[tuple(range(220))],plain("infl",(0.42,0.36,0.29),0.5)); o.append(m); G[f]+=o
    for f in range(1,5):   # 床の板・手すり・植えこみ
        z=FH[f]; P=oval(SL[f],t); o=[mesh_obj("slabt",[(*p,z) for p in P],[tuple(range(220))],dk),mesh_obj("slabb",[(*p,z-0.42) for p in oval(SL[f],t,-0.25)],[tuple(range(219,-1,-1))],sf),grid("slabs",np.stack([np.c_[oval(SL[f],t,-0.25),np.full(220,z-0.42)],np.c_[P,np.full(220,z-0.26)],np.c_[P,np.full(220,z+0.12)],np.c_[oval(SL[f],t,-0.12),np.full(220,z+0.12)]]),w,wrap=True,smooth=False)]
        R=Boxes(); rail(R,np.c_[oval(SL[f],t,-0.10),np.full(220,z+0.1)],closed=True); o.append(R.obj("rails",w)); G[f]+=o
        o=plants([np.r_[oval(SL[f],[a],-0.85)[0],z+0.1] for a in np.linspace(0,2*math.pi,260) if (math.sin(a*3+f)+0.6*math.sin(a*7+f*2))>0.15],seed=f,h=(.35,.95),per=9); G[f].append(o)
    for k in range(3):
        P=stairpath(k); f=STAIRS[k][1]; o=[]; S=side(P,False); hw=0.95; o.append(ribbon("stund",P,hw,-hw,-0.42,-0.42,sf)); [o.append(ribbon("stsd",P,s*hw,s*hw,-0.42,0.22,w,flip=s<0)) for s in(-1,1)]; B=Boxes(); n=24; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
        for i in range(n): u=s[-1]*(i+.5)/n; p=[np.interp(u,s,P[:,j]) for j in range(3)]; j=min(len(P)-1,int(np.searchsorted(s,u))); B.add((p[0],p[1],p[2]-0.06),(s[-1]/n*1.05,2*hw-0.30,0.20),rot=math.atan2(S[j][0],-S[j][1]))
        o.append(B.obj("steps",dk)); R=Boxes(); [rail(R,P+S*q*hw*0.96+np.array([0,0,0.15])) for q in(-1,1)]; o.append(R.obj("strail",w)); G[f]+=o
    B=Boxes(); B.add((30.5,4.5,17.2),(5.5,7,3.0),rot=0.03); B.obj("pent",w); G[4].append(bpy.data.objects["pent"]); return G
def plants(pts,seed=1,h=(.3,.8),per=8):
    """ふちの草。細い葉の束。"""
    rng=random.Random(seed); V=[];F=[];C=[]
    for p in pts:
        for _ in range(per):
            q=Vector((p[0]+rng.gauss(0,.28),p[1]+rng.gauss(0,.28),p[2])); a=rng.random()*6.28; H=rng.uniform(*h); l=rng.uniform(.1,.5)*H; w=Vector((-math.sin(a),math.cos(a),0))*rng.uniform(.012,.035); c=rng.random()
            for j in range(3): b=len(V); a2=a+rng.uniform(-1.6,1.6); d=Vector((math.cos(a2)*l,math.sin(a2)*l,0)); m=q+d*.35+Vector((0,0,H*.65)); V+=[q-w,q+w,m+w*.8,m-w*.8,q+d+Vector((0,0,H*rng.uniform(.85,1.1)))]; F+=[(b,b+1,b+2,b+3),(b+3,b+2,b+4)]; C+=[(c,0,0,1)]*2
    lf=bpy.data.materials.get("gleaf") or env.leaf_mat((0.045,0.085,0.025),(0.17,0.22,0.08)); lf.name="gleaf"; return mesh_obj("plants",V,F,lf,col=C)
def walkway(night=False):
    w,sf,dk=mats(night); P=loop(); hw=1.75; o=[ribbon("wtop",P,-hw,hw,0,0,dk,True),ribbon("wbot",P,hw-.3,-hw+.3,-0.62,-0.62,sf,True)]
    for s in(-1,1): o.append(ribbon("wlip",P,s*(hw-.3),s*hw,-0.62,-0.38,w,True,s<0)); o.append(ribbon("wside",P,s*hw,s*hw,-0.38,0.20,w,True,s<0)); o.append(ribbon("wcap",P,s*hw,s*(hw-.12),0.20,0.20,w,True,s<0))
    S=side(P,True); R=Boxes(); [rail(R,P+S*s*(hw-.08)+np.array([0,0,.16]),closed=True) for s in(-1,1)]; o.append(R.obj("wrail",w)); C=Boxes(); rng=random.Random(4)
    for i in range(0,400,16):   # 少しかたむいた白い柱
        for s in(-1,1): p=P[i]+S[i]*s*1.0; q=p+np.array([rng.uniform(-.7,.7),rng.uniform(-.7,.7),0]); tube("col",[(q[0],q[1],0),(p[0],p[1],p[2]-.3),(p[0],p[1],p[2]-.29)],0.15,w,14,False)
    o.append(plants([P[i]+S[i]*s*(hw-.42)+np.array([0,0,.02]) for i in range(0,400) for s in(-1,1) if math.sin(i*.075+s)+.5*math.sin(i*.21)>.05],11,(.3,.85),8))
    for a,b,wd in GST:
        a,b=np.array(a),np.array(b); u=np.linspace(0,1,20)[:,None]; Q=a*(1-u)+b*u; n=26; L=np.linalg.norm((b-a)[:2]); r=math.atan2(b[1]-a[1],b[0]-a[0]); B=Boxes(); [B.add((*(a+(b-a)*(i+.5)/n)[:2],b[2]*(i+1)/n-.09),(L/n*1.08,wd-.10,.18),rot=r) for i in range(n)]; o.append(B.obj("gst",dk)); o.append(ribbon("gb",Q,wd/2,-wd/2,-.35,-.35,sf)); T=side(Q,False); R=Boxes(); [rail(R,Q+T*s*wd*.48+np.array([0,0,.1])) for s in(-1,1)]; o.append(R.obj("gr",w)); [o.append(ribbon("gs",Q,s*wd/2,s*wd/2,-.35,.18,w,flip=s<0)) for s in(-1,1)]
    return o
CLEAR=[((-30,8),(-9,17),5.2),((-9,17),(4,13),5.2),((-9,13),(4,11),4.0),((-34,-5),(-6,-1),3.6),((4,-19),(12,-13),4.5),((-7,-20),(4,-14),5.0),((-35,17.6),(-24,14.5),3.8),((-15,-9),(-2,-5),3.5)]   # カメラの通り道には木を植えない
def segd(x,y,a,b):
    u=max(0,min(1,((x-a[0])*(b[0]-a[0])+(y-a[1])*(b[1]-a[1]))/((b[0]-a[0])**2+(b[1]-a[1])**2))); return math.hypot(x-a[0]-u*(b[0]-a[0]),y-a[1]-u*(b[1]-a[1]))
def treespots():
    rng=random.Random(12); P=loop(200)[:,:2]; T=[]
    while len(T)<118:
        x,y=rng.uniform(-42,38),rng.uniform(-28,28); d=np.min(np.hypot(P[:,0]-x,P[:,1]-y)); inn=((x+9.5)/21)**2+(y/14)**2<1
        if d<2.7 or (inn and ((x+9)/14.5)**2+(y/8.6)**2<1) or ((x-26)/14.8)**2+((y-.5)/20.5)**2<1 or any(math.hypot(x-a,y-b)<2.3 for a,b,*_ in T): continue
        if any(segd(x,y,a,b)<r for a,b,r in CLEAR): continue
        if any(math.hypot(x-(g[0][0]+g[1][0])/2,y-(g[0][1]+g[1][1])/2)<6 for g in GST): continue
        T.append((x,y,0.0,rng.uniform(4.6,8.2)))
    for f,n in((2,8),(3,9),(4,25)):
        for i in range(n): a=2.0+2.6*i/max(1,n-1) if f<4 else rng.random()*6.28; q=oval(SL[f],[a],-1.2 if f<4 else -rng.uniform(1.1,4.6))[0]; (f<4 or segd(q[0],q[1],(34,-8),(22,-2.5))>2.6) and T.append((q[0],q[1],FH[f],rng.uniform(1.8,3.4)))
    return T
def trees(coll=None):
    rng=random.Random(8); leaf=env.leaf_mat((0.045,0.090,0.022),(0.16,0.22,0.055)); bark=plain("bark",(0.16,0.13,0.10),0.9,noise=0.3,scale=6); pr=[]; E=[]
    for k in range(5): c=bpy.data.collections.new(f"mt{k}"); env.tree_mesh(rng,leaf,bark,8.0,c,3000); pr.append(c)
    for x,y,z,h in treespots(): e=bpy.data.objects.new("t",None); e.instance_type="COLLECTION"; e.instance_collection=rng.choice(pr); s=h/8; e.location=(x,y,z); e.rotation_euler[2]=rng.random()*6.28; e.scale=(s*.82,s*.82,s); e["s"]=s; link(e); E.append(e)
    return E
def site(night=False):
    env.poly("street",[(-900,-900),(900,-900),(900,900),(-900,900)],-0.16,plain("asphalt",(0.085,0.087,0.09),0.85,noise=0.2,scale=0.5)); pv=env.pave_mat(); env.poly("park",[(-46,-30),(44,-30),(44,30),(-46,30)],0.0,pv,thick=.2); P=loop(200)
    n=NT("mgrass"); p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":.5,"Detail":9.0,"Roughness":.7}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":24.0,"Detail":3.0}).outputs[0]; n.bsdf(color=n.mix(1.0,n.ramp(t,[(.3,(.060,.110,.026)),(.7,(.150,.200,.058))]),n.ramp(f,[(.3,(.7,.7,.7)),(.7,(1.25,1.25,1.25))]),"MULTIPLY"),rough=.9,spec=.1,normal=n.n("Bump",{"Height":f,"Strength":.7,"Distance":.04}).outputs[0]); a=np.linspace(0,2*math.pi,90,endpoint=False)
    env.poly("lawnm",[(-9+15.2*math.cos(q)+.7*math.sin(3*q),.2+9.2*math.sin(q)+.4*math.cos(4*q)) for q in a],.05,n.m); so=plain("soilm",(.075,.052,.036),.95,noise=.3,scale=3,bump=.5); rng=random.Random(3); G=[]
    for x,y,z,h in treespots():
        if z==0: r=rng.uniform(1.0,1.7); env.poly("bed",[(x+r*math.cos(q)*(1+.18*math.sin(3*q+x)),y+r*math.sin(q)*(1+.18*math.cos(2*q+y))) for q in np.linspace(0,2*math.pi,26,endpoint=False)],.035+rng.random()*.01,so); G+=[(x+rng.gauss(0,r*.5),y+rng.gauss(0,r*.5),.03) for _ in range(9)]
    plants(G,21,(.2,.6),7); B=Boxes(); 
    for q in np.linspace(.3,5.9,9): B.add((-9+16.9*math.cos(q),.2+10.8*math.sin(q),.43),(2.2,.5,.08),rot=q+1.57); B.add((-9+16.9*math.cos(q),.2+10.8*math.sin(q),.2),(1.9,.3,.4),rot=q+1.57)
    B.obj("bench",plain("bench",(.40,.26,.14),.55)); mk=Boxes(); [mk.add((x,-38+d,-.145),(3,.16,.02)) for x in range(-220,221,7) for d in(0,)]; [mk.add((-54.5,y,-.145),(.16,3,.02)) for y in range(-220,221,7)]; [mk.add((-46+i*.9,-34+0*i,-.144),(.45,6,.02)) for i in range(8)]; mk.obj("mark",plain("mark",(.6,.6,.58),.7)); C=Boxes(); C.add((-1,-31.6,-.02),(92,2.4,.28)); C.add((-1,31.6,-.02),(92,2.4,.28)); C.add((-47.6,0,-.02),(2.4,66,.28)); C.add((45.6,0,-.02),(2.4,66,.28)); C.obj("curb",pv); roof(); city(night); people(night)
def roof():
    t=np.linspace(0,2*math.pi,90,endpoint=False); z=FH[4]; c=(24.0,-1.0,4.6,8.2,2.2,0.12); env.poly("rlawn",[tuple(p) for p in oval(c,t)],z+.06,bpy.data.materials["mgrass"]); B=Boxes()
    for x,y,r in((19.9,-8.6,.5),(18.9,3.8,-.25),(24.5,-10.6,0.0),(26.5,-1.5,1.6)): B.add((x,y,z+.42),(2.4,.75,.10),rot=r+1.57); B.add((x,y,z+.2),(2.1,.55,.34),rot=r+1.57)
    B.obj("rbench",bpy.data.materials["bench"]); plants([(*oval(c,[a],.35)[0],z+.05) for a in np.linspace(0,6.28,110) if math.sin(a*4)>-.1],31,(.25,.7),7)
def people(night=False):
    P=loop(400); pts=[(P[i][0]+dx,P[i][1]+dy,P[i][2]) for i,dx,dy in((40,.3,.4),(46,-.4,-.2),(70,.2,.5),(215,.1,.5),(262,.3,.1),(320,-.3,.2),(325,.4,.5))]; pts+=[(-13,3,.05),(-12.2,3.7,.05),(-4,-3,.05),(-12,6,.05),(2,4.5,.05),(8,13,0),(9,13.6,0),(-36,-12,0),(6,-20,0),(5,-20.8,0),(14.6,-3,0),(15.2,2,0),(-1,-26,0),(-22,-27,0),(20,-26,0)]; pts+=[(*oval(SL[f],[a],-1.6)[0],FH[f]) for f,a in((1,3.3),(1,2.9),(2,2.6),(2,4.2),(3,3.2),(3,3.3),(4,3.4),(4,3.5),(4,4.4),(4,2.7))]; env.people(pts)
def city(night=False):
    """まわりのビル。窓は材質のくり返し模様。"""
    rng=random.Random(5)
    def bl(name,wall,glass,bw,rh,mw,rough=.7,lit=.45):
        n=NT(name); uv=n.n("UVMap",uv_map="uv").outputs[0]; br=n.n("TexBrick",{"Vector":uv,"Color1":(*glass,1),"Color2":(*[g*1.7 for g in glass],1),"Mortar":(*wall,1),"Scale":1.0,"Mortar Size":mw,"Mortar Smooth":0.0,"Brick Width":bw,"Row Height":rh,"Bias":0.0},offset=0.0); k={}
        if night:
            s=n.n("SeparateXYZ",{0:uv}); cell=n.n("CombineXYZ",{"X":n.math("FLOOR",n.math("DIVIDE",s.outputs[0],bw)),"Y":n.math("FLOOR",n.math("DIVIDE",s.outputs[1],rh))}).outputs[0]; wn=n.n("TexWhiteNoise",{"Vector":cell},noise_dimensions="2D").outputs[0]; on=n.math("MULTIPLY",n.math("GREATER_THAN",wn,1-lit),n.math("SUBTRACT",1.0,br.outputs["Fac"])); k=dict(emit=n.mix(wn,(1,.62,.30),(.85,.92,1)),estr=n.math("MULTIPLY",on,n.math("MULTIPLY",wn,0.30))); n.m.cycles.emission_sampling="NONE"
        n.bsdf(color=br.outputs["Color"],rough=n.mix(br.outputs["Fac"],(.08,.08,.08),(rough,)*3),spec=.6,**k); return n.m
    M=[bl("b0",(.50,.48,.45),(.05,.065,.08),3.2,3.6,.75),bl("b1",(.28,.115,.075),(.045,.05,.06),3.4,3.7,.9),bl("b2",(.045,.05,.055),(.04,.06,.08),1.6,3.8,.12,.3,.6),bl("b3",(.62,.61,.59),(.06,.075,.09),2.8,3.4,.6),bl("b4",(.36,.35,.34),(.05,.06,.07),5.5,3.6,.55),bl("b5",(.18,.20,.22),(.06,.09,.12),1.5,3.9,.08,.25,.6)]; BB=[Boxes() for _ in M]; top=Boxes()
    def put(x,y,w,d,h,k,rot=0): BB[k].add((x,y,h/2-.1),(w,d,h),rot=rot,col=(rng.random(),0,0,1)); top.add((x,y,h+.35),(w*1.004,d*1.004,.9),rot=rot); top.add((x+w*.1,y,h+2),(w*.35,d*.4,3.4),rot=rot)
    put(-12,56,34,24,30,0); put(20,58,24,26,42,3); put(50,60,28,26,26,1); put(-46,58,26,26,36,4); put(70,14,26,30,34,3); put(72,-20,28,26,45,2); put(-80,8,28,34,52,5); put(-82,-32,30,30,31,0); put(-80,46,28,28,40,3); put(-30,-64,34,28,15,2); put(6,-66,28,30,18,1); put(40,-64,30,28,13,5); put(76,-64,28,28,38,0); put(-70,-68,30,30,28,4)
    for i in range(-9,10):
        for j in range(-9,10):
            x,y=i*44+rng.uniform(-3,3),j*42+rng.uniform(-3,3)
            if abs(x)<104 and abs(y)<92: continue
            put(x,y,rng.uniform(22,33),rng.uniform(22,31),rng.choice((18,24,30,36,42,55,70) if abs(i)<6 else (14,18,24,30))*rng.uniform(.9,1.1),rng.randrange(6))
    for b,m in zip(BB,M): b.obj("bldg",m)
    top.obj("tops",plain("tops",(.36,.36,.355),.8))
def sauna():
    """店舗棟のサウナ（イメージ）。"""
    n=NT("plank"); uv=n.n("UVMap",uv_map="uv").outputs[0]; r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; o=n.n("CombineXYZ",{"X":n.math("MULTIPLY",r,31.0),"Y":n.math("MULTIPLY",r,17.0)}).outputs[0]; p=n.n("VectorMath",{0:uv,1:o},operation="ADD").outputs[0]; g=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(1.0,22.0,1.0)}).outputs[0],"Scale":2.0,"Detail":6.0,"Distortion":.8}).outputs[0]; n.bsdf(color=n.mix(1.0,n.ramp(g,[(.3,(.36,.225,.125)),(.7,(.62,.43,.26))]),n.ramp(r,[(0,(.78,.78,.78)),(1,(1.15,1.15,1.15))]),"MULTIPLY"),rough=.55); W=n.m; B=Boxes(); rng=random.Random(2); c=lambda:(rng.random(),0,0,1)
    for i in range(27):
        z=.05+i*.105; B.add((0,3.0,z),(5.2,.04,.10),col=c()); B.add((-2.6,0,z),(6.4,.04,.10),rot=math.pi/2,col=c()); B.add((2.6,0,z),(6.4,.04,.10),rot=math.pi/2,col=c())
    for i in range(50): B.add((-2.6+i*.107,0,2.86),(6.4,.10,.04),rot=math.pi/2,col=c()); B.add((-2.6+i*.107,0,0),(6.4,.10,.04),rot=math.pi/2,col=c())
    for s in(-1,1):
        for lv,(x,z) in enumerate(((1.35,.45),(2.05,.90))):
            for k in range(6): B.add((s*(x+k*.105),.2,z),(5.2,.095,.045),rot=math.pi/2,col=c())
            for k in range(4): B.add((s*(x-.03),.2,z-.08-k*.105),(5.2,.09,.03),rot=Matrix.Rotation(math.pi/2,3,'Z')@Matrix.Rotation(math.pi/2,3,'X'),col=c())
    B.obj("planks",W); L=NT("log"); q=L.n("NewGeometry").outputs["Position"]; t=L.n("TexNoise",{"Vector":L.n("Mapping",{"Vector":q,"Scale":(7,7,.6)}).outputs[0],"Scale":2.2,"Detail":8.0,"Distortion":.6}).outputs[0]; L.bsdf(color=L.ramp(t,[(.3,(.045,.022,.012)),(.7,(.20,.10,.05))]),rough=.7,normal=L.n("Bump",{"Height":t,"Strength":.8,"Distance":.04}).outputs[0]); D=Boxes(); [D.add((-.42+k*.28,2.90-.05*(k%2),1.45),(.275,.16,2.75)) for k in range(4)]; D.obj("slab",L.m)
    st=plain("stone",(.13,.125,.12),.9,noise=.4,scale=7,bump=.6); S=Boxes(); S.add((0,2.15,.35),(1.15,.75,.7)); S.obj("stove",plain("stove",(.02,.02,.022),.4,.7))
    for _ in range(150): x,y,z=rng.uniform(-.5,.5),2.15+rng.uniform(-.3,.3),.74+rng.random()**1.6*.34; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=rng.uniform(.05,.10),location=(x,y,z),rotation=(rng.random()*6,rng.random()*6,0)); e=bpy.context.object; e.scale=(1,rng.uniform(.65,1),rng.uniform(.6,.9)); e.data.materials.append(st)
    E=Boxes(); [E.add((s*1.30,.2,.10),(5.0,.03,.03),rot=math.pi/2) for s in(-1,1)]; [E.add((s*2.52,.2,1.75),(5.0,.03,.03),rot=math.pi/2) for s in(-1,1)]; E.add((0,2.97,2.79),(1.8,.05,.03)); E.obj("glow",emit("glow",(1,.68,.38),20))
    for p,e in(((0,2.55,2.6),70),((-1.9,0,1.9),35),((1.9,0,1.9),35),((0,-1.5,2.5),45)): ld=bpy.data.lights.new("w","AREA"); ld.size=.9; ld.energy=e; ld.color=(1,.80,.58); o=link(bpy.data.objects.new("w",ld)); o.location=p; o.visible_camera=False
