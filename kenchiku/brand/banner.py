import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from qb import *
out,pct=sys.argv[1],int(sys.argv[2])
sc=reset()
def put(fn,at,s,rot=0,origin=(0,0,0)):
    """建物を作り、縮めて置く。"""
    b=set(bpy.data.objects); fn(); new=[o for o in bpy.context.scene.objects if o not in b]; e=link(bpy.data.objects.new("root",None)); M=Matrix.Translation(Vector(at))@Matrix.Rotation(math.radians(rot),4,'Z')@Matrix.Scale(s,4)@Matrix.Translation(-Vector(origin))
    e.matrix_world=M
    for o in new:
        if o.parent is None: o.parent=e; o.matrix_parent_inverse=Matrix()
    print(fn.__name__,len(new),flush=True)
import museum,statue
fuji=load("fujim","fuji/model.py"); moere=load("moerem","moere/model.py",[(" S.add((cx-62,cy+16,3.2),(66,1.2,6.4)); S.add((cx-58,cy+26,2.2),(58,18,4.4));","")]); atama=load("atamam","atama/model.py"); place=load("placem","place/model.py")
def kado(): museum.build()
def fujic():
    fuji.building(night=True)
def pyr(): moere.glasspyr("sunset",plain("stone",(0.42,0.41,0.385),0.8,noise=0.2,scale=0.4)); ld=bpy.data.lights.new("in","POINT"); ld.energy=9000; ld.color=(1,0.55,0.22); ld.shadow_soft_size=4; o=link(bpy.data.objects.new("in",ld)); o.location=(moere.PYR[0]-6,moere.PYR[1]-12,14); o.visible_glossy=False; o.visible_camera=False
def plc():
    place.begin(); place.facade(night=True); g=glowmat('pgl',0.9,4.6,4.5); K=Boxes(); K.add((0,18.9,7.0),(31.5,31.5,13.4)); K.obj('pglow',g)
RIM=atama.HT
def mh(r): return (RIM-.15)*np.clip(1-(np.maximum(r-8.4,0)/34)**1.25,0,1)*0.55+(RIM-.15)*0.45*np.exp(-(np.maximum(r-8.4,0)/16)**2)
def mound():
    st=statue.stone(); statue.buddha(atama.ZB+1.5,st); atama.rotunda("day"); g=NT("msoil"); p=g.n("NewGeometry").outputs["Position"]; f=g.n("TexNoise",{"Vector":p,"Scale":3.0,"Detail":5.0}).outputs[0]; g.bsdf(color=g.ramp(f,[(.3,(0.05,0.07,0.028)),(.7,(0.10,0.11,0.05))]),rough=.95)
    a=np.linspace(0,2*math.pi,200); r=np.linspace(8.35,46,80); R,A=np.meshgrid(r,a,indexing="ij"); grid("mnd",np.stack([R*np.sin(A),-R*np.cos(A),mh(R)-.05],-1),g.m)
    rng=np.random.default_rng(4); rr=random.Random(6); P=[]
    for q in np.arange(10,40,1.15):
        if abs(q-23)<1: continue
        n=int(2*math.pi*q/.6); t=(np.arange(n)+rng.random())*2*math.pi/n; P.append(np.c_[q*np.sin(t),-q*np.cos(t),mh(np.full(n,q))-.08])
    P=np.concatenate(P); atama.scatter("lavM",P,rng.uniform(1.3,1.8,len(P)),[atama.bush(f"bM{i}",rr,150) for i in range(4)],1)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"layout.py")).read())
sc.render.filepath=out; bpy.ops.render.render(write_still=True)
