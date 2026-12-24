"""使い方: (k3d フォルダで) python fuji/render.py <カット,カット…> [--test]"""
import sys,os,time,random,math
import numpy as np
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from lib import *
import env,cams,model
from cams import SHOTS,smooth
test="--test" in sys.argv; names=sys.argv[1].split(","); OUT=os.environ.get("KOUT","../keys2")
def pano(path,phase):
    """坂道の壁に映す映像（自作）：雲の上に頭を出した富士山と朝焼け。"""
    if os.path.exists(path): return
    Wp,Hp=6000,1100; rng=np.random.default_rng(5); y=np.linspace(1,0,Hp)[:,None]; X=np.linspace(0,1,Wp)[None]
    def fbm(sx,sy,seed,oct=6):
        import cv2; r=np.random.default_rng(seed); o=np.zeros((Hp,Wp),np.float32); a=0.5
        for k in range(oct): n=r.random((max(2,int(sy*2**k)),max(2,int(sx*2**k))),dtype=np.float32); n[:,-1]=n[:,0]; o+=a*cv2.resize(n,(Wp,Hp),interpolation=cv2.INTER_CUBIC); a*=0.5
        return o
    dawn=[(0.30,(1.0,0.50,0.16)),(0.42,(0.95,0.42,0.30)),(0.62,(0.42,0.26,0.52)),(1.0,(0.05,0.08,0.28))]; night=[(0.30,(0.30,0.20,0.42)),(0.42,(0.14,0.14,0.42)),(0.62,(0.05,0.07,0.26)),(1.0,(0.01,0.015,0.07))]; st=dawn if phase else night
    sky=np.stack([np.interp(y[:,0],[s[0] for s in st],[s[1][c] for s in st]) for c in range(3)],-1)[:,None].repeat(Wp,1); c=fbm(10,9,1); streak=np.clip((c-0.55)*4,0,1)*np.clip(1-np.abs(y-0.62)/0.3,0,1); sky=sky*(1-0.5*streak[...,None])+np.array([1.0,0.45,0.25] if phase else [0.2,0.17,0.4])*0.6*streak[...,None]
    gl=np.exp(-(((X-0.62)*5.45)**2+((y-0.36)*1.6)**2)*7); sky+=gl[...,None]*np.array([1.6,0.85,0.35] if phase else [0.15,0.08,0.12])
    img=sky
    for cx in(0.30,0.80):   # 富士山（2か所）
        d=np.abs(X-cx)*Wp/Hp; h=0.30+0.52*np.exp(-np.maximum(d-0.05,0)/0.42)-0.012*(fbm(300,4,9,3)-0.45); m=np.clip((h-y)*180,0,1); sn=np.clip((y-0.62+0.22*(fbm(200,5,3,4)-0.47))*12,0,1); lit=np.clip(0.55+(X-cx)*9,0.25,1.0); rock=np.array([0.10,0.07,0.12]); sc=(np.array([1.0,0.62,0.50]) if phase else np.array([0.30,0.32,0.55]))
        col=rock*(1-sn[...,None])+sc*lit[...,None]*sn[...,None]; img=img*(1-m[...,None])+col*m[...,None]
    cl=fbm(36,8,12); top=0.36+0.13*(fbm(14,1.2,4,4)-0.47); a=np.clip((top-y+0.22*(cl-0.47))*9,0,1); sh=np.clip(0.35+1.5*(cl-0.33),0.15,1.3); cc=np.array([1.0,0.62,0.45] if phase else [0.24,0.24,0.46]); img=img*(1-a[...,None])+(cc*sh[...,None]+np.array([0.02,0.02,0.06]))*a[...,None]
    im=bpy.data.images.new("p",Wp,Hp,float_buffer=True); o=np.ones((Hp,Wp,4),np.float32); o[...,:3]=np.clip(img[::-1],0,3); im.pixels.foreach_set(o.ravel()); im.filepath_raw=path; im.file_format="OPEN_EXR"; im.save()
