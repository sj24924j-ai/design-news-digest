# Rocketbox の動きを、骨20本の clips.bin にする
import bpy,sys,json,os
import numpy as np
exec(open(os.path.dirname(os.path.abspath(__file__))+'/avatar.py').read().split("def fingers")[0])
A=R+'Animations/all_animations_max_motextr_'
L=[('walk','xy','walk_neutral_01',0),('stroll','xy','walk_stroll_01',0),('run','xy','run_neutral_01',0),('idle1','static','idle_neutral_01',8),('idle2','static','idle_neutral_02',8),('idle3','static','idle_neutral_05',8),('look','static','idle_look_around_01',6),('stretch','static','idle_yawn_01',6),('sneeze','static','idle_cough_01',5),('nervous','static','idle_nervous_01',6),('angry','static','idle_angry_01',6),('wait','static','idle_waiting_01',8),('silly','static','dancing_silly',5),('phone','static','cell_phone_listen_01',7)]
meta={};blob=b''
for sex in 'mf':
  for name,d,f,cap in L:
    p=A+f'{d}/{sex}_{f}.max.fbx'
    if not os.path.exists(p): p=A+f'{d}/m_{f}.max.fbx'
    reset(); arm,_=load(p); sc=bpy.context.scene; ac=arm.animation_data.action; a,b=[int(x) for x in ac.frame_range]; fps=30
    if cap: b=min(b,a+cap*fps)
    st=2; fr=list(range(a,b+1,st)); Q=[];H=[]
    for t in fr:
        sc.frame_set(t); wm={}; row=[]
        for n in KEEP:
            pb=arm.pose.bones['Bip01 '+n]; m=world(arm,pb); wm[n]=m; q=pb.parent
            while q and q.name.replace('Bip01 ','') not in KEEP: q=q.parent
            pn=q.name.replace('Bip01 ','') if q else None; l=(wm[pn].inverted()@m) if pn else m; k=l.to_quaternion(); row.append((k.x,k.y,k.z,k.w))
            if n=='Pelvis': H.append(m.to_translation()[:])
        Q.append(row)
    Q=np.array(Q);H=np.array(H); n=len(fr); s=np.arange(n)/(n-1); dv=H[-1]-H[0]; dur=(fr[-1]-fr[0])/fps; sp=float(np.hypot(dv[0],dv[2])/dur)
    # 横の移動は取り除き、上下だけ残す
    yaw=0
    H[:,0]-=H[0,0]+dv[0]*s; H[:,2]-=H[0,2]+dv[2]*s
    if d=='static': H[:,0]-=H[:,0].mean(); H[:,2]-=H[:,2].mean()
    blob+=b'\0'*(-len(blob)%4); meta[sex+'_'+name]={'n':n,'dt':st/fps,'speed':round(sp,3),'at':len(blob)}
    blob+=np.round(Q*32767).astype('i2').tobytes()+np.round(H*10000).astype('i2').tobytes()
    print(sex,name,os.path.basename(p),n,round(dur,2),'speed',round(sp,2),'dir',dv.round(2),'hip',H[:,1].mean().round(3),flush=True)
js=json.dumps(meta,separators=(',',':')).encode(); js+=b' '*(-(len(js)+4)%4)
open(OUT+'clips.bin','wb').write(struct.pack('<I',len(js))+js+blob); print(len(blob))
