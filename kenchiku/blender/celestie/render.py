"""使い方: (k3d フォルダで) python celestie/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
from render_expo import X
SUN=dict(sun_el=52,sun_az=-118,sun=4.2,sun_col=(1,.95,.88))
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; nt=kind in("night","dusk","gnight"); m.NIGHT=nt; m.begin(); random.seed(1); m._O[0]=m.outline(); nm=max((k for k,s in cams.SHOTS.items() if s[0]==kind),key=cams.nkeys); n=cams.nkeys(nm)
    if kind=="tiles": m.tiles(kps,n,smooth); env.sky(sun_el=40,sun_az=-120,sun=2.6,clouds=False); return sc,None
    if kind in("pud","bur","toa"):
        m.tabletop(); z=0
        if kind=="pud": m.pudding((0,0,0)); m.spoon(.13,-.06,0,2.2); m.cup((-.13,.15,0))
        if kind=="bur": m.burger((0,0,0)); m.cup((.19,.16,0))
        if kind=="toa": m.toast((0,.02,0)); m.cup((.19,.13,0)); m.spoon(-.20,-.06,0,1.3)
        env.poly("bg",[(-6,-6),(6,-6),(6,6),(-6,6)],-.72,m.terrazzo()); b=np.linspace(0,2*math.pi,60,endpoint=False); V=np.array([[(5*np.cos(q),5*np.sin(q),z) for q in b] for z in(-.72,1.2,3.5)]); w=NT("bgw"); g=w.n("SeparateXYZ",{0:w.n("NewGeometry").outputs["Position"]}); nz=w.n("TexNoise",{"Vector":w.n("NewGeometry").outputs["Position"],"Scale":.9,"Detail":1.0}).outputs[0]; c=w.mix(w.math("GREATER_THAN",g.outputs[2],-.1),(.16,.12,.085),w.ramp(nz,[(.35,(.13,.20,.10)),(.5,(.42,.50,.34)),(.65,(.80,.86,.84))])); e=w.n("Emission",{"Color":c,"Strength":.75}); w.t.links.new(e.outputs[0],w.out.inputs[0]); grid("bgg",V,w.m,wrap=True)
        m.area((-1.3,.9,1.1),(0,math.radians(-52),math.radians(-30)),1.3,1.3,42,(1,.97,.92)); m.area((.9,-.9,1.2),(math.radians(30),math.radians(35),0),1.0,1.0,9,(1,.88,.74)); env.sky(sun=0.0,strength=.02,clouds=False); return sc,None
    if kind in("in1","in2"):
        m.roof(); m.walls(); m.curtain(); m.garden(); m.around(cars=False); m.first(people=kind=="in1"); m.second(people=kind=="in2"); env.sky(sun_el=40,sun_az=-130,sun=3.6,sun_col=(1,.93,.84)); return sc,None
    R=m.roof(); cut=kind=="lift"; m.walls(); m.curtain(); m.garden(lights=kind in("night","gnight"),skip=(0,4,6) if kind in("gard","gnight") else ()); m.around(); m.first(people=kind not in("day",)); m.second(people=kind not in("day",))
    if kind in("day","gard"): env.people([(-20.5,-8.5,0),(-13.4,6,0),(16,-11,0),(2.6,-10.6,0)])
    if kind=="lift": env.people([(-13.4,6,0)])
    if kind in("fall","lift"):
        e=link(bpy.data.objects.new("rf",None)); [setattr(o,"parent",e) for o in R]; r=m.roofgrid()
        for o in R:   # 布のように波うつ形
            if kind=="lift": continue
            o.shape_key_add(name="b"); k=o.shape_key_add(name="w"); 
            for v,q in zip(o.data.vertices,k.data):
                x,y,z=v.co; q.co=(x*.93,y*.93,7.6+(z-7.6)*.62+.85*math.sin(x*.42+y*.23+.6)+.55*math.sin(y*.50-x*.21+2)+.25*math.sin(x*.9+y*.7))
            for i in range(-1,n+2): t=i/kps; k.value=max(-.12,(1-smooth((t-.3)/1.9))+(-.10*math.sin((t-2.2)*7)*math.exp(-(t-2.2)*3) if t>2.2 else 0)); k.keyframe_insert("value",frame=i+1); k.slider_min=-1
        for i in range(-1,n+2):
            t=i/kps
            if kind=="fall": q=1-smooth(t/2.25); e.location=(1.2*math.sin(t*2.1)*q,.8*math.cos(t*1.7)*q,17*q**1.15); e.rotation_euler=((.60+.10*math.sin(t*2.4))*q,(-.60+.12*math.cos(t*1.9))*q,.10*q)
            else: q=smooth((t-.3)/1.5); e.location=(5*q,7*q,24*q)
            e.keyframe_insert("location",frame=i+1); e.keyframe_insert("rotation_euler",frame=i+1)
    if kind=="lift":
        for o in list(sc.objects):
            if o.name.split(".")[0] in("w2","w2a","w2b"): bpy.data.objects.remove(o)
        env.sky(**SUN); return sc,None
    if nt:
        for a in(.25,.7,1.2): m.area((*m.rb(a,m.RG+1.5),3.5),(0,0,0),1.6,1.6,80,(1,.76,.48))
        for x,y in((-8.5,-2.0),(-4.4,-4.0),(-6.2,-6.2)): m.area((x,y,.25),(math.pi,0,0),.5,.5,26 if kind!="dusk" else 14,(1,.86,.62))
        if kind!="dusk": env.people([(-20,-9.5,0),(3.2,-10.8,0)]); env.sky(sun_el=20,sun_az=-120,sun=.10,sun_col=(.6,.7,1),strength=.05,day=[(0,(.20,.22,.38)),(.2,(.07,.12,.32)),(1,(.012,.03,.13))],cloud=(.15,.18,.30))
        else: env.sky(sun_el=12,sun_az=-150,sun=1.2,sun_col=(1,.66,.46),strength=.11,day=[(0.0,(1.0,.58,.36)),(.08,(.80,.50,.46)),(.28,(.26,.34,.60)),(1.0,(.04,.09,.30))],cloud=(.80,.52,.46))
    else: env.sky(**SUN)
    return sc,None
S={"day":12,"fall":12,"lift":12,"tiles":12,"in1":22,"in2":20,"pud":20,"bur":20,"toa":18,"night":14,"gnight":16,"gard":14,"dusk":14}
if __name__=="__main__": run(cams,scene,S,X,sys.argv[1].split(","),os.environ.get("KOUT","../keys16"),"--test" in sys.argv,bounces=6,diffuse={"in1":4,"in2":4,"pud":3,"bur":3,"toa":3})
