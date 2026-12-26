"""使い方: (k3d フォルダで) python cosmos/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
Z=m.ZF; SUN=dict(sun_el=40,sun_az=-125,sun=4.4,sun_col=(1,.94,.86))
m.KEEP+=[(-5.8,-16.7,2.6),(-7,-13.5,2.6),(2.72,-1.4,2.4),(4.3,-1.4,2.4),(-13.6,-7.3,1.6),(20.6,-10.3,2.4),(21.5,-8.7,2.2),(-36,10,1.1),(-34,9.6,1.1),(-32,9.2,1.1),(-30,8.8,1.1),(-1,-33,2.2),(0,-30,2.2)]
def people(P): env.people(P)
IN=[(-4.6,-6.6,Z),(-12.4,.6,Z),(-10.6,1.8,Z),(-3.6,-14.4,Z),(8.6,-4.2,Z),(6.0,7.6,Z),(28.6,1.4,Z+.3),(29.5,.9,Z+.2),(-24,12,Z),(-20,15.5,Z),(-14,9.5,Z),(-28,18,Z),(1.5,-9,Z),(15.4,-6.2,Z),(17.4,6,Z),(-24.2,4,Z),(12,3.6,Z),(-1.5,17,Z),(-16.6,-7.6,Z)]
def interior(night=False):
    m.slab(); m.furnish(); m.columns(Z); m.arcs(Z); [m.globe(i,light=1.9) for i in range(11)]; [m.eye(i) for i in range(11)]; family()
def kid():
    for o in bpy.data.objects:
        if o.name.startswith("person") and abs(o.location.x-29.5)<.01: o.scale=(.62,.62,.62)
def family():
    """緑のじゅうたんに寝ころぶ親子。"""
    x,y=cams.G7; old=set(bpy.data.objects); env.people([(x-1.1,y+.45,Z+.17),(x-1.45,y-.25,Z+.15)],seed=8); P=[o for o in bpy.data.objects if o not in old and o.name.startswith("person")]
    for o,k,a in zip(P,(1.0,.62),(-.66,-.50)): o.rotation_euler=(-math.pi/2,0,a-math.pi/2); o.scale=(k,k,k)
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.begin(); m._P.clear(); r=random.Random(1)
    if kind[:5]=="weave":
        t0=0.0; T=[-.9,1.0,2.5]+[9]*9+[1.5] if kind=="weave1" else [-3,-2.5,-2.0,-.5,-.1,.3,.7,1.05,1.4,1.75,2.1,2.45,.85]; n=140; m.weave(kps,n,smooth,T); m.bench(); lin(); env.sky(sun_el=44,sun_az=-130,sun=4.0); return sc,None
    if kind=="sect": m.section(); people([(-4.2,-1.6,Z),(-13.6,.8,Z),(1.2,3.6,Z),(-17,2.2,Z),(-14,.5,0),(-2,1.4,0),(1.5,3,0)]); env.sky(**{**SUN,"sun_az":-75,"sun_el":34}); return sc,None
    if kind=="in":
        interior(); m.lattice(); m.deckabove(e=5.5); m.walls(); people(IN); kid()
        for x in np.arange(-36,37,12.0): m.area((x,-36.2,Z+2.6),(math.radians(90),0,0),11,4.6,260,(.86,.94,1)); m.area((x,36.2,Z+2.6),(math.radians(-90),0,0),11,4.6,260,(.86,.94,1))
        for y in np.arange(-30,31,12.0): m.area((-41.2,y,Z+2.6),(math.radians(90),0,math.radians(-90)),11,4.6,260,(.86,.94,1)); m.area((41.2,y,Z+2.6),(math.radians(90),0,math.radians(90)),11,4.6,260,(.86,.94,1))
        for x in np.arange(-35,36,10.0):
            for y in np.arange(-30,31,10.0): m.area((x,y,Z+1.7),(math.pi,0,0),8,8,60,(1,.86,.70)); m.area((x,y,Z+2.45),(0,0,0),7,7,46,(1,.90,.78))
        m.park(full=False); env.sky(**{**SUN,"sun":3.0}); return sc,None
    night=kind=="dusk"; m.walls(night); m.lit(night); m.cafe(night); m.park(night); m.city(night); m.hills()
    crowd=[(-3,-46),(-1.8,-46.6),(4,-52),(-15,-66),(8,-63),(9,-63.6),(-14,-70),(20,-51),(20.8,-51.4),(24,-46),(16.5,-47.5),(-4,-66),(2,-74),(-37,-66),(-36,-67),(12,-48),(-10,-43),(-69,-60),(-70,-30),(-68.5,4)]; people([(x,y,0) for x,y in(crowd if not night else crowd[:12])]+[(19,-35,Z),(24,-33.4,Z),(30.5,-34.6,Z),(-7.5,-21,Z),(9.6,-12.6,Z),(-12,-9.5,Z)])
    if kind=="open": interior(); people(IN); kid(); env.sky(**SUN); return sc,None
    m.slab(); m.rooftop(night); m.lattice(step=1.0); [m.eye(i,night=night) for i in range(11)]; m.deckabove(e=2.6 if night else 1.5,night=night); m.furnish(); m.columns(Z); m.arcs(Z)
    [m.globe(i,light=(6.0 if night else .8),warm=.75 if night else 0) for i in range(11)]
    if night:
        [m.area((x,y,Z+4.9),(0,0,0),12,12,260,(1,.80,.56)) for x in np.arange(-32,33,16.0) for y in(-28,-10,8,26)]; [m.area((x,y,Z+1.7),(math.pi,0,0),12,12,110,(1,.80,.58)) for x in np.arange(-32,33,16.0) for y in(-28,-10,8,26)]
        for x,y in((-16,-66),(6,-58),(20,-70),(42,-62),(-44,-56),(-69,-70),(-69,-50),(-69,-30),(-69,-10)): B=Boxes(); B.add((x,y,1.9),(.09,.09,3.8)); B.obj("pole",m.P_("blk2",(.03,.03,.03),.5)); B=Boxes(); B.add((x,y,3.85),(.34,.34,.14)); B.obj("pl",m.E_("pl",(1,.78,.5),18)); m.area((x,y,3.7),(0,0,0),.5,.5,130,(1,.74,.44))
        env.sky(sun_el=3,sun_az=200,sun=0.0,strength=.055,day=[(0.0,(.95,.54,.34)),(.07,(.70,.46,.50)),(.25,(.19,.28,.56)),(1.0,(.03,.075,.25))],cloud=(.60,.43,.47))
    else: env.sky(**SUN)
    return sc,None
def lin():
    for a in bpy.data.actions:
        for ly in a.layers:
            for st in ly.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation="LINEAR"
if __name__=="__main__": run(cams,scene,{"in":18,"sect":14,"weave1":10,"weave2":10,"dusk":14,"open":10},{"in":.75,"sect":.42,"weave1":.42,"weave2":.42,"open":.42,"dusk":1.2},sys.argv[1].split(","),os.environ.get("KOUT","../keys9"),"--test" in sys.argv,bounces=8,diffuse={"in":4,"sect":3,"dusk":3})