def ramp_scene(sc):
    for k in(0,1): pano(os.path.abspath(f"../work2/pano{k}.exr"),k)
    n=NT("proj"); uv=n.n("UVMap",uv_map="uv").outputs[0]; T=[]
    for k in(0,1): x=n.n("TexImage",{"Vector":uv}); x.image=bpy.data.images.load(os.path.abspath(f"../work2/pano{k}.exr")); T.append(x.outputs[0])
    v=n.n("Value"); v.name="mixv"; e=n.n("Emission",{"Color":n.mix(v.outputs[0],T[0],T[1]),"Strength":1.35}); n.t.links.new(e.outputs[0],n.out.inputs[0]); scr=n.m
    dark=plain("dk",(0.018,0.018,0.02),0.55); fl=plain("fl",(0.05,0.048,0.05),0.28,spec=0.6); met=plain("met",(0.03,0.03,0.032),0.35,0.8)
    a=np.linspace(0,2*math.pi,241); sl=12.3*1.05/11/1.05     # 1ラジアンあたりの登り
    zr=lambda t: sl*(t+1.25)
    A=np.linspace(-1.25-2*math.pi*0.45,-1.25+2*math.pi*0.75,300)
    def band(r0,z0,r1,z1,m,uvv=False,flip=False,off=0): P=np.stack([np.stack([r*np.cos(A),r*np.sin(A),zr(A)+z],-1) for r,z in((r0,z0),(r1,z1))]); return model.grid("band",P,m,flip=flip,wrap=False,uv=(lambda i,j:(((A[min(j,299)]+1.25)/(2*math.pi))*1.0+0.05,float(i))) if uvv else None)
    band(14.0,0.35,16.4,7.6,scr,True); band(14.0,-0.02,14.0,0.36,dark); band(16.4,7.6,10.0,8.4,dark); band(10.6,0,14.05,0,fl); band(10.55,-0.35,10.55,0.12,dark); band(10.6,-0.35,14.0,-0.35,dark)
    core=np.stack([np.stack([4.2*np.cos(a),4.2*np.sin(a),np.full(241,z)],-1) for z in(-9,18)]); model.grid("core",core,plain("core",(0.10,0.10,0.11),0.6),wrap=False)
    R=Boxes(); gm=model.glass_mat(); band(10.68,0.12,10.68,1.02,gm)
    for i in range(0,300,1):
        if i<299:
            p=[Vector((10.68*math.cos(A[j]),10.68*math.sin(A[j]),zr(A[j])+1.08)) for j in(i,i+1)]; d=p[1]-p[0]; R.add((p[0]+p[1])/2,(d.length*1.03,0.05,0.045),rot=d.to_track_quat('X','Z').to_matrix())
        if i%5==0: R.add((10.68*math.cos(A[i]),10.68*math.sin(A[i]),zr(A[i])+0.5),(0.03,0.05,1.1),rot=A[i])
    R.obj("hand",met); pl=[]
    for t,r in((0.42,13.2),(0.80,12.0),(0.87,12.7),(1.5,12.5),(2.4,12.6)): pl.append((r*math.cos(t),r*math.sin(t),zr(t)))
    env.people(pl)
    for m in bpy.data.materials:
        if m.name.startswith(("cl","skin","hair")): b=m.node_tree.nodes["Principled BSDF"]; c=b.inputs["Base Color"].default_value; b.inputs["Base Color"].default_value=(c[0]*.5,c[1]*.5,c[2]*.5,1)
    env.sky(sun=0,strength=0.0004,clouds=False)
    def upd(t,fr): v.outputs[0].default_value=smooth((t-0.7)/2.0); n.t.update_tag()
    return upd
