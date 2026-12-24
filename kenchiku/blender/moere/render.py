"""使い方: (k3d フォルダで) python moere/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; model.park(kind,kps if kind=="spray" else None); SUN=dict(sun_el=36,sun_az=218,sun=5.0,sun_col=(1,0.93,0.84))
    if kind=="under": model.section(); ld=bpy.data.lights.new("fill","AREA"); ld.size=16; ld.energy=5200; ld.color=(1,0.86,0.68); o=link(bpy.data.objects.new("fill",ld)); o.location=(4,-349,-9); o.rotation_euler=(math.pi/2,0,0); o.visible_camera=False
    if kind=="winter": env.sky(sun_el=20,sun_az=230,sun=3.0,sun_col=(1,0.88,0.76),strength=0.10,day=[(0.0,(0.74,0.80,0.88)),(0.10,(0.52,0.66,0.84)),(0.35,(0.22,0.40,0.70)),(1.0,(0.06,0.16,0.44))])
    elif kind=="sunset": env.sky(sun_el=13,sun_az=212,sun=6.0,sun_col=(1,0.60,0.32),strength=0.115,day=[(0.0,(1.0,0.60,0.34)),(0.09,(0.86,0.58,0.46)),(0.30,(0.36,0.42,0.60)),(1.0,(0.07,0.13,0.32))],cloud=(1.0,0.66,0.48))
    elif kind=="clay": env.sky(sun_el=24,sun_az=200,sun=4.2,sun_col=(1,0.88,0.72),strength=0.030,clouds=False,day=[(0.0,(0.42,0.40,0.38)),(0.10,(0.40,0.38,0.36)),(0.35,(0.30,0.29,0.28)),(1.0,(0.22,0.21,0.21))])
    else: env.sky(**SUN)
    if kind not in("clay","under"):
        rng=random.Random(3); P=[(TET[0]+x,TET[1]+y,0.15) for x,y in((-20,-30),(-19,-31.2),(24,-22),(33,6))]+[(FUN[0]+27.9*math.cos(a),FUN[1]+27.9*math.sin(a),0.1) for a in(0.4,0.46,1.3,2.0,2.05,2.9,3.3,4.1,5.0)]+[(PYR[0]+x,PYR[1]+y,1.0) for x,y in((-30,-32),(-28.8,-32.5),(12,-33),(30,-30))]+[(x,y,52.2) for x,y in((1.9,4.25),(2.8,3.75),(-3.9,2.3))]+[(40*math.cos(a)*r,40*math.sin(a)*r,model.hz(40*math.cos(a)*r,40*math.sin(a)*r)+0.3) for a,r in((-2.234,1.5),(-2.234,2.4),(-2.234,2.45),(-0.61,2.0))]; env.people(P); [e.rotation_euler.__setitem__(2,2.56+0.35*math.sin(e.location.x*9)) for e in bpy.data.objects if e.name.startswith('person') and e.location.z>51]; model.lawn([(34,-292,13,70000),(195,-246,13,60000),(-14,-287,12,60000),(206,-248,12,55000)]) if kind=='day' else None
    return sc,None
from model import TET,FUN,PYR
if __name__=="__main__":
    run(cams,scene,{"spray":10,"under":12},{},sys.argv[1].split(","),os.environ.get("KOUT","../keys3"),"--test" in sys.argv)
