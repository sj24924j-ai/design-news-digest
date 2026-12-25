"""6本目 江別 蔦屋書店：れんがの大きな家が5つ、本の森、裏の森。写真を見て似せた形で、図面どおりではない。
座標：まん中「知」の棟の正面が y=0、奥が +y、左右が x。単位 m。"""
import math,random,os
import numpy as np
from common import *
import env
FONT=os.environ.get("FONTS",os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","fonts"))
# x0,x1,y0,y1,(手前左,手前右,奥右,奥左の高さ),正面の窓[(割合,高さ)…]
HOUSES=dict(
 A=(-70,-49,10,36,(5.0,9.0,5.0,9.0),[(.08,3.0),(.55,6.0),(.90,4.6)]),
 B=(-49,-27,5,32,(5.4,9.8,5.4,9.8),[(.05,3.2),(.42,6.4),(.88,4.6)]),
 C=(-14,14,0,42,(8.6,13.6,8.6,13.6),[(.035,4.5),(.32,7.6),(.90,5.7)]),
 D=(20,43,7,33,(9.8,5.4,9.8,5.4),[(.12,4.6),(.58,6.4),(.95,3.2)]),
 E=(43,70,12,38,(9.0,5.0,9.0,5.0),[(.10,4.4),(.45,5.9),(.92,3.0)]))
CX0,CX1,CY0,CY1,CH,CW=HOUSES["C"]
def roofz(x,y,h=HOUSES["C"]):
    """対角線が棟になった屋根。"""
    x0,x1,y0,y1,(fl,fr,br,bl),_=h; u=(x-x0)/(x1-x0); v=(y-y0)/(y1-y0)
    if fr+bl>=fl+br: return np.where(u+v<1,fl+(fr-fl)*u+(bl-fl)*v,br+(bl-br)*(1-u)+(fr-br)*(1-v))
    return np.where(u>v,fr+(fl-fr)*(1-u)+(br-fr)*v,bl+(br-bl)*u+(fl-bl)*(1-v))
# ---- 材質
_M={}
def M(k):
    if k in _M: return _M[k]
    n=NT(k)
    if k=="brick":
        uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0.41,0.125,0.056,1),"Color2":(0.25,0.062,0.036,1),"Mortar":(0.17,0.115,0.095,1),"Scale":1.0,"Mortar Size":0.0055,"Mortar Smooth":0.15,"Bias":-0.1,"Brick Width":0.24,"Row Height":0.075}); t=n.n("TexNoise",{"Vector":uv,"Scale":0.5,"Detail":7.0,"Roughness":0.7}).outputs[0]; f=n.n("TexNoise",{"Vector":uv,"Scale":60.0,"Detail":3.0}).outputs[0]
        c=n.mix(1.0,b.outputs["Color"],n.ramp(t,[(0.3,(0.78,0.78,0.80)),(0.7,(1.18,1.14,1.10))]),"MULTIPLY"); c=n.mix(1.0,c,n.ramp(f,[(0.3,(0.82,0.82,0.82)),(0.7,(1.12,1.12,1.12))]),"MULTIPLY"); h=n.math("ADD",n.math("MULTIPLY",b.outputs["Fac"],-1.0),n.math("MULTIPLY",f,0.35)); n.bsdf(color=c,rough=0.86,spec=0.25,normal=n.n("Bump",{"Height":h,"Strength":0.7,"Distance":0.008}).outputs[0])
    elif k=="brickgeo":
        r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}); p=n.n("NewGeometry").outputs["Position"]; f=n.n("TexNoise",{"Vector":p,"Scale":38.0,"Detail":7.0,"Roughness":0.7}).outputs[0]; g=n.n("TexVoronoi",{"Vector":p,"Scale":150.0}).outputs[0]
        c=n.ramp(r.outputs[0],[(0.0,(0.215,0.055,0.033)),(0.25,(0.28,0.070,0.037)),(0.6,(0.345,0.095,0.045)),(0.85,(0.385,0.122,0.058)),(1.0,(0.30,0.105,0.068))]); c=n.mix(1.0,c,n.ramp(f,[(0.32,(0.62,0.60,0.62)),(0.55,(1,1,1)),(0.72,(1.3,1.24,1.18))]),"MULTIPLY"); n.bsdf(color=c,rough=0.88,spec=0.25,normal=n.n("Bump",{"Height":n.math("ADD",f,n.math("MULTIPLY",g,0.25)),"Strength":0.75,"Distance":0.007}).outputs[0])
    elif k=="mortar": p=n.n("NewGeometry").outputs["Position"]; f=n.n("TexNoise",{"Vector":p,"Scale":90.0,"Detail":5.0}).outputs[0]; n.bsdf(color=n.ramp(f,[(0.3,(0.24,0.21,0.185)),(0.7,(0.38,0.345,0.31))]),rough=0.95,normal=n.n("Bump",{"Height":f,"Strength":0.6,"Distance":0.004}).outputs[0])
    elif k=="panel":
        uv=n.n("UVMap",uv_map="uv").outputs[0]; b=n.n("TexBrick",{"Vector":uv,"Color1":(0.43,0.42,0.39,1),"Color2":(0.36,0.35,0.325,1),"Mortar":(0.10,0.10,0.095,1),"Scale":1.0,"Mortar Size":0.008,"Brick Width":3.0,"Row Height":0.6}); t=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":uv,"Scale":(1.6,0.25,1)}).outputs[0],"Scale":2.2,"Detail":7.0,"Roughness":0.7}).outputs[0]
        n.bsdf(color=n.mix(1.0,b.outputs["Color"],n.ramp(t,[(0.3,(0.82,0.81,0.79)),(0.7,(1.10,1.10,1.08))]),"MULTIPLY"),rough=0.75,normal=n.n("Bump",{"Height":n.math("MULTIPLY",b.outputs["Fac"],-1.0),"Strength":0.6,"Distance":0.02}).outputs[0])
    elif k=="roof": uv=n.n("UVMap",uv_map="uv").outputs[0]; s=n.n("SeparateXYZ",{0:uv}).outputs[0]; w=n.math("GREATER_THAN",n.math("FRACT",n.math("DIVIDE",s,0.45)),0.93); n.bsdf(color=(0.045,0.047,0.052),rough=0.42,metal=0.6,normal=n.n("Bump",{"Height":w,"Strength":0.9,"Distance":0.03}).outputs[0])
    elif k=="floor":
        p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":0.55,"Detail":9.0,"Roughness":0.72,"Distortion":0.6}).outputs[0]; j=n.n("TexBrick",{"Vector":p,"Color1":(1,1,1,1),"Color2":(1,1,1,1),"Mortar":(0.25,0.25,0.25,1),"Scale":1.0,"Mortar Size":0.004,"Brick Width":4.6,"Row Height":4.6,}); j.offset=0.0
        n.bsdf(color=n.mix(1.0,n.ramp(t,[(0.28,(0.165,0.135,0.105)),(0.5,(0.245,0.205,0.16)),(0.72,(0.33,0.285,0.225))]),j.outputs["Color"],"MULTIPLY"),rough=n.math("ADD",0.26,n.math("MULTIPLY",t,0.25)),spec=0.45)
    elif k=="deck": p=n.n("SeparateXYZ",{0:n.n("NewGeometry").outputs["Position"]}).outputs[0]; w=n.math("SINE",n.math("MULTIPLY",p,2*math.pi/0.3)); n.bsdf(color=(0.105,0.10,0.095),rough=0.6,metal=0.1,normal=n.n("Bump",{"Height":w,"Strength":0.8,"Distance":0.05}).outputs[0])
    elif k=="book":
        r=n.n("SeparateColor",{"Color":n.n("Attribute",attribute_name="rnd").outputs["Color"]}); c=n.ramp(r.outputs[0],[(0.0,(0.70,0.68,0.62)),(0.16,(0.62,0.55,0.42)),(0.28,(0.48,0.06,0.045)),(0.36,(0.045,0.13,0.30)),(0.45,(0.74,0.72,0.70)),(0.56,(0.035,0.035,0.04)),(0.64,(0.60,0.33,0.06)),(0.71,(0.06,0.20,0.13)),(0.78,(0.62,0.60,0.56)),(0.88,(0.22,0.33,0.42)),(0.95,(0.50,0.20,0.22))]); n.t.nodes[-1].color_ramp.interpolation="CONSTANT"; c=n.mix(1.0,c,n.ramp(r.outputs[1],[(0,(0.6,0.6,0.6)),(1,(1.1,1.1,1.1))]),"MULTIPLY")
        uv=n.n("SeparateXYZ",{0:n.n("UVMap",uv_map="uv").outputs[0]}); v=n.math("DIVIDE",uv.outputs[1],0.21); w=n.n("TexNoise",{"Vector":n.n("CombineXYZ",{"X":n.math("ADD",n.math("MULTIPLY",uv.outputs[0],90.0),n.math("MULTIPLY",r.outputs[1],50.0)),"Y":n.math("MULTIPLY",v,16.0),"Z":n.math("MULTIPLY",r.outputs[0],40.0)}).outputs[0],"Scale":1.0,"Detail":1.0}).outputs[0]   # 題字らしい模様（読めない）
        tx=n.math("MULTIPLY",n.math("GREATER_THAN",w,0.54),n.math("COMPARE",v,0.58,0.26)); lum=n.math("GREATER_THAN",r.outputs[2],0.5); c=n.mix(n.math("MULTIPLY",tx,0.75),c,n.mix(lum,(0.65,0.63,0.58),(0.06,0.055,0.05))); n.bsdf(color=c,rough=0.45,spec=0.4)
    elif k=="wood": g=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":n.n("NewGeometry").outputs["Position"],"Scale":(9,9,0.8)}).outputs[0],"Scale":1.6,"Detail":7.0,"Distortion":0.7}).outputs[0]; n.bsdf(color=n.ramp(g,[(0.3,(0.034,0.021,0.014)),(0.7,(0.085,0.052,0.032))]),rough=0.5)
    elif k=="table": g=n.n("TexNoise",{"Vector":n.n("Mapping",{"Vector":n.n("NewGeometry").outputs["Position"],"Scale":(0.9,9,9)}).outputs[0],"Scale":1.6,"Detail":7.0,"Distortion":0.7}).outputs[0]; n.bsdf(color=n.ramp(g,[(0.3,(0.13,0.075,0.040)),(0.7,(0.27,0.165,0.090))]),rough=0.4)
    elif k=="asphalt": p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":0.12,"Detail":10.0,"Roughness":0.75}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":60.0,"Detail":2.0}).outputs[0]; n.bsdf(color=n.ramp(t,[(0.3,(0.055,0.056,0.060)),(0.7,(0.105,0.105,0.108))]),rough=0.85,normal=n.n("Bump",{"Height":f,"Strength":0.5,"Distance":0.01}).outputs[0])
    elif k=="paver": p=n.n("NewGeometry").outputs["Position"]; b=n.n("TexBrick",{"Vector":p,"Color1":(0.30,0.105,0.066,1),"Color2":(0.20,0.075,0.052,1),"Mortar":(0.13,0.10,0.09,1),"Scale":1.0,"Mortar Size":0.006,"Brick Width":0.21,"Row Height":0.105}); t=n.n("TexNoise",{"Vector":p,"Scale":0.4,"Detail":8.0,"Roughness":0.7}).outputs[0]; n.bsdf(color=n.mix(1.0,b.outputs["Color"],n.ramp(t,[(0.3,(0.75,0.76,0.78)),(0.7,(1.12,1.1,1.08))]),"MULTIPLY"),rough=0.8)
    elif k=="leaflit": p=n.n("NewGeometry").outputs["Position"]; t=n.n("TexNoise",{"Vector":p,"Scale":0.25,"Detail":9.0,"Roughness":0.75}).outputs[0]; f=n.n("TexNoise",{"Vector":p,"Scale":6.0,"Detail":6.0,"Roughness":0.8}).outputs[0]; c=n.mix(n.n("MapRange",{0:f,1:0.48,2:0.60}).outputs[0],n.ramp(t,[(0.32,(0.045,0.075,0.02)),(0.68,(0.13,0.16,0.045))]),n.ramp(t,[(0.3,(0.30,0.12,0.03)),(0.6,(0.36,0.23,0.05))])); n.bsdf(color=c,rough=0.92,normal=n.n("Bump",{"Height":f,"Strength":0.8,"Distance":0.06}).outputs[0])
    else: return None
    _M[k]=n.m; return n.m
