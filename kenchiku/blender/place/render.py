"""使い方: (k3d フォルダで) python place/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
CX,CY=m.CX,m.CY
SUN=dict(sun_el=38,sun_az=-48,sun=4.4,sun_col=(1,0.93,0.84))
P2={(0,0):"read",(1,0):"read",(2,0):"side",(3,0):"read",(0,1):None,(1,1):"stacks",(2,1):"side",(3,1):"stacksy",(0,2):"stacks",(1,2):"sidex",(2,2):"readx",(3,2):"side",(0,3):"read",(1,3):"stacks",(2,3):"sidex",(3,3):"read"}
PW={(0,0):"read",(1,0):"mag",(2,0):"read",(3,0):"side",(3,1):"stacksy",(0,1):"side",(3,2):"read",(3,3):"stacks"}
CROWD=[(-14,-6.5),(-9.5,-5.2),(-7.8,-9),(-6.2,-4.4),(-5.5,-7.2),(-4.2,-5.0),(-3.4,-9.6),(-2.2,-6.6),(-1.0,-4.6),(.4,-8.2),(1.6,-5.6),(3.0,-7.0),(4.4,-5.0),(5.4,-9.8),(7.0,-6.2),(8.6,-7.8),(10.4,-5.4),(12.4,-7.0),(14.6,-5.2),(-11.6,-8.0),(-16.5,-4.8),(17.5,-6.4),(-4.8,-12.5),(-1.0,-13.0),(-3.0,-2.2),(-5.6,-2.4),(22.6,-9),(23.0,3)]
def outdoor(kind):
    night=kind=="dusk"; m.facade(night); g=9.0 if night else 3.4
    for L in range(3): m.floor(L*m.FH,L,PW if L!=1 else P2,seed=3+L,glow=g)
    m.park(night); m.city(night); r=random.Random(2); env.people([(x,y,-.03) for x,y in(CROWD if not night else CROWD[::3])]+[(CX(i)+r.uniform(-2,2),CY(0)-2.0,L*m.FH) for i in(0,1,2,3) for L in(0,1,2) if r.random()<.6])
    if night:
        for x,y in((-20,-9),(20,-10),(-13,-15),(25,2)): B=Boxes(); B.add((x,y,2),(.09,.09,4)); B.obj("pole",m.P_("blk2",(0.03,0.03,0.03),.5)); m.drum(x,y,3.75); m.area((x,y,3.8),(0,0,0),.5,.5,110,(1,.72,.42))
        env.sky(sun_el=3,sun_az=200,sun=0.0,strength=0.055,day=[(0.0,(0.90,0.52,0.34)),(0.07,(0.66,0.46,0.50)),(0.25,(0.18,0.28,0.56)),(1.0,(0.03,0.075,0.25))],cloud=(0.55,0.42,0.48))
    else: env.sky(**SUN)
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.begin(); r=random.Random(1)
    if kind in("day","dusk"): outdoor(kind); return sc,None
    if kind=="rooms": m.rooms(kps,cams.nkeys("D1"),smooth); m.park(full=False); m.city(); env.sky(**SUN); lin(); return sc,None
    if kind=="plan": m.floor(0,1,P2,seed=4,cut=2.6); m.ring(2.6); env.people([(CX(i)+a,CY(j)+b,0) for i,j,a,b in((0,0,0,.4),(1,1,3.6,1.2),(2,1,.4,1.5),(2,3,-.5,0),(3,2,0,-1),(0,3,.3,.1),(1,2,1,.2),(0,1,-1,1),(3,0,.6,0))]); env.poly("gr",[(-900,-900),(900,-900),(900,900),(-900,900)],-.5,m.P_("pgr",(0.36,0.345,0.32),.9)); env.sky(**{**SUN,"sun_el":56}); return sc,None
    if kind=="spiral": m.spiral(); env.sky(**SUN); return sc,None
    if kind=="in":
        m.floor(0,1,P2,seed=4,light=90,atr={(2,2)}); m.floor(m.FH,2,{},seed=5,light=80,holes={(2,2)},only={(1,2),(2,2),(3,2),(2,1),(2,3)}); m.facade(); env.people([(CX(1)+2.4,CY(0)+.7,0),(CX(3)-.6,CY(0)-.9,0),(CX(0)+3.2,CY(1)+1.9,0),(CX(1)-3.6,CY(1)+1.2,0),(CX(2)+1.1,CY(2)-3.6,0),(CX(2)-.6,CY(3)-1.4,0),(CX(3)-3.4,CY(1)+1.0,0),(CX(2)+2.9,CY(2)-3.3,m.FH)])
        for i in range(4): m.area((CX(i),1.4,2.0),(math.radians(90),0,0),6.4,3.2,170,(.86,.94,1)); m.area((CX(3)+4.1,CY(i),2.0),(math.radians(90),0,math.radians(90)),6.4,3.2,120,(.86,.94,1)); m.area((CX(0)-4.1,CY(i),2.0),(math.radians(90),0,math.radians(-90)),6.4,3.2,120,(.86,.94,1))
        m.park(full=False); m.city(); env.sky(**{**SUN,"sun":3.0}); return sc,None
    if kind=="b1":
        A={(1,1)}; m.floor(0,-1,{(0,0):"read",(1,0):"mag",(2,0):"stacks",(3,0):"side",(0,1):"stacks",(1,1):"readx",(2,1):"stacksy",(3,1):"stacks",(0,2):"side",(1,2):"stacks",(2,2):"read",(3,2):"stacks",(1,3):"sidex"},seed=6,light=80,atr=A); N={(1,1),(0,1),(2,1),(1,0),(1,2)}
        m.floor(m.FH,1,{},seed=7,light=70,atr=A,holes=A,only=N); m.area((CX(1),CY(1),2*m.FH-.1),(0,0,0),5,4,900,(.88,.95,1)); m.area((CX(1),CY(1),2*m.FH+.6),(math.pi,0,0),1,1,1,(1,1,1)); env.people([(CX(1)+3.4,CY(1)+2.0,0),(CX(1)-3.2,CY(2)-2.6,0),(CX(2)-3.0,CY(1)-1,0),(CX(1)+3.3,CY(1)-.6,m.FH)]); env.sky(**SUN); return sc,None
    if kind=="b2":
        m.floor(0,-1,{(0,1):"side",(1,2):"mag",(2,1):"read",(1,0):"read",(2,2):"stacks",(0,2):"read"},seed=8,light=85); x,y=CX(1),CY(1); m.teen(x+.3,y-.3,r); m.sofa(x-2.4,y+2.7,0,(0.55,0.20,0.02),"so1"); m.sofa(x+2.9,y+1.7,math.radians(-90),(0.05,0.22,0.24),"so2"); [m.puff(x+a,y+b,c,k) for a,b,c,k in((-2.9,.6,(0.62,0.36,0.02),"p1"),(-2.0,1.1,(0.30,0.05,0.22),"p2"),(2.4,-1.2,(0.10,0.26,0.05),"p3"),(1.9,3.2,(0.55,0.10,0.03),"p4"),(-.6,3.0,(0.05,0.12,0.35),"p5"))]; m.rtable(x+2.7,y-2.8,r); env.people([(x+1.55,y-.1,0),(x-1.2,y+4.6,0),(CX(2)-2.8,y+.6,0)]); env.sky(**SUN); return sc,None
    if kind=="cafe":
        m.floor(0,0,{(0,1):"mag",(1,0):None,(2,1):"side",(0,2):"stacks",(1,2):"read",(3,1):"read",(2,2):"stacks"},seed=9,light=80); x,y=CX(1),CY(1); m.cafe(x,y,r); m.cup(x+1.60,y-1.05,.73); [m.rtable(CX(i)+a,CY(0)+b,r) for i,a,b in((1,-2.2,1),(1,1.8,1.4),(2,-1.5,.6),(2,1.9,-.8),(0,1.5,.5))]; env.people([(x-1.2,y+2.85,0),(x-.9,y+1.0,0),(CX(2)-2.2,y+1.2,0),(CX(0)+2.6,y+1.4,0)]); m.facade(); m.park(full=False); m.city(); env.sky(**{**SUN,"sun":3.0}); return sc,None
def lin():
    for a in bpy.data.actions:
        for ly in a.layers:
            for st in ly.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation="LINEAR"
if __name__=="__main__": run(cams,scene,{"in":18,"b1":18,"b2":18,"cafe":18,"spiral":18,"rooms":8,"plan":8,"dusk":14},{"in":0.65,"b1":0.72,"b2":0.85,"cafe":0.85,"spiral":0.5,"dusk":1.2},sys.argv[1].split(","),os.environ.get("KOUT","../keys7"),"--test" in sys.argv,bounces=8,diffuse={k:4 for k in("in","b1","b2","cafe","spiral")}|{"dusk":3})