def scene(kind,kps):
    sc=reset(); sc["kind"]=kind; upd=None; SUN=dict(sun_el=21,sun_az=246,sun=5.2,sun_col=(1,0.90,0.77))
    if kind in("day","drip","asm"): model.building(anim=kind=="asm",kps=kps); model.site(drip=kps if kind=="drip" else False); env.sky(**SUN)
    elif kind=="dusk":
        model.building(night=True); model.site(night=True); env.sky(sun_el=5,sun_az=200,sun=1.0,sun_col=(1,0.42,0.33),strength=0.05,day=[(0.0,(1.0,0.50,0.30)),(0.07,(0.72,0.40,0.42)),(0.24,(0.20,0.20,0.46)),(1.0,(0.02,0.035,0.13))],cloud=(0.60,0.34,0.38))
        def spot(p,q,e,sz=1.5,col=(1,0.78,0.52)):
            ld=bpy.data.lights.new("up","SPOT"); ld.energy=e; ld.color=col; ld.spot_size=sz; ld.spot_blend=1.0; ld.shadow_soft_size=0.3; o=link(bpy.data.objects.new("up",ld)); o.location=p; o.rotation_euler=(Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler(); o.visible_glossy=False; o.visible_camera=False
        for i in range(11): a=math.pi+math.pi*(i+0.5)/11; spot((13*math.cos(a),11*math.sin(a)-3,0.1),(14*math.cos(a),10*math.sin(a),9.5),2600)
        for x in(-19,-12,12,19): ld=bpy.data.lights.new("hl","AREA"); ld.size=6; ld.energy=900; ld.color=(1,0.82,0.6); o=link(bpy.data.objects.new("hl",ld)); o.location=(x,7,12.6); o.visible_camera=False; o.visible_glossy=False
    elif kind=="cut":
        model.building(cut=True); model.site(); env.sky(**SUN); P,k=model.ramp_path(700); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); S=np.stack([T[:,1],-T[:,0],np.zeros(len(T))],-1); S/=np.linalg.norm(S,axis=1,keepdims=True); up=np.array([0,0,1.0]); w=plain("rampw",(0.60,0.59,0.57),0.6); hw=1.15
        G=lambda a,za,b,zb,m,f=False: model.grid("r",np.stack([P+S*a+up*za,P+S*b+up*zb]),m,wrap=False,flip=f)
        G(-hw,0,hw,0,plain("rampf",(0.34,0.33,0.32),0.6)); G(hw,-0.28,-hw,-0.28,w); G(hw,-0.28,hw,0.95,w); G(-hw,-0.28,-hw,0.95,w); np.save("../work2/ramp.npy",P); print("巻き数",round(k,2))
        a=np.linspace(0,2*math.pi,90); model.grid("core",np.stack([np.stack([2.6*np.cos(a),2.6*np.sin(a),np.full(90,z)],-1) for z in(0,12.6)]),w,wrap=False); env.poly("cutfloor",[(p[0],p[1]) for p in model.surf(np.zeros(60),np.linspace(0,2*math.pi,60,endpoint=False),0.0)],0.05,w,thick=0.3)
        env.people([tuple(P[i]) for i in(60,150,158,260,350,357,455,540,620)],seed=2)
    elif kind=="ramp": upd=ramp_scene(sc)
    elif kind=="hall":
        model.site(); [bpy.data.objects.remove(o) for o in list(sc.objects) if o.name.startswith(("beam","cyl","gaku","kusabi"))]; env.sky(**SUN); R=Matrix.Rotation(model.AZ,3,'Z'); q=lambda x,y,z:tuple(R@Vector((x,y,z+13))); wl=plain("hw",(0.42,0.41,0.40),0.75); fl=NT("hf2"); fl.bsdf(color=(0.10,0.098,0.095),rough=0.10,spec=0.6); B=Boxes()
        for c,s in(((-7,-5.2,1.9),(18,0.3,4.6)),((-7,5.2,1.9),(18,0.3,4.6)),((-7,0,4.05),(18,10.6,0.5)),((-16,0,1.9),(0.3,10.6,4.6))): B.add(q(*c),s,rot=R)
        B.obj("room",wl); B=Boxes(); B.add(q(-7,0,-0.2),(18,10.6,0.4),rot=R); B.obj("rfloor",fl.m); B=Boxes()
        for y in(-1.75,1.75): B.add(q(1.9,y,1.9),(0.10,0.06,4.0),rot=R)
        for z in(0.04,3.78): B.add(q(1.9,0,z),(0.14,10.4,0.08),rot=R)
        B.obj("sash",plain("sash",(0.03,0.032,0.035),0.4,0.5)); wm=env.water_mat(0.12); wp=[q(2.0,-5.6,0)[:2],q(9.5,-5.6,0)[:2],q(9.5,5.6,0)[:2],q(2.0,5.6,0)[:2]]; env.poly("terrace",wp,12.97,wm); B=Boxes(); B.add(q(9.6,0,-0.15),(0.25,11.4,0.42),rot=R); B.add(q(5.7,0,-0.6),(7.8,11.4,0.6),rot=R); B.obj("edge",plain("edge",(0.55,0.55,0.54),0.6)); env.people([q(0.6,-2.9,0),q(0.9,3.3,0),q(1.1,3.9,0)],seed=4)
    cm=camera(24); cm.data.clip_end=20000; cm.rotation_mode="QUATERNION"; c=sc.cycles; sc.render.engine="CYCLES"; c.use_denoising=True; c.denoiser="OPENIMAGEDENOISE"; c.use_adaptive_sampling=True; c.adaptive_threshold=0.04; c.max_bounces=7; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=2; c.transparent_max_bounces=6; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=4; c.samples={"ramp":14,"hall":14,"dusk":14}.get(kind,8); c.denoising_prefilter="FAST"; c.denoising_quality="BALANCED"
    r=sc.render; r.resolution_x,r.resolution_y=cams.W,cams.H; r.use_persistent_data=True; vs=sc.view_settings; vs.view_transform="AgX"; vs.look="AgX - Medium High Contrast"; vs.exposure={"dusk":0.9,"ramp":0.4}.get(kind,0.42); vl=sc.view_layers[0]; vl.use_pass_z=True; vl.use_pass_vector=True; return sc,cm,upd