def P_(k,*a,**kw):
    if k not in _M: _M[k]=plain(k,*a,**kw)
    return _M[k]
def E_(k,c,s):
    if k not in _M: _M[k]=emit(k,c,s); _M[k].cycles.emission_sampling="NONE"
    return _M[k]
def frame(): return P_("frame",(0.022,0.022,0.024),0.45,0.3)
def begin(): _M.clear()
# ---- 外の壁
def wall(name,p0,p1,z0,z1,mat,win=None,depth=0.35,step=1.75,rails=(3.45,),y_in=None,glass=None,strips=(),inner=None):
    """p0→p1 の壁。外は進む向きの右。win=[(割合,高さ)…] は床からの窓、strips=[(長さの始,終,下,上)] は横長の窓。"""
    p0,p1=np.array(p0,float),np.array(p1,float); L=np.linalg.norm(p1-p0); u=(p1-p0)/L; inn=np.array([-u[1],u[0]]); top=lambda s: z0+(z1-z0)*s/L; V=[];F=[];UV=[]
    def q(s0,a0,b0,s1,a1,b1,d=0):
        b=len(V); 
        for s,z in((s0,a0),(s1,a1),(s1,b1),(s0,b0)): p=p0+u*s+inn*d; V.append((p[0],p[1],z)); UV.append((s,z))
        F.append((b,b+1,b+2,b+3))
    w=[(a*L,h) for a,h in win] if win else []; bx=Boxes(); gV=[];gF=[]
    def gq(s0,a0,b0,s1,a1,b1,d):
        b=len(gV); [gV.append((*(p0+u*s+inn*d),z)) for s,z in((s0,a0),(s1,a1),(s1,b1),(s0,b0))]; gF.append((b,b+1,b+2,b+3))
    def bar(s0,zz0,s1,zz1,w_,d): a=p0+u*s0+inn*d; b=p0+u*s1+inn*d; rod(bx,(*a,zz0),(*b,zz1),w_,0.12) if s0!=s1 else bx.add((*a,(zz0+zz1)/2),(w_,0.12,zz1-zz0),rot=math.atan2(u[1],u[0]))
    if w:
        q(0,0,top(0),w[0][0],0,top(w[0][0])); [q(a[0],a[1],top(a[0]),b[0],b[1],top(b[0])) for a,b in zip(w,w[1:])]; q(w[-1][0],0,top(w[-1][0]),L,0,top(L)); d=depth
        rv=[(w[0][0],0)]+w+[(w[-1][0],0)]   # 窓の厚み
        for (s0,a0),(s1,a1) in zip(rv,rv[1:]):
            b=len(V); A=p0+u*s0; B=p0+u*s1; V+= [(*A,a0),(*(A+inn*d),a0),(*(B+inn*d),a1),(*B,a1)]; UV+=[(s0,a0),(s0+d,a0),(s1+d,a1),(s1,a1)] if s0!=s1 else [(0,a0),(d,a0),(d,a1),(0,a1)]; F.append((b,b+1,b+2,b+3)); bar(s0,a0,s1,a1,0.14,d)
        wt=lambda s: np.interp(s,[a for a,_ in w],[b for _,b in w]); [gq(a[0],0,a[1],b[0],0,b[1],d) for a,b in zip(w,w[1:])]; k=max(2,round((w[-1][0]-w[0][0])/step))
        for i in range(k+1): s=w[0][0]+(w[-1][0]-w[0][0])*i/k; bar(s,0,s,float(wt(s)),0.07,d)
        for r in rails:
            ss=[s for s in np.linspace(w[0][0],w[-1][0],200) if wt(s)>r]; ss and bar(ss[0],r,ss[-1],r,0.16,d)
    elif strips:
        c=sorted({0,L,*[x for s in strips for x in s[:2]]})
        for a,b in zip(c,c[1:]):
            h=[s for s in strips if s[0]<=a+1e-6 and s[1]>=b-1e-6]
            if not h: q(a,0,top(a),b,0,top(b)); continue
            _,_,lo,hi=h[0]; lo>0 and q(a,0,lo,b,0,lo); q(a,hi,top(a),b,hi,top(b)); gq(a,lo,hi,b,lo,hi,0.12); k=max(1,round((b-a)/1.6)); [bar(a+(b-a)*i/k,lo,a+(b-a)*i/k,hi,0.07,0.1) for i in range(k+1)]; [bar(a,z,b,z,0.09,0.1) for z in(lo+.03,hi)]
    else: q(0,0,top(0),L,0,top(L))
    mesh_obj(name,V,F,mat,uv=UV)
    if inner:   # 部屋の側の仕上げ
        V=[];F=[];UV=[]; d2=(depth if w else .12)+.05
        if w: q(0,0,top(0),w[0][0],0,top(w[0][0]),d2); [q(a[0],a[1],top(a[0]),b[0],b[1],top(b[0]),d2) for a,b in zip(w,w[1:])]; q(w[-1][0],0,top(w[-1][0]),L,0,top(L),d2)
        else:
            for a,b in zip(c,c[1:]):
                h=[s for s in strips if s[0]<=a+1e-6 and s[1]>=b-1e-6]
                if h: h[0][2]>0 and q(a,0,h[0][2],b,0,h[0][2],d2); q(a,h[0][3],top(a),b,h[0][3],top(b),d2)
                else: q(a,0,top(a),b,0,top(b),d2)
        mesh_obj(name+"I",V,F,inner,uv=UV)
    if gV: mesh_obj(name+"G",gV,gF,glass or M_glass()); bx.obj(name+"F",frame())
