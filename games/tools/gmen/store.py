# 店の形を作り、照明を焼き込む（bake.npz と room.bin）。quick を付けると粗く速い
import bpy,json,struct,os,sys,math
import numpy as np
D=os.path.dirname(os.path.abspath(__file__))+'/'; O=D+'out/store/'; os.makedirs(O,exist_ok=True); L=json.load(open(D+'layout.json')); QUICK='quick' in sys.argv
SIZE=1024 if QUICK else 2048; SAMPLES=24 if QUICK else 72; H=3.3
quads=[] # (mat,color,4点,uv4点,密度)
def quad(mat,col,P,uv,dens=1.0): quads.append((mat,col,P,uv,dens))
TILE={'floor':1/1.8,'ceil':1/1.2,'wall':1/2.4,'wood':1/.9,'price':1,'tiles':1/.4,'paint':1}
def box(mat,col,x0,x1,y0,y1,z0,z1,skip='',dens=1.0):
    k=TILE[mat]
    faces={'x-':[(x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0)],'x+':[(x1,y0,z1),(x1,y0,z0),(x1,y1,z0),(x1,y1,z1)],'z+':[(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],'z-':[(x1,y0,z0),(x0,y0,z0),(x0,y1,z0),(x1,y1,z0)],'y+':[(x0,y1,z1),(x1,y1,z1),(x1,y1,z0),(x0,y1,z0)],'y-':[(x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)]}
    for f,P in faces.items():
        if f in skip.split(): continue
        a,b,c,d=map(np.array,P); w=np.linalg.norm(b-a);h=np.linalg.norm(d-a)
        if w<1e-6 or h<1e-6: continue
        o=(a[2] if f[0]=='x' else a[0])*(-1 if f in('x+','z-') else 1); v0=a[1] if f[0]!='y' else -a[2]
        uv=[(o,v0),(o+w,v0),(o+w,v0+h),(o,v0+h)]
        if mat=='price': uv=[(o,0),(o+w,0),(o+w,1),(o,1)]
        else: uv=[(u*k,v*k) for u,v in uv]
        quad(mat,col,P,uv,dens)
def hexc(s): s=s.lstrip('#'); return tuple((int(s[i:i+2],16)/255)**2.2 for i in(0,2,4))
W=hexc('#d9d8cf');G=hexc('#0a5c3a');OR=hexc('#c98a12');K=hexc('#26292a');ST=hexc('#a9adad');DK=hexc('#4a4d4b');BL=hexc('#1b4f86');IV=hexc('#cfc8b4');RD=hexc('#8f1016');YL=hexc('#d8b400')
# 床・天井・壁
box('floor',W,-14,14,-.1,0,-10,10,'x- x+ z- z+ y-')
box('ceil',W,-14,14,H,H+.1,-10,10,'x- x+ z- z+ y+',.32)
def wallrun(axis,at,face,a,b,y0=0,y1=H):
    t=.2
    if axis=='x': box('wall',W,at-t if face>0 else at,at if face>0 else at+t,y0,y1,a,b,'y+ y- '+('x-' if face>0 else 'x+'),.55)
    else: box('wall',W,a,b,y0,y1,at-t if face>0 else at,at if face>0 else at+t,'y+ y- '+('z-' if face>0 else 'z+'),.55)
wallrun('z',-10,1,-14,14);wallrun('x',-14,1,-10,10)
wallrun('z',10,-1,-14,-12.4);wallrun('z',10,-1,-9.8,14);wallrun('z',10,-1,-12.4,-9.8,2.4,H)
wallrun('x',14,-1,-10,-9.15);wallrun('x',14,-1,-6.75,10);wallrun('x',14,-1,-9.15,-6.75,2.4,H)
for (y0,y1,c) in((2.44,2.72,G),(2.38,2.43,OR),(0,.12,DK)):
    e=.012
    for a in ((-14,14,-10,-10+e),(-14,-14+e,-10,10)): box('paint',c,a[0],a[1],y0,y1,a[2],a[3],'',.4)
    for a in ((-14,-12.4,10-e,10),(-9.8,14,10-e,10),(14-e,14,-10,-9.15),(14-e,14,-6.75,10)): box('paint',c,a[0],a[1],y0,y1,a[2],a[3],'',.4)
# 自動ドアの枠・外の床
for x in(-12.4,-11.14,-9.88): box('paint',ST,x,x+.08,0,2.4,9.94,10.2)
box('paint',ST,-12.4,-9.8,2.3,2.4,9.94,10.2);box('paint',K,-12.3,-9.9,0,.012,9.4,10.4)
for z in(-9.15,-7.99,-6.83): box('paint',ST,13.94,14.2,0,2.4,z,z+.08)
box('paint',ST,13.94,14.2,2.3,2.4,-9.15,-6.75);box('paint',K,13.4,14.4,0,.012,-9.05,-6.85)
# 従業員口
box('paint',hexc('#7d8a86'),-12.05,-10.15,0,2.15,-10,-9.95);box('paint',hexc('#98a39f'),-11.95,-10.25,.02,2.07,-9.95,-9.91);box('paint',K,-10.46,-10.4,.95,1.12,-9.91,-9.86);box('paint',hexc('#33403c'),-11.3,-10.9,1.45,1.85,-9.912,-9.905)
# 蛍光灯（枠と発光面）
lights=[]
for x in(-11,-6.2,-2,2,6.2,11):
    for z in np.arange(-8.6,9.2,2.4):
        lights.append((x,round(float(z),2)))
        for a in((x-.2,x-.16,z-.66,z+.66),(x+.16,x+.2,z-.66,z+.66),(x-.2,x+.2,z-.66,z-.62),(x-.2,x+.2,z+.62,z+.66)): box('paint',W,a[0],a[1],H-.035,H,a[2],a[3],'y+',.5)
for x,z in((-8.5,-6),(-8.5,3),(0,-6),(0,3),(8.5,-6),(8.5,3)):
    box('paint',hexc('#b9bab4'),x-.3,x+.3,H-.02,H,z-.3,z+.3,'y+',.5)
    for k in range(5): box('paint',DK,x-.26,x+.26,H-.026,H-.02,z-.24+k*.11,z-.19+k*.11,'y+',.3)
DE=L['decks']
for b in L['boxes']:
    x0,x1,z0,z1,h=b['x0'],b['x1'],b['z0'],b['z1'],b['h'];cx=(x0+x1)/2;k=b['kind']
    if k=='shelf':
        box('paint',K,x0+.03,x1-.03,0,.13,z0+.02,z1-.02,'y- y+');box('paint',IV,cx-.025,cx+.025,.13,h,z0+.03,z1-.03,'y-')
        for z in(z0,z1-.03): box('paint',W,x0+.02,x1-.02,0,h,z,z+.03,'y-')
        n=round((z1-z0)/.95)
        for i in range(1,n):
            z=z0+(z1-z0)*i/n
            for s in(-1,1): box('paint',ST,cx+s*.03-.012,cx+s*.03+.012,.13,h,z-.018,z+.018,'y-',.5)
        box('paint',W,x0+.16,x1-.16,h,h+.025,z0,z1,'')
        for j,y in enumerate(DE):
            dx=0 if j==0 else .03
            for s in(-1,1):
                xe=x0+dx if s<0 else x1-dx; a,c=(xe,cx-.03) if s<0 else (cx+.03,xe)
                box('paint',W,a,c,y-.005,y+.02,z0+.03,z1-.03,'z- z+')
                box('price',W,*((xe-.012,xe) if s<0 else (xe,xe+.012)),y-.03,y+.025,z0+.03,z1-.03,'x+ y-' if s<0 else 'x- y-')
    elif k=='wall-shelf':
        box('paint',K,x0+.03,x1,0,.13,z0,z1,'y- x+');box('paint',IV,x1-.05,x1-.02,.13,h+.05,z0,z1,'x+')
        for z in(z0,z1-.03): box('paint',W,x0+.02,x1,0,h+.05,z,z+.03,'y- x+')
        for j,y in enumerate(L['wallDecks']): box('paint',W,x0,x1-.05,y-.005,y+.02,z0,z1,'x+');box('price',W,x0-.012,x0,y-.03,y+.025,z0,z1,'x+ y-')
        box('paint',hexc('#9c2f6c'),x0-.02,x1,h+.05,h+.3,z0,z1,'x+')
    elif k=='cooler':
        box('paint',K,x0,x1,0,.12,z0,z1-.05,'y-');box('paint',hexc('#d5dadb'),x0,x1,.12,.72,z0,z1-.02,'y- y+');box('paint',BL,x0,x1,.5,.62,z1-.02,z1-.008);box('paint',ST,x0-.01,x1+.01,.72,.8,z1-.07,z1,'')
        box('paint',ST,x0-.01,x1+.01,.24,.3,z1-.02,z1+.012)
        P=[(x0,.8,z1-.07),(x1,.8,z1-.07),(x1,.96,z0+.15),(x0,.96,z0+.15)];quad('paint',hexc('#dfe6e8'),P,[(0,0),(1,0),(1,1),(0,1)],1.0)
        box('tiles',W,x0,x1,.9,1.75,z0,z0+.02,'z- y-');box('paint',hexc('#c9cfd0'),x0,x1,1.75,1.95,z0,z0+.34,'z-');box('paint',BL,x0,x1,1.8,1.9,z0+.34,z0+.35)
        for x in(x0,x1-.03): box('paint',ST,x,x+.03,.12,1.95,z0,z0+.3,'z- y-');box('paint',ST,x,x+.03,.72,.98,z0,z1,'')
    elif k=='produce':
        box('wood',W,x0,x1,0,.55,z0,z1,'y- x-');n=round((z1-z0)/.75);box('wood',W,x1-.03,x1,.55,.76,z0,z1,'')
        P=[(x1-.03,.62,z1),(x1-.03,.62,z0),(x0,.9,z0),(x0,.9,z1)];quad('paint',hexc('#3f6b3a'),P,[(0,0),(1,0),(1,1),(0,1)])
        z=z0+.42-.375
        while z<z1+.01: box('wood',W,x0,x1,.55,.94,z-.012,z+.012,'x- y-');z+=.75
        box('paint',hexc('#e8e4d2'),x0,x0+.02,.9,1.7,z0,z1,'x-')
    elif k=='till':
        a,c=x0,x0+.62;box('paint',IV,a,c,.08,.8,z0,z1,'y-');box('paint',K,a+.03,c-.03,0,.08,z0+.03,z1-.03,'y- y+');box('paint',hexc('#cc7a10'),a-.006,a,.52,.62,z0,z1);box('paint',ST,a-.01,c+.01,.8,.86,z0-.01,z1+.01);box('paint',K,a+.08,c-.1,.86,.868,z0+.05,z0+.75)
        box('paint',K,c-.26,c-.2,.86,1.12,z1-.42,z1-.36);box('paint',hexc('#17191a'),c-.38,c-.08,1.1,1.36,z1-.43,z1-.39);box('paint',hexc('#e3e1d8'),c-.44,c-.05,.86,.98,z1-.36,z1-.05)
        box('paint',ST,a+.02,a+.05,.86,2.2,z1-.06,z1-.03,'',.5)
    elif k=='wagon':
        box('paint',RD,x0+.02,x1-.02,.02,.74,z0+.02,z1-.02,'y- y+');box('wood',W,x0-.01,x1+.01,.74,.8,z0-.01,z1+.01,'')
for sx in(-9.3,-8.75): # かご置き場
    for i in range(7): box('paint',hexc('#1f6b41'),sx,sx+.44,.1+i*.075,.16+i*.075,9.55,9.86)
print('quads',len(quads))
# ライトマップの詰め込み
def pack(ids,W_,H_,pad=3):
    lo,hi=2,400
    def tryd(d):
        R=[]
        for i in ids:
            P=np.array(quads[i][2]);w=np.linalg.norm(P[1]-P[0]);h=np.linalg.norm(P[3]-P[0]);q=d*quads[i][4];tw,th=max(2,math.ceil(w*q)),max(2,math.ceil(h*q));rot=th>tw; R.append((i,min(tw,th),max(tw,th),rot))
        R.sort(key=lambda r:(-r[1],-r[2]));x=y=pad;row=0;out={}
        for i,h,w,rot in R:
            if w+2*pad>W_: return None
            if x+w+pad>W_: x=pad;y+=row+pad;row=0
            if y+h+pad>H_: return None
            out[i]=(x,y,w,h,rot);x+=w+pad;row=max(row,h)
        return out
    best=None
    for _ in range(22):
        m=(lo+hi)/2;r=tryd(m)
        if r: best=r;lo=m
        else: hi=m
    print('density/m',lo);return best
fl=[i for i,q in enumerate(quads) if q[0]=='floor'];rest=[i for i,q in enumerate(quads) if q[0]!='floor']
SF=(SIZE*3//4,SIZE*3*20//28//4);pk=pack(rest,SIZE,SIZE);fp=pack(fl,*SF)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=SAMPLES;sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=4;sc.world=bpy.data.worlds.new('w')
toB=lambda p:(p[0],-p[2],p[1])
AVG={'floor':(.52,.5,.43),'ceil':(.66,.66,.65),'wall':(.62,.58,.48),'wood':(.27,.14,.06),'price':(.7,.7,.6),'tiles':(.75,.75,.75)}
def mat(name,col,emit=0,img=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial')
    if emit: s=t.nodes.new('ShaderNodeEmission');s.inputs[0].default_value=(*col,1);s.inputs[1].default_value=emit
    else:
        s=t.nodes.new('ShaderNodeBsdfDiffuse');s.inputs[0].default_value=(*col,1)
    t.links.new(s.outputs[0],o.inputs[0])
    if img: n=t.nodes.new('ShaderNodeTexImage');n.image=img;t.nodes.active=n;n.select=True
    return m
def obj(name,ids,pk_,sz,img):
    V=[];F=[];mi=[];ms={};me=bpy.data.meshes.new(name);uv=[]
    for i in ids:
        m,c,P,_,_=quads[i];col=AVG.get(m,c);key=(round(col[0],3),round(col[1],3),round(col[2],3))
        if key not in ms: ms[key]=len(ms);me.materials.append(mat(name+str(len(ms)),key,0,img))
        n=len(V);V+=[toB(p) for p in P];F.append((n,n+1,n+2,n+3));mi.append(ms[key]);x,y,w,h,rot=pk_[i];U=[(x+.5,y+.5),(x+w-.5,y+.5),(x+w-.5,y+h-.5),(x+.5,y+h-.5)];U=[U[0],U[3],U[2],U[1]] if rot else U;uv+=[(u/sz[0],v/sz[1]) for u,v in U]
    me.from_pydata(V,[],F);l=me.uv_layers.new(name='lm')
    for k,u in enumerate(uv): l.data[k].uv=u
    for k,p in enumerate(me.polygons): p.material_index=mi[k]
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);return o,uv
i1=bpy.data.images.new('rest',SIZE,SIZE,float_buffer=True);i2=bpy.data.images.new('floor',*SF,float_buffer=True)
o1,uv1=obj('rest',rest,pk,(SIZE,SIZE),i1);o2,uv2=obj('floor',fl,fp,SF,i2)
# 光源
V=[];F=[]
for x,z in lights: n=len(V);V+=[toB(p) for p in((x-.15,H-.02,z-.6),(x+.15,H-.02,z-.6),(x+.15,H-.02,z+.6),(x-.15,H-.02,z+.6))];F.append((n,n+1,n+2,n+3))
c=[b for b in L['boxes'] if b['kind']=='cooler'][0]
for x in np.arange(c['x0']+.3,c['x1']-1,1.4): n=len(V);V+=[toB(p) for p in((x,1.74,-9.78),(x+1.1,1.74,-9.78),(x+1.1,1.74,-9.7),(x,1.74,-9.7))];F.append((n,n+1,n+2,n+3))
me=bpy.data.meshes.new('L');me.from_pydata(V,[],F);me.materials.append(mat('L',(1,.96,.88),16));sc.collection.objects.link(bpy.data.objects.new('L',me))
# 商品（影と色の照り返し用の箱）
COL={'box':(.4,.2,.12),'bag':(.5,.25,.08),'cup':(.4,.25,.15),'can':(.3,.25,.25),'bottle':(.3,.35,.25),'carton':(.6,.6,.55),'jug':(.25,.3,.35),'pack':(.55,.5,.45),'tray':(.55,.4,.38),'fruit':(.5,.25,.06)}
for kind,col in COL.items():
    V=[];F=[]
    for s in L['stock']:
        if s['kind']!=kind: continue
        w,h,d=[v*s['scale']*.48 for v in L['goods'][kind]['size']];c_,s_=math.cos(s['turn']),math.sin(s['turn']);n=len(V);y0=s['y']-(h if kind=='fruit' else 0)
        for yy in(y0,y0+h*2):
            for a,b in((-w,-d),(w,-d),(w,d),(-w,d)): V.append(toB((s['x']+a*c_+b*s_,yy,s['z']-a*s_+b*c_)))
        F+=[(n+4,n+5,n+6,n+7),(n,n+1,n+5,n+4),(n+1,n+2,n+6,n+5),(n+2,n+3,n+7,n+6),(n+3,n,n+4,n+7)]
    me=bpy.data.meshes.new(kind);me.from_pydata(V,[],F);me.materials.append(mat(kind,col));sc.collection.objects.link(bpy.data.objects.new(kind,me))
out=[]
for o,img,name in((o2,i2,'light-floor'),(o1,i1,'light-room')):
    for x in bpy.data.objects: x.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=3,use_clear=True)
    a=np.array(img.pixels[:],'f4').reshape(img.size[1],img.size[0],4)[...,:3];out.append((name,a));print('baked',name,a.mean(),np.percentile(a,99.5),flush=True)
np.savez_compressed(D+'bake.npz',**{n:a for n,a in out})
# 書き出し
blob=b'';head={'parts':{},'lights':lights}
for part in('floor','ceil','wall','wood','price','tiles','paint'):
    ids=fl if part=='floor' else rest;P=[];N=[];U=[];M=[];C=[]
    src=uv2 if part=='floor' else uv1
    for k,i in enumerate(ids):
        m,c,p,u,_=quads[i]
        if m!=part: continue
        p=np.array(p,float);n=np.cross(p[1]-p[0],p[3]-p[0]);n/=np.linalg.norm(n);P+=p.tolist();N+=[n.tolist()]*4;U+=u;M+=src[k*4:k*4+4];C+=[c]*4
    h={'n':len(P),'at':{}}
    for k,arr in(('p',np.array(P,'f4')),('u',np.array(U,'f4')),('l',np.round(np.array(M)*65535).astype('u2')),('n',np.round(np.array(N)*127).astype('i1')),('c',np.round(np.clip(np.array(C),0,1)**(1/2.2)*255).astype('u1'))):
        blob+=b'\0'*(-len(blob)%4);h['at'][k]=len(blob);blob+=arr.tobytes()
    head['parts'][part]=h
js=json.dumps(head,separators=(',',':')).encode();js+=b' '*(-(len(js)+4)%4);open(O+'room.bin','wb').write(struct.pack('<I',len(js))+js+blob);print('room.bin',len(blob)//1024,'KB')
