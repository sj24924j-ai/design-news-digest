"""大仏だけの試し描き。python atama/view.py 出力.jpg"""
import sys,os
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
from common import *
import env,statue
sc=reset(); statue.buddha(); env.poly("g",[(-60,-60),(60,-60),(60,60),(-60,60)],-0.02,plain("g",(.3,.3,.3)))
env.sky(sun_el=48,sun_az=-60,sun=4.0,sun_col=(1,.95,.88)); cm=camera(35); c=sc.cycles; sc.render.engine="CYCLES"; c.samples=16; c.use_denoising=True; sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"; r=sc.render; r.image_settings.file_format="JPEG"
V={"front":((0,-30,6),(0,0,6.0),45,700,800),"face":((0.0,-13,9.2),(0,0,8.95),75,700,800),"low":((-9,-17,1.6),(0,0,7.0),32,700,800),"side":((-16,-9,9),(0,0,7.5),42,700,800)}
from PIL import Image
L=[]
for k in (sys.argv[2].split(",") if len(sys.argv)>2 else V):
    p,l,f,w,h=V[k]; aim(cm,p,l); cm.data.lens=f; r.resolution_x,r.resolution_y=w,h; r.filepath=f"_view_{k}.jpg"; bpy.ops.render.render(write_still=True); L.append(Image.open(r.filepath))
o=Image.new("RGB",(sum(i.width for i in L),L[0].height)); x=0
for i in L: o.paste(i,(x,0)); x+=i.width
o.save(sys.argv[1],quality=92)