def M_glass():
    if "gl" not in _M: _M["gl"]=glass_mat("gl",(0.72,0.80,0.80),0.95,0.07)
    return _M["gl"]
def shell(k,lit=True,clear=False):
    x0,x1,y0,y1,(fl,fr,br,bl),win=HOUSES[k]; g=None
    if clear: g=glass_mat("glc",(0.93,0.96,0.95),0.7,0.03)
    wall(k+"f",(x0,y0),(x1,y0),fl,fr,M("brick"),win,glass=g,inner=P_("inwall",(0.115,0.10,0.085),0.85,noise=.15,scale=1.2) if k=="C" else None); D=y1-y0
    iw=P_("inwall",(0.115,0.10,0.085),0.85,noise=.15,scale=1.2)
    if k=="C": wall(k+"r",(x1,y0),(x1,y1),fr,br,M("panel"),strips=[(1.2,13.0,0,3.3),(17,25,7.0,7.9)],inner=iw); wall(k+"b",(x1,y1),(x0,y1),br,bl,M("brick"),[(.06,3.7),(.94,3.7)],step=1.9,rails=(),glass=g,inner=iw); wall(k+"l",(x0,y1),(x0,y0),bl,fl,M("panel"),strips=[(6,20,0,3.0)],inner=iw)
    else: wall(k+"r",(x1,y0),(x1,y1),fr,br,M("panel"),strips=[(D*.15,D*.6,0,3.0)]); wall(k+"b",(x1,y1),(x0,y1),br,bl,M("brick"),[(.12,3.2),(.88,3.2)],rails=()); wall(k+"l",(x0,y1),(x0,y0),bl,fl,M("panel"),strips=[(D*.3,D*.8,0,3.0)])
    A,B,C,D_=[(x0,y0,fl),(x1,y0,fr),(x1,y1,br),(x0,y1,bl)]; T=[(A,B,D_),(B,C,D_)] if fr+bl>=fl+br else [(A,B,C),(A,C,D_)]; V=[];F=[];UV=[]
    for t in T: b=len(V); V+=[(p[0],p[1],p[2]+0.05) for p in t]; UV+=[(p[0],p[1]) for p in t]; F.append((b,b+1,b+2))
    o=mesh_obj(k+"roof",V,F,M("roof"),uv=UV); e=Boxes(); [rod(e,Vector(a)+Vector((0,0,.02)),Vector(b)+Vector((0,0,.02)),0.42 if i in(0,2) else 0.30,0.16) for i,(a,b) in enumerate(zip((A,B,C,D_),(B,C,D_,A)))]; e.obj(k+"cop",frame())
    if k!="C" and lit:   # 中はかんたんに：床・奥の棚・あかり
        env.poly(k+"fl",[(x0+.1,y0+.4),(x1-.1,y0+.4),(x1-.1,y1-.4),(x0+.1,y1-.4)],0.02,M("floor")); r=random.Random(ord(k)); mid=y0+11
        for i in range(int((x1-x0-3)/2.0)): put("low",(x0+1.6+i*2.0,mid,0),0,r)
        B=Boxes(); B.add(((x0+x1)/2,mid+.35,2),(x1-x0-2,.1,4)); B.add(((x0+x1)/2,(y0+mid)/2,4.3),(x1-x0-1,mid-y0-1.5,.1)); B.obj(k+"in",P_("inw",(0.30,0.25,0.20),0.8)); L=Boxes(); [L.add((x0+2+i*2.4,y0+2+j*2.6,4.2),(.5,.5,.06)) for i in range(int((x1-x0-3)/2.4)+1) for j in range(4)]; L.obj(k+"lm",E_("warm",(1,0.72,0.42),26))
        area((( x0+x1)/2,(y0+mid)/2,4.1),(0,0,0),x1-x0-3,mid-y0-3,260)
