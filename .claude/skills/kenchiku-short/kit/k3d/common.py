"""3本目からの共通部品：本描画のくり返し、面のあみ、ガラス、針葉樹、寸法線など。"""
import sys,os,time,math,random
import numpy as np
from lib import *
def grid(name,P,mat,flip=False,wrap=False,uv=None,smooth=True,attr=None):
    """点の表 P[a][b] を面にする。attr は点ごとの色。"""
    a,b=P.shape[:2]; i=np.arange(a-1)[:,None]; j=np.arange(b if wrap else b-1)[None]; k=(j+1)%b; F=np.stack([i*b+j,i*b+k,(i+1)*b+k,(i+1)*b+j],-1).reshape(-1,4); F=F[:,::-1] if flip else F; me=bpy.data.meshes.new(name); me.from_pydata(P.reshape(-1,3).tolist(),[],F.tolist())
    if uv is not None: l=me.uv_layers.new(name="uv"); l.data.foreach_set("uv",uv.reshape(-1,2)[F.ravel()].astype(np.float32).ravel())
    if attr is not None: t=me.attributes.new("tint","FLOAT_COLOR","POINT"); t.data.foreach_set("color",attr.reshape(-1,4).astype(np.float32).ravel())
    if smooth: me.polygons.foreach_set("use_smooth",np.ones(len(me.polygons),dtype=bool))
    me.materials.append(mat); me.update(); return link(bpy.data.objects.new(name,me))
def glass_mat(name="glass",tint=(0.80,0.90,0.90),refl=0.9,base=0.05):
    n=NT(name); lw=n.n("Fresnel",{"IOR":1.45}).outputs[0]; t=n.n("BsdfTransparent",{"Color":(*tint,1)}); gl=n.n("BsdfAnisotropic",{"Color":(0.9,0.96,1,1),"Roughness":0.02}); m=n.n("MixShader",{0:n.math("ADD",n.math("MULTIPLY",lw,refl),base),1:t.outputs[0],2:gl.outputs[0]}); n.t.links.new(m.outputs[0],n.out.inputs[0]); return n.m
def rod(B,a,b,w,h=None,col=(0.5,0.5,0.5,1)):
    a,b=Vector(a),Vector(b); d=b-a; B.add((a+b)/2,(d.length,w,h or w),rot=d.to_track_quat('X','Z').to_matrix(),col=col)
def tube(name,pts,r,mat,k=20,cap=True):
    """折れ線にそった丸いパイプ。"""
    P=np.array(pts,float); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); up=np.array([0,0,1.0]) if abs(T[0][2])<0.95 else np.array([1.0,0,0]); S=np.cross(T,up); S/=np.linalg.norm(S,axis=1,keepdims=True); U=np.cross(S,T); a=np.linspace(0,2*math.pi,k,endpoint=False); r=np.broadcast_to(r,len(P)); Q=P[:,None]+r[:,None,None]*(S[:,None]*np.cos(a)[None,:,None]+U[:,None]*np.sin(a)[None,:,None]); o=grid(name,Q,mat,wrap=True)
    if cap: mesh_obj(name+"c",[*map(tuple,Q[0]),*map(tuple,Q[-1])],[tuple(range(k)),tuple(range(2*k-1,k-1,-1))],mat)
    return o
