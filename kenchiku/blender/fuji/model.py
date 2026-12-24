"""静岡県富士山世界遺産センター。逆さの円すいを、ななめの木の部品（84本×2方向×42個＝7056個）で編む。
寸法は公表値（足もと直径 約10m・上 約46m・最高 18.5m）に合わせ、形は写真を見て似せたもの。まわりの町は架空。"""
import math, os, random, sys
import numpy as np
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from lib import *
import env
HT=13.6; N=84; M=42; AZ=math.radians(36); FD=4000.0; FS=FD/18500; TOP=(23.0,16.0)
_s=np.linspace(0,1,401); _g=np.interp(_s,[0,.1,.25,.5,.75,.9,1],[0,.062,.19,.485,.80,.945,1.0]); _k=np.exp(-np.linspace(-2.5,2.5,81)**2); _k/=_k.sum(); _p=np.concatenate([2*_g[0]-_g[40:0:-1],_g,2*_g[-1]-_g[-2:-42:-1]]); _g=np.convolve(_p,_k,"valid"); _g=(_g-_g[0])/(_g[-1]-_g[0])
def g(s): return np.interp(s,_s,_g)
def surf(s,th,off=0.0):
    """逆さの円すいの面の点。s=0が地面、1が屋根の下。off は外向き。"""
    s=np.asarray(s,float); th=np.asarray(th,float); q=g(s); a=5+(TOP[0]-5)*q+off; b=5+(TOP[1]-5)*q+off
    return np.stack([a*np.cos(th),b*np.sin(th),s*HT],-1)
def normal(s,th):
    e=1e-3; ds=surf(np.minimum(s+e,1),th)-surf(np.maximum(s-e,0),th); dt=surf(s,th+e)-surf(s,th-e); n=np.cross(dt,ds); return n/np.linalg.norm(n,axis=-1,keepdims=True)
def twist(s): return 1.15*(1-(1-s)**1.55)
def pieces():
    out=[]
    s=np.linspace(0,1,M+1)
    for sg in(1,-1):
        for k in range(N):
            th=2*math.pi*(k+(0.25 if sg>0 else -0.25))/N+sg*twist(s); P=surf(s,th); n=normal(s,th)
            for j in range(M): out.append((P[j],P[j+1],(n[j]+n[j+1])/2,(s[j]+s[j+1])/2,sg))
    return out
def wood(name="hinoki"):
    n=NT(name); uv=n.n("UVMap",uv_map="uv").outputs[0]; r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]})
    off=n.n("CombineXYZ",{"X":n.math("MULTIPLY",r.outputs[0],31.0),"Y":n.math("MULTIPLY",r.outputs[1],17.0)}).outputs[0]; p=n.n("VectorMath",{0:uv,1:off},operation="ADD").outputs[0]
    gr=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(1.3,24.0,1.0)}).outputs[0],"Scale":2.0,"Detail":5.0,"Distortion":0.7}).outputs[0]; fi=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":p,"Scale":(4.0,130.0,1.0)}).outputs[0],"Scale":2.0,"Detail":3.0}).outputs[0]
    c=n.ramp(gr,[(0.28,(0.40,0.215,0.095)),(0.5,(0.55,0.325,0.16)),(0.74,(0.66,0.43,0.235))]); c=n.mix(1.0,c,n.ramp(fi,[(0.3,(0.86,0.84,0.80)),(0.7,(1.06,1.06,1.06))]),"MULTIPLY"); c=n.mix(1.0,c,n.ramp(r.outputs[0],[(0,(0.78,0.75,0.72)),(1,(1.12,1.12,1.12))]),"MULTIPLY")
    n.bsdf(color=c,rough=0.58,spec=0.3,normal=n.n("Bump",{"Height":fi,"Strength":0.25,"Distance":0.004}).outputs[0]); return n.m