def area(p,rot,sx,sy,e,col=(1,0.80,0.58),name="ar"):
    ld=bpy.data.lights.new(name,"AREA"); ld.shape="RECTANGLE"; ld.size=sx; ld.size_y=sy; ld.energy=e; ld.color=col; o=link(bpy.data.objects.new(name,ld)); o.location=p; o.rotation_euler=rot; o.visible_camera=False; o.visible_glossy=False; return o
def bricks():
    """正面右の柱は、れんがを1つずつ積む。"""
    r=random.Random(4); B=Boxes(); x0=CX0+.90*(CX1-CX0)+.0; z=0.0; row=0; f=lambda x: CH[0]+(CH[1]-CH[0])*(x-CX0)/(CX1-CX0)
    while z<CH[1]:
        x=x0-(0.12 if row%2 else 0)
        while x<CX1-.01:
            a,b=max(x,x0),min(x+.24,CX1)
            if b-a>.03 and z+.075<f((a+b)/2)-.10: B.add(((a+b)/2,-0.012+r.uniform(-.0022,.0022),z+.0375),(b-a-.011,.05,.075-.0105),col=(r.random(),r.random(),0,1))
            x+=.24
        z+=.075; row+=1
    o=B.obj("bricks",M("brickgeo")); m=o.modifiers.new("bv","BEVEL"); m.width=0.0028; m.segments=2; V=[(x0,-0.004,0),(CX1,-0.004,0),(CX1,-0.004,CH[1]),(x0,-0.004,f(x0))]; mesh_obj("mort",V,[(0,1,2,3)],M("mortar"))
def sign():
    m=P_("sg",(0.80,0.80,0.79),0.5); f=os.path.join(FONT,"ShipporiMincho-ExtraBold.ttf")
    for s,x,z,sz,sp in(("蔦屋書店",6.3,8.95,1.55,1.0),("TSUTAYA BOOKS",6.35,8.15,0.62,1.12)):
        c=bpy.data.curves.new("t","FONT"); c.body=s; c.font=bpy.data.fonts.load(f,check_existing=True); c.size=sz; c.extrude=0.05; c.space_character=sp; c.materials.append(m); o=link(bpy.data.objects.new("sign",c)); o.location=(x,-0.10,z); o.rotation_euler=(math.pi/2,0,0)
