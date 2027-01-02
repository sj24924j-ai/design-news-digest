"""使い方: (k3d フォルダで) python koibito/render.py <カット,…> [--test]"""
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
    sc=reset(); sc["kind"]=kind; m.NIGHT=kind=="night"; m.begin(); random.seed(1); nm=max((k for k,s in cams.SHOTS.items() if s[0]==kind),key=cams.nkeys); n=cams.nkeys(nm); dark=lambda: env.sky(sun=0.0,strength=.02,clouds=False)
    if kind in("day","clock","pop","night"):
        m.town(rose=kind=="day",people=kind in("day","night")); m.hills(); m.stage(*((kps,n,smooth) if kind=="clock" else ()),gap=kind=="pop")
        if kind=="pop": m.pop(kps,n,smooth)
        if kind=="night": m.lights(); env.sky(sun_el=25,sun_az=-120,sun=.08,sun_col=(.6,.7,1),strength=.05,day=[(0,(.24,.22,.36)),(.2,(.07,.11,.30)),(1,(.010,.025,.11))],cloud=(.13,.16,.28))
        else: env.sky(sun_el=44,sun_az=-128,sun=4.2,sun_col=(1,.94,.86))
        return sc,None
    if kind=="fac": m.facline(); dark(); return sc,None
    if kind=="can": m.canroom(); dark(); return sc,None
    if kind=="sand": m.sandline(kps,n,smooth); m.area((-.8,.9,.9),(R(-42),R(-38),0),.8,.5,14,(1,.97,.92)); m.area((.9,-.5,.8),(R(26),R(46),0),.6,.6,4,(1,.90,.78)); backdrop((.20,.24,.28),(.62,.68,.74),.5); dark(); return sc,None
S={"day":14,"clock":16,"pop":18,"night":18,"fac":24,"sand":18,"can":22}
if __name__=="__main__": run(cams,scene,S,X,sys.argv[1].split(","),os.environ.get("KOUT","../keys19"),"--test" in sys.argv,bounces=6,diffuse={k:3 for k in("fac","sand","can","night")})
