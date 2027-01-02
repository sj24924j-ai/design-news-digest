"""使い方: (k3d フォルダで) python koe/render.py <カット,…> [--test]"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,cams,model as m
from cams import smooth
from render_expo import X
def backdrop(lo,hi,e=.5):
    b=np.linspace(0,2*math.pi,60,endpoint=False); V=np.array([[(4*np.cos(q),4*np.sin(q),z) for q in b] for z in(-1,1.2,3.5)]); w=NT("bgw"); nz=w.n("TexNoise",{"Vector":w.n("NewGeometry").outputs["Position"],"Scale":1.1,"Detail":1.0}).outputs[0]; q=w.n("Emission",{"Color":w.ramp(nz,[(.35,lo),(.65,hi)]),"Strength":e}); w.t.links.new(q.outputs[0],w.out.inputs[0]); grid("bgg",V,w.m,wrap=True)
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; m.NIGHT=kind in("eve","room","fly","komo"); m.begin(); random.seed(1); nm=max((k for k,s in cams.SHOTS.items() if s[0]==kind),key=cams.nkeys); n=cams.nkeys(nm)
    if kind=="weave": m.weaving(kps,n,smooth); env.sky(sun=0.0,strength=.02,clouds=False); return sc,None
    if kind=="grove": m.grove(); env.sky(sun_el=52,sun_az=150,sun=7.0,sun_col=(1,.92,.70),strength=.065); return sc,None
    if kind=="glaze": m.glazing(kps,n,smooth); backdrop((.10,.085,.07),(.34,.29,.24),.5); env.sky(sun=0.0,strength=.015,clouds=False); return sc,None
    if kind in("four","morn"):
        if kind=="four": m.four(); m.area((-.7,.8,.9),(math.radians(-40),math.radians(-36),0),.7,.7,14,(1,.95,.88)); m.area((.8,-.5,.8),(math.radians(28),math.radians(44),0),.7,.7,3.5,(1,.84,.66)); backdrop((.12,.08,.05),(.50,.34,.20),.6)
        else: wd=m.oak("ttp",(.43,.27,.145)); env.poly("tp",[(-1.4,-.9),(1.4,-.9),(1.4,.42),(-1.4,.42)],0,wd); m.tray(); m.area((-.9,1.3,.9),(math.radians(-58),math.radians(-28),0),1.1,1.1,34,(1,.95,.86)); m.area((.8,-.8,1.0),(math.radians(34),math.radians(36),0),.9,.9,5,(1,.88,.74)); backdrop((.20,.30,.12),(.92,.92,.80),.9)
        env.sky(sun=0.0,strength=.02,clouds=False); return sc,None
    S=m.dstock(); m.room(komo=kind=="komo"); m.front(people=kind in("eve","day"),trees=True); m.furn(S,people=True); m.baskets(fine=kind in("room","komo"),fly=(kps,n,smooth) if kind=="fly" else None)
    if kind=="day": env.sky(sun_el=48,sun_az=-125,sun=3.6,sun_col=(1,.95,.88))
    elif kind=="eve": env.sky(sun_el=8,sun_az=-60,sun=.15,sun_col=(1,.66,.46),strength=.045,day=[(0,(.72,.46,.36)),(.15,(.34,.34,.50)),(1,(.03,.07,.22))],cloud=(.4,.34,.40))
    else: env.sky(sun_el=40,sun_az=-130,sun=1.0,strength=.05)
    return sc,None
S={"komo":30,"room":26,"fly":18,"eve":22,"day":16,"weave":18,"grove":16,"four":22,"glaze":24,"morn":22}
if __name__=="__main__": run(cams,scene,S,X,sys.argv[1].split(","),os.environ.get("KOUT","../keys17"),"--test" in sys.argv,bounces=6,diffuse={"komo":3,"room":4,"fly":3,"eve":3,"four":3,"glaze":3,"morn":3})