# ---- 本棚
_S={}
def shelfmesh(kind,w,H,seed,lo=0.12,led=5):
    """幅 w・高さ H の棚。正面は −y、奥は y=0.30。"""
    r=random.Random(seed); co=bpy.data.collections.new(f"sh{kind}{seed}"); bk=Boxes(); bd=Boxes(); lt=Boxes(); p=0.385; z=lo; i=0; bd.add((w/2,.30,H/2),(w,.02,H)); [bd.add((x,.155,H/2),(.035,.31,H)) for x in(.0175,w-.0175)]
    while z<H-.1:
        bd.add((w/2,.155,z),(w-.06,.29,.028)); show=r.random()<(.32 if z<2.4 else .10); q=.05; hb=r.uniform(.18,.24); cb=r.random(); same=r.random()<.35; wb=r.uniform(.014,.03)
        if (i%led==led-1) and z+p<H: lt.add((w/2,.03,z+p-.03),(w-.1,.018,.014))
        while q<w-.06 and z+p<H+.05:
            if show and r.random()<.85:
                ww=r.uniform(.125,.17); hh=ww*r.uniform(1.38,1.5); 
                if q+ww>w-.05: break
                bk.add((q+ww/2,.09,z+.02+hh/2),(ww,.02,hh),rot=Matrix.Rotation(-.12,3,'X'),col=(r.random(),r.random(),r.random(),1)); q+=ww+r.uniform(.01,.05); continue
            if not same or r.random()<.05: hb=r.uniform(.17,.25); cb=r.random(); wb=r.uniform(.010,.034)
            if r.random()<.010: q+=r.uniform(.04,.16); continue
            hh=min(hb*r.uniform(.985,1),p-.06); dd=r.uniform(.13,.17)
            if q+wb>w-.05: break
            bk.add((q+wb/2,.03+dd/2+r.uniform(-.008,.012),z+.014+hh/2),(wb*.95,dd,hh),rot=None if r.random()<.95 else Matrix.Rotation(r.uniform(-.1,.1),3,'Y'),col=(cb if same and r.random()<.9 else r.random(),r.random(),r.random(),1)); q+=wb
        z+=p; i+=1
    bk.obj("bk",M("book"),co); bd.obj("bd",M("wood"),co); lt.V and lt.obj("lt",E_("led",(1,0.66,0.34),9.0),co); return co
KIN=dict(tower=(1.9,9.0,5),low=(2.0,3.1,3),up=(2.0,3.4,3),back=(2.0,4.3,4))
def put(kind,p,rot,rng,sc=1):
    w,H,led=KIN[kind]; k=(kind,rng.randrange(4 if kind=="tower" else 3)); 
    if k not in _S: _S[k]=shelfmesh(kind,w,H,hash(kind)%0+k[1]*7+len(kind)*31 if False else k[1]*7+len(kind)*31,led=led)
    e=bpy.data.objects.new("sh",None); e.instance_type="COLLECTION"; e.instance_collection=_S[k]; e.location=p; e.rotation_euler[2]=rot; link(e); return e
NAVE=5.8; TW=1.9; TY=[9.0+2.3*i for i in range(10)]; G=3.9
def rail(B,a,b,h=1.05):
    a,b=Vector(a),Vector(b); L=(b-a).length; [rod(B,a+Vector((0,0,z)),b+Vector((0,0,z)),.022 if z<1 else .045,.022 if z<1 else .035) for z in(.2,.4,.6,.8,h)]; n=max(1,round(L/1.3)); [B.add(a+(b-a)*i/n+Vector((0,0,h/2)),(.04,.04,h)) for i in range(n+1)]
