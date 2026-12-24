"""本棚劇場（館内）。高さ約8mの本棚に囲まれた部屋。本・画面の絵柄・投影の映像はすべて自作の架空のもの。"""
import math, random
from lib import *
H=8.0
PLAN=[(-4.6,-7.5),(-6.6,-2.5),(-6.2,3.2),(-3.2,7.2),(3.0,7.6),(6.4,3.6),(6.8,-2.2),(4.8,-7.5)]   # 時計回り、手前(-y)が入口

def proj_nodes(n,base):
    """投影：材質の色に、星雲のような光の模様を足す。強さはシーンの値 proj で動かす。"""
    if bpy.context.scene.get("kind")=="int": return (0.0,0.0,0.0),0.0   # 投影しないカットは計算を省く
    p=n.n("NewGeometry").outputs["Position"]
    v=n.n("Value"); v.outputs[0].driver_add("default_value").driver.expression="0"
    d=v.outputs[0]; f=n.t.animation_data.drivers[-1].driver; var=f.variables.new(); var.name="s"; var.type="SINGLE_PROP"; var.targets[0].id_type="SCENE"; var.targets[0].id=bpy.context.scene; var.targets[0].data_path='["proj"]'; f.expression="s"
    w=n.n("Value"); w.outputs[0].driver_add("default_value"); f=n.t.animation_data.drivers[-1].driver; var=f.variables.new(); var.name="s"; var.type="SINGLE_PROP"; var.targets[0].id_type="SCENE"; var.targets[0].id=bpy.context.scene; var.targets[0].data_path='["ptime"]'; f.expression="s"; T=w.outputs[0]
    neb=n.n("TexNoise",{"Vector":p,"W":n.math("MULTIPLY",T,0.22),"Scale":0.34,"Detail":5.0,"Roughness":0.6,"Distortion":1.4},noise_dimensions="4D").outputs[0]
    col=n.ramp(neb,[(0.30,(0.004,0.008,0.05)),(0.45,(0.02,0.10,0.55)),(0.56,(0.32,0.10,0.85)),(0.66,(1.0,0.28,0.55)),(0.78,(1.0,0.80,0.45))])
    # 床の中心から広がる光の輪
    s=n.n("SeparateXYZ",{0:p}); r=n.math("SQRT",n.math("ADD",n.math("MULTIPLY",s.outputs[0],s.outputs[0]),n.math("ADD",n.math("MULTIPLY",n.math("SUBTRACT",s.outputs[1],7.0),n.math("SUBTRACT",s.outputs[1],7.0)),n.math("MULTIPLY",n.math("SUBTRACT",s.outputs[2],3.0),n.math("SUBTRACT",s.outputs[2],3.0)))))
    ring=n.math("POWER",n.math("ABSOLUTE",n.math("SINE",n.math("SUBTRACT",n.math("MULTIPLY",r,0.75),n.math("MULTIPLY",T,1.5)))),26.0)
    star=n.n("TexVoronoi",{"Vector":p,"Scale":3.2},feature="F1").outputs[0]; star=n.math("MULTIPLY",n.math("LESS_THAN",star,0.10),6.0)
    # 光が届く範囲（時間とともに広がる）
    rev=n.n("MapRange",{0:n.math("SUBTRACT",n.math("MULTIPLY",T,5.2),r),1:0.0,2:1.6}).outputs[0]
    c=n.mix(1.0,col,n.mix(ring,(1,1,1),(4.0,5.5,7.5)),"MULTIPLY"); c=n.mix(1.0,c,n.mix(star,(0,0,0),(0.9,1.0,1.2)),"ADD")
    alb=n.mix(0.25,base,(0.6,0.6,0.6)); return n.mix(1.0,c,alb,"MULTIPLY"),n.math("MULTIPLY",d,rev)

