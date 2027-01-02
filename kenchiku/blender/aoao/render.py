"""使い方: (k3d フォルダで) python aoao/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
def sway(E0,kps,n):
    """立っているペンギンの、小さな動き。"""
    for k,(e,B,W) in enumerate(E0):
        a0=e.rotation_euler[2]
        for i in range(-1,n+2): t=i/kps; B.rotation_euler[0]=math.radians(2.5*math.sin(t*1.7+k)); B.rotation_euler[1]=math.radians(2.0*math.sin(t*1.1+k*2)); e.rotation_euler[2]=a0+.10*math.sin(t*.9+k*1.3); B.keyframe_insert("rotation_euler",frame=i+1); e.keyframe_insert("rotation_euler",frame=i+1)
def orcas(L,kps,n):
    """L=[(始め,終わり,大きさ)]。尾びれをゆっくりふる。"""
    for k,(a,b,s) in enumerate(L):
        e,I,F=m.orca(a,s); d=Vector(b)-Vector(a); yaw=math.atan2(-d.y,-d.x)
        for i in range(-1,n+2):
            t=i/kps; u=t/(n/kps); e.location=Vector(a)+d*u+Vector((0,0,.10*math.sin(t*2.0+k))); e.rotation_euler=(.10*math.sin(t*1.1+k),.05*math.cos(t*2.0+k),yaw); F.rotation_euler[0]=.32*math.sin(t*2.0+k); [q.keyframe_insert(p,frame=i+1) for q,p in((e,"location"),(e,"rotation_euler"),(F,"rotation_euler"))]
def whale(a,b,s,kps,n):
    e=m.sperm(a,s); d=Vector(b)-Vector(a); e.rotation_euler[2]=math.atan2(-d.y,-d.x)
    for i in range(-1,n+2): e.location=Vector(a)+d*(i/n); e.keyframe_insert("location",frame=i+1)
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.NIGHT=kind in("dusk","night"); m.KPS=kps; m.PMAT[0]=None; m.PGH.clear(); m.PGS.clear(); m.JA.clear(); m.FS.clear(); m.begin(); m.NIGHT=m.nk.NIGHT=m.sp.NIGHT=kind in("dusk","night"); random.seed(1); nm=max((k for k,s in cams.SHOTS.items() if s[0]==kind),key=cams.nkeys); n=cams.nkeys(nm)
    dark=lambda: env.sky(sun=0.0,strength=.003,clouds=False)
    if kind in("dusk","night","day"):
        m.moyuk(); m.extcity(); r=random.Random(3); P=[(r.uniform(-20,40),r.uniform(-5,-1.5),0) for _ in range(14)]+[(-37+r.uniform(-5,5),r.uniform(3,60),0) for _ in range(20)]+[(-39.5,-12,0),(-36.2,-9,0),(-35,-17,0)]+[(r.uniform(-60,60),r.uniform(-36,-33),0) for _ in range(14)]; env.people(P)
        if kind=="day": env.sky(sun_el=42,sun_az=-128,sun=4.0,sun_col=(1,.94,.86))
        else: env.sky(sun_el=20,sun_az=-120,sun=.35 if kind=="dusk" else .12,sun_col=(.75,.72,.88),strength=.10 if kind=="dusk" else .055,day=[(0.0,(.95,.50,.34)),(.08,(.62,.42,.52)),(.28,(.15,.25,.55)),(1.0,(.02,.06,.24))] if kind=="dusk" else [(0,(.20,.24,.42)),(.2,(.06,.12,.34)),(1,(.01,.03,.14))],cloud=(.55,.42,.50) if kind=="dusk" else (.14,.18,.32)); [m.area((x,-5,4),(0,0,0),3,2,300,(1,.8,.55)) for x in(-4,8,20)]
        return sc,None
    if kind=="floors": m.floors(kps,n,smooth); env.sky(sun_el=48,sun_az=-150,sun=2.2,clouds=False,strength=.10,day=[(0,(.35,.55,.72)),(1,(.18,.38,.62))]); return sc,None
    if kind=="nature": m.nature(); m.bake(m.fishmove,m.fishE(),kps,n); dark(); return sc,None
    if kind=="lib": m.library(); m.kid((2.0,-1.1,0),-14,1.64,(.34,.27,.20)); m.bake(m.fishmove,m.fishE(),kps,n); dark(); return sc,None
    if kind=="jelly": m.jelly(); m.bake(m.jellymove,m.jellyE(),kps,n); m.kid((.95,2.75,0),12,1.16,(.04,.05,.07)); dark(); return sc,None
    if kind in("blue","near","wide","life"):
        R_={"blue":((-.45,4.7,0),(.40,4.6,2.0)),"near":((0,30,0),),"wide":((-1.9,2.9,0),(.2,4.6,2.0),(2.6,3.4,4.0)),"life":((-1.0,4.3,1.0),)}[kind]; m.blue(R_)
        if kind=="blue": orcas([((1.9,11.8,3.25),(-1.9,11.4,3.35),7.4),((8.0,19,5.9),(3.4,18.5,6.2),6.0)],kps,n); whale((-5,27,1.2),(-9,26.5,1.5),14,kps,n); m.kid((-.45,4.7,0),0,1.12,arm=True); m.kid((.40,4.6,0),8,1.68,(.10,.12,.16),seed=2)
        if kind=="near": whale((4.6,15.4,3.7),(-.8,14.4,3.6),12,kps,n); m.kid((-.5,4.6,0),0,1.14); m.kid((-1.2,4.7,0),-5,1.70,(.10,.12,.16),seed=2)
        if kind=="wide": orcas([((7.5,15,3.0),(1.0,13.5,3.3),7.2),((-1,20,5.3),(-7.5,18.5,5.6),6.6),((14,20,4.2),(8,18,4.4),6.2)],kps,n); m.kid((-1.9,2.9,0),-8,1.66,(.12,.12,.15),seed=2); m.kid((.2,4.6,0),0,1.10,arm=True); m.kid((2.6,3.4,0),14,1.74,(.07,.10,.14),seed=4)
        if kind=="life": orcas([((7.2,11.6,2.9),(-2.6,10.8,2.7),7.6)],kps,n); whale((9,22,4.4),(0,21,4.6),15,kps,n); m.kid((-1.0,4.3,0),-6,1.66,(.09,.11,.15),seed=2)
        dark(); return sc,None
    if kind=="swim":
        m.under(); m.swimmer([(2.1,1.7,.05),(1,.9,.25),(0,.5,.5),(-1,.9,.85),(-2.3,1.9,1.2)],-.5,4.0,1,1.25); m.swimmer([(-2.5,2.3,1.25),(-.8,1.7,1.05),(.8,1.6,1.2),(2.7,2.4,1.55)],-.6,4.6,2,1.2); m.swimmer([(2.1,3.4,1.85),(0,2.8,1.75),(-2.1,3.2,2.0)],-.8,4.8,3,1.2); m.swimmer([(-2.3,1.5,-.6),(-.9,.8,-.25),(.4,.7,.15),(1.6,1.5,.65),(2.7,3,1.1)],1.2,5.0,4,1.25)
        B=m.bubbles([(0,1.6,.6,.9),(-1.5,2.4,1.3,.8),(1.6,2.2,1.0,.8)],n=70); m.bake(m.swimmove,m.swimE(),kps,n)
        for i in range(-1,n+2):
            for o,p,v in B: o.location=p+Vector((0,0,v*i/kps-.4)); o.keyframe_insert("location",frame=i+1)
        dark(); return sc,None
    moon=kind in("moon","rest","last"); m.peng("moon" if moon else "day"); h=m.hz; E0=[]
    def st(x,y,az,sd,pose="stand",lean=0): E0.append(m.penguin((x,y,h(x,y)),az,pose,1.0+.06*math.sin(sd*3),lean,seed=sd))
    if kind in("hero","last"):
        st(-.02,.62,0,1); st(-.78,1.25,28,2); st(.80,1.45,-30,3); st(-1.7,2.5,40,4); st(1.9,2.7,-20,5); st(.35,2.9,10,6); sway(E0,kps,n)
        if kind=="last": m.area((.5,-1.0,3.1),(math.radians(25),0,0),.8,.8,26,(.62,.78,1))
        else: m.area((.3,-1.0,3.2),(math.radians(25),0,0),1.2,.8,45,(1,.97,.95))
    elif kind=="hop":
        for x,y,az,sd in((-1.6,2.6,30,1),(1.5,3.0,-35,2),(.4,3.6,0,3),(-2.6,1.6,60,4),(2.6,1.5,-60,5)): st(x,y,az,sd)
        sway(E0,kps,n); m.hopper([(1.0,.95),(.62,1.15),(.22,1.0),(-.18,1.2),(-.58,1.05),(-.95,1.25),(-1.30,1.05)],.15,-90,11); m.hopper([(-1.35,2.2),(-.85,1.95),(-.35,1.9),(.15,2.1),(.7,2.0),(1.2,1.75)],.75,90,12); m.bake(m.hopmove,m.hopE(),kps,n); m.area((.3,-1.0,3.4),(math.radians(25),0,0),2.4,.8,90,(1,.97,.95))
    else:
        for x,y,az,sd in((-.05,1.0,5,1),(-.75,1.6,30,2),(.75,1.35,-25,3),(0.1,2.9,0,4),(-1.9,2.1,50,5),(1.8,2.3,-35,6),(-2.9,1.2,20,7),(3.0,1.3,-60,8),(-1.15,2.9,15,9)): st(x,y,az,sd)
        sway(E0,kps,n); T=n/kps
        if kind=="peng": [bpy.data.objects.remove(o) for o in list(sc.objects) if o.name in("pgls","pge")]
        for a,b,z0,z1,t0,t1,sd in () if kind=="peng" else ((2.6,-2.6,.75,.95,-.4,2.6,21),(-3.2,3.0,1.05,.70,.2,3.6,22),(3.6,-2.0,.95,1.05,1.2,4.4,23)): m.swimmer([(a,-.9,z0),((a*2+b)/3,-.75,(z0*2+z1)/3-.08),((a+b*2)/3,-.95,z1+.02),(b,-.8,z1)],t0,t1,sd)
        m.bake(m.swimmove,m.swimE(),kps,n)
        if kind in("peng","moon"): kind=="moon" and m.kid((.55,-2.15,0),-6,1.14,(.10,.05,.06)); 
        if kind=="rest": m.kid((.62,-2.4,0),6,1.62,(.10,.12,.17),seed=2); m.kid((.24,-2.4,0),-4,1.08,(.24,.10,.08),seed=3)
        if kind=="cafe2":
            m.table(0,-3.0); m.sit((-.66,-3.25,0),-52,(.30,.26,.21),2); m.sit((.66,-3.2,0),50,(.09,.13,.20),3,1.72); m.chair(-.66,-3.25,-52); m.chair(.66,-3.2,50); m.area((0,-3.2,2.8),(0,0,0),1.2,.9,34,(1,.80,.56)); m.area((0,-5.8,2.6),(math.radians(50),0,0),2,.6,10,(1,.8,.6))
        if kind=="cafe":
            m.table(0,-3.05); m.area((-.3,-3.4,2.6),(0,0,0),.7,.7,26,(1,.84,.62)); m.area((.6,-2.6,1.9),(0,math.radians(35),0),.4,.4,5,(1,.80,.56))
    dark(); return sc,None
S={"dusk":14,"night":16,"day":9,"floors":14,"nature":14,"lib":14,"jelly":14,"blue":8,"near":8,"wide":8,"life":8,"swim":8,"hero":18,"last":18,"hop":14,"peng":14,"moon":14,"rest":14,"cafe":18,"cafe2":16}
from render_expo import X
if __name__=="__main__": run(cams,scene,S,X,sys.argv[1].split(","),os.environ.get("KOUT","../keys15"),"--test" in sys.argv,bounces=5,diffuse={"lib":3,"cafe":3,"cafe2":3,"blue":1,"near":1,"wide":1,"life":1,"swim":1})
