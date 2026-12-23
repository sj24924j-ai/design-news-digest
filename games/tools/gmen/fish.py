# 魚の glb を小さな fish.bin と fish.png にする
import bpy,json,struct,os,sys
import numpy as np
D=os.path.dirname(os.path.abspath(__file__))+'/';O=D+'out/store/'
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=sys.argv[-1])
o=[x for x in bpy.data.objects if x.type=='MESH'][0];bpy.context.view_layer.objects.active=o;o.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
print('tris',len(o.data.polygons),o.dimensions[:])
m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,2600/len(o.data.polygons));bpy.ops.object.modifier_apply(modifier='d')
me=o.data;me.calc_loop_triangles();uv=me.uv_layers[0].data;key={};P=[];N=[];U=[];I=[]
for t in me.loop_triangles:
    for l in t.loops:
        v=me.vertices[me.loops[l].vertex_index].co;n=me.loops[l].normal;u=uv[l].uv;k=(*[round(c,5) for c in v],round(u[0],4),round(u[1],4))
        if k not in key: key[k]=len(P);P.append((v[0],v[2],-v[1]));N.append((n[0],n[2],-n[1]));U.append((u[0],1-u[1]))
        I.append(key[k])
P=np.array(P);print(len(P),len(I)//3,P.min(0),P.max(0));P-=(P.min(0)+P.max(0))/2;L=np.ptp(P,0).max();P/=L
blob=b'';at={}
for k,a in(('p',P.astype('f4')),('u',np.array(U,'f4')),('n',np.round(np.clip(np.array(N),-1,1)*127).astype('i1')),('x',np.array(I,'u2'))):
    blob+=b'\0'*(-len(blob)%4);at[k]=len(blob);blob+=a.tobytes()
js=json.dumps({'n':len(P),'i':len(I),'at':at}).encode();js+=b' '*(-(len(js)+4)%4);open(O+'fish.bin','wb').write(struct.pack('<I',len(js))+js+blob)
for i in bpy.data.images:
    print(i.name,i.size[:])
    if i.name=='Image_0': i.filepath_raw=D+'fish.png';i.file_format='PNG';i.save()
