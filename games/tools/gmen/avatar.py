# Rocketbox の人物（FBX）を、骨20本の小さな .bin と画像にする
import bpy,sys,json,struct,glob,os
import numpy as np
from mathutils import Matrix,Vector,Quaternion
from PIL import Image
R=os.environ['ROCKETBOX']+'/Assets/'; OUT=os.path.dirname(os.path.abspath(__file__))+'/out/people/'; os.makedirs(OUT,exist_ok=True)
KEEP=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','R Clavicle','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','R Thigh','R Calf','R Foot']
C=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def load(p):
    b=set(bpy.data.objects); bpy.ops.wm.fbx_import(filepath=p); n=[o for o in bpy.data.objects if o not in b]
    return [o for o in n if o.type=='ARMATURE'][0],[o for o in n if o.type=='MESH']
def unscale(m):
    l,r,s=m.decompose(); return Matrix.Translation(l)@r.to_matrix().to_4x4()
def world(arm,pb): return C@unscale(arm.matrix_world@pb.matrix)
def fingers(sex):
    arm,_=load(R+f'Animations/all_animations_max_motextr_static/{sex}_idle_neutral_01.max.fbx'); bpy.context.scene.frame_set(10); bpy.context.view_layer.update()
    r={}
    for pb in arm.pose.bones:
        if 'Finger' in pb.name: r[pb.name]=(pb.parent.matrix.inverted()@pb.matrix).to_quaternion()
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    return r
def do(path):
    g,a=path.split('/'); reset(); sex='f' if 'Female' in a else 'm'; fin=fingers(sex)
    arm,ms=load(R+f'Avatars/{path}/Export/{a}.fbx'); o=ms[0]; T=R+f'Avatars/{path}/Textures/'
    # 指を自然に曲げた形を基準にする
    for pb in arm.pose.bones:
        if pb.name in fin:
            rest=(pb.bone.parent.matrix_local.inverted()@pb.bone.matrix_local).to_quaternion(); pb.rotation_mode='QUATERNION'; pb.rotation_quaternion=rest.inverted()@fin[pb.name]
    # 顔以外を間引く
    vg=o.vertex_groups.new(name='thin'); head={g.index for g in o.vertex_groups if g.name.startswith('Bip01 ') and arm.data.bones.get(g.name) and any(p.name=='Bip01 Head' for p in [arm.data.bones[g.name]]+arm.data.bones[g.name].parent_recursive)}
    ids=[v.index for v in o.data.vertices if not any(g.group in head and g.weight>.3 for g in v.groups)]; vg.add(ids,1,'REPLACE')
    d=o.modifiers.new('d','DECIMATE'); d.ratio=.62; d.vertex_group='thin'; 
    while o.modifiers[0]!=d: bpy.ops.object.modifier_move_up({'object':o},modifier='d') if False else o.modifiers.move(len(o.modifiers)-1,0)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); ev=o.evaluated_get(dg); me=ev.to_mesh(); me.calc_loop_triangles()
    names={g.index:g.name for g in o.vertex_groups}
    def bone(n):
        b=arm.data.bones.get(n)
        while b and b.name.replace('Bip01 ','') not in KEEP: b=b.parent
        return KEEP.index(b.name.replace('Bip01 ','')) if b else None
    W=[]
    for v in me.vertices:
        w={}
        for g in v.groups:
            b=bone(names[g.group])
            if b is not None: w[b]=w.get(b,0)+g.weight
        t=sorted(w.items(),key=lambda x:-x[1])[:4] or [(0,1)]; s=sum(x[1] for x in t) or 1; W.append([(b,x/s) for b,x in t])
    M=C@ev.matrix_world; N=M.to_3x3().inverted().transposed(); uv=me.uv_layers[0].data; mats=[m.name for m in o.data.materials]
    kind=[('head' if 'head' in m else 'opacity' if 'opacity' in m else 'body') for m in mats]
    parts={}
    for part in ('solid','hair'):
        look={}; P=[];Nn=[];U=[];J=[];Wt=[];I=[]
        for t in me.loop_triangles:
            k=kind[t.material_index]
            if (k=='opacity')!=(part=='hair'): continue
            for li,no in zip(t.loops,t.split_normals):
                vi=me.loops[li].vertex_index; u,v=uv[li].uv; u%=1.0001; v%=1.0001
                n=(N@Vector(no)).normalized(); key=(vi,k,round(u,4),round(v,4),round(n.x,1),round(n.y,1),round(n.z,1))
                if key not in look:
                    look[key]=len(P); p=M@me.vertices[vi].co; P.append(p[:]); Nn.append(n[:])
                    v=1-v
                    if k=='body': v=v*.625
                    if k=='head': v=.625+v*.375
                    U.append((u,v)); w=W[vi]+[(0,0)]*(4-len(W[vi])); J.append([b for b,_ in w]); q=[round(x*255) for _,x in w]; q[0]+=255-sum(q); Wt.append(q)
                I.append(look[key])
        parts[part]=(np.array(P,'f4').reshape(-1,3),np.array(Nn,'f4').reshape(-1,3),np.array(U,'f4').reshape(-1,2),np.array(J,'u1').reshape(-1,4),np.array(Wt,'u1').reshape(-1,4),np.array(I,'u2'))
    bones=[];wm={}
    for n in KEEP:
        b=arm.data.bones['Bip01 '+n]; m=C@unscale(arm.matrix_world@b.matrix_local); wm[n]=m; p=b.parent
        while p and p.name.replace('Bip01 ','') not in KEEP: p=p.parent
        pn=p.name.replace('Bip01 ','') if p else None; l=(wm[pn].inverted()@m) if pn else m; q=l.to_quaternion()
        bones.append([n,KEEP.index(pn) if pn else -1,[round(x,5) for x in l.to_translation()],[round(x,5) for x in (q.x,q.y,q.z,q.w)]])
    blob=b'';hd={'bones':bones,'parts':{}}
    for part,(P,Nn,U,J,Wt,I) in parts.items():
        if not len(P): continue
        h={'n':len(P),'i':len(I),'at':{}}
        for k,arr in (('p',np.round(P*10000).astype('i2')),('n',np.round(Nn*127).astype('i1')),('u',np.round(np.clip(U,0,1)*65535).astype('u2')),('j',J),('w',Wt),('x',I)):
            blob+=b'\0'*(-len(blob)%4); h['at'][k]=len(blob); blob+=arr.tobytes()
        hd['parts'][part]=h
    js=json.dumps(hd,separators=(',',':')).encode(); js+=b' '*(-(len(js)+4)%4); code=sys.argv[1] if False else a.replace('_Adult_','').replace('Business_Male_06','Clerk').lower()
    open(OUT+code+'.bin','wb').write(struct.pack('<I',len(js))+js+blob)
    def tex(k): return Image.open(glob.glob(T+f'*_{k}.tga')[0])
    at=Image.new('RGB',(1024,1024)); at.paste(tex('body_color').convert('RGB').resize((1024,640),Image.LANCZOS),(0,0)); at.paste(tex('head_color').convert('RGB').resize((1024,384),Image.LANCZOS),(0,640)); at.save(OUT+code+'.webp',quality=80,method=6)
    nm=Image.new('RGB',(512,512)); nm.paste(tex('body_normal').convert('RGB').resize((512,320),Image.LANCZOS),(0,0)); nm.paste(tex('head_normal').convert('RGB').resize((512,192),Image.LANCZOS),(0,320)); nm.save(OUT+code+'-n.webp',quality=72,method=6)
    if 'hair' in hd['parts']: tex('opacity_color').convert('RGBA').resize((512,512),Image.LANCZOS).save(OUT+code+'-h.webp',quality=70,method=6)
    print(code,{k:(v['n'],v['i']//3) for k,v in hd['parts'].items()},round(max(parts['solid'][0][:,1]),2),flush=True)
for p in sys.argv[1:]: do(p)
