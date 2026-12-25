"""使い方: (k3d フォルダで) python ebetsu/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
SUN=dict(sun_el=36,sun_az=-52,sun=4.6,sun_col=(1,0.92,0.82))
IN=[(-3.0,10.2,0),(4.6,14.9,0),(-4.7,19.6,0),(3.9,24.2,0),(-10.2,14.6,0),(10.0,22.0,0),(9.2,12.2,0),(-9.3,24.5,0),(-3.4,29.5,0),(1.4,30.4,0),(-10,4.6,3.93),(8,35.2,3.93),(-9.5,22.5,3.93),(10,16.3,3.93),(5.2,8.0,0)]
OUT=[(1.0,-3.2,0),(-1.2,-4.6,0),(-8.5,-3.5,0),(17.5,-4.4,0),(29,-3.2,0),(-34,-3.6,0),(-33,-4.4,0),(50,-4,0),(-55,-3.9,0),(6.5,-9.5,-.06)]
def boxes(kps):
    """大きな1つの建物が、3つに分かれてずれる。"""
    X=dict(A=(-56,-34),B=(-34,-12),C=(-12,16),D=(16,36),E=(36,58)); T=dict(A=0,B=0,C=1,D=2,E=2)
    for k,(x0,x1,y0,y1,h,_) in m.HOUSES.items():
        m.shell(k,lit=False) if k!="C" else m.shell("C"); obs=[o for o in bpy.context.scene.objects if o.type=="MESH" and o.name.split(".")[0].startswith(k) and o.name.split(".")[0][1:] in("f","fG","fF","r","rG","rF","b","bG","bF","l","lG","lF","roof","cop","fI","rI","bI","lI")]
        a,b=X[k]
        for o in obs:
            co=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get("co",co); q=co.reshape(-1,3).copy(); u=(q[:,0]-x0)/(x1-x0); v=(q[:,1]-y0)/(y1-y0); rz=m.roofz(np.clip(q[:,0],x0,x1),np.clip(q[:,1],y0,y1),m.HOUSES[k]); q[:,0]=a+(b-a)*u; q[:,1]=4+36*v; q[:,2]=q[:,2]*9.5/rz; o.shape_key_add(name="full"); sk=o.shape_key_add(name="one",from_mix=False); sk.data.foreach_set("co",q.ravel())
            kb=o.data.shape_keys.key_blocks["one"]
            for i in range(-1,cams.nkeys("C2")+1): t=i/kps; kb.value=1-smooth((t-1.15-.10*T[k])/1.7); kb.keyframe_insert("value",frame=i+1)
def lin():
    for a in bpy.data.actions:
        for ly in a.layers:
            for st in ly.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation="LINEAR"
def town(night):
    """まわりの住宅街（架空）。"""
    r=random.Random(31); W=Boxes(); G=Boxes(); V=[];F=[]; C=[]
    for gx in range(-26,27):
        for gy in range(-22,24):
            x,y=gx*17+r.uniform(-3,3),gy*17+r.uniform(-3,3)
            if (abs(x)<125 and -95<y<225) or r.random()<.22: continue
            w,d,h=r.uniform(8,12),r.uniform(7,10),r.choice((3.2,5.6,5.8)); a=r.choice((0,math.pi/2))+.08; R=Matrix.Rotation(a,3,'Z'); W.add((x,y,h/2),(w,d,h),rot=a,col=(r.random(),0,0,1)); k=len(V); t=r.uniform(.8,2.2); V+=[tuple(R@Vector(q)+Vector((x,y,0))) for q in((-w/2-.4,-d/2-.4,h),(w/2+.4,-d/2-.4,h),(w/2+.4,d/2+.4,h),(-w/2-.4,d/2+.4,h),(-w/2-.4,0,h+t),(w/2+.4,0,h+t))]; F+=[(k,k+1,k+5,k+4),(k+2,k+3,k+4,k+5),(k+1,k+2,k+5),(k+3,k,k+4)]; C+=[(r.random(),0,0,1)]*4
            [G.add(tuple(R@Vector((q*w*.27,-s*(d/2+.02),z))+Vector((x,y,0))),(1.7,.06,1.2),rot=a,col=(1 if r.random()<.4 else 0,0,0,1)) for s in(-1,1) for q in(-1,1) for z in((1.5,) if h<4 else(1.5,4.2))]
    n=NT("tw"); c=n.ramp(n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0],[(0,(0.50,0.48,0.44)),(.4,(0.36,0.33,0.29)),(.7,(0.55,0.54,0.52)),(1,(0.25,0.22,0.20))]); n.bsdf(color=c,rough=.8); W.obj("tw",n.m)
    n=NT("tr"); c=n.ramp(n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0],[(0,(0.05,0.05,0.055)),(.5,(0.15,0.06,0.045)),(1,(0.07,0.10,0.13))]); n.bsdf(color=c,rough=.6); mesh_obj("trf",V,F,n.m,col=C)
    n=NT("tg"); r0=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; n.bsdf(color=(0.02,0.025,0.03),rough=.1,emit=(1,.62,.3),estr=n.math("MULTIPLY",r0,2.2 if night else 0.0)); n.m.cycles.emission_sampling="NONE"; G.obj("tg",n.m)
    env.forest([(x,y) for x,y in m.spots(420,-430,430,-360,390,14,7) if not(abs(x)<112 and -92<y<222)],22,(6,11),900,3)
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.begin(); m._S.clear()
    if kind=="in":
        m.shell("C",clear=True); m.hall(); m.site(False); env.people(IN); m.woods(kind); m.leaves(7000,-16,16,43.2,75); env.sky(**{**SUN,"sun_el":30,"sun_az":35,"sun":3.2},strength=0.16)
        m.area((0,43.5,2.2),(math.radians(90),0,0),25,3.6,260,(0.86,0.93,1)); m.area((0,-.6,3.4),(math.radians(-90),0,0),22,6,420,(0.86,0.93,1)); return sc,None
    m.site()
    if kind=="split": boxes(kps); lin()
    else: m.shell("C"); m.bricks(); m.sign(); m.outside(); m.hall(); env.people(OUT+(IN if kind!="day" else IN[:0]))
    r=random.Random(7); C=[]
    for x in range(-22,23):
        for y,p in((-17,.55),(-22.3,.45),(-38,.6),(-43.3,.5)):
            X=x*2.7+1.35
            if r.random()<p and not(y>-30 and -29<X<33): C.append((X,y,r.choice((0,math.pi))))
    m.cars(C)
    m.woods(kind); m.wood(m.spots(30,-100,-80,-40,50,9,7)+m.spots(30,84,110,8,60,8,7),8,n=3000); env.people([(-16,m.PATHY(-16)+.6,0),(-17,m.PATHY(-17)-.3,0),(19,m.PATHY(19),0)])
    if kind=="wood": m.leaves(9000,-22,24,43.4,82)
    else: town(kind=="dusk")
    if kind=="dusk": env.sky(sun_el=3,sun_az=200,sun=0.0,strength=0.062,day=[(0.0,(1.0,0.50,0.24)),(0.07,(0.80,0.46,0.42)),(0.25,(0.22,0.28,0.54)),(1.0,(0.035,0.075,0.24))],cloud=(0.75,0.45,0.42))
    elif kind=="wood": env.sky(**{**SUN,"sun_el":38,"sun_az":42,"sun":5.2},strength=0.17)
    else: env.sky(**SUN)
    return sc,None
if __name__=="__main__": run(cams,scene,{"in":20,"split":8,"dusk":14,"wood":10},{"in":0.95,"dusk":1.35},sys.argv[1].split(","),os.environ.get("KOUT","../keys6"),"--test" in sys.argv,bounces=8,diffuse={"in":4,"dusk":3})
