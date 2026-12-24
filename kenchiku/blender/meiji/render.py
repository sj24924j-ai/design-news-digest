"""使い方: (k3d フォルダで) python meiji/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model
from cams import smooth
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; night=kind=="night"
    if kind=="sauna": model.sauna(); env.sky(sun=0,strength=0.0005,clouds=False); return sc,None
    G=model.building(night); wk=model.walkway(night); E=model.trees(); model.site(night)
    if night:
        env.sky(sun=0,strength=0.055,day=[(0.0,(0.62,0.34,0.26)),(0.05,(0.34,0.24,0.32)),(0.20,(0.07,0.11,0.28)),(1.0,(0.010,0.018,0.07))],cloud=(0.16,0.14,0.22)); w=(1,0.66,0.34); P=model.loop(400); S=model.side(P,True)
        em=emit("strip",(1,0.62,0.28),9); [model.ribbon("led",P+np.array([0,0,0.06]),s*1.66,s*1.62,0.0,0.08,em,True,s>0) for s in(-1,1)]; [model.ribbon("led2",P,s*1.1,s*1.0,-0.64,-0.64,em,True,s<0) for s in(-1,1)]; t=np.linspace(0,2*math.pi,200,endpoint=False)
        for f in range(1,5): z=model.FH[f]; grid("ledf",np.stack([np.c_[model.oval(model.SL[f],t,-0.45),np.full(200,z-0.45)],np.c_[model.oval(model.SL[f],t,-0.62),np.full(200,z-0.45)]]),em,wrap=True)
        def pt(p,e,r=0.15): ld=bpy.data.lights.new("p","POINT"); ld.energy=e; ld.color=w; ld.shadow_soft_size=r; o=link(bpy.data.objects.new("p",ld)); o.location=p; o.visible_camera=False; o.visible_glossy=False
        [pt((P[i][0],P[i][1],3.0),150) for i in range(0,400,40)]; [pt((x,y,0.35),160) for x,y,z,h in model.treespots()[::3] if z==0]; [pt((-9+16.2*math.cos(a),.2+10.2*math.sin(a),2.2),190) for a in(0.5,1.5,2.5,3.6,4.6,5.6)]; [pt((26,y,z+2.8),260,.5) for z in model.FH[:4] for y in(-9,1,11)]
    else: env.sky(sun_el=44,sun_az=232,sun=4.8,sun_col=(1,0.94,0.86))
    if kind=="stack":
        for o in list(sc.objects):
            if o.name.startswith(("rlawn","rbench")): bpy.data.objects.remove(o)
        [bpy.data.objects.remove(o) for o in list(sc.objects) if o.name.startswith("plants") and len(o.data.vertices) and o.data.vertices[0].co.z>15.6 and o.data.vertices[0].co.x>18 and o not in [q for f in G for q in G[f]]]
    if kind=="stack":   # 床が1枚ずつ、上へ重なる
        lv={}; [lv.setdefault(o.name,(o,f)) for f in G for o in G[f]]; fl=[lv[k] for k in lv]; T0={0:0.0,1:0.75,2:1.55,3:2.35,4:3.15}; tr=[e for e in E if e.location.z>0.1]; wz=[(o,"w") for o in wk]+[(o,"w") for o in bpy.context.scene.objects if o.name.startswith("col")]; pe=[o for o in sc.objects if o.name.startswith("person") and o.location.z>0.2]
        def upd(t,fr):
            for o,f in fl: v=1-(1-min(1,max(0,(t-T0[f])/0.8)))**3; o.location.z=-(1-v)*(model.FH[f]+1.6 if f else 5.2); o.keyframe_insert("location",frame=fr)
            for o,_ in wz: v=1-(1-min(1,max(0,(t-0.3)/1.0)))**3; o.location.z=-(1-v)*6; o.keyframe_insert("location",frame=fr)
            for e in tr+pe:
                f=min(range(5),key=lambda k:abs(model.FH[k]-e.location.z)) if "f" not in e else e["f"]; e["f"]=f; v=smooth((t-T0[f]-0.7)/0.6)+1e-3; s=e.get("s",1.0); e.scale=(s*v,s*v,s*v); e.keyframe_insert("scale",frame=fr)
        for i in range(-1,cams.nkeys("C2")+1): upd(i/kps,i+1)
    if kind=="grow":   # 木が次々に育つ
        order=sorted(E,key=lambda e:e.location.x+0.4*e.location.y); 
        for j,e in enumerate(order):
            t0=0.1+1.75*j/len(order)
            for i in range(-1,cams.nkeys("E1")+1): u=min(1,max(0,(i/kps-t0)/0.55)); v=1-(1-u)**3+0.10*math.sin(u*math.pi); s=e["s"]*(v+1e-3); e.scale=(s*.82,s*.82,s); e.keyframe_insert("scale",frame=i+1)
    if kind in("stack","grow"):
        for a in bpy.data.actions:
            for ly in a.layers:
                for st in ly.strips:
                    for cb in st.channelbags:
                        for fc in cb.fcurves:
                            for k in fc.keyframe_points: k.interpolation="LINEAR"
    return sc,None
if __name__=="__main__": run(cams,scene,{"night":16,"sauna":20},{},sys.argv[1].split(","),os.environ.get("KOUT","../keys4"),"--test" in sys.argv,bounces=8)
