"""使い方: (k3d フォルダで) python shinpuhkan/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
SUN=dict(sun_el=57,sun_az=157,sun=4.4,sun_col=(1,.94,.86))
CROWD=[(-5.6,8,0),(-4.4,16,0),(-4.9,16.6,0),(-3.6,-8,0),(1.5,-6,0),(2.1,-6.4,0),(18,18.5,0),(30,24.5,0),(41,24.2,0),(41.8,24.4,0),(58,15,0),(57.6,9,0),(47,5.6,0),(46.2,5.9,0),(51,10.6,0),(30.5,17.1,0),(19.7,28.2,0),(12,42.8,0),(27,43,0),(6,53,0),(-24,49.5,0),(81,12,0),(66,12,0),(13,-17,0)]
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.NIGHT=kind=="dusk"; m.begin(); random.seed(1)
    if kind=="kumi": m.kumi(kps,100,smooth); env.sky(sun_el=46,sun_az=-140,sun=4.0); return sc,None
    if kind=="sect": m.section(); env.people([(14,2.2,.1),(22,2.4,.1),(30.6,2.0,.1),(45,2.3,.1),(-9.5,4,-11.3),(-8.2,6,-11.3),(3,3.2,-11.5),(4,3.6,-11.5),(12,3.0,-11.5),(19,4,-11.5),(28,3,-11.5),(41,3.4,-11.5)]); env.sky(**{**SUN,"sun_az":-70,"sun_el":38}); return sc,None
    if kind=="old": m.old(False); m.olden(); env.people([(-9,30,0),(-10,31,0),(-12,38,0),(3,47,0),(-7.5,14,0),(12,46,0),(-14,20,0)]); env.sky(**SUN); return sc,None
    m.ground(); m.old(); m.newb(); m.garden(); m.street(); m.city(); m.hills()
    if kind=="dusk":
        env.people([(18,18.5,0),(30,24.5,0),(41,24.2,0),(41.8,24.4,0),(57.4,15,0),(47.5,5.2,0),(48.3,5.0,0),(51,10.6,0),(55.5,6.6,0)])
        for x,y in((29,14),(36,16),(45,14),(50,17),(33,10),(41,8.6),(25.5,11.5)): m.area((x,y,.7),(math.pi,0,0),.5,.5,170,(1,.72,.42))
        [m.area((23.0,y,4.3),(math.radians(-78),0,math.radians(90)),.6,.6,90,(1,.72,.44)) for y in(3,11,19)]
        env.sky(sun_el=3,sun_az=200,sun=0.0,strength=.055,day=[(0.0,(.95,.54,.34)),(.07,(.70,.46,.50)),(.25,(.19,.28,.56)),(1.0,(.03,.075,.25))],cloud=(.60,.43,.47))
    else: env.people(CROWD); env.sky(**SUN)
    return sc,None
if __name__=="__main__": run(cams,scene,{"sect":14,"kumi":10,"dusk":16,"day":10,"old":8},{"sect":.25,"kumi":.42,"dusk":1.1,"day":.62,"old":.42},sys.argv[1].split(","),os.environ.get("KOUT","../keys10"),"--test" in sys.argv,bounces=7,diffuse={"sect":3,"dusk":3,"day":3})
