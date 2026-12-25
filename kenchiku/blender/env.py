"""建物のまわり：水盤・白い広場・隣の白い建物・神社・木・街・空。"""
import math, os, random
import numpy as np
from lib import *

WATER=[(-62,-92),(30,-92),(30,-30),(12,-24),(-8,-17.5),(-17,-9.5),(-19.5,4),(-34,10),(-62,10)]

def water_mat(ripple=1.0):
    n=NT("water"); tc=n.n("NewGeometry").outputs["Position"]
    a=n.n("TexNoise",{"Vector":tc,"Scale":0.9,"Detail":3.0,"Roughness":0.55},noise_dimensions="4D"); b=n.n("TexNoise",{"Vector":tc,"Scale":0.13,"Detail":2.0},noise_dimensions="4D")
    for k,s in ((a,0.5),(b,0.12)):
        d=k.inputs["W"].driver_add("default_value"); d.driver.expression=f"frame*{s}/30"
    h=n.math("ADD",n.math("MULTIPLY",a.outputs[0],0.5),b.outputs[0])
    nb=n.n("Bump",{"Height":h,"Strength":0.10*ripple,"Distance":0.12}).outputs[0]
    n.bsdf(color=(0.012,0.018,0.022),rough=0.015,spec=0.9,normal=nb,ior=1.36); return n.m

def poly(name,pts,z,mat,coll=None,thick=0.0):
    V=[(x,y,z) for x,y in pts]; k=len(V); F=[tuple(range(k))]
    if thick:
        V+=[(x,y,z-thick) for x,y in pts]; F+=[((i+1)%k,i,k+i,k+(i+1)%k) for i in range(k)]
    ob=mesh_obj(name,V,F,mat,coll); 
    me=ob.data
    if me.polygons[0].normal.z<0: me.flip_normals()
    return ob

def pave_mat():
    n=NT("pave"); p=n.n("NewGeometry").outputs["Position"]
    br=n.n("TexBrick",{"Vector":p,"Color1":(0.50,0.49,0.47,1),"Color2":(0.44,0.43,0.415,1),"Mortar":(0.22,0.215,0.21,1),"Scale":1.0,"Mortar Size":0.012,"Brick Width":1.8,"Row Height":0.9})
    t=n.n("TexNoise",{"Vector":p,"Scale":0.35,"Detail":8.0,"Roughness":0.7}).outputs[0]
    n.bsdf(color=n.mix(1.0,br.outputs["Color"],n.ramp(t,[(0.3,(0.8,0.8,0.8)),(0.7,(1.08,1.08,1.08))]),"MULTIPLY"),rough=0.62); return n.m

def grass_mat():
    n=NT("grass"); p=n.n("NewGeometry").outputs["Position"]
    t=n.n("TexNoise",{"Vector":p,"Scale":0.25,"Detail":9.0,"Roughness":0.75}).outputs[0]
    f=n.n("TexNoise",{"Vector":p,"Scale":9.0,"Detail":4.0}).outputs[0]
    n.bsdf(color=n.ramp(t,[(0.32,(0.045,0.075,0.02)),(0.68,(0.13,0.17,0.05))]),rough=0.9,normal=n.n("Bump",{"Height":f,"Strength":0.8,"Distance":0.1}).outputs[0]); return n.m

