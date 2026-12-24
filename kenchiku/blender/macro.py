"""石の表面の大写し。割れ肌を本物の凹凸として作る。最後の1枚がすべりこむ。"""
import numpy as np, random
from lib import *
import museum
from cams import smooth
def field(h,w,sx,sy,beta,seed):
    r=np.random.default_rng(seed); f=np.fft.fft2(r.standard_normal((h,w))); y=np.fft.fftfreq(h)[:,None]*h; x=np.fft.fftfreq(w)[None]*w; k=np.sqrt((x*sx)**2+(y*sy)**2); k[0,0]=1; a=np.real(np.fft.ifft2(f/(k+0.6)**beta)); return (a-a.mean())/a.std()
def build():
    nx,ny=230,160; w,h=0.70,0.50; g=0.006; obs=[]; rng=random.Random(6)
    nt=NT("mgran"); uv=nt.n("UVMap",uv_map="uv").outputs[0]; at=nt.n("SeparateColor",{"Color":nt.n("Attribute",attribute_name="rnd").outputs["Color"]}); r1=at.outputs[0]
    p=nt.n("VectorMath",{0:uv,1:nt.n("CombineXYZ",{"X":nt.math("MULTIPLY",at.outputs[1],37.0),"Y":nt.math("MULTIPLY",at.outputs[2],53.0)}).outputs[0]},operation="ADD").outputs[0]
    st=nt.n("TexNoise",{"Vector":nt.n("Mapping",{"Vector":p,"Scale":(3.0,16.0,1)}).outputs[0],"Scale":1.8,"Detail":9.0,"Roughness":0.7,"Distortion":0.7}).outputs[0]
    gr=nt.n("TexVoronoi",{"Vector":p,"Scale":260.0}); grc=nt.n("SeparateColor",{"Color":gr.outputs["Color"]}).outputs[0]; fn=nt.n("TexNoise",{"Vector":p,"Scale":190.0,"Detail":4.0,"Roughness":0.8}).outputs[0]
    c=nt.mix(1.0,nt.ramp(r1,[(0,(0.07,0.075,0.082)),(0.5,(0.125,0.13,0.137)),(1,(0.23,0.23,0.23))]),nt.ramp(st,[(0.35,(0.5,0.5,0.52)),(0.55,(1,1,1)),(0.72,(2.1,2.05,1.95))]),"MULTIPLY")
    c=nt.mix(1.0,c,nt.ramp(grc,[(0,(0.45,0.45,0.47)),(0.6,(1.0,1.0,1.0)),(0.9,(1.9,1.87,1.8))]),"MULTIPLY")
    nt.bsdf(color=c,rough=nt.math("MULTIPLY_ADD",grc,-0.3,0.75),normal=nt.n("Bump",{"Height":nt.math("ADD",fn,nt.math("MULTIPLY",grc,0.6)),"Strength":0.55,"Distance":0.0025}).outputs[0],spec=0.45); mat=nt.m
    last=None
    for r in range(-1,6):
        x=-2.9+(0.35 if r%2 else 0)+rng.uniform(-.08,.08); 
        for cidx in range(8):
            ww=w*rng.uniform(0.82,1.2); cx,cz=x+ww/2,r*h+h/2; x+=ww
            s=rng.randrange(10**6); big=field(ny,nx,1.0,1.7,1.9,s); str_=field(ny,nx,1.0,4.2,1.25,s+1); d=big*0.010+str_*0.0052
            q=0.007; d=d*0.45+np.round((d+0.002*field(ny,nx,1,2,1.2,s+2))/q)*q*0.55; d+=rng.uniform(0.0,0.03)
            X=np.linspace(-(ww-g)/2,(ww-g)/2,nx); Z=np.linspace(-(h-g)/2,(h-g)/2,ny); XX,ZZ=np.meshgrid(X,Z)
            ed=np.minimum(np.minimum(XX-X[0],X[-1]-XX),np.minimum(ZZ-Z[0],Z[-1]-ZZ)); d=d*np.clip(ed/0.02,0.35,1)-0.004*(ed<0.003)
            V=np.stack([XX,-0.05-d,ZZ],-1).reshape(-1,3); B=V.copy(); 
            I=np.arange(nx*ny).reshape(ny,nx); F=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4)
            rim=np.concatenate([I[0,:],I[1:,-1],I[-1,-2::-1],I[-2:0:-1,0]]); base=len(V); RB=V[rim].copy(); RB[:,1]=0.05; V=np.concatenate([V,RB]); m=len(rim); j=(np.arange(m)+1)%m
            F=np.concatenate([F,np.stack([rim[j],rim,base+np.arange(m),base+j],-1)])
            me=bpy.data.meshes.new("m"); me.vertices.add(len(V)); me.vertices.foreach_set("co",V.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set("vertex_index",F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start",np.arange(0,F.size,4,dtype=np.int32))
            me.update(calc_edges=True); ul=me.uv_layers.new(name="uv"); ul.data.foreach_set("uv",(V[F.ravel()][:,[0,2]]+V[F.ravel()][:,[1,1]]*np.array([1.0,0.3])).astype(np.float32).ravel()); a=me.attributes.new("rnd","FLOAT_COLOR","FACE"); a.data.foreach_set("color",np.tile(np.array([rng.random(),rng.random(),rng.random(),1],np.float32),len(F))); me.materials.append(mat)
            o=link(bpy.data.objects.new("st",me)); o.location=(cx,0,cz)
            if r==2 and abs(cx-0.30)<0.36 and last is None: last=o; 
            obs.append(o)
    dk=plain("jnt",(0.02,0.021,0.023),0.9); mesh_obj("bk",[(-5,0.06,-2),(5,0.06,-2),(5,0.06,5),(-5,0.06,5)],[(0,1,2,3)],dk)
    import env; env.sky(sun_el=40,sun_az=214,sun=7.5,sun_col=(1,0.90,0.78),strength=0.05,day=[(0.0,(0.75,0.76,0.78)),(0.1,(0.6,0.66,0.74)),(0.35,(0.4,0.5,0.66)),(1.0,(0.2,0.3,0.5))])
    home=last.location.copy(); bpy.context.scene["last"]=list(home); print("LAST",list(home),[round(v,3) for v in last.dimensions],flush=True)
    def upd(t,fr):
        u=min(1,max(0,(t-2.4)/2.3)); v=1-(1-u)**3; last.location=home+Vector((0.0,-0.55*(1-v),0.10*(1-v)**2)); last.rotation_euler=(0.10*(1-v),0,0.16*(1-v)); last.keyframe_insert("location",frame=fr); last.keyframe_insert("rotation_euler",frame=fr)
    return upd