def hall():
    """「知」の棟の中。"""
    r=random.Random(12); wd,fr=M("wood"),frame(); pl=P_("plaster",(0.40,0.375,0.335),0.85,noise=.06,scale=1.5); env.poly("fl",[(CX0+.1,.35),(CX1-.1,.35),(CX1-.1,CY1-.35),(CX0+.1,CY1-.35)],0.02,M("floor"))
    S=Boxes(); D=Boxes(); R=Boxes()
    def slab(x0,x1,y0,y1): D.add(((x0+x1)/2,(y0+y1)/2,G-.03),(x1-x0,y1-y0,.06)); S.add(((x0+x1)/2,(y0+y1)/2,G-.36),(x1-x0,y1-y0,.60))
    slab(CX0+.2,CX1-.2,2.6,7.0); slab(CX0+.2,CX1-.2,33.0,41.6); [slab(min(s*7.9,s*13.8),max(s*7.9,s*13.8),7.0,33.0) for s in(-1,1)]
    S.obj("slab",pl); D.obj("deckf",P_("upfl",(0.10,0.07,0.05),0.5,noise=.2,scale=3))
    rail(R,(-NAVE-2,7.0,G),(NAVE+2,7.0,G)); rail(R,(-2.9,33.0,G),(2.9,33.0,G)); [rail(R,(s*7.92,7.2,G),(s*7.92,33.0,G)) for s in(-1,1)]; rail(R,(CX0+.5,2.6,G),(CX1-.5,2.6,G))
    T=Boxes()
    for s in(-1,1):   # 木のように立つ、高さ9mの本棚
        xc=s*(NAVE+TW/2)
        for y in TY:
            put("tower",(xc-TW/2,y-.31,0),0,r); put("tower",(xc+TW/2,y+.31,0),math.pi,r); [T.add((xc+q*(TW/2+.045),y,4.53),(.09,.74,9.06)) for q in(-1,1)]; T.add((xc,y,9.08),(TW+.18,.74,.06)); [T.add((xc+q*(TW/2+.095),y,z),(.012,.74,.02),col=(0,0,0,1)) for q in(-1,1) for z in(3.0,6.0)]
        for i in range(13): put("low",(s*13.75,7.2+i*2.0+(0 if s<0 else 2.0),0),-s*math.pi/2 if s>0 else math.pi/2,r); put("up",(s*13.75,7.2+i*2.0+(0 if s<0 else 2.0),G),-s*math.pi/2 if s>0 else math.pi/2,r)
    T.obj("tw",wd)
    for i in range(10): put("back",(-10+i*2.0,38.6,G),0,r)
    # ふたまたの階段
    ST=Boxes(); Q=Boxes(); n=22
    for s in(-1,1):
        for i in range(n): u=(i+.5)/n; ST.add((s*4.05,25.6+7.4*u,G*(i+1)/n-.025),(1.75,.36,.05))
        for e in(3.13,4.97): rod(Q,(s*e,25.45,-.05),(s*e,33.05,G-.12),.30,.05) if False else rod(Q,(s*e,25.45,.0),(s*e,33.05,G-.12),.05,.30); [rod(Q,(s*e,25.6,.25+z),(s*e,33.0,G+z),.04 if z>1 else .02,.03 if z>1 else .02) for z in(.3,.55,.8,1.05)]; [Q.add((s*e,25.6+7.4*k/6,.25+3.65*k/6+.52),(.035,.035,1.05)) for k in range(7)]
    ST.obj("steps",M("table")); Q.obj("stq",fr)
    # 天井：黒い鉄の梁と、天窓
    X=np.linspace(CX0+.15,CX1-.15,57); Y=np.linspace(.4,CY1-.4,85); XX,YY=np.meshgrid(X,Y,indexing="ij"); grid("ceil",np.stack([XX,YY,roofz(XX,YY)-.42],-1),M("deck"),smooth=False)
    BM=Boxes(); zz=lambda x,y,d: float(roofz(x,y))-d
    for y in np.arange(2.8,41,4.2):
        xr=CX1-(CX1-CX0)*y/CY1; pts=[CX0+.2,xr,CX1-.2]; [rod(BM,(a,y,zz(a,y,.72)),(b,y,zz(b,y,.72)),.20,.36) for a,b in zip(pts,pts[1:]) if b-a>.3]
    for x in np.arange(-12,12.1,2.4):
        yr=CY1*(CX1-x)/(CX1-CX0); pts=[.5,yr,CY1-.5]; [rod(BM,(x,a,zz(x,a,.55)),(x,b,zz(x,b,.55)),.10,.16) for a,b in zip(pts,pts[1:]) if b-a>.3]
    for x in(-5.4,5.4): rod(BM,(x,7,9.35),(x,33,9.35),.05,.05); [BM.add((x,8+i*1.6,9.22),(.09,.09,.2)) for i in range(16)]
    BM.obj("beams",fr); SP=Boxes(); [SP.add((x,8+i*1.6,9.11),(.07,.07,.02)) for x in(-5.4,5.4) for i in range(16)]; SP.obj("spots",E_("spot",(1,0.82,0.6),60))
    a=lambda t: (CX1-(CX1-CX0)*t,CY1*t); (xa,ya),(xb,yb)=a(.36),a(.60); d=Vector((yb-ya,-(xb-xa),0)).normalized()*.75; V=[(xa+d.x,ya+d.y),(xb+d.x,yb+d.y),(xb-d.x,yb-d.y),(xa-d.x,ya-d.y)]; mesh_obj("sky",[(x,y,zz(x,y,.44)) for x,y in V],[(0,1,2,3)],E_("skyl",(0.72,0.86,1.0),3.6))
    # 本を積んだ台と、筒形のあかり
    TB=Boxes(); BK=Boxes(); LM=[]
    for y in(10.6,14.0,17.4,20.8,24.0):
        TB.add((0,y,.72),(3.5,2.2,.06)); TB.add((0,y,.38),(3.2,1.9,.62)); TB.add((0,y,.92),(1.7,1.0,.34)); LM+=[(s*1.35,y+q*.75) for s in(-1,1) for q in((-1,) if y>11 else (-1,))]
        for x,yy,z in [(-1.62+i*.232,y-.98+j*.30,.75) for i in range(15) for j in range(7)]:
            if any(math.hypot(x-lx,yy-ly)<.24 for lx,ly in LM): continue
            up=abs(x)<.87 and abs(yy-y)<.52; z=1.09 if up else z
            if not up and abs(x)<1.0 and abs(yy-y)<.63: continue
            if r.random()<.06: continue
            c=(r.random(),r.random(),r.random(),1); a1,b1=r.uniform(.14,.19),r.uniform(.19,.255); k=r.randint(2,7); [BK.add((x+r.uniform(-.004,.004),yy+r.uniform(-.004,.004),z+.012+i*.0245),(a1,b1,.023),rot=r.uniform(-.03,.03),col=c) for i in range(k)]
    for s in(-1,1):
        for y in np.arange(9.8,30,4.6):   # 通路の低い台
            TB.add((s*10.6,y,.70),(1.5,2.6,.06)); [TB.add((s*10.6+i*.65,y+j*1.15,.35),(.05,.05,.7)) for i in(-1,1) for j in(-1,1)]
            for i in range(6):
                for j in range(9): c=(r.random(),r.random(),r.random(),1); [BK.add((s*10.6-.62+i*.245,y-1.18+j*.295,.74+.012+q*.0245),(.17,.24,.023),rot=r.uniform(-.03,.03),col=c) for q in range(r.randint(1,6))]
    TB.obj("tables",M("table")); BK.obj("piles",M("book")); lamps(LM,1.0)
    lounge(r); R.obj("rails",fr)
    # あかり
    [area((0,y,9.0),(0,0,0),7,3.0,170) for y in(10,16,22,28)]; [area((s*2.2,y,6.2),(0,s*math.radians(-68),0),3.0,3.5,60) for s in(-1,1) for y in(10,15.5,21,26.5)]; [area((s*10.8,y,G-.75),(0,0,0),3,8,80) for s in(-1,1) for y in(12,21,29)]; [area((s*10.8,y,7.4 if s*(y-21)>0 else 8.6),(0,0,0),3,9,85) for s in(-1,1) for y in(13,26)]; area((0,4.8,G-.75),(0,0,0),18,2.5,110); area((0,36.2,8.2),(math.radians(28),0,0),16,1.2,210); area((0,38,G-.72),(0,0,0),18,5,85)
    [area((s*9.6,y,8.95),(math.pi,0,0),2.5,12,150) for s in(-1,1) for y in(13,27)]
    DL=Boxes(); [DL.add((x,y,G-.665),(.14,.14,.02)) for x in np.arange(-12,12.1,2.4) for y in(4.0,5.8,34.6,36.6,38.6,40.4)]; [DL.add((s*x,y,G-.665),(.14,.14,.02)) for s in(-1,1) for x in(9.6,12.0) for y in np.arange(8.5,33,2.3)]; DL.obj("dl",E_("dlm",(1,0.78,0.52),40))
def lamps(P,z0,h=.52,rad=.155):
    B=Boxes(); sh=E_("shade",(1,0.80,0.56),5.5)
    for x,y in P: B.add((x,y,z0+.05),(.05,.05,.5)); tube("lamp",[(x,y,z0+.35),(x,y,z0+.35+h/2),(x,y,z0+.35+h)],rad,sh,24)
    B.obj("lst",frame())