def lattice(anim=False,back_only=False,kps=15,seed=6):
    rng=random.Random(seed); V=[];F=[];C=[];UV=[]; A={k:[] for k in("cen","st","ax","an","t0")}; Q=Boxes.Q
    for a,b,n,s,sg in pieces():
        if back_only and (a[1]+b[1])/2<1.0: continue
        t=b-a; L=np.linalg.norm(t); t/=L; n=n-t*(n@t); n/=np.linalg.norm(n); w=np.cross(n,t); c=(a+b)/2+n*0.10; hw=0.045+0.040*s; hd=0.13; hl=L/2*(0.985 if anim else 1.03); i0=len(V)
        P=[(-hl,-hw,-hd),(hl,-hw,-hd),(hl,hw,-hd),(-hl,hw,-hd),(-hl,-hw,hd),(hl,-hw,hd),(hl,hw,hd),(-hl,hw,hd)]; V+=[c+t*x+w*y+n*z for x,y,z in P]; r=(rng.random(),rng.random(),0,1)
        for q in Q: F.append(tuple(i0+i for i in q)); C.append(r); UV+=[(P[i][0],P[i][1]+P[i][2]*1.7) for i in q]
        if anim:
            th=math.atan2(c[1],c[0]); t0=0.05+2.35*s**0.8+rng.uniform(0,0.35); d=np.array([math.cos(th),math.sin(th),0]); st=d*rng.uniform(6,16)+np.array([rng.gauss(0,3),rng.gauss(0,3),rng.uniform(2,14)]); ax=[rng.gauss(0,1) for _ in range(3)]
            for k,v in(("cen",c),("st",st),("ax",ax),("an",rng.uniform(-4,4)),("t0",t0)): A[k]+=[v]*8
    o=mesh_obj("lattice",V,F,wood(),uv=UV,col=C)
    if anim:
        for k,v in A.items():
            at=o.data.attributes.new(k,"FLOAT_VECTOR" if k in("cen","st","ax") else "FLOAT","POINT"); at.data.foreach_set("vector" if k in("cen","st","ax") else "value",np.asarray(v,np.float32).ravel())
        T=bpy.data.node_groups.new("fly","GeometryNodeTree"); T.interface.new_socket("G",in_out="INPUT",socket_type="NodeSocketGeometry"); T.interface.new_socket("G",in_out="OUTPUT",socket_type="NodeSocketGeometry"); I=T.nodes.new("NodeGroupInput"); O=T.nodes.new("NodeGroupOutput"); lk=T.links.new
        def at(k,vec):
            x=T.nodes.new("GeometryNodeInputNamedAttribute"); x.data_type="FLOAT_VECTOR" if vec else "FLOAT"; x.inputs[0].default_value=k; return next(s for s in x.outputs if s.enabled and s.name=="Attribute")
        def ma(op,a,b=0.0,clamp=False):
            x=T.nodes.new("ShaderNodeMath"); x.operation=op; x.use_clamp=clamp
            for i,v in enumerate((a,b)): lk(v,x.inputs[i]) if isinstance(v,bpy.types.NodeSocket) else setattr(x.inputs[i],"default_value",v)
            return x.outputs[0]
        def ve(op,a,b=None,sc=None):
            x=T.nodes.new("ShaderNodeVectorMath"); x.operation=op; lk(a,x.inputs[0])
            if b is not None: lk(b,x.inputs[1])
            if sc is not None: lk(sc,x.inputs["Scale"])
            return x.outputs[0]
        fr=T.nodes.new("GeometryNodeInputSceneTime").outputs["Frame"]; t=ma("DIVIDE",ma("SUBTRACT",fr,1.0),float(kps)); u=ma("DIVIDE",ma("SUBTRACT",t,at("t0",0)),0.75,True); w=ma("POWER",ma("SUBTRACT",1.0,u),2.6); v1=ma("MULTIPLY",u,8.0,True)
        cen=at("cen",1); d=ve("SUBTRACT",T.nodes.new("GeometryNodeInputPosition").outputs[0],cen); R=T.nodes.new("ShaderNodeVectorRotate"); lk(d,R.inputs["Vector"]); lk(at("ax",1),R.inputs["Axis"]); lk(ma("MULTIPLY",at("an",0),w),R.inputs["Angle"])
        p=ve("ADD",ve("ADD",ve("SCALE",R.outputs[0],sc=v1),cen),ve("SCALE",at("st",1),sc=w)); S=T.nodes.new("GeometryNodeSetPosition"); lk(I.outputs[0],S.inputs["Geometry"]); lk(p,S.inputs["Position"]); lk(S.outputs[0],O.inputs[0]); m=o.modifiers.new("fly","NODES"); m.node_group=T
    return o
