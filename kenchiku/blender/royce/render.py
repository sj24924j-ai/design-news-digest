"""使い方: (k3d フォルダで) python royce/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
from render_expo import X
R=math.radians
def backdrop(lo,hi,e=.5,r=4):
    b=np.linspace(0,2*math.pi,60,endpoint=False); V=np.array([[(r*np.cos(q),r*np.sin(q),z) for q in b] for z in(-1,1.2,3.5)]); w=NT("bgw"); nz=w.n("TexNoise",{"Vector":w.n("NewGeometry").outputs["Position"],"Scale":1.1,"Detail":1.0}).outputs[0]; q=w.n("Emission",{"Color":w.ramp(nz,[(.35,lo),(.65,hi)]),"Strength":e}); w.t.links.new(q.outputs[0],w.out.inputs[0]); grid("bgg",V,w.m,wrap=True)
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.NIGHT=kind=="dusk"; m.begin(); random.seed(1); nm=max((k for k,s in cams.SHOTS.items() if s[0]==kind),key=cams.nkeys); n=cams.nkeys(nm); dark=lambda: env.sky(sun=0.0,strength=.02,clouds=False)
    if kind in("day","dusk","rose","stn"):
        m.land(); m.plantbldg(lit=kind=="dusk"); m.site(rose=kind!="stn")
        if kind!="stn": m.garden(); env.people([(-6,-17,0),(10,-12,0),(13,-11,0),(-20,-16,0),(-1,-25.5,0)] if kind!="rose" else [(.4,-47,0)])
        if kind in("day","stn"): m.station(lit=kind=="stn")
        if kind=="stn":
            t=m.train(3); y=m.SY+17.5
            for f in range(-1,n+2):
                s=f/kps; x=-207+44*(1-(1-min(1,max(0,s)/5.3))**2); t.location=(x,y,.18); t.keyframe_insert("location",frame=f+1)
            env.people([(-158,-128.6,1.1),(-163,-129.2,1.1),(-169,-128.8,1.1)])
        if kind=="dusk":
            env.sky(sun_el=10,sun_az=-150,sun=1.0,sun_col=(1,.66,.46),strength=.11,day=[(0.0,(1.0,.58,.36)),(.08,(.80,.50,.46)),(.28,(.26,.34,.60)),(1.0,(.04,.09,.30))],cloud=(.80,.52,.46)); [m.area((x,6.5,.5),(R(160),0,0),3,.3,500,(1,.80,.55)) for x in(-10,0,10,20)]; [m.area((x,10,5.6),(0,0,0),4,2,240,(1,.80,.55)) for x in(30,38,46,54)]
        else: env.sky(sun_el=46,sun_az=-145,sun=4.2,sun_col=(1,.95,.88))
        return sc,None
    if kind=="farm": m.farm(); dark(); return sc,None
    if kind=="pod": PM=m.farm(); [bpy.data.objects.remove(o) for o in list(sc.objects) if o.type=="EMPTY" and abs(o.location.x)<2.4 and o.location.y<4.0]; m.podhero(PM); m.area((-.9,-1.6,1.9),(R(48),0,R(-28)),.6,.6,30,(1,.95,.84)); m.area((1.4,.3,1.4),(R(30),R(65),0),.5,.5,16,(.85,.95,1)); dark(); return sc,None
    if kind=="plant": m.plant(); dark(); return sc,None
    if kind in("box","shop","hall"): m.hall(box=kind=="box",shop=kind=="shop",obj=kind=="hall"); kind=="box" and m.area((0,-4.2,4.2),(R(44),0,0),2,1,120,(1,.94,.84)); dark(); return sc,None
    if kind=="melt": m.melt(kps,n,smooth); m.area((-.9,1.0,1.0),(R(-44),R(-40),0),.9,.5,26,(1,.96,.90)); m.area((1.0,-.3,1.0),(R(15),R(46),0),.6,.9,9,(1,.82,.62)); backdrop((.14,.12,.10),(.55,.48,.40),.5); dark(); return sc,None
    if kind=="open": m.podopen(kps,n,smooth); m.area((-.6,.7,.8),(R(-41),R(-36),0),.6,.6,9,(1,.95,.87)); m.area((.7,-.5,.7),(R(28),R(44),0),.5,.5,2.6,(1,.86,.70)); backdrop((.06,.12,.04),(.34,.46,.20),.5)
    elif kind in("pour","mold"): (m.pour if kind=="pour" else m.demold)(kps,n,smooth); m.area((-.8,.9,.9),(R(-42),R(-38),0),.8,.5,14,(1,.97,.93)); m.area((.9,-.5,.8),(R(26),R(46),0),.6,.6,4,(.90,.95,1)); backdrop((.20,.22,.23),(.62,.66,.68),.5)
    elif kind=="top": m.topping(kps,n,smooth); m.area((-.6,.7,.8),(R(-41),R(-36),0),.6,.6,9,(1,.96,.90)); m.area((.7,-.5,.7),(R(28),R(44),0),.5,.5,2.6,(1,.88,.74)); backdrop((.20,.15,.10),(.60,.48,.34),.5)
    elif kind=="soft": m.soft(); m.area((-.6,-.5,.6),(R(48),R(-34),0),.5,.5,5.5,(1,.95,.88)); m.area((.5,.5,.5),(R(-40),R(40),0),.4,.4,5,(1,.88,.72)); backdrop((.10,.20,.42),(.66,.74,.80),.75)
    dark(); return sc,None
S={"day":12,"stn":12,"rose":14,"dusk":14,"melt":20,"farm":20,"pod":20,"open":20,"plant":24,"pour":18,"mold":18,"box":22,"top":18,"shop":22,"soft":20,"hall":24}
if __name__=="__main__": run(cams,scene,S,X,sys.argv[1].split(","),os.environ.get("KOUT","../keys18"),"--test" in sys.argv,bounces=6,diffuse={k:3 for k in("melt","farm","pod","open","plant","pour","mold","box","top","shop","soft","hall")})
