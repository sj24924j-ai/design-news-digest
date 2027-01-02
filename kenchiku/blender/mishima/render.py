"""使い方: (k3d フォルダで) python mishima/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
SUN=dict(sun_el=40,sun_az=-118,sun=4.4,sun_col=(1,.94,.86)); D=cams.dz
ON=[(.45,-137),(-.35,-133.5),(-.45,-121),(.4,-112),(-.05,-111.2),(.45,-97),(-.4,-78),(.35,-66),(.4,-52),(-.4,-49),(.45,-21),(-.45,-10),(.4,6),(-.35,22),(.4,41),(-.4,55),(.42,83),(-.4,98),(.4,126),(-.4,139),(-.4,161),(.4,177)]
def on(P): return [(x,y,D(y)) for x,y in P]
PZ=[(-9,-211,0),(-10,-211.6,0),(6,-215,0),(11,-210,0),(11.9,-210.4,0),(-20,-228,0),(-14,-240,0),(24,-232,0),(1,-236,0),(2,-237,0),(-3,-251,0),(30,-246,0),(8,212,0),(-7,218,0),(3,228,0),(18,-252,0),(-28,-214,0),(-27.2,-214.5,0)]+[(4.5+random.Random(k).uniform(-20,14),-228+random.Random(k+50).uniform(-16,15),0) for k in range(20)]
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.NIGHT=m.sp.NIGHT=kind=="dusk"; m.begin(); random.seed(1)
    if kind=="hana":
        m.garden(); env.people([(-1.6,-1.0,0),(-1.0,-.6,0),(1.5,3.5,0),(.9,8.5,0),(-1.2,10.5,0),(2.1,-4.0,0)]); env.sky(sun_el=52,sun_az=-60,sun=4.2,strength=.20); return sc,None
    m.land(); m.trees(); m.bridge(); m.plaza(); m.road(); m.town()
    if kind=="dusk":
        env.people(on([(-.4,-52),(.42,-49),(-.4,-22),(.4,10),(-.35,40),(.4,90)])+PZ); lg=Boxes()
        for y in range(-200,201,5): [lg.add((s*1.06,y,D(y)+1.13),(.05,.30,.05)) for s in(-1,1)]
        lg.obj("ledl",m.E_("ledl",(1,.72,.40),9.0))
        for e in(-1,1):
            for s in(-1,1): m.area((s*9,e*200-e*6,.5),(math.radians(160 if e<0 else -160),0,0),2,2,5200,(1,.80,.58))
        env.sky(sun_el=4,sun_az=200,sun=.35,sun_col=(1,.50,.25),strength=.060,day=[(0.0,(1.0,.50,.25)),(.06,(.86,.48,.38)),(.22,(.28,.32,.56)),(1.0,(.04,.085,.27))],cloud=(.80,.48,.42)); return sc,None
    env.people(on(ON)+PZ)
    if kind=="shin": m.shinkansen()
    if kind=="bld": m.building()
    env.sky(**SUN); return sc,None
if __name__=="__main__": run(cams,scene,{"day":10,"shin":10,"bld":10,"hana":16,"dusk":14},{"day":.45,"shin":.45,"bld":.45,"hana":.7,"dusk":1.1},sys.argv[1].split(","),os.environ.get("KOUT","../keys13"),"--test" in sys.argv,bounces=7,diffuse={"day":3,"shin":3,"bld":3,"dusk":3,"hana":4})
