"""使い方: (k3d フォルダで) python acros/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
SUN=dict(sun_el=46,sun_az=-62,sun=4.4,sun_col=(1,.94,.86)); Z=m.N*m.FH+.08
TOP=[(-7.5,38.8,Z),(-6.9,38.9,Z),(11.6,37.5,Z),(12.4,37.9,Z),(-13,36,Z),(13,31,Z),(-3.2,28,Z) if 0 else (-15,30,Z)]
def on(s,t,u): a,b=m.flight(s,t); p=a+(b-a)*u; return (float(p[0]),float(p[1]),float(a[2]+math.ceil(u*m.NS+.01)*m.FH/m.NS))
UP=[on(0,t,u) for t,u in((0,.4),(2,.7),(4,.50),(4,.58),(4,.9),(7,.3),(9,.5),(12,.4))]+[on(1,t,u) for t,u in((1,.5),(4,.3),(8,.6),(11,.7))]
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.NIGHT=m.sp.NIGHT=kind=="dusk"; m.begin(); random.seed(1)
    if kind=="step": m.stepping(kps,cams.nkeys("C2"),smooth); env.sky(**{**SUN,"sun_az":-75}); return sc,None
    if kind=="cut": m.cutaway(kps,cams.nkeys("C3"),smooth); env.sky(sun_el=40,sun_az=-140,sun=4.2); return sc,None
    if kind=="atrium":
        m.atrium(); r=random.Random(4); P=[(r.uniform(-6,14),r.uniform(-8,20),0) for _ in range(15)]
        for z,ri in((5.2,13.6),(10.4,14.5),(15.6,15.4)):
            for _ in range(7): a=math.radians(r.uniform(95,245)); q=ri+r.uniform(.2,2.4); P.append((m.CX+q*math.cos(a),m.CY+q*math.sin(a),z))
        env.people([p for p in P if math.hypot(p[0]-7,p[1]+14)>4.5 and not(10.5<p[0]<14 and -11<p[1]<2.5 and p[2]==0)],seed=8); env.sky(sun_el=46,sun_az=62,sun=3.2); return sc,None
    if kind=="hall": m.hall(); env.people([(-2.2,12.3,.96)],seed=3); env.sky(sun=0.0,strength=.01,clouds=False); return sc,None
    m.building(); m.planting(0.0 if kind=="young" else 1.0,near=kind in("near","climb"),thin=kind=="climb"); m.ground(); m.city(); m.park(.62 if kind=="young" else 1.0,1400 if kind in("near","climb") else 2600); m.eb.cars(m.CARS); env.people(m.PARK+m.NORTH+UP+TOP)
    if kind=="dusk":
        for x,y in((-9,-74),(14,-74),(-24,-62),(30,-62),(-9,-48),(14,-48),(-40,-80),(44,-84)): B=Boxes(); B.add((x,y,1.9),(.09,.09,3.8)); B.obj("pole",m.nk.dk()); B=Boxes(); B.add((x,y,3.9),(.42,.42,.30)); B.obj("pl",m.E_("pl",(1,.80,.55),14)); m.area((x,y,3.7),(0,0,0),.5,.5,260,(1,.78,.5))
        env.sky(sun_el=24,sun_az=-70,sun=.55,sun_col=(.80,.72,.80),strength=.115,day=[(0.0,(.98,.56,.34)),(.07,(.74,.48,.48)),(.25,(.21,.30,.56)),(1.0,(.03,.075,.25))],cloud=(.66,.46,.47))
    elif kind=="climb": m.area((27,-22,27),(math.radians(-38),0,0),16,8,2600,(.95,.97,1.0)); env.sky(**SUN)
    elif kind=="north":
        import bmesh; o=bpy.data.objects["pk"]; bm=bmesh.new(); bm.from_mesh(o.data); V=[v for v in bm.verts if -62<v.co.x<-34 and 62<v.co.y<80]; print("木を消す",len(V))   # カメラのすぐ横の木
        bmesh.ops.delete(bm,geom=V,context="VERTS"); bm.to_mesh(o.data); bm.free()
        env.sky(sun_el=38,sun_az=66,sun=4.2,sun_col=(1,.94,.86))
    else: env.sky(**SUN)
    return sc,None
if __name__=="__main__": run(cams,scene,{"day":9,"young":9,"near":12,"climb":14,"north":9,"step":10,"cut":14,"atrium":22,"hall":24,"dusk":14},{"day":.6,"young":.6,"near":1.05,"climb":1.25,"north":.5,"step":.35,"cut":.42,"atrium":.7,"hall":.7,"dusk":1.2},sys.argv[1].split(","),os.environ.get("KOUT","../keys14"),"--test" in sys.argv,bounces=7,diffuse={"atrium":4,"hall":4,"near":4})