def grid(name,P,mat,flip=False,wrap=True,uv=None,smooth=True):
    a,b=P.shape[:2]; F=[];U=[]
    for i in range(a-1):
        for j in range(b if wrap else b-1):
            k=(j+1)%b; f=(i*b+j,i*b+k,(i+1)*b+k,(i+1)*b+j); F.append(f[::-1] if flip else f)
            if uv is not None: q=[uv(i,j),uv(i,j+1),uv(i+1,j+1),uv(i+1,j)]; U+=q[::-1] if flip else q
    return mesh_obj(name,P.reshape(-1,3),F,mat,smooth=smooth,uv=U or None)
ROOF=(-27.0,27.5,-18.5,25.0)
def glass_mat():
    n=NT("glass"); lw=n.n("Fresnel",{"IOR":1.45}).outputs[0]; t=n.n("BsdfTransparent",{"Color":(0.80,0.90,0.90,1)}); gl=n.n("BsdfAnisotropic",{"Color":(0.9,0.96,1,1),"Roughness":0.02}); m=n.n("MixShader",{0:n.math("ADD",n.math("MULTIPLY",lw,0.9),0.05),1:t.outputs[0],2:gl.outputs[0]}); n.t.links.new(m.outputs[0],n.out.inputs[0]); return n.m