def lounge(r):
    """奥の、暖炉を囲む席。"""
    k,bl=P_("stone",(0.16,0.15,0.14),0.7,noise=.25,scale=3,bump=.3),P_("iron",(0.02,0.02,0.021),0.5,0.5); a=np.linspace(0,2*math.pi,8,endpoint=False)+math.pi/8; y0=37.4
    def lathe(name,pr,m,n=8): t=np.linspace(0,2*math.pi,n,endpoint=False)+math.pi/n; grid(name,np.stack([np.stack([q*np.cos(t),y0+q*np.sin(t),np.full(n,z)],-1) for q,z in pr]),m,wrap=True,flip=True,smooth=n>12)
    lathe("fbase",[(1.05,0),(1.05,.52),(.82,.52),(.80,.40),(.02,.40)],k); lathe("ftab",[(1.05,.52),(1.45,.56),(1.45,.62),(.95,.62),(.95,.55)],M("table")); lathe("hood",[(1.12,1.42),(1.14,1.50),(.42,2.35),(.20,2.62),(.20,3.3)],bl,32); lathe("hoodi",[(1.10,1.43),(.40,2.33),(.05,2.4)],P_("soot",(0.012,0.011,0.010),0.9),32)
    L=Boxes(); [rod(L,(x+.0,y0+y,.50+z),(x2,y0+y2,.52+z),.13) for x,y,x2,y2,z in((-.42,-.18,.40,.12,0),(-.36,.20,.42,-.12,.12),(-.12,-.40,.16,.38,.22))]; L.obj("logs",P_("log",(0.05,0.028,0.018),0.9,noise=.4,scale=12));
    fl=NT("flame"); uv=fl.n("SeparateXYZ",{0:fl.n("UVMap",uv_map="uv").outputs[0]}).outputs[1]; e=fl.n("Emission",{"Color":fl.ramp(uv,[(0,(1,.62,.18)),(.5,(1,.30,.05)),(1,(.7,.08,.01))]),"Strength":9.0}); t=fl.n("BsdfTransparent"); mx=fl.n("MixShader",{0:fl.math("SUBTRACT",0.92,fl.math("MULTIPLY",uv,0.85)),1:t.outputs[0],2:e.outputs[0]}); fl.t.links.new(mx.outputs[0],fl.out.inputs[0])
    for i in range(14):   # ほのお
        x,y=r.gauss(0,.17),y0+r.gauss(0,.13); h=r.uniform(.28,.62)*(1-min(.6,abs(x))); w=r.uniform(.05,.10); an=r.random()*3; ss=np.linspace(0,1,9); wd=w*np.sin(np.pi*np.minimum(ss*.85+.15,1))**.8; cx=x+.04*np.sin(ss*5+i); P=np.stack([np.stack([cx+q*wd*math.cos(an),y+q*wd*math.sin(an),.56+h*ss],-1) for q in(-1,1)]); grid("fl",P,fl.m,uv=np.stack([np.c_[ss*0+q,ss] for q in(0,1)]))
    ld=bpy.data.lights.new("fire","POINT"); ld.energy=75; ld.color=(1,.42,.12); ld.shadow_soft_size=.25; o=link(bpy.data.objects.new("fire",ld)); o.location=(0,y0,.95)
    chairs([(1.95*math.cos(t),y0+1.95*math.sin(t),t) for t in np.linspace(.25,6.0,8)]); [cafe(x,y,r) for x,y in((-6.2,39.9),(-9.4,39.9),(6.2,39.9),(9.4,39.9),(-7.8,36.2),(7.8,36.2))]
def chairs(P):
    W=Boxes(); 
    for x,y,t in P:
        R=lambda dx,dy: (x+dx*math.cos(t)-dy*math.sin(t),y+dx*math.sin(t)+dy*math.cos(t)); W.add((*R(0,0),.43),(.44,.44,.05),rot=t); W.add((*R(.21,0),.68),(.035,.42,.20),rot=t); [W.add((*R(a*.18,b*.18),.21),(.032,.032,.42),rot=t) for a in(-1,1) for b in(-1,1)]; [W.add((*R(.21,b*.18),.58),(.032,.032,.36),rot=t) for b in(-1,1)]
    W.obj("chairs",M("table"))
def cafe(x,y,r): B=Boxes(); B.add((x,y,.71),(.75,.75,.04)); B.add((x,y,.36),(.06,.06,.70)); B.add((x,y,.02),(.42,.42,.03)); B.obj("cafe",M("table")); chairs([(x+.72,y,0),(x-.72,y,math.pi)])
# ---- 外
AUT=[((0.05,0.085,0.02),(0.13,0.18,0.04)),((0.34,0.20,0.02),(0.62,0.42,0.05)),((0.34,0.07,0.015),(0.58,0.18,0.03)),((0.24,0.025,0.015),(0.46,0.06,0.025)),((0.12,0.13,0.025),(0.32,0.28,0.05))]
def wood(places,seed=1,h=(9,15),n=3000,mixw=(5,4,3,1.3,5),ls=1.0):
    """秋の木立。色ちがいの木をまぜる。"""
    r=random.Random(seed); bark=plain("bark",(0.09,0.068,0.05),0.9,noise=0.3,scale=6); pr=[]
    for i,(a,b) in enumerate(AUT):
        lf=env.leaf_mat(a,b)
        for k in range(2): c=bpy.data.collections.new(f"tr{seed}{i}{k}"); env.tree_mesh(r,lf,bark,8.0,c,n,ls=ls); pr.append((c,mixw[i]))
    for x,y in places: e=bpy.data.objects.new("t",None); e.instance_type="COLLECTION"; e.instance_collection=r.choices([p for p,_ in pr],[w for _,w in pr])[0]; s=r.uniform(*h)/8; e.location=(x,y,-.05); e.rotation_euler[2]=r.random()*6.28; e.scale=(s,s,s*r.uniform(.95,1.2)); link(e)
def spots(n,x0,x1,y0,y1,seed,d=4.5,ok=lambda x,y: True):
    r=random.Random(seed); P=[]
    for _ in range(n*30):
        x,y=r.uniform(x0,x1),r.uniform(y0,y1)
        if ok(x,y) and all((x-a)**2+(y-b)**2>d*d for a,b in P): P.append((x,y))
        if len(P)>=n: break
    return P
