import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from qb import *
out,pct=sys.argv[1],int(sys.argv[2])
reset(); qbuilding(1.1)
env.poly("gr",[(-3000,-3000),(3000,-3000),(3000,3000),(-3000,3000)],0.0,env.grass_mat()); hills()
c=NT("plz"); p=c.n("NewGeometry").outputs["Position"]; t=c.n("TexNoise",{"Vector":p,"Scale":0.35,"Detail":6.0}).outputs[0]; c.bsdf(color=(0.16,0.155,0.15),rough=c.n("MapRange",{0:t,1:0.35,2:0.65,3:0.12,4:0.42}).outputs[0],spec=0.6)
a=np.linspace(0,2*math.pi,120,endpoint=False); env.poly("plz",[(30*math.cos(x),26*math.sin(x)) for x in a],0.12,c.m,thick=.3)
rng=random.Random(3); env.forest([(x,y) for x,y in((rng.uniform(-170,170),rng.uniform(60,190)) for _ in range(150))],h=(7,12),n=1500)
env.people([(-7.6,-7,.12),(-6.7,-7.4,.12),(7.4,-6.6,.12)])
env.sky(**DUSK)
for x,y in((-9,-12),(9,-12),(0,-14)):
    ld=bpy.data.lights.new("up","AREA"); ld.energy=900; ld.size=3; ld.color=(1,0.72,0.45); o=link(bpy.data.objects.new("up",ld)); o.location=(x,y-9,0.6); o.rotation_euler=(Vector((0,0,26))-Vector((x,y-9,.6))).to_track_quat('-Z','Y').to_euler(); o.visible_camera=o.visible_glossy=False
sc=setup(1600,1600,(-12,-92,5.5),(-0.6,0,23.0),54,64 if pct==100 else 24,0.6,pct); sc.render.filepath=out; bpy.ops.render.render(write_still=True)
