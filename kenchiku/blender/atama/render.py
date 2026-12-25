"""使い方: (k3d フォルダで) python atama/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model,statue
from cams import smooth
SUN=dict(sun_el=46,sun_az=-57,sun=4.8,sun_col=(1,0.94,0.86))
PEOPLE=[(-3.2,-57,0),(-2.4,-57.6,0),(2.7,-48.5,0),(-11.2,-96,0),(-10.6,-97,0),(11.0,-120,0),(4.5,-71,0),(-9.5,-9.0,0),(6.3,-10.5,0),(5.6,-11.0,0)]
def lin():
    for a in bpy.data.actions:
        for ly in a.layers:
            for st in ly.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation="LINEAR"
def field():
    st=statue.stone(); statue.buddha(model.ZB,st); model.lotus(st); model.altar(); s=plain("graystone",(0.27,0.27,0.262),0.75,noise=0.22,scale=1.5,bump=0.2); env.poly("deck",[(8.1*math.cos(math.pi/8+i*math.pi/4),8.1*math.sin(math.pi/8+i*math.pi/4)) for i in range(8)],model.ZP,s,thick=model.ZP+.3)
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; model.KIND=kind
    if kind in("field","rise"):
        field(); model.mountains(kind); model.woods(kind); hf=model.height; model.height=lambda x,y,k=1.0: hf(x,y)*0+0.9*np.sin(np.asarray(x)/57+1)*np.sin(np.asarray(y)/43)*np.clip((np.hypot(x,y)-110)/60,0,1)
        if kind=="field": model.ground(kind); model.height=hf; env.people([(-9.5,-11,0),(-8.8,-11.7,0),(6,-13,0)]); env.sky(**SUN); return sc,None
        model.height=hf; g=model.ground(kind); model.tunnel_and_wall(); co=np.empty(len(g.data.vertices)*3,np.float32); g.data.vertices.foreach_get("co",co); co=co.reshape(-1,3); r=np.hypot(co[:,0],co[:,1]); g.shape_key_add(name="full"); q=co.copy(); q[:,2]=np.where(r<112,-0.08+co[:,2]*0.0,co[:,2]); sk=g.shape_key_add(name="flat",from_mix=False); sk.data.foreach_set("co",q.ravel()); q2=co.copy(); w=np.clip((r-8)/70,0,1)**0.8; q2[:,2]=np.where(r<112,co[:,2]*(0.25+0.75*(1-w)),co[:,2]); 
        wall=[o for o in sc.objects if o.name.startswith(("rot","rim","tun","face","wl","wf","ws","rfloor","tf"))]
        for i in range(-1,cams.nkeys("F2")+1):
            t=i/kps; v=smooth((t-0.15)/1.7); h=smooth((t-0.95)/1.95)
            for o in wall: o.scale=(1,1,max(v,1e-3)) if not o.name.startswith("rfloor") else (1,1,1); o.location.z=-0.12*(1-v)-0.3*(v<0.01); o.keyframe_insert("scale",frame=i+1); o.keyframe_insert("location",frame=i+1)
            kb=g.data.shape_keys.key_blocks["flat"]; kb.value=1-h; kb.keyframe_insert("value",frame=i+1)
        lin(); env.sky(**SUN); return sc,None
    st=statue.stone(); statue.buddha(model.ZB,st); model.lotus(st); model.altar(); model.rotunda(kind); model.tunnel(); model.ground(kind)
    if kind not in("in","tun"): model.approach(kind); model.lantern(); model.mountains(kind); model.woods(kind)
    if kind in("day","sunset"): model.lavender(kind)
    if kind=="dayA": c=cams.cam("A1",cams.SHOTS["A1"][1]+1.4)[0]; model.lavender(kind,(c[0]-1,c[1]-4),11)
    if kind=="dayG": c=cams.cam("G1",cams.SHOTS["G1"][1]+0.3)[0]; model.lavender(kind,(c[0]+1.5,c[1]+3.5),10)
    if kind=="winter": model.snowcap()
    env.people(PEOPLE)
    if kind not in("in","tun"): model.fills_day()
    if kind=="winter": env.sky(sun_el=24,sun_az=-50,sun=3.4,sun_col=(1,0.88,0.76),strength=0.10,day=[(0.0,(0.74,0.80,0.88)),(0.10,(0.52,0.66,0.84)),(0.35,(0.22,0.40,0.70)),(1.0,(0.06,0.16,0.44))])
    elif kind=="sunset": env.sky(sun_el=14,sun_az=-28,sun=5.2,sun_col=(1,0.62,0.36),strength=0.115,day=[(0.0,(1.0,0.62,0.38)),(0.09,(0.88,0.60,0.50)),(0.30,(0.38,0.42,0.62)),(1.0,(0.08,0.13,0.34))],cloud=(1.0,0.68,0.52))
    elif kind in("in","tun"): env.sky(**{**SUN,"sun_el":60,"sun":6.5},strength=0.12); model.fills(kind)
    else: env.sky(**SUN)
    return sc,None
if __name__=="__main__": run(cams,scene,{"in":18,"tun":20,"rise":8,"winter":10},{"in":0.55,"tun":1.3},sys.argv[1].split(","),os.environ.get("KOUT","../keys5"),"--test" in sys.argv,bounces=8,diffuse={"in":3,"tun":3})