def building(anim=False,cut=False,kps=15,night=False):
    lattice(anim,cut,kps); white=plain("white",(0.76,0.765,0.77),0.5); n=NT("shell"); n.bsdf(color=(0.74,0.73,0.71),rough=0.8,emit=(0.80,0.78,0.74,1),estr=0.0 if night or cut else 0.27); shellm=n.m
    s=np.linspace(0,1,60); th=np.linspace(0,2*math.pi,180,endpoint=False)
    if cut: th=np.linspace(0.05,math.pi-0.05,90)
    P=surf(s[:,None]*np.ones((1,len(th))),th[None]*np.ones((60,1)),-0.22); None if cut else grid("shell",P,shellm)
    x0,x1,y0,y1=ROOF
    if not cut:
        k=len(th); r=surf(np.ones(k),th,0.0); R=[]
        for t in th:
            c,q=math.cos(t),math.sin(t); m=min((x1/c if c>0 else x0/c) if abs(c)>1e-6 else 1e9,(y1/q if q>0 else y0/q) if abs(q)>1e-6 else 1e9); R.append((c*m,q*m))
        for cx,cy in((x0,y0),(x1,y0),(x1,y1),(x0,y1)): i=min(range(k),key=lambda i:(R[i][0]-cx)**2+(R[i][1]-cy)**2); R[i]=(cx,cy)
        R=np.array(R); e=np.concatenate([R,np.full((k,1),14.5)],1); grid("soffit",np.stack([r+np.array([0,0,0.05]),e]),white,smooth=False)
        t=np.concatenate([R,np.full((k,1),16.0)],1); grid("fascia",np.stack([e,t]),white,smooth=False); mesh_obj("rooftop",t,[tuple(range(k))],white)
        B=Boxes(); B.add((-2,8,17.0),(20,14,2.2)); B.add((3,9,18.2),(9,9,0.7)); B.obj("pent",white)
        gm=glass_mat(); B=Boxes(); y=-3.0; H=13.9
        W=[((x0+2,y),(x1-2.5,y)),((x0+2,y),(x0+2,y1-2)),((x1-2.5,y),(x1-2.5,y1-2))]; V=[];F=[]; fin=Boxes(); rail=Boxes()
        for a,b in W:
            i=len(V); V+=[(*a,0),(*b,0),(*b,H),(*a,H)]; F.append((i,i+1,i+2,i+3)); L=math.hypot(b[0]-a[0],b[1]-a[1]); k=int(L/1.5); rot=math.atan2(b[1]-a[1],b[0]-a[0])
            for j in range(k+1):
                u=j/k; q=(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u); 
                if q[1]<=y+0.01 and abs(q[0])<4.6: continue
                fin.add((*q,H/2),(0.05,0.34,H),rot=rot)
            for z in(0.1,4.6,9.2): rail.add(((a[0]+b[0])/2,(a[1]+b[1])/2,z),(L,0.05,0.07),rot=rot)
        mesh_obj("glasswall",V,F,gm); fin.obj("fins",plain("fin",(0.52,0.62,0.64),0.25,0.2)); rail.obj("rails",plain("rail",(0.5,0.53,0.55),0.35,0.7))
        env.poly("hallfloor",[(x0+2,y),(x1-2.5,y),(x1-2.5,y1-2),(x0+2,y1-2)],0.03,plain("hf",(0.40,0.40,0.39),0.35),thick=0.3)
        I=Boxes(); I.add((0,y1-2.1,7),(x1-x0-5,0.2,14)); I.add((-18,16,2.2),(9,8,4.4)); I.add((17,15,2.2),(10,9,4.4)); I.add((17,17,6.8),(12,8,0.35)); I.add((-18,17,6.8),(12,8,0.35)); I.obj("inner",plain("innerw",(0.62,0.61,0.59),0.7))
        T=Boxes(); rng=random.Random(3)
        for i in range(9): x=-22+i*1.75 if i<9 else 0; T.add((x,1.0+(i%2)*1.8,0.72),(0.8,0.8,0.05)); T.add((x,1.0+(i%2)*1.8,0.36),(0.07,0.07,0.7)); [T.add((x+dx,1.0+(i%2)*1.8,0.45),(0.42,0.42,0.05)) or T.add((x+dx*1.35,1.0+(i%2)*1.8,0.7),(0.05,0.42,0.5)) for dx in(-0.72,0.72)]
        T.obj("tables",plain("tab",(0.50,0.32,0.17),0.5))
        em=emit("lamp",(1,0.86,0.66),14 if night else 5); Lp=Boxes()
        for x in(-20,-14,14,20):
            for yy in(1.5,6,11): Lp.add((x,yy,13.2),(1.6,0.12,0.05))
        Lp.obj("lamps",em)
