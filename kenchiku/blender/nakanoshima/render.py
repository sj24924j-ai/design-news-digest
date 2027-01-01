"""使い方: (k3d フォルダで) python nakanoshima/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
SUN=dict(sun_el=42,sun_az=-155,sun=4.4,sun_col=(1,.94,.86)); F2,F4,F5=m.F2,m.F4,m.F5
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.NIGHT=m.sp.NIGHT=kind=="dusk"; m.begin(); random.seed(1)
    if kind=="fly": m.fly(kps,106,smooth); lin(); env.sky(sun_el=44,sun_az=-150,sun=4.2); return sc,None
    if kind=="xray": m.xray(); env.sky(sun_el=48,sun_az=-160,sun=4.0); return sc,None
    if kind=="macro": m.macro(); env.sky(sun_el=40,sun_az=-20,sun=0.0,strength=.05); m.area((-1.3,-.55,1.1),(math.radians(62),0,math.radians(-66)),.35,.35,46,(1,.93,.84)); m.area((1.4,-1.0,-.4),(math.radians(100),0,math.radians(55)),1.2,1.2,7,(.7,.82,1)); return sc,None
    if kind=="in":
        m.interior(); m.ground(); m.city(); env.people([(-5.6,-2,F2),(-4.9,-2.5,F2),(1.0,3,F2),(5.8,9,F2),(-6.8,12,F2),(-.6,16,F2),(.2,16.3,F2),(6.6,-5,F2),(-3.2,24,F2),(3.5,27,F2),(-15,2,F2),(14,-14,F2),(3.5,-.9,F2+10.6),(4.15,2.4,F2+12.55),(-5.9,6,F4+4.1),(-5.9,2.4,F4+6.2),(0,8,F4),(6.5,11,F4),(-7.4,7.6,F4),(29.2,7.9,F4),(28.6,11.4,F4),(28.1,11.9,F4),(-20,9,F4),(-6.4,-5,F5),(2,20,F5),(3,20.4,F5)],seed=11); env.sky(**{**SUN,"sun":3.0}); return sc,None
    m.box(); m.base(); m.ground(); m.city()
    env.people([(-25,-39.5,4.0),(-21.5,-43,2.3),(-22.3,-43.2,2.3),(-27,-50,0),(-15,-50,0),(-14,-50.6,0),(-35,-30,F2),(-34,-29,F2),(-33,-5,F2),(-36,10,F2),(-35,20,F2),(-34.2,20.4,F2),(-10,-31,F2),(4,-33,F2),(18,-30,F2),(-10,45.5,0) if 0 else (-12,55,0),(6,54.6,0),(7,54.4,0),(-50,-48,0),(-49,-46.5,0),(-50,4,0),(-49.2,4.6,0),(-29,-20,F2),(50,-10,0)])
    if kind=="dusk":
        for x,y in((-46,-48),(-20,-50),(10,-50),(40,-50),(-50,-20),(-50,14),(-50,46),(50,-20),(50,20)): B=Boxes(); B.add((x,y,2.2),(.09,.09,4.4)); B.obj("pole",m.dk()); B=Boxes(); B.add((x,y,4.45),(.5,.5,.12)); B.obj("pl",m.E_("pl",(1,.80,.55),16)); m.area((x,y,4.3),(0,0,0),.5,.5,240,(1,.78,.5))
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
if __name__=="__main__": run(cams,scene,{"in":18,"fly":8,"xray":10,"macro":16,"dusk":14,"day":8},{"in":.9,"fly":.42,"xray":.3,"macro":.9,"dusk":1.2,"day":.55},sys.argv[1].split(","),os.environ.get("KOUT","../keys11"),"--test" in sys.argv,bounces=8,diffuse={"in":4,"dusk":3})
