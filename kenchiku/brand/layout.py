SHORE=-13
put(mound,(0,8,0),0.50)
put(kado,(-32,8,0),0.385,8)
put(pyr,(29.5,8,0),0.38,14,(*moere.PYR,0))
put(fujic,(54,9,0),0.52)
put(plc,(-55,6,0),0.50,-10,(0,0,0))
env.poly("gr",[(-3000,SHORE+1),(3000,SHORE+1),(3000,3000),(-3000,3000)],-0.02,env.grass_mat(),thick=.8); hills()
w=env.water_mat(0.30); env.poly("wt",[(-3000,-900),(3000,-900),(3000,SHORE+.5),(-3000,SHORE+.5)],-0.45,w)
pv=env.pave_mat(); env.poly("walk",[(-3000,SHORE),(3000,SHORE),(3000,SHORE+3),(-3000,SHORE+3)],0.02,pv,thick=.6)
rng=random.Random(3); env.forest([(x,y) for x,y in((rng.uniform(-150,150),rng.uniform(44,120)) for _ in range(240))],h=(3.5,6.5),n=1500)
env.people([(x,SHORE+1.6+rng.random(),.02) for x in(-41,-40.2,-14,-13.2,-3,9,17.5,18.3,40.5,-66,68)])
env.sky(**DUSK)
def spot(p,q,e,sz=1.6,col=(1,0.76,0.5)):
    ld=bpy.data.lights.new("up","SPOT"); ld.energy=e; ld.color=col; ld.spot_size=sz; ld.spot_blend=1.0; ld.shadow_soft_size=0.3; o=link(bpy.data.objects.new("up",ld)); o.location=p; o.rotation_euler=(Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler(); o.visible_glossy=False; o.visible_camera=False
for x in(-41,-32,-23): spot((x,-11,.3),(-32+(x+29)*.5,4,9),900,1.6,(1,0.86,0.72))
for i in range(9): a=math.pi+math.pi*(i+.5)/9; spot((54+8*math.cos(a),6+7*math.sin(a)-2,.2),(54+8*math.cos(a),9+6*math.sin(a),6),900)
for x in(-5,4): spot((x*.8,-9,7.5),(0,7.5,8.0),2000,0.6,(1,0.84,0.66))
for x in(-16,-8,0,8,16): spot((x,-10,2.5),(x*.6,8,4),700,1.7,(1,0.85,0.8))
sc=setup(2560,1440,(0,-122,15),(0,0,15),36,40 if pct==100 else 16,0.9,pct,-0.052)