def tree_mesh(rng,leaf,bark,h=8.0,coll=None,n=2600,blossom=False,ls=1.0):
    """幹・枝と、葉を1枚ずつ。"""
    bx=Boxes(); tips=[]
    def limb(p,d,L,r,lv):
        q=p+d*L; b=d.to_track_quat('Z','X').to_matrix(); bx.add((p+q)/2,(r*2,r*2,L*1.04),rot=b,taper=0.72)
        if lv==0: tips.append((q,L)); return
        if lv<=2: tips.append((q,L))
        for _ in range(rng.choice((3,3,4)) if lv<3 else 4):
            a=Vector((rng.gauss(0,1),rng.gauss(0,1),rng.gauss(0.45,0.5))).normalized()
            limb(q,(d*0.75+a*0.75).normalized(),L*rng.uniform(0.62,0.8),r*0.6,lv-1)
    limb(Vector((0,0,0)),Vector((rng.uniform(-.05,.05),rng.uniform(-.05,.05),1)).normalized(),h*0.30,h*0.018,3)
    t=bx.obj("bark",bark,coll)
    V=[];F=[];C=[]
    for _ in range(n):
        c,L=rng.choice(tips); p=c+Vector((rng.gauss(0,1),rng.gauss(0,1),rng.gauss(0,0.8)))*h*0.062
        u=Vector((rng.gauss(0,1),rng.gauss(0,1),rng.gauss(0,.6))).normalized(); w=u.cross(Vector((rng.gauss(0,1),rng.gauss(0,1),rng.gauss(0,1)))).normalized(); s=h*rng.uniform(0.013,0.026)*ls
        b=len(V); V+=[p-u*s*1.5,p+w*s*0.8,p+u*s*1.5,p-w*s*0.8]; F.append((b,b+1,b+2,b+3)); C.append((rng.random(),rng.random(),0,1))
    l=mesh_obj("leaves",V,F,leaf,coll,col=C)
    return t,l

def leaf_mat(a=(0.035,0.075,0.018),b=(0.11,0.17,0.04)):
    n=NT("leaf"); r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]
    c=n.mix(r,a,b); d=n.n("BsdfDiffuse",{"Color":c}); t=n.n("BsdfTranslucent",{"Color":c}); m=n.n("MixShader",{0:0.4,1:d.outputs[0],2:t.outputs[0]})
    n.t.links.new(m.outputs[0],n.out.inputs[0]); return n.m

def forest(places,seed=1,h=(7,11),n=2600,kinds=4):
    rng=random.Random(seed); leaf=leaf_mat(); bark=plain("bark",(0.09,0.065,0.045),0.9,noise=0.3,scale=6)
    protos=[]
    for k in range(kinds):
        c=bpy.data.collections.new(f"tree{seed}{k}"); tree_mesh(rng,leaf,bark,8.0,c,n); protos.append(c)
    for x,y in places:
        e=bpy.data.objects.new("t",None); e.instance_type="COLLECTION"; e.instance_collection=rng.choice(protos)
        s=rng.uniform(*h)/8.0; e.location=(x,y,0); e.rotation_euler[2]=rng.random()*6.28; e.scale=(s,s,s*rng.uniform(0.9,1.15))
        if 24<x<58 and -104<y<-60 and not os.environ.get("KEEPTREES"): continue   # カメラの通り道をふさぐ木は置かない（乱数の順番は保つ）
        link(e)

def white_building(night=False):
    """隣の白い建物：ジグザグの白い帯が重なる。"""
    w=plain("whitew",(0.74,0.745,0.75),0.5); g=plain("glassw",(0.035,0.05,0.06),0.06,spec=0.9) if not night else emit("glassn",(1.0,0.80,0.52),0.55); m=plain("mesh",(0.30,0.31,0.32),0.4,0.7)
    rng=random.Random(4); X0,X1=46,118; bands=Boxes(); V=[];F=[]
    for lv in range(6):
        z=4.4*lv+4.0; xs=np.linspace(X0+lv*1.8,X1,12); ys=[-6+lv*1.6+(2.6 if k%2 else -1.0)*(0.7+0.5*rng.random()) for k in range(12)]; hs=[rng.uniform(0.5,2.0) for _ in xs]
        b=len(V)
        for x,y,q in zip(xs,ys,hs): V+=[(x,y,z-0.3),(x,y+0.4,z+q),(x,60,z-0.3),(x,60,z+0.2)]
        for k in range(11):
            a=b+4*k; F+=[(a,a+4,a+5,a+1),(a+2,a+6,a+4,a),(a+1,a+5,a+7,a+3)]
        F+=[(b,b+1,b+3,b+2)]
    mesh_obj("wbands",V,F,w)
    gl=Boxes(); gl.add(((X0+X1)/2+7,32,13),(X1-X0-14,60,25)); gl.obj("wglass",g)
    mu=Boxes()
    for k in range(60):
        for lv in range(6): mu.add((X0+9+k*1.05,1.6,4.4*lv+2.0),(0.07,0.2,4.2))
    mu.obj("wmull",w)
    # 白い大階段と、縦格子の手すり
    st=Boxes()
    for k in range(34): st.add((34+k*0.5,-22+0*k,0.16*k+0.08),(0.5,11,0.16+0.02))
    st.add((60,-22,2.7),(20,11,5.4)); st.obj("stairs",plain("stair",(0.62,0.62,0.61),0.6))
    rl=Boxes()
    for y in (-27.6,-16.4):
        rl.add((42.5,y,3.9),(18.4,0.12,1.35),rot=Matrix.Rotation(-math.atan(0.32),3,'Y')); rl.add((60.5,y,6.1),(19,0.12,1.35))
    rl.obj("rails",w)