def conifers(places,seed=1,h=(9,15),kinds=4,n=2600,col=((0.012,0.030,0.014),(0.040,0.070,0.028)),zf=None,snow=0.0):
    """針葉樹。枝ごとに葉のかたまりを並べる。"""
    rng=random.Random(seed); lf=NT("needle"); r=lf.n("SeparateColor",{"Color":lf.n("Attribute",attribute_name="rnd").outputs["Color"]}).outputs[0]; c=lf.mix(r,*col)
    if snow: nz=lf.n("SeparateXYZ",{0:lf.n("NewGeometry").outputs["Normal"]}).outputs[2]; c=lf.mix(lf.math("MULTIPLY",lf.math("GREATER_THAN",lf.math("ABSOLUTE",nz),0.45),snow),c,(0.8,0.84,0.9))
    lf.bsdf(color=c,rough=0.85,spec=0.1); bark=plain("cbark",(0.07,0.05,0.038),0.9); protos=[]
    for k in range(kinds):
        co=bpy.data.collections.new(f"con{seed}{k}"); B=Boxes(); B.add((0,0,4.6),(0.30,0.30,9.2),taper=0.15); B.obj("tr",bark,co); V=[];F=[];C=[]; tiers=rng.randint(15,19)
        for i in range(tiers):
            u=i/(tiers-1); z=1.3+8.5*u; R=(2.35*(1-u)**0.85+0.12)*rng.uniform(0.9,1.1); m=max(4,int(10*(1-u*0.55))); a0=rng.random()*6
            for j in range(m):
                a=a0+j*6.283/m+rng.uniform(-.2,.2); rr=R*rng.uniform(0.75,1.1); d=Vector((math.cos(a),math.sin(a),0))
                for q in range(int(n/tiers/m)):
                    s=rng.random()**0.7; p=d*rr*s+Vector((rng.gauss(0,.10),rng.gauss(0,.10),z-0.42*rr*s*s*0.8+rng.gauss(0,.07))); e=(d*rng.uniform(.3,1)+Vector((rng.gauss(0,.6),rng.gauss(0,.6),rng.gauss(-.2,.25)))).normalized()*rng.uniform(.13,.24); w=e.cross(Vector((rng.gauss(0,.5),rng.gauss(0,.5),1))).normalized()*rng.uniform(.05,.09); b=len(V); V+=[p-e,p+w,p+e,p-w]; F.append((b,b+1,b+2,b+3)); C.append((rng.random()*(0.55+0.45*s),0,0,1))
        mesh_obj("nd",V,F,lf.m,co,col=C); protos.append(co)
    for p in places:
        x,y=p[:2]; e=bpy.data.objects.new("con",None); e.instance_type="COLLECTION"; e.instance_collection=rng.choice(protos); s=rng.uniform(*h)/10; e.location=(x,y,zf(x,y) if zf else 0); e.rotation_euler[2]=rng.random()*6.28; e.scale=(s*rng.uniform(.85,1.15),)*2+(s,); link(e)
def scatter(name,P,S,cols,seed=1):
    """点の表にそって、株を置く（ジオメトリノードの複製なので軽い）。"""
    me=bpy.data.meshes.new(name); me.from_pydata(P.tolist(),[],[]); rng=np.random.default_rng(seed)
    for k,ty,v in(("sc","FLOAT",S),("rz","FLOAT",rng.random(len(P))*6.283),("ix","INT",rng.integers(0,len(cols),len(P)))): a=me.attributes.new(k,ty,"POINT"); a.data.foreach_set("value",np.asarray(v,np.float32 if ty=="FLOAT" else np.int32))
    o=link(bpy.data.objects.new(name,me)); T=bpy.data.node_groups.new(name,"GeometryNodeTree"); T.interface.new_socket("G",in_out="INPUT",socket_type="NodeSocketGeometry"); T.interface.new_socket("G",in_out="OUTPUT",socket_type="NodeSocketGeometry"); I=T.nodes.new("NodeGroupInput"); Ou=T.nodes.new("NodeGroupOutput"); lk=T.links.new; par=bpy.data.collections.new(name+"_c"); [par.children.link(c) for c in cols]
    def at(k,ty): x=T.nodes.new("GeometryNodeInputNamedAttribute"); x.data_type=ty; x.inputs[0].default_value=k; return next(s for s in x.outputs if s.enabled and s.name=="Attribute")
    ci=T.nodes.new("GeometryNodeCollectionInfo"); ci.inputs[0].default_value=par; ci.inputs["Separate Children"].default_value=True; ci.inputs["Reset Children"].default_value=True; ip=T.nodes.new("GeometryNodeInstanceOnPoints"); lk(I.outputs[0],ip.inputs["Points"]); lk(ci.outputs[0],ip.inputs["Instance"]); ip.inputs["Pick Instance"].default_value=True; lk(at("ix","INT"),ip.inputs["Instance Index"]); cz=T.nodes.new("ShaderNodeCombineXYZ"); lk(at("rz","FLOAT"),cz.inputs[2]); er=T.nodes.new("FunctionNodeEulerToRotation"); lk(cz.outputs[0],er.inputs[0]); lk(er.outputs[0],ip.inputs["Rotation"]); lk(at("sc","FLOAT"),ip.inputs["Scale"]); lk(ip.outputs[0],Ou.inputs[0]); md=o.modifiers.new("i","NODES"); md.node_group=T; return o
