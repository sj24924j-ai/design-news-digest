"""使い方: render.py <カット,カット…> [--test]   本描画のコマを out/<カット>/0000.exr に出す。--test は小さい静止画。"""
import sys,os,time,random,math
import numpy as np
from lib import *
import cams,museum,env,interior
from cams import SHOTS,smooth
test="--test" in sys.argv; names=sys.argv[1].split(","); OUT=os.environ.get("KOUT","../keys")
SUN=dict(sun_el=33,sun_az=221,sun=5.0,sun_col=(1,0.93,0.84))
def scene(kind):
    sc=reset(); sc["kind"]=kind; upd=None; expo=0.35
    if kind in("day","asm","sunset","rise","night"):
        obs,T,_=museum.build(split=kind=="asm")
        if kind=="rise":
            for o in list(sc.objects):
                if o.type!="MESH": continue
                n=len(o.data.vertices); co=np.empty(n*3,np.float32); o.data.vertices.foreach_get("co",co); co=co.reshape(-1,3)
                o.shape_key_add(name="full"); a=np.arctan2(co[:,1],co[:,0]); w=[np.clip(np.cos((a-c)/2)**2,0,1) for c in(-1.9,0.2,2.3)]; S=sum(w)
                for k in range(3):
                    q=co.copy(); wt=w[k]/S; q[:,2]=co[:,2]*(1-wt)-0.8*wt; sk=o.shape_key_add(name=f"k{k}",from_mix=False); sk.data.foreach_set("co",q.ravel())
        env.surroundings(night=kind=="night")
        if kind in("sunset","rise"):
            env.sky(sun_el=11,sun_az=212,sun=5.2,sun_col=(1,0.60,0.30),strength=0.075,day=[(0.0,(1.0,0.60,0.34)),(0.09,(0.86,0.58,0.46)),(0.30,(0.36,0.42,0.60)),(1.0,(0.07,0.13,0.32))],cloud=(1.0,0.66,0.48)); expo=0.45
        elif kind=="night":
            env.sky(sun=0,strength=0.045,day=[(0.0,(0.95,0.42,0.22)),(0.05,(0.55,0.33,0.38)),(0.20,(0.10,0.15,0.36)),(1.0,(0.012,0.022,0.085))],cloud=(0.22,0.18,0.27)); expo=0.9
            T0,panels,belt,base,side=museum.shape()
            for i in range(len(base)):   # 足もとから照らす
                a,b=base[i],base[(i+1)%len(base)]
                for s in(0.25,0.75):
                    p=a+(b-a)*s; nn=np.array([p[0],p[1],0]); nn/=np.linalg.norm(nn); q=p+nn*21
                    ld=bpy.data.lights.new("up","SPOT"); ld.energy=17000; ld.color=(1,0.80,0.58); ld.spot_size=1.35; ld.spot_blend=1.0; ld.shadow_soft_size=0.4; o=link(bpy.data.objects.new("up",ld)); o.location=(q[0],q[1],0.25); d=Vector((-nn[0]*21,-nn[1]*21,17.0)); o.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); o.visible_glossy=False
            b0,m0,k0=side[0]; c=(b0+m0+k0)/3+np.array([1.6,2.6,0]); ld=bpy.data.lights.new("door","POINT"); ld.energy=260; DOOR=1; ld.color=(1,0.72,0.42); ld.shadow_soft_size=0.5; o=link(bpy.data.objects.new("door",ld)); o.location=c; o.visible_glossy=False; o.visible_camera=False
            bpy.data.materials["inner"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=(0.4,0.33,0.25,1)
        else: env.sky(**SUN)
        if kind=="asm":
            rng=random.Random(8)
            order=sorted(range(len(obs)),key=lambda i:(sum(p[2] for p in T[i])/3)+rng.uniform(-5,5))
            for r,i in enumerate(order):
                o=obs[i]; m=sum(T[i])/3; o.data.transform(Matrix.Translation(-Vector(m))); o["m"]=list(m)
                d=np.array([m[0],m[1],0]); d/=np.linalg.norm(d); st=(m+d*rng.uniform(26,46)+np.array([0,-6,rng.uniform(6,30)])); ax=Vector([rng.gauss(0,1) for _ in range(3)]).normalized(); an=rng.uniform(1.2,2.6)*rng.choice((-1,1)); t0=0.15+2.35*r/len(obs)
                o["st"]=list(st); o["ax"]=list(ax); o["an"]=an; o["t0"]=t0
            def upd(t,fr):
                for o in obs:
                    u=min(1,max(0,(t-o["t0"])/1.35)); v=1-(1-u)**3; o.location=Vector(o["st"]).lerp(Vector(o["m"]),v); o.rotation_mode="QUATERNION"; o.rotation_quaternion=Matrix.Rotation(o["an"]*(1-v),4,Vector(o["ax"])).to_quaternion()
                    o.keyframe_insert("location",frame=fr); o.keyframe_insert("rotation_quaternion",frame=fr)
        if kind=="rise":
            ks=[o.data.shape_keys for o in sc.objects if o.type=="MESH" and o.data.shape_keys]
            def upd(t,fr):
                for S in ks:
                    for k in range(3): kb=S.key_blocks[f"k{k}"]; kb.value=1-smooth((t-0.25-0.35*(k!=0)-0.25*(k==2))/2.5); kb.keyframe_insert("value",frame=fr)
    elif kind=="wall":   # 石が飛んできて、はりつく
        rng=random.Random(4); mt=museum.stone_mat(); obs=[]
        for tri in [tuple(np.array(p,float) for p in t) for t in (((-9,0,-1),(16,0,-1),(-9,0,24)),((16,0,-1),(18,3.0,27),(-9,0,24)))]:
            S,(O,u,v,n)=museum.stones(museum.orient(tri) if False else tri if np.cross(tri[1]-tri[0],tri[2]-tri[0])[1]<0 else (tri[0],tri[2],tri[1]),rng)
            for p,d,r in S:
                P3=[O+u*q[0]+v*q[1] for q in p]; m=sum(P3)/len(P3); k=len(p); V=[q-m+n*(0.06+d) for q in P3]+[q-m-n*0.03 for q in P3]; F=[tuple(range(k))]+[((i+1)%k,i,k+i,k+(i+1)%k) for i in range(k)]
                UV=[q for q in p]; [UV.extend((p[(i+1)%k],p[i],p[i],p[(i+1)%k])) for i in range(k)]
                o=mesh_obj("s",V,F,mt,uv=UV,col=[(*r,1)]*len(F)); dist=math.hypot(m[0]+4,m[2]-1); o["t0"]=dist*0.078+rng.random()*0.35-0.5; o["m"]=list(m); o["st"]=list(m+np.array([rng.uniform(-2.5,1.5),-rng.uniform(5,9),rng.uniform(-1,4)])); o["ax"]=[rng.gauss(0,1) for _ in range(3)]; o["an"]=rng.uniform(-3,3); obs.append(o)
        dk=plain("joint",(0.03,0.032,0.035),0.8); mesh_obj("b",[(-12,0.02,-2),(12,0.02,-2),(12,0.02,8),(-12,0.02,20)],[(0,1,2,3)],dk); mesh_obj("g",[(-30,-30,-0.4),(30,-30,-0.4),(30,3,-0.4),(-30,3,-0.4)],[(0,1,2,3)],env.pave_mat())
        env.sky(sun_el=42,sun_az=232,sun=5.0,sun_col=(1,0.93,0.84))
        def upd(t,fr):
            for o in obs:
                u=min(1,max(0,(t-o["t0"])/0.55)); v=1-(1-u)**2.6; o.location=Vector(o["st"]).lerp(Vector(o["m"]),v); o.rotation_mode="QUATERNION"; o.rotation_quaternion=Matrix.Rotation(o["an"]*(1-v),4,Vector(o["ax"]).normalized()).to_quaternion()
                s=min(1,u*9+0.001) ; o.scale=(s,s,s)
                for c in("location","rotation_quaternion","scale"): o.keyframe_insert(c,frame=fr)
    elif kind=="macro":
        import macro; upd=macro.build(); expo=0.35
    else:
        LT=interior.build(); pr=kind=="proj"; expo=0.55 if not pr else 0.3
        def upd(t,fr):
            sc["ptime"]=float(t if S_NAME[0]=="G3" else t+4.2); k=smooth(t/1.1) if S_NAME[0]=="G3" else 1.0; k=k if pr else 0.0; sc["proj"]=1.15*k
            for ld,e in LT: ld.energy=e*(1-0.985*k)
            for m in(bpy.data.materials["book"],bpy.data.materials["wood"]): m.node_tree.update_tag()
            sc.update_tag()
    cm=camera(24); cm.rotation_mode="QUATERNION"
    c=sc.cycles; sc.render.engine="CYCLES"; c.use_denoising=True; c.denoiser="OPENIMAGEDENOISE"; c.use_adaptive_sampling=True; c.adaptive_threshold=0.04; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=2; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=4; c.samples={"int":13,"proj":12,"macro":10,"night":14}.get(kind,8); c.denoising_prefilter="FAST"; c.denoising_quality="BALANCED"
    r=sc.render; r.resolution_x,r.resolution_y=cams.W,cams.H; r.use_persistent_data=True; vs=sc.view_settings; vs.view_transform="AgX"; vs.look="AgX - Medium High Contrast"; vs.exposure=expo
    vl=sc.view_layers[0]; vl.use_pass_z=True; vl.use_pass_vector=True
    return sc,cm,upd
S_NAME=[""]; cur=None
for nm in sorted(names,key=lambda k:SHOTS[k][0]):
    kind,t0,t1,kps,mode,_=SHOTS[nm]; S_NAME[0]=nm
    if cur!=kind or kind in("asm","rise","wall","macro"): sc,cm,upd=scene(kind); cur=kind
    n=cams.nkeys(nm); d=f"{OUT}/{nm}"; os.makedirs(d,exist_ok=True)
    def setcam(i):
        M,f=cams.mat(nm,t0+i/kps); m=Matrix(M.tolist()); cm.location=m.to_translation(); q=m.to_quaternion(); 
        if i>0 and q.dot(cm.rotation_quaternion)<0: q.negate()
        cm.rotation_quaternion=q; cm.data.lens=f/cams.H*36
        for c in("location","rotation_quaternion"): cm.keyframe_insert(c,frame=i+1)
        cm.data.keyframe_insert("lens",frame=i+1)
    if mode=="vector":
        for i in range(-1,n+1): setcam(i); upd(i/kps,i+1)
        for a in bpy.data.actions:
            try:
                for ly in a.layers:
                    for s in ly.strips:
                        for cb in s.channelbags:
                            for fc in cb.fcurves:
                                for k in fc.keyframe_points: k.interpolation="LINEAR"
            except Exception as e: print("act",e)
    else:
        for i in range(-1,n+1): setcam(i)
    im=sc.render.image_settings
    if test:
        sc.render.resolution_percentage=40; sc.cycles.samples=8; im.file_format="JPEG"; idx=sorted({int(round((n-1)*u)) for u in [float(x) for x in os.environ.get("U","0.05,0.95").split(",")]})
    else:
        im.media_type="MULTI_LAYER_IMAGE"; im.file_format="OPEN_EXR_MULTILAYER"; im.color_depth="16"; im.exr_codec="ZIP"; idx=range(n)
    for i in idx:
        fn=f"{d}/{i:04d}"+(".jpg" if test else ".exr")
        if not test and os.path.exists(fn): continue
        t=time.time(); sc.frame_set(i+1)
        if mode=="depth" and upd: upd(i/kps,i+1)
        sc.render.filepath=fn+("" if test else ".tmp.exr"); bpy.ops.render.render(write_still=True)
        if not test: os.replace(fn+".tmp.exr",fn)
        print(nm,i,f"/{n-1}",round(time.time()-t,1),flush=True)