def shrine():
    """手前左の、ガラスの三角屋根の神社。"""
    V=[(-9,-8,0),(9,-8,0),(9,8,0),(-9,8,0),(0,-9.5,9.5),(0,9.5,9.5),(-11,-9,2.2),(11,-9,2.2),(11,9,2.2),(-11,9,2.2)]
    F=[(6,9,5,4),(7,4,5,8),(0,1,4),(2,3,5),(0,4,6),(1,7,4)]
    o=mesh_obj("shrine",V,F,plain("dglass",(0.03,0.045,0.055),0.08,spec=1.0)); o.location=(-78,34,0); o.rotation_euler[2]=0.7

def town(seed=2,night=False,hole=(10,0,150,125)):
    rng=random.Random(seed); walls=Boxes(); roofsV=[]; roofsF=[]; rc=[]; trees=[]
    def house(x,y):
        w,d,h=rng.uniform(7,11),rng.uniform(7,10),rng.uniform(5,7); a=rng.choice((0,0.08,-0.06))+0.3
        t=rng.random(); walls.add((x,y,h/2),(w,d,h),rot=a,col=(t,rng.random(),0,1)); R=Matrix.Rotation(a,3,'Z'); b=len(roofsV); r=rng.uniform(1.4,2.4)
        for p in ((-w/2-.5,-d/2-.5,h),(w/2+.5,-d/2-.5,h),(w/2+.5,d/2+.5,h),(-w/2-.5,d/2+.5,h),(-w/2-.5,0,h+r),(w/2+.5,0,h+r)): q=R@Vector(p); roofsV.append((q.x+x,q.y+y,q.z))
        roofsF.extend([(b,b+1,b+5,b+4),(b+2,b+3,b+4,b+5),(b+1,b+2,b+5),(b+3,b,b+4)]); rc.extend([(rng.random(),rng.random(),0,1)]*4)
    for i in range(-46,47):
        for j in range(-20,47):
            x,y=i*14+rng.uniform(-2,2),j*14+rng.uniform(-2,2)
            if (x-hole[0])**2/hole[2]**2+(y-hole[1])**2/hole[3]**2<1 or rng.random()<0.12: continue
            if rng.random()<0.022: h=rng.uniform(10,24); walls.add((x,y,h/2),(rng.uniform(12,24),12,h),rot=0.3,col=(rng.uniform(0.1,0.9),rng.random(),0,1)); continue
            if rng.random()<0.16: trees.append((x,y)); continue
            house(x,y); 
            if rng.random()<0.25: trees.append((x+7,y+6))
    n=NT("hwall"); r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}); uv=n.n("UVMap",uv_map="uv").outputs[0]
    br=n.n("TexBrick",{"Vector":uv,"Color1":(0.05,0.06,0.07,1),"Color2":(0.10,0.11,0.12,1),"Mortar":(1,1,1,1),"Scale":1.0,"Mortar Size":0.72,"Mortar Smooth":0.0,"Brick Width":2.6,"Row Height":2.8,"Bias":0.0},offset=0.0)
    n.bsdf(color=n.mix(1.0,n.ramp(r.outputs[0],[(0,(0.27,0.235,0.20)),(0.5,(0.42,0.395,0.36)),(1,(0.52,0.51,0.495))]),br.outputs["Color"],"MULTIPLY"),rough=0.7,**(dict(emit=n.mix(1.0,n.mix(br.outputs["Color"],(1.0,0.72,0.40),(0,0,0)),n.mix(n.math("GREATER_THAN",r.outputs[1],0.45),(0,0,0),(1,1,1)),"MULTIPLY"),estr=0.55) if night else {}))
    n.m.cycles.emission_sampling="NONE"
    walls.obj("houses",n.m)
    n=NT("hroof"); r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]})
    n.bsdf(color=n.ramp(r.outputs[0],[(0,(0.05,0.055,0.065)),(0.5,(0.11,0.095,0.085)),(0.8,(0.16,0.10,0.075)),(1,(0.20,0.20,0.21))]),rough=0.6)
    mesh_obj("roofs",roofsV,roofsF,n.m,col=rc); forest(trees,seed=11,h=(6,12),n=1500,kinds=3)

