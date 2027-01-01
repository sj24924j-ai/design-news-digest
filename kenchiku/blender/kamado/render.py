"""使い方: (k3d フォルダで) python kamado/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
SUN=dict(sun_el=46,sun_az=-128,sun=4.4,sun_col=(1,.94,.86)); INP=[(19.9,-9.6,.02),(16.5,-5.4,.02),(26.0,-9.0,.02),(23.9,-8.6,.02)]; X,Y=m.J[0]+m.TB[0],m.J[1]+m.TB[1]
CROWD=[(.9,9.4,0),(1.6,9.7,0),(4.4,-1.5,0),(7.0,-7.6,0),(7.8,-7.9,0),(-6,1,0),(3.6,-13,0),(-3.0,-17.4,0),(1.2,-19,0),(1.9,-18.8,0),(12.8,-1.4,0),(33.4,-3.4,.05),(33.8,-2.7,.05),(1.4,-31.5,-3.0),(-1.9,-35.6,-4.8),(-1.0,-36.2,-5.0),(2.0,-41.0,-7.2)]
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.NIGHT=m.sp.NIGHT=kind=="dusk"; m.SEASON={"haru":"haru","aki":"aki","dusk":"dusk"}.get(kind,"day"); m.begin(); random.seed(1)
    if kind=="mt": m.mount(); env.sky(sun_el=38,sun_az=-110,sun=4.4,sun_col=(1,.95,.88)); return sc,None
    if kind=="cut":
        m.env.poly("fl",[(-900,-900),(900,-900),(900,900),(-900,900)],-.28,m.P_("stg",(.62,.60,.57),.8)); m.jroom(); m.omamori(); m.jroof(8.5,False); env.people([(X+2.35*math.cos(a),Y+2.35*math.sin(a),.02) for a in(.3,1.35,2.4,3.5,4.3,5.3)]+[(23.4,-3.4,.02),(24.4,-8.4,.02)]); env.sky(sun_el=52,sun_az=-140,sun=2.6,strength=.13); return sc,None
    if kind=="in": env.people(INP+CROWD); m.site(); env.sky(**{**SUN,"sun":2.4}); m.area((m.J[0]-m.HX+.2,m.J[1],1.5),(math.radians(90),0,math.radians(-90)),9,2.6,170,(.92,.96,1)); return sc,None
    env.people(CROWD+INP); m.site()
    if kind=="dusk":
        for x,y in m.MAPLE+[(16.3,-14.8),(13,2),(12,-15),(30,4)]: m.area((x+.8,y-1.2,.25),(math.pi,0,0),.6,.6,420,(1,.66,.34))
        for x,y in((-5,3),(5,3)): m.area((x,y,.3),(math.radians(128),0,0),1.2,.6,300,(1,.76,.46))
        env.sky(sun_el=3,sun_az=200,sun=0.0,strength=.055,day=[(0.0,(.95,.54,.34)),(.07,(.70,.46,.50)),(.25,(.19,.28,.56)),(1.0,(.03,.075,.25))],cloud=(.60,.43,.47))
    else: env.sky(**SUN)
    return sc,None
if __name__=="__main__": run(cams,scene,{"in":18,"cut":12,"mt":8,"dusk":16,"day":10,"haru":10,"aki":10},{"in":1.0,"cut":.34,"mt":.5,"dusk":1.2,"day":.62,"haru":.58,"aki":.62},sys.argv[1].split(","),os.environ.get("KOUT","../keys12"),"--test" in sys.argv,bounces=8,diffuse={"in":4,"dusk":3,"day":3})
