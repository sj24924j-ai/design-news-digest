"""使い方: (k3d フォルダで) python gringrin/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
SUN=dict(sun_el=40,sun_az=-55,sun=4.4,sun_col=(1,0.94,0.85))
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.begin()
    if kind=="cloth": m.cloth(kps,cams.nkeys("C1"),smooth); lin(); m.park(); m.city(); env.sky(**SUN); return sc,None
    m.roof(); m.curbs(); m.walls(kind=="dusk"); m.deck(); m.park(kind=="dusk"); m.city(kind=="dusk"); m.green(); m.outpeople()
    if kind=="dusk": m.glow(); env.sky(sun_el=3,sun_az=200,sun=0.0,strength=0.055,day=[(0.0,(1.0,0.52,0.28)),(0.07,(0.76,0.46,0.46)),(0.25,(0.20,0.28,0.56)),(1.0,(0.03,0.075,0.25))],cloud=(0.65,0.44,0.46)); return sc,None
    m.garden(kind) if kind!="day" else None; m.flights(kps,cams.nkeys("D3"),smooth) if kind=="fly" else None; lin(); env.sky(**SUN); return sc,None
def lin():
    for a in bpy.data.actions:
        for ly in a.layers:
            for st in ly.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation="LINEAR"
if __name__=="__main__": run(cams,scene,{"in":18,"fly":14,"cloth":8,"dusk":14},{"in":0.85,"fly":0.85,"dusk":1.75},sys.argv[1].split(","),os.environ.get("KOUT","../keys8"),"--test" in sys.argv,bounces=8,diffuse={"in":4,"fly":3,"dusk":3})