cur=None; os.makedirs("../work2",exist_ok=True)
for nm in sorted(names,key=lambda k:SHOTS[k][0]):
    kind,t0,t1,kps,mode,_=SHOTS[nm]
    if cur!=kind: tt=time.time(); sc,cm,upd=scene(kind,kps); cur=kind; print("組み立て",kind,round(time.time()-tt),flush=True)
    n=cams.nkeys(nm); d=f"{OUT}/{nm}"; os.makedirs(d,exist_ok=True)
    def setcam(i):
        M,f=cams.mat(nm,t0+i/kps); m=Matrix(M.tolist()); cm.location=m.to_translation(); q=m.to_quaternion(); q.negate() if i>-1 and q.dot(cm.rotation_quaternion)<0 else None
        cm.rotation_quaternion=q; cm.data.lens=f/cams.H*36
        for c in("location","rotation_quaternion"): cm.keyframe_insert(c,frame=i+1)
        cm.data.keyframe_insert("lens",frame=i+1)
    for i in range(-1,n+1): setcam(i)
    im=sc.render.image_settings
    if test: sc.render.resolution_percentage=int(os.environ.get("PCT","40")); im.file_format="JPEG"; im.quality=92; idx=sorted({int(round((n-1)*float(u))) for u in os.environ.get("U","0.05,0.95").split(",")})
    else: im.media_type="MULTI_LAYER_IMAGE"; im.file_format="OPEN_EXR_MULTILAYER"; im.color_depth="16"; im.exr_codec="ZIP"; idx=range(n)
    for i in idx:
        fn=f"{d}/{i:04d}"+(".jpg" if test else ".exr")
        if not test and os.path.exists(fn): continue
        t=time.time(); sc.frame_set(i+1)
        if upd: upd(i/kps,i+1)
        sc.render.filepath=fn+("" if test else ".tmp.exr"); bpy.ops.render.render(write_still=True)
        if not test: os.replace(fn+".tmp.exr",fn)
        print(nm,i,f"/{n-1}",round(time.time()-t,1),flush=True)