def run(cams,scene,SAMPLES,EXPO,names,OUT,test=False,bounces=7,diffuse={}):
    """名前のカットを順に描く。scene(kind,kps) は (scene, 毎コマの更新) を返す。"""
    cur=None
    for nm in sorted(names,key=lambda k:cams.SHOTS[k][0]):
        kind,t0,t1,kps,mode,_=cams.SHOTS[nm]
        if cur!=kind:
            tt=time.time(); sc,upd=scene(kind,kps); cur=kind; cm=camera(24); cm.data.clip_end=20000; cm.data.clip_start=0.05; cm.rotation_mode="QUATERNION"; c=sc.cycles; sc.render.engine="CYCLES"; c.use_denoising=True; c.denoiser="OPENIMAGEDENOISE"; c.use_adaptive_sampling=True; c.adaptive_threshold=0.04; c.max_bounces=bounces; c.diffuse_bounces=diffuse.get(kind,2); c.glossy_bounces=2; c.transmission_bounces=2; c.transparent_max_bounces=8; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=4; c.samples=SAMPLES.get(kind,8); c.denoising_prefilter="FAST"; c.denoising_quality="BALANCED"
            r=sc.render; r.resolution_x,r.resolution_y=cams.W,cams.H; r.use_persistent_data=True; vs=sc.view_settings; vs.view_transform="AgX"; vs.look="AgX - Medium High Contrast"; vs.exposure=EXPO.get(kind,0.42); vl=sc.view_layers[0]; vl.use_pass_z=True; vl.use_pass_vector=True; print("組み立て",kind,round(time.time()-tt),flush=True)
        n=cams.nkeys(nm); d=f"{OUT}/{nm}"; os.makedirs(d,exist_ok=True)
        for i in range(-1,n+1):
            M,f=cams.mat(nm,t0+i/kps); m=Matrix(M.tolist()); cm.location=m.to_translation(); q=m.to_quaternion()
            if i>-1 and q.dot(cm.rotation_quaternion)<0: q.negate()
            cm.rotation_quaternion=q; cm.data.lens=f/cams.H*36
            for k in("location","rotation_quaternion"): cm.keyframe_insert(k,frame=i+1)
            cm.data.keyframe_insert("lens",frame=i+1)
        im=sc.render.image_settings
        if test: sc.render.resolution_percentage=int(os.environ.get("PCT","40")); im.file_format="JPEG"; im.quality=92; idx=sorted({int(round((n-1)*float(u))) for u in os.environ.get("U","0.05,0.95").split(",")})
        else: im.media_type="MULTI_LAYER_IMAGE"; im.file_format="OPEN_EXR_MULTILAYER"; im.color_depth="16"; im.exr_codec="ZIP"; idx=range(n)
        for i in idx:
            fn=f"{d}/{i:04d}"+(".jpg" if test else ".exr")
            if not test and os.path.exists(fn): continue
            t=time.time(); sc.frame_set(i+1); upd and upd(i/kps,i+1); sc.render.filepath=fn+("" if test else ".tmp.exr"); bpy.ops.render.render(write_still=True)
            if not test: os.replace(fn+".tmp.exr",fn)
            print(nm,i,f"/{n-1}",round(time.time()-t,1),flush=True)