def people(places,seed=5):
    """遠くに立つ人。大きさの目安。"""
    rng=random.Random(seed)
    cols=[(0.03,0.035,0.05),(0.35,0.33,0.30),(0.16,0.05,0.045),(0.05,0.09,0.14),(0.5,0.5,0.48),(0.20,0.16,0.10)]
    skin=plain("skin",(0.45,0.29,0.21),0.6); hair=plain("hair",(0.012,0.01,0.009),0.5); mats=[plain(f"cl{i}",c,0.85) for i,c in enumerate(cols)]
    def ell(c,r,mat,par):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=9,location=c); o=bpy.context.object; o.scale=r; o.data.materials.append(mat); o.data.polygons.foreach_set("use_smooth",[True]*len(o.data.polygons)); o.parent=par
    for x,y,z in places:
        e=bpy.data.objects.new("person",None); link(e); a,b=rng.sample(mats,2); st=rng.uniform(0.08,0.2)
        ell((0,0,1.58),(0.10,0.115,0.135),skin,e); ell((0,0.025,1.62),(0.112,0.12,0.125),hair,e)
        ell((0,0,1.22),(0.21,0.13,0.32),a,e); ell((0,0,0.92),(0.18,0.13,0.2),a,e)
        for s in (-1,1):
            ell((0.09*s,st*s*0.6,0.46),(0.085,0.095,0.47),b,e); ell((0.09*s,st*s*1.1-0.05,0.05),(0.055,0.13,0.05),hair,e); ell((0.245*s,-st*s*0.4,1.12),(0.055,0.07,0.32),a,e)
        e.location=(x,y,z); e.rotation_euler[2]=rng.random()*6.28; k=rng.uniform(0.94,1.06); e.scale=(k,k,k)