def torii(c=(39,-15),rot=None,H=13.0,W=8.8):
    red=plain("verm",(0.72,0.075,0.018),0.38); blk=plain("kasagi",(0.02,0.022,0.025),0.45); st=plain("stone",(0.38,0.375,0.36),0.85,noise=0.2,scale=2); rot=AZ-math.pi/2+0.12 if rot is None else rot; R=Matrix.Rotation(rot,3,'Z'); q=lambda x,y,z:tuple(R@Vector((x,y,z))+Vector((c[0],c[1],0)))
    def cyl(p0,p1,r0,r1,mat,k=40):
        a,b=Vector(p0),Vector(p1); D=(b-a).to_track_quat('Z','X').to_matrix(); V=[a+D@Vector((r0*math.cos(i*6.28318/k),r0*math.sin(i*6.28318/k),0)) for i in range(k)]+[b+D@Vector((r1*math.cos(i*6.28318/k),r1*math.sin(i*6.28318/k),0)) for i in range(k)]; mesh_obj("cyl",V,[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[tuple(range(k,2*k))],mat,smooth=False)
    for s in(-1,1): cyl(q(s*W/2*1.10,0,1.3),q(s*W/2*0.94,0,H-1.2),0.62,0.52,red); cyl(q(s*W/2*1.12,0,-0.3),q(s*W/2*1.11,0,1.35),0.90,0.86,st)
    def beam(z,h,d,L,mat,sag=0.0):   # 両はしが少し反り上がる横木
        k=24; V=[];F=[]
        for i in range(k+1):
            u=2*i/k-1; x=u*L/2; zz=z+sag*abs(u)**2.6
            for y,dz in((-d/2,-h/2),(d/2,-h/2),(d/2,h/2),(-d/2,h/2)): V.append(q(x*(1+0.02*(dz>0)),y,zz+dz))
        for i in range(k):
            for a in range(4): b=(a+1)%4; F.append((4*i+a,4*i+4+a,4*i+4+b,4*i+b))
        mesh_obj("beam",V,F+[(3,2,1,0),(4*k,4*k+1,4*k+2,4*k+3)],mat)
    beam(H-2.7,0.75,0.5,W*1.42,red); beam(H-0.75,0.85,0.85,W*1.62,red,0.55); beam(H-0.12,0.42,1.25,W*1.70,blk,0.62)
    B=Boxes(); B.add(q(0,0,H-1.72),(1.05,0.3,1.35),rot=R,col=(0,0,0,1)); B.obj("gaku",blk); B=Boxes(); B.add(q(0,-0.17,H-1.72),(0.78,0.03,1.06),rot=R); B.obj("gaku2",plain("gold",(0.10,0.22,0.12),0.4)); B=Boxes(); [B.add(q(s*W*0.30,0,H-2.7),(0.5,0.8,0.55),rot=R) for s in(-1,1)]; B.obj("kusabi",red)
def vnoise(x,per,seed):
    r=np.random.default_rng(seed).random(per); i=np.floor(x).astype(int); f=x-i; f=f*f*(3-2*f); return r[i%per]*(1-f)+r[(i+1)%per]*f
def fuji(day=True):
    """富士山。高さ・距離の比を実際に合わせ（見上げる角度 約11度）、近くに小さく置く。"""
    nr,nt=300,900; rr=np.concatenate([np.linspace(0,0.36,14)[:-1],0.36+(16.5-0.36)*np.linspace(0,1,nr-13)**1.7]); al=np.linspace(-2.1,2.1,nt); A,Rk=np.meshgrid(al,rr)   # A=0 が建物のほう
    h=3.65*np.exp(-np.maximum(Rk-0.36,0)/4.9); w=(A+math.pi)/(2*math.pi)
    gl=0; 
    for f,a,sd in((40,0.5,1),(97,0.3,2),(211,0.2,3)): wob=vnoise(Rk*1.3+sd*7,64,sd+20)*1.6; gl=gl+a*(1-np.abs(2*vnoise(w*f+wob,f,sd)-1))
    amp=0.30*np.clip((Rk-0.30)/1.6,0,1)*np.exp(-Rk/7.5); z=h-amp*(gl-0.35)
    z+=np.where(Rk<0.55,0.045*(vnoise(w*23,23,31)-0.5)*np.clip(Rk/0.36,0,1)-0.10*np.exp(-(Rk/0.2)**2),0)+0.05*np.exp(-(((A+0.9)/0.35)**2+((Rk-0.36)/0.14)**2))   # 剣ヶ峰
    z+=0.24*np.exp(-(((A-1.08)/0.17)**2+((Rk-2.55)/0.42)**2))-0.20*np.exp(-(((A-1.02)/0.13)**2+((Rk-1.85)/0.36)**2))   # 宝永山（右側）
    e=np.clip((16.5-Rk)/5,0,1); z=z*e*e*(3-2*e)-0.02*(1-e); hh=h
    snow=np.clip((hh+0.55*(gl-0.42)+0.30*(vnoise(w*61+Rk*3,61,8)-0.5)-2.05)/0.42,0,1)
    a=AZ+math.pi+A; K=1000*FS; P=np.stack([FD*math.cos(AZ)+Rk*K*np.cos(a),FD*math.sin(AZ)+Rk*K*np.sin(a),z*K],-1)
    n=NT("fuji"); c=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="sn").outputs["Color"]}); p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":0.02,"Detail":8.0,"Roughness":0.7}).outputs[0]
    low=n.mix(n.ramp(n.math("ADD",c.outputs[1],n.math("ADD",n.math("MULTIPLY",n.math("SUBTRACT",t,0.5),0.55),n.math("MULTIPLY",n.math("SUBTRACT",c.outputs[2],0.45),0.16))),[(0.12,(0,0,0)),(0.52,(1,1,1))]),(0.030,0.052,0.034),(0.095,0.078,0.075)); low=n.mix(1.0,low,n.ramp(t,[(0.3,(0.6,0.6,0.6)),(0.7,(1.4,1.4,1.4))]),"MULTIPLY"); sn=n.ramp(n.math("ADD",c.outputs[0],n.math("MULTIPLY",n.math("SUBTRACT",t,0.5),0.7)),[(0.38,(0,0,0)),(0.56,(1,1,1))])
    n.bsdf(color=n.mix(sn,low,(0.84,0.87,0.92)),rough=0.8,spec=0.1); nb=nt; idx=np.arange((nr-1)*nt).reshape(nr-1,nt)[:,:-1].ravel(); nr2=P.shape[0]
    idx=(np.arange(nr2-1)[:,None]*nt+np.arange(nt-1)[None]).ravel(); F=np.stack([idx,idx+nt,idx+nt+1,idx+1],1); o=mesh_obj("fuji",P.reshape(-1,3).tolist(),F.tolist(),n.m,smooth=True); at=o.data.attributes.new("sn","FLOAT_COLOR","POINT"); at.data.foreach_set("color",np.stack([snow,hh/3.65,gl,np.ones_like(gl)],-1).astype(np.float32).ravel())
    if o.data.polygons[len(o.data.polygons)//2].normal.z<0: o.data.flip_normals()
POOL=[(-36,-72),(44,-72),(44,-8),(27,-3),(-27,-3),(-36,-8)]
def site(night=False,drip=False,ripple=0.45,full=True):
    env.poly("ground",[(-3000,-3000),(3000,-3000),(3000,3000),(-3000,3000)],-0.42,plain("ground",(0.13,0.135,0.11),0.9,noise=0.4,scale=0.012))
    wm=env.water_mat(ripple); env.poly("water",POOL,-0.12,wm)
    if drip:   # しずくの輪
        n=NT.__new__(NT); n.m=wm; n.t=wm.node_tree; bp=[x for x in n.t.nodes if x.type=="BUMP"][0]; old=bp.inputs["Height"].links[0].from_socket; s=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}); T=n.n("Value"); T.outputs[0].driver_add("default_value").driver.expression=f"(frame-1)/{drip}"; H=old
        for x,y,t0,am in((-2.6,-44.2,-0.75,1.0),(0.6,-41.5,0.15,0.9),(-4.2,-39.5,0.95,0.9),(-1.2,-45.3,1.55,0.8)):
            r=n.math("SQRT",n.math("ADD",n.math("POWER",n.math("SUBTRACT",s.outputs[0],x),2.0),n.math("POWER",n.math("SUBTRACT",s.outputs[1],y),2.0))); t=n.math("SUBTRACT",T.outputs[0],t0); fr=n.math("SUBTRACT",r,n.math("MULTIPLY",n.math("MAXIMUM",t,0.0),1.15)); en=n.math("MULTIPLY",n.math("EXPONENT",n.math("MULTIPLY",n.math("POWER",n.math("DIVIDE",n.math("ADD",fr,0.25),0.32),2.0),-1.0)),n.math("EXPONENT",n.math("MULTIPLY",n.math("MAXIMUM",t,0.0),-0.75))); en=n.math("MULTIPLY",en,n.math("GREATER_THAN",t,0.0)); H=n.math("ADD",H,n.math("MULTIPLY",n.math("MULTIPLY",n.math("SINE",n.math("MULTIPLY",fr,26.0)),en),0.45*am))
        n.t.links.new(H,bp.inputs["Height"]); bp.inputs["Strength"].default_value=0.16
    pv=env.pave_mat(); k=plain("kerb",(0.085,0.088,0.09),0.6,noise=0.2,scale=3); B=Boxes(); B.add((4,-72.6,-0.14),(84,1.2,0.5)); B.add((-36.6,-37.4,-0.14),(1.2,69.2,0.5)); B.add((44.6,-37.4,-0.14),(1.2,69.2,0.5)); B.obj("kerbs",k)
    B=Boxes()
    for i,(c,s) in enumerate((((4,-79,0),(100,12)),((-42,-24,0),(10,100)),((51,-24,0),(12,100)),((0,14,0),(76,34)))): B.add((c[0],c[1],-0.2-0.006*i),(s[0],s[1],0.4))
    B.obj("plaza",pv)
    if not full: return
    gr=env.grass_mat(); env.poly("lawn",[(58,-90),(100,-90),(100,60),(58,60)],-0.05,gr); env.poly("lawn2",[(-100,-90),(-48,-90),(-48,60),(-100,60)],-0.05,gr); env.poly("lawn3",[(-100,32),(100,32),(100,75),(-100,75)],-0.06,gr)
    rng=random.Random(7); hedge=Boxes(); lf=env.leaf_mat((0.03,0.06,0.016),(0.09,0.13,0.035)); V=[];F=[];C=[]
    for x0,y0,x1,y1 in((57,-70,57,40),(-47,-70,-47,40)):   # 生け垣（葉を1枚ずつ）
        for _ in range(26000):
            u=rng.random(); p=Vector((x0+(x1-x0)*u+rng.uniform(-.55,.55),y0+(y1-y0)*u,rng.random()**0.7*1.25)); a=Vector((rng.gauss(0,1),rng.gauss(0,1),rng.gauss(0,1))).normalized()*0.09; b=a.cross(Vector((rng.gauss(0,1),rng.gauss(0,1),rng.gauss(0,1)))).normalized()*0.06; i=len(V); V+=[p-a,p+b,p+a,p-b]; F.append((i,i+1,i+2,i+3)); C.append((rng.random(),0,0,1))
    mesh_obj("hedge",V,F,lf,col=C)
    env.forest([(rng.uniform(62,96),rng.uniform(-85,55)) for _ in range(16)]+[(rng.uniform(-96,-54),rng.uniform(-60,55)) for _ in range(22)]+[(rng.uniform(-90,90),rng.uniform(36,72)) for _ in range(22)],h=(4.5,8)); torii(); env.town(night=night,hole=(0,-10,112,112))
    # 町の先の低い森
    B=Boxes(); 
    fuji(); env.people([(52,-30,0),(53,-31,0),(50,-12,0),(-41,-20,0),(-42,-44,0),(-20,2,0.03),(-14,3.2,0.03),(18,1.5,0.03),(21,4,0.03),(48.5,-50,0),(12,2.2,0.03)])
# ---- 坂道（館内）
def ramp_path(n=1200):
    """円すいの内側を登る らせん。長さが193mになる巻き数を探す。"""
    lo,hi=1.0,6.0
    for _ in range(40):
        k=(lo+hi)/2; u=np.linspace(0,1,n); P=path_at(u,k); L=np.linalg.norm(np.diff(P,axis=0),axis=1).sum(); lo,hi=(k,hi) if L<193 else (lo,k)
    return P,k
def path_at(u,k):
    s=0.10+0.80*u; q=g(s); a=5+(TOP[0]-5)*q-2.2; b=5+(TOP[1]-5)*q-2.2; th=-math.pi/2-0.6+2*math.pi*k*u; a=np.minimum(a,15.5); b=np.minimum(b,12.0); return np.stack([a*np.cos(th),b*np.sin(th),0.3+11.6*u],-1)