PATHY=lambda x: 55+3.0*np.sin(np.asarray(x)/17)
def site(full=True):
    env.poly("far",[(-2500,-2500),(2500,-2500),(2500,2500),(-2500,2500)],-.12,env.grass_mat()); env.poly("asph",[(-95,-75),(95,-75),(95,3),(-95,3)],-.06,M("asphalt")); env.poly("pav",[(-78,-7),(78,-7),(78,43.0),(-78,43.0)],0.0,M("paver"),thick=.3); env.poly("lit",[(-140,43.0),(140,43.0),(140,170),(-140,170)],-.01,M("leaflit"))
    x=np.linspace(-120,120,200); y=PATHY(x); grid("path",np.stack([np.c_[x,y-1.7,x*0+.012],np.c_[x,y+1.7,x*0+.012]]),P_("pth",(0.27,0.235,0.19),0.9,noise=.2,scale=2,bump=.3))
    if full:
        w=P_("white",(0.62,0.62,0.60),0.7); B=Boxes(); [B.add((x,y,-.055),(.13,5.0,.012)) for x in np.arange(-60,60.1,2.7) for y in(-17,-22.3,-38,-43.3)]; [B.add((0,y,-.055),(120,.13,.012)) for y in(-19.65,-40.65)]; B.obj("lines",w); K=Boxes(); K.add((0,-7.1,.02),(156,.2,.16)); K.obj("curb",P_("curb",(0.40,0.39,0.37),0.8))
        B=Boxes(); [B.add((x,-6.0,.45),(.12,.12,.9)) for x in np.arange(-66,67,3.0) if abs(x)>3]; B.obj("boll",frame())
def cars(P,seed=3):
    """駐車場の車（どのメーカーでもない、丸みのある箱形）。"""
    r=random.Random(seed); cols=[(0.60,0.61,0.62),(0.72,0.72,0.70),(0.03,0.032,0.036),(0.22,0.23,0.25),(0.05,0.10,0.20),(0.28,0.03,0.03)]; g=P_("cgl",(0.012,0.014,0.017),0.08,spec=.8); ty=P_("tyre",(0.015,0.015,0.015),0.85); rim=P_("rim",(0.45,0.46,0.48),0.35,.8); ta=E_("tail",(0.7,0.02,0.02),.5); hd=P_("hl",(0.8,0.82,0.84),0.15)
    # 横から見た形：車体と、窓の部分
    body=[(-2.1,.35),(-2.18,.62),(-2.12,.90),(-1.25,1.02),(1.75,1.04),(2.08,.95),(2.15,.60),(2.08,.35)]; cab=[(-1.28,1.0),(-.55,1.52),(.2,1.60),(1.35,1.55),(1.95,1.02)]
    for i,(x,y,t) in enumerate(P):
        cp=P_(f"cp{i%6}",cols[i%6],0.28,.25,spec=.6); R=Matrix.Translation((x,y,-.06))@Matrix.Rotation(t,4,'Z')
        def ext(name,pr,w0,w1,m,bv):
            k=len(pr); V=[(s*w0 if j not in(1,2,3) or name!="cb" else s*w1,a,z) for s in(-1,1) for j,(a,z) in enumerate(pr)]; F=[tuple(range(k))[::-1],tuple(range(k,2*k))]+[(j,(j+1)%k,k+(j+1)%k,k+j) for j in range(k)]; o=mesh_obj(name,V,F,m); o.matrix_world=R; bv and [setattr(o.modifiers.new("b","BEVEL"),"width",bv),setattr(o.modifiers["b"],"segments",3)]; o.data.polygons.foreach_set("use_smooth",[True]*len(o.data.polygons)); return o
        ext("body",body,.84,.84,cp,.09); ext("cb",cab,.76,.66,g,.05); top=[(-.52,1.525),(.2,1.612),(1.33,1.562),(1.2,1.50),(-.4,1.47)]; ext("cb",top,.62,.62,cp,.02)
        for a in(-1.35,1.32):
            for s in(-1,1): c=R@Vector((s*.76,a,.32)); u=R.to_3x3()@Vector((s,0,0)); tube("ty",[c-u*.10,c,c+u*.10],.32,ty,24); tube("rm",[c+u*.09,c+u*.10,c+u*.112],.20,rim,18)
        for s in(-1,1): 
            for a,m,h in((-2.14,hd,.70),(2.12,ta,.80)): b=Boxes(); b.add((s*.62,a,h),(.34,.06,.13)); o=b.obj("lt",m); o.matrix_world=R
def outside(lights=True):
    [shell(k) for k in "ABDE"]
    B=Boxes(); [B.add((x,y0,3.35),(w,d,.16)) for x,y0,w,d in((-20.5,14,13.2,3.2),(17,16,6.2,3.2))]; [B.add((x,y,1.65),(.12,.12,3.3)) for x in(-25,-16,15.6,18.6) for y in(12.7,15.3)]; B.obj("canopy",frame())

def leaves(n,x0,x1,y0,y1,seed=3):
    """地面の落ち葉。"""
    rr=random.Random(seed)
    for a,b in AUT[1:4]:
        V=[];F=[];K=[]
        for _ in range(n):
            q=Vector((rr.uniform(x0,x1),rr.uniform(y0,y1),rr.uniform(.0,.03))); s=rr.uniform(.03,.06); an=rr.random()*6.28; e=Vector((math.cos(an),math.sin(an),rr.uniform(-.3,.3)))*s; w=Vector((-math.sin(an),math.cos(an),rr.uniform(-.3,.3)))*s*.7; k=len(V); V+=[q-e,q+w,q+e,q-w]; F.append((k,k+1,k+2,k+3)); K.append((rr.random(),0,0,1))
        mesh_obj("fall",V,F,env.leaf_mat(a,b),col=K)
def woods(kind):
    """裏の森：手前の並木、散歩道のむこうの木立、下草の低い木、遠くの森。"""
    near=spots(40,-60,60,46.5,52.5,2,5.0,lambda x,y: abs(y-PATHY(x))>2.6 and not(-9<x<11 and y<54)); fr=lambda x,y: y>PATHY(x)+3.2; hi=kind in("in","wood"); n=17000 if hi else 3600; ls=.44 if hi else .85
    wood(near+spots(230,-105,105,59,135,5,4.3,fr),3,n=n,ls=ls,mixw=(3,5,4,1.5,4)); wood(spots(170,-90,90,64,120,6,3.0,fr),4,(2.6,4.6),n=2600 if hi else 1500,mixw=(8,2,1,.6,6),ls=.75); env.forest(spots(260,-190,190,136,215,7,5.5),21,(10,16),1100,3)