def sky(sun_el=38,sun_az=215,strength=0.12,sun=3.4,sun_col=(1,0.95,0.88),clouds=True,day=None,cloud=(0.98,0.98,1.0)):
    """青空＋雲。sun_az は太陽の方角（度、+x が0で反時計回り）。"""
    sc=bpy.context.scene; w=bpy.data.worlds.new("w"); sc.world=w
    if not w.use_nodes: w.use_nodes=True
    t=w.node_tree; t.nodes.clear(); N=t.nodes.new; L=t.links.new
    out=N("ShaderNodeOutputWorld"); bg=N("ShaderNodeBackground"); L(bg.outputs[0],out.inputs[0])
    tc=N("ShaderNodeTexCoord"); sep=N("ShaderNodeSeparateXYZ"); L(tc.outputs["Generated"],sep.inputs[0])
    r=N("ShaderNodeValToRGB"); L(sep.outputs[2],r.inputs[0]); e=r.color_ramp.elements
    day=day or [(0.0,(0.62,0.74,0.86)),(0.10,(0.40,0.60,0.84)),(0.35,(0.13,0.32,0.68)),(1.0,(0.035,0.12,0.42))]
    while len(e)<4: e.new(0.5)
    for k,(p,c) in zip(e,day): k.position=p; k.color=(*c,1)
    col=r.outputs[0]
    if clouds:
        # 平らな雲の層に投影
        mz=N("ShaderNodeMath"); mz.operation="MAXIMUM"; L(sep.outputs[2],mz.inputs[0]); mz.inputs[1].default_value=0.03
        ad=N("ShaderNodeMath"); ad.operation="ADD"; L(mz.outputs[0],ad.inputs[0]); ad.inputs[1].default_value=0.12
        dv=N("ShaderNodeVectorMath"); dv.operation="DIVIDE"; L(tc.outputs["Generated"],dv.inputs[0]); cb=N("ShaderNodeCombineXYZ"); [L(ad.outputs[0],cb.inputs[i]) for i in range(3)]; L(cb.outputs[0],dv.inputs[1])
        ns=N("ShaderNodeTexNoise"); L(dv.outputs[0],ns.inputs["Vector"]); ns.inputs["Scale"].default_value=1.15; ns.inputs["Detail"].default_value=9; ns.inputs["Roughness"].default_value=0.56; ns.inputs["Distortion"].default_value=0.25
        cr=N("ShaderNodeValToRGB"); L(ns.outputs[0],cr.inputs[0]); cr.color_ramp.elements[0].position=0.52; cr.color_ramp.elements[1].position=0.76
        mx=N("ShaderNodeMix"); mx.data_type="RGBA"; L(cr.outputs[0],mx.inputs[0]); L(col,mx.inputs[6]); mx.inputs[7].default_value=(*cloud,1); col=mx.outputs[2]
    L(col,bg.inputs[0]); bg.inputs[1].default_value=strength*8
    if sun:
        ld=bpy.data.lights.new("sun","SUN"); ld.energy=sun; ld.angle=0.012; ld.color=sun_col; o=link(bpy.data.objects.new("sun",ld))
        a,el=math.radians(sun_az),math.radians(sun_el); d=Vector((math.cos(a)*math.cos(el),math.sin(a)*math.cos(el),math.sin(el))); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    return bg

def surroundings(full=True,ripple=1.0,night=False):
    ground=poly("ground",[(-1500,-1500),(1500,-1500),(1500,1500),(-1500,1500)],-0.32,plain("ground",(0.16,0.155,0.145),0.9,noise=0.35,scale=0.02))
    poly("water",WATER,-0.15,water_mat(ripple)); pv=pave_mat()
    # 広場：水盤のまわりを帯でかこむ
    P=[(-66,-96),(34,-96),(34,-30),(70,-30),(70,46),(-66,46)]
    B=Boxes()
    for i,(c,s) in enumerate((((-64,-43),(4,106)),((-16,-94),(100,4)),((32,-61),(4,62)),((52,8),(44,76)),((-18,28),(100,37)))): B.add((c[0],c[1],-0.2-0.006*i),(s[0],s[1],0.4))
    B.obj("plaza",pv)
    # 建物の足もと
    poly("foot",[(30,-31),(12,-26.6),(6,-28.2),(-10,-20.5),(-19.5,-11.5),(-22,2.5),(-19,12),(30,12)],0.02,pv,thick=0.4)
    if not full: return
    g=grass_mat(); poly("lawn",[(-140,-110),(-67,-110),(-67,60),(-140,60)],-0.05,g); poly("lawn2",[(-67,47),(70,47),(70,95),(-67,95)],-0.05,g); poly("lawn3",[(36,-110),(110,-110),(110,-32),(36,-32)],-0.05,g)
    rng=random.Random(7)
    pl=[(rng.uniform(-135,-72),rng.uniform(-100,55)) for _ in range(46)]+[(rng.uniform(-60,60),rng.uniform(52,92)) for _ in range(34)]+[(rng.uniform(40,105),rng.uniform(-105,-38)) for _ in range(26)]+[(rng.uniform(-150,150),-112-rng.uniform(0,20)) for _ in range(40)]
    forest([p for p in pl if (p[0]+78)**2+(p[1]-34)**2>300])
    white_building(night); shrine(); town(night=night)
    people([(-40,14,0),(-38.8,14.5,0),(-33,20,0),(34,-34,0),(33,-45,0),(32.6,-46,0),(36,-10,0),(38,-5,0),(-50,18,0),(44,-13,0),(-64,-30,0),(-64.5,-31.2,0),(56,-20,5.4),(57,-21,5.4)])