def book_mat():
    n=NT("book"); r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]})
    c=n.ramp(r.outputs[0],[(0.0,(0.40,0.31,0.20)),(0.17,(0.50,0.44,0.35)),(0.32,(0.24,0.15,0.085)),(0.46,(0.42,0.37,0.30)),(0.58,(0.24,0.035,0.025)),(0.67,(0.035,0.075,0.14)),(0.76,(0.04,0.095,0.06)),(0.84,(0.58,0.55,0.50)),(0.95,(0.03,0.03,0.035)),(1.0,(0.42,0.27,0.06))]); 
    n.t.nodes[-1].color_ramp.interpolation="CONSTANT"
    c=n.mix(1.0,c,n.ramp(r.outputs[1],[(0,(0.65,0.65,0.65)),(1,(1.15,1.15,1.15))]),"MULTIPLY")
    uv=n.n("SeparateXYZ",{0:n.n("UVMap",uv_map="uv").outputs[0]}).outputs[1]   # 背表紙の帯と題字らしい模様
    band=n.math("COMPARE",uv,n.math("ADD",0.06,n.math("MULTIPLY",r.outputs[1],0.08)),0.012); c=n.mix(n.math("MULTIPLY",band,0.7),c,(0.05,0.045,0.04))
    e,s=proj_nodes(n,c); n.bsdf(color=c,rough=0.6,emit=e,estr=s); return n.m
def wood_mat(name="wood",a=(0.23,0.125,0.055),b=(0.42,0.255,0.125),proj=True,rough=0.45,scale=1.0):
    n=NT(name); p=n.n("NewGeometry").outputs["Position"]; r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]
    m=n.n("VectorMath",{0:p,1:n.n("CombineXYZ",{"X":n.math("MULTIPLY",r,31.0),"Y":0.0,"Z":n.math("MULTIPLY",r,17.0)}).outputs[0]},operation="ADD").outputs[0]
    g=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":m,"Scale":(2.0*scale,2.0*scale,26.0)}).outputs[0],"Scale":1.3,"Detail":6.0,"Distortion":0.8}).outputs[0]
    c=n.mix(1.0,n.ramp(g,[(0.3,a),(0.7,b)]),n.ramp(r,[(0,(0.75,0.75,0.75)),(1,(1.2,1.2,1.2))]),"MULTIPLY")
    if proj: e,s=proj_nodes(n,c); n.bsdf(color=c,rough=rough,emit=e,estr=s)
    else: n.bsdf(color=c,rough=rough)
    return n.m
def screen_mat():
    n=NT("screen"); uv=n.n("UVMap",uv_map="uv").outputs[0]; r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]
    v=n.n("VectorMath",{0:uv,1:n.n("CombineXYZ",{"X":n.math("MULTIPLY",r,20.0)}).outputs[0]},operation="ADD").outputs[0]
    t=n.n("TexNoise",{"Vector":v,"Scale":2.2,"Detail":4.0,"Distortion":2.5}).outputs[0]
    c=n.ramp(t,[(0.3,(0.004,0.03,0.12)),(0.5,(0.02,0.22,0.62)),(0.62,(0.25,0.72,1.0)),(0.72,(0.9,0.97,1.0))]); e=n.n("Emission",{"Color":c,"Strength":1.5}); n.t.links.new(e.outputs[0],n.out.inputs[0]); return n.m

def build():
    sc=bpy.context.scene; sc["proj"]=0.0; sc["ptime"]=0.0; rng=random.Random(12)
    books,boards,scr,blk=Boxes(),Boxes(),Boxes(),Boxes()
    black=plain("black",(0.012,0.012,0.013),0.55); steel=plain("steel",(0.022,0.022,0.024),0.4,0.6)
    N=len(PLAN)
    for i in range(N-1):     # 最後の辺（手前）は入口で開けておく
        a,b=Vector((*PLAN[i],0)),Vector((*PLAN[i+1],0)); L=(b-a).length; u=(b-a)/L; inn=Vector((u.y,-u.x,0))
        if inn.dot(-(a+b)/2)<0: inn=-inn
        ang=math.atan2(u.y,u.x); rot=Matrix.Rotation(ang,3,'Z')
        def P(s,d,z): q=a+u*s+inn*d; return (q.x,q.y,z)
        blk.add(P(L/2,-0.15,H/2+0.8),(L+0.6,0.1,H+1.6),rot=rot)
        scrs=[(rng.uniform(0.8,max(0.9,L-1.8)),rng.choice((0.9,1.7,2.9,4.6,5.6,6.4))+rng.uniform(-.15,.15)) for _ in range(3)]
        for sx,sz in scrs:
            scr.add(P(sx+0.55,0.52,sz),(1.1,0.04,0.62),rot=rot,col=(rng.random(),0,0,1)); blk.add(P(sx+0.55,0.49,sz),(1.16,0.05,0.68),rot=rot)
        z=0.12; row=0
        while z<H-0.1:
            s=-rng.random()*0.8; gap=0.335+0.05*rng.random()+ (0.10 if z>6.3 else 0)
            while s<L:
                w=rng.uniform(0.75,1.75); dep=rng.uniform(0.27,0.33); out=rng.choice((0.0,0.04,0.10,0.18,0.26)); zz=z+rng.choice((-0.06,-0.03,0,0.03,0.06)); s0,s1=max(0,s),min(L,s+w); s+=w+rng.choice((0,0,0.02,0.05))
                if any(s0<sx+1.12 and s1>sx-0.02 and abs(zz-sz)<0.33 for sx,sz in scrs): continue
                if s1-s0<0.2 or (z>6.6 and rng.random()<0.35): continue
                boards.add(P((s0+s1)/2,out+dep/2-0.06,zz),(s1-s0,dep+out*0.8,0.026),rot=rot,col=(rng.random(),0,0,1))
                if rng.random()<0.35: boards.add(P(s0+0.012,out+dep/2-0.04,zz+gap*0.5),(0.024,dep*0.9,gap),rot=rot,col=(rng.random(),0,0,1))
                if any(s0<sx+1.15 and s1>sx-0.05 and abs(zz+0.15-sz)<0.42 for sx,sz in scrs): continue
                q=s0+0.03+ (0 if rng.random()<0.8 else rng.uniform(0,0.3)); end=s1-0.03-(0 if rng.random()<0.65 else rng.uniform(0,0.45)*(s1-s0))
                hb=rng.uniform(0.19,0.25); cb=rng.random(); same=rng.random()<0.45; wb=rng.uniform(0.016,0.036)
                while q<end:
                    if not same or rng.random()<0.03: hb=rng.uniform(0.17,0.26); cb=rng.random(); wb=rng.uniform(0.012,0.042)
                    if rng.random()<0.012: q+=rng.uniform(0.04,0.16); continue
                    hh=min(hb*rng.uniform(0.985,1.0),gap-0.05); dd=rng.uniform(0.13,0.18)
                    books.add(P(q+wb/2,out+dep-0.05-dd/2+rng.uniform(-.012,.006),zz+0.013+hh/2),(wb*0.95,dd,hh),rot=rot if rng.random()<0.94 else Matrix.Rotation(ang,3,'Z')@Matrix.Rotation(rng.uniform(-.12,.12),3,'Y'),col=(cb,rng.random(),0,1)); q+=wb
            z+=gap; row+=1
        # 天井からつり下がる木の板
        for _ in range(int(L*3.2)):
            s=rng.uniform(0,L); h=rng.uniform(0.7,2.2); boards.add(P(s,rng.uniform(0.1,1.6),H+1.7-h/2),(0.03,rng.uniform(0.16,0.3),h),rot=rot,col=(rng.random(),0,0,1))
    # 黒い鉄の空中通路（右側と奥）
    for i in (3,4,5):
        a,b=Vector((*PLAN[i],0)),Vector((*PLAN[i+1],0)); L=(b-a).length; u=(b-a)/L; inn=Vector((u.y,-u.x,0)); inn=-inn if inn.dot(-(a+b)/2)<0 else inn; rot=Matrix.Rotation(math.atan2(u.y,u.x),3,'Z'); zc=3.72
        def P(s,d,z): q=a+u*s+inn*d; return (q.x,q.y,z)
        blk.add(P(L/2,1.0,zc),(L-0.5,0.9,0.06),rot=rot); blk.add(P(L/2,1.45,zc-0.05),(L-0.7,0.06,0.2),rot=rot)
        for h in (0.25,0.5,0.75,1.05): blk.add(P(L/2,1.45,zc+h),(L-0.7,0.022 if h<1 else 0.05,0.022 if h<1 else 0.04),rot=rot)
        for k in range(int(L/0.9)+1): blk.add(P(0.4+k*0.9,1.45,zc+0.5),(0.035,0.035,1.1),rot=rot)
        for k in range(int(L/2.2)+1): blk.add(P(0.6+k*2.2,1.43,6.6),(0.04,0.04,5.8),rot=rot)
    bm,wm=book_mat(),wood_mat(); bm.cycles.emission_sampling='NONE'; wm.cycles.emission_sampling='NONE'; books.obj("books",bm); boards.obj("boards",wm); scr.obj("screens",screen_mat()); blk.obj("steelwork",steel)
    # 床と天井
    n=NT("floor"); p=n.n("NewGeometry").outputs["Position"]
    br=n.n("TexBrick",{"Vector":n.n("Mapping",{"Vector":p,"Rotation":(0,0,1.57)}).outputs[0],"Color1":(0.30,0.18,0.09,1),"Color2":(0.40,0.26,0.14,1),"Mortar":(0.06,0.035,0.02,1),"Scale":1.0,"Mortar Size":0.004,"Brick Width":1.6,"Row Height":0.13})
    g=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(22.0,1.6,1.0)}).outputs[0],"Scale":1.2,"Detail":6.0}).outputs[0]
    n.bsdf(color=n.mix(1.0,br.outputs["Color"],n.ramp(g,[(0.3,(0.7,0.7,0.7)),(0.7,(1.15,1.15,1.15))]),"MULTIPLY"),rough=0.23,spec=0.5)
    mesh_obj("floor",[(-9,-22,0),(9,-22,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],n.m)
    mesh_obj("ceil",[(-9,-22,H+1.75),(-9,9,H+1.75),(9,9,H+1.75),(9,-22,H+1.75)],[(0,1,2,3)],plain('ceilm',(0.006,0.006,0.0065),0.95,spec=0.05))
    # 入口の暗い通路
    c=Boxes(); 
    for x in (-3.1,3.1): c.add((x,-13.6,2),(3.2,12.2,4.2))
    c.add((0,-13.6,4.3),(9,12.2,0.5)); c.add((0,-7.55,7.2),(10.4,0.2,5.6)); c.add((-3.1,-7.55,2.2),(3.2,0.2,4.6)); c.add((3.1,-7.55,2.2),(3.2,0.2,4.6)); c.obj("tunnel",black)
    # 照明
    sp=Boxes(); warm=(1.0,0.76,0.50); lights=[]
    for i in range(N-1):
        a,b=Vector((*PLAN[i],0)),Vector((*PLAN[i+1],0)); L=(b-a).length; u=(b-a)/L; inn=Vector((u.y,-u.x,0)); inn=-inn if inn.dot(-(a+b)/2)<0 else inn; m=(a+b)/2
        for hz,tz,e in ((H+1.2,5.6,300),(H+1.2,1.6,430)):
            ld=bpy.data.lights.new("wash","AREA"); ld.shape="RECTANGLE"; ld.size=L*0.7; ld.size_y=0.3; ld.energy=e; ld.color=warm; ld.spread=1.35
            o=link(bpy.data.objects.new("wash",ld)); o.location=m+inn*(2.6 if tz>3 else 3.8)+Vector((0,0,hz)); d=(m+inn*0.3+Vector((0,0,tz)))-o.location; o.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=False; lights.append((ld,e))
    ld=bpy.data.lights.new("top","AREA"); ld.size=8; ld.energy=620; ld.color=warm; o=link(bpy.data.objects.new("top",ld)); o.location=(0,0,H+1.4); o.visible_camera=False; o.visible_glossy=False; lights.append((ld,620))
    em=emit("spot",(1.0,0.85,0.65),40)
    for _ in range(46): sp.add((rng.uniform(-5,5),rng.uniform(-6,6.5),H+1.3+rng.uniform(-.1,.2)),(0.07,0.07,0.03))
    sp.obj("spots",em)
    w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; w.node_tree.nodes.clear(); bg=w.node_tree.nodes.new("ShaderNodeBackground"); ou=w.node_tree.nodes.new("ShaderNodeOutputWorld"); w.node_tree.links.new(bg.outputs[0],ou.inputs[0]); bg.inputs[0].default_value=(0.02,0.017,0.015,1); bg.inputs[1].default_value=0.6
    return lights
