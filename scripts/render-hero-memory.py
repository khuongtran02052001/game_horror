"""Offline perspective inserts made with the same CC0/original cast and props as
the playable house. Blender 4.3+, Cycles CPU. No downloaded footage or music.
Usage: blender -b -t 3 -P scripts/render-hero-memory.py -- will /tmp/hero
Render at 12 animation samples/s, then interpolate to distribution's 24 fps.
Set MH_HERO_TEST=1 to render only the middle frame for lighting checks.
"""
from pathlib import Path
import sys, os, math, random
import bpy
from mathutils import Vector
from math import pi,sin,cos
root=Path(__file__).resolve().parents[1]; args=sys.argv[sys.argv.index('--')+1:]
shot=args[0];out=Path(args[1]); out.mkdir(parents=True,exist_ok=True)
sec={'will':6,'letter':7,'threshold':5,'mirror':6,'visitation':2.35}[shot]
fps=int(os.environ.get('MH_HERO_FPS','12'));frames=round(sec*fps)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene; sc.render.engine=os.environ.get('MH_HERO_ENGINE','CYCLES');sc.cycles.device='CPU';sc.cycles.samples=int(os.environ.get('MH_HERO_SPP','3'));sc.cycles.use_denoising=False;sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=1;sc.cycles.glossy_bounces=2;sc.render.resolution_x=int(os.environ.get('MH_HERO_WIDTH','640'));sc.render.resolution_y=round(sc.render.resolution_x*9/16);sc.render.resolution_percentage=100;sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=90;sc.render.fps=fps;sc.render.use_persistent_data=True
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.world.color=(.065,.077,.10);sc.render.film_transparent=False
def mat(n,c,rough=.7,texture=None,em=0):
 m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough
 if texture:
  t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(root/'public/assets'/texture),check_existing=True)
  m.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color'])
 if em:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=em
 return m
wood=mat('dark polished timber',(.12,.062,.026),.54,'dark_wooden_planks/color.jpg');plaster=mat('mottled plaster',(.24,.21,.17),.92,'worn_mossy_plasterwall/color.jpg'); floor=mat('old boards',(.18,.10,.055),.65,'old_planks_02/color.jpg')
gold=mat('brass',(.40,.25,.095),.4); paper=mat('aged cream paper',(.55,.40,.20));ink=mat('aged ink',(.055,.033,.018));black=mat('dark iron',(.018,.024,.027));flame=mat('lamp flame',(1,.41,.080),.2,em=4);wet=mat('water on flagstones',(.065,.10,.115),.18,'worn_tile_floor/color.jpg')
def cube(name,loc,size,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=size;o.data.materials.append(m);return o
def sphere(name,loc,size,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,location=loc);o=bpy.context.object;o.name=name;o.scale=size;o.data.materials.append(m);return o
def rigmodel(name,file,loc,scale=None,yaw=0):
 old=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(root/'public/assets'/file));objs=list(set(bpy.data.objects)-old)
 # Blender's glTF importer can create a hidden Icosphere as an armature
 # custom shape. Its unit-radius bounds are NOT part of the visible actor.
 objs=[o for o in objs if not o.name.startswith('Icosphere') and not o.hide_render]
 cs=[o.matrix_world@Vector(c) for o in objs if o.type=='MESH' for c in o.bound_box]
 lo=Vector([min(p[i] for p in cs) for i in range(3)]);hi=Vector([max(p[i] for p in cs) for i in range(3)]);sz=hi-lo
 g=bpy.data.objects.new(name+' scenic root',None);bpy.context.collection.objects.link(g)
 norm=bpy.data.objects.new(name+' centered',None);bpy.context.collection.objects.link(norm);norm.parent=g;norm.location=(-.5*(lo.x+hi.x),-.5*(lo.y+hi.y),-lo.z)
 for o in objs:
  if o.parent is None:o.parent=norm
 if scale:g.scale=[scale[i]/max(.001,sz[i]) for i in range(3)]
 g.location=loc;g.rotation_euler.z=yaw
 return g,next((o for o in objs if o.type=='ARMATURE'),None)
def std(n,*a):return rigmodel(n,n+'/'+next((root/'public/assets'/n).glob('*.gltf')).name,*a)
def own(n,*a):return rigmodel(n,'stitch_props/'+n+'.glb',*a)
def light(name,loc,c,power,size,aim=None):
 typ='AREA' if aim else 'POINT';bpy.ops.object.light_add(type=typ,location=loc);o=bpy.context.object;o.name=name;o.data.color=c;o.data.energy=power
 if aim:o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler()
 else:o.data.shadow_soft_size=size
 return o
def cam(loc,look,lens,focus=0):
 bpy.ops.object.camera_add(location=loc);o=bpy.context.object;o.rotation_euler=(Vector(look)-o.location).to_track_quat('-Z','Y').to_euler();o.data.lens=lens;o.data.clip_start=.025;sc.camera=o
 if focus:o.data.dof.use_dof=True;o.data.dof.focus_distance=focus;o.data.dof.aperture_fstop=4
 return o
def look(c,p):c.rotation_euler=(Vector(p)-c.location).to_track_quat('-Z','Y').to_euler()
def kf(obj,key,f):obj.keyframe_insert(data_path=key,frame=f)
def cg(c,keys):
 for u,loc,aim in keys:
  f=1+round(u*(frames-1));c.location=loc;look(c,aim);kf(c,'location',f);kf(c,'rotation_euler',f)
def txt(text,x,y,z,size):
 f=bpy.data.curves.new('ink','FONT');f.body=text;f.size=size;f.align_x='LEFT';f.resolution_u=3
 try:f.font=bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',check_existing=True)
 except:pass
 o=bpy.data.objects.new('Handwritten letter',f);bpy.context.collection.objects.link(o);o.location=(x,y,z);f.materials.append(ink);return o
def swing(o,keys,key='rotation_euler',axis=2):
 for u,v in keys:
  val=getattr(o,key);val[axis]=v;kf(o,key,1+round(u*(frames-1)))
def bones(rig,poses):
 if not rig:return
 for u,pose in poses:
  f=1+round(u*(frames-1))
  for name,angles in pose.items():
   b=rig.pose.bones.get(name)
   if not b:continue
   b.rotation_mode='XYZ';b.rotation_euler=angles;kf(b,'rotation_euler',f)
def room():
 cube('parquet floor',(0,0,-.07),(8,8,.14),floor);cube('plaster wall',(0,1.7,1.32),(8,.14,2.65),plaster);cube('side wall',(2.35,0,1.32),(.12,3.6,2.65),plaster)
 for x in [-2.1,-1.6,-.15,1.35,2.2]:cube('teak pier',(x,1.56,1.3),(.095,.13,2.68),wood)
 for z in [.18,2.27,2.35,2.60]:cube('rail',(0,1.55,z),(5,.13,.045),wood)
 # A real moonlit lattice casts striped shadows on the elderly writer/room.
 pane=mat('moon glass',(.19,.30,.40),.6,em=.3)
 cube('window',(-.97,1.48,1.54),(1.18,.06,.89),pane)
 for i in range(8):cube('window muntin',(-1.55+i*.164,1.422,1.54),(.023,.06,.91),wood)
 for z in [1.07,1.21,1.84,2.00]:cube('window sill',(-.97,1.415,z),(1.22,.085,.04),wood)
 for x in [-1.59,-.35]:cube('casing',(x,1.42,1.55),(.06,.09,1.02),wood)
def oil(x,y,z):
 std('vintage_oil_lamp',(x,y,z),(.16,.15,.335),.3)
 sphere('flame',(x,y,z+.18),(.012,.01,.032),flame)
 return light('oil practical',(x-.026,y-.038,z+.215),(1,.47,.16),11,.044)
if shot in ('will','letter'):
 room();std('wooden_table_02',(0,-.27,0),(1.34,.67,.91),0)
 own('family_ledger',(.33,-.36,.914),(.21,.16,.045),-.18)
 cube('envelope',(-.14,-.34,.924),(.28,.155,.004),paper)
 cube('letter',(-.13,-.32,.928),(.245,.180,.002),paper)
 txt('Ngoại Lan',-.236,-.271,.930,.022);txt('Đêm giỗ chị Mai,',-.238,-.300,.930,.015);txt('về nhà số 7.',-.238,-.322,.930,.015)
 txt('Đừng ký thay ai.',-.238,-.353,.930,.015)
 lantern=oil(.39,-.21,.915)
 elder,rig=own('lan_elder',(0,.22,0),(.54,.30,1.53),-.19)
 # The hands reach towards the desk. A physical pen and the shadows of the
 # actor occupy the same plane as the letter throughout the close shot.
 arm=.64
 for u in [0,.16,.32,.46,.57,.70,.83,1]:
  v=math.sin(u*pi);n=sin(u*15)
  bones(rig,[(u,{'Spine':(.09+.08*v,0,0),'Head':(.19+.08*v,.04*n,.10*math.cos(u*5)),'UpperArm_R':(-.58-.22*v,.08,.08),'Forearm_R':(-.64-.19*v,0,.08),'Hand_R':(.06*n,.03*n,0),'UpperArm_L':(-.40,.04,-.08),'Forearm_L':(-.63,0,0)})])
 pen,_=own('historical_pen',(-.20,-.365,.933),(.14,.012,.012),.56)
 if shot=='letter':
  swing(pen,[(0,.54),(.34,.60),(.67,.42),(1,.50)])
 light('window bounce',(-1.30,.78,1.85),(.40,.62,1),63,.98,(0,.16,1.1))
 light('warm key',(.68,-.93,1.46),(1,.58,.28),37,.53,(0,.13,1.2))
 light('soft atmosphere',(-1.2,-1.3,1.73),(.56,.69,.78),19,1.20,(0,0,1.03))
 if shot=='will':
  c=cam((1.12,-1.35,1.35),(0,0,1.14),42)
  cg(c,[(0,(1.13,-1.54,1.31),(.06,.05,1.24)),(.64,(.94,-1.34,1.28),(.01,.07,1.24)),(1,(.81,-1.22,1.22),(-.04,.03,1.19))])
 else:
  c=cam((.59,-.90,1.54),(-.06,-.26,.97),45)
  cg(c,[(0,(.60,-.82,1.49),(-.02,-.26,1.0)),(.52,(.36,-.67,1.42),(-.06,-.28,.96)),(1,(.09,-.59,1.35),(-.10,-.30,.94))])
elif shot=='threshold':
 # Exterior: actual 3D hinged, panelled teak shutters, rainlit tile and isolated lantern.
 cube('wet porch',(0,0,-.05),(7,7,.1),wet)
 for x in [-1.70,1.70]:cube('facade wall',(x,.9,1.2),(1.80,.20,2.4),plaster)
 cube('inner dark wall',(0,2.3,1.2),(5,.11,2.4),wood)
 for x in [-.88,.88,-2.50,2.50]:cube('post',(x,.70,1.2),(.12,.22,2.4),wood)
 for z in [.05,2.20,2.37]:cube('lintel',(0,.73,z),(5,.24,.08),wood)
 for x in [-1.92,1.92]:
  cube('screen',(x,.79,1.45),(.66,.08,.91),black)
  for i in range(9):cube('louver',(x,.72,1.05+i*.1),(.63,.09,.04),wood)
 for sign in [-1,1]:
  root_o=bpy.data.objects.new('hinged leaf',None);bpy.context.collection.objects.link(root_o);root_o.location=(sign*.80,.73,0)
  for xx,yy,zz,dx,dy,dz in [(sign*-.39,0,1.10,.79,.09,2.12)]+[(sign*-.39,-.065,z,.65,.060,.040) for z in [.24,.93,1.45,1.98]]+[(sign*-.39,-.06,.85,.04,.04,1.62)]:
   ob=cube('aged leaf',(xx,yy,zz),(dx,dy,dz),wood);ob.parent=root_o
  swing(root_o,[(0,sign*.03),(.39,sign*.14),(.86,sign*1.04),(1,sign*1.08)])
 std('wooden_table_02',(0,1.75,0),(.78,.42,.80),0);oil(.18,1.7,.81)
 light('lantern spill',(.16,1.42,1.22),(1,.46,.12),32,.18)
 light('moon',(-1.5,-2.1,2.4),(.39,.57,.73),95,2,(0,.72,1.22))
 c=cam((-.86,-2.70,1.42),(0,.8,1.24),33);cg(c,[(0,(-.98,-3.10,1.52),(0,.79,1.23)),(1,(-.50,-2.13,1.36),(.10,1.60,1.12))])
else:
 room()
 # Three-dimensional face, frame and matching mirrored living figure. Actual
 # glossy plane provides the reflection, while side lighting exposes hair and cloth.
 mir=bpy.data.materials.new('aged looking glass');mir.use_nodes=True;b=mir.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(.75,.81,.78,1);b.inputs['Metallic'].default_value=1;b.inputs['Roughness'].default_value=.065
 cube('mirror glass',(-.12,1.42,1.38),(1.18,.04,1.38),mir)
 for x in [-.74,.50]:cube('mirror side',(x,1.38,1.38),(.08,.105,1.54),wood)
 for z in [.64,2.13]:cube('mirror crossbar',(-.12,1.38,z),(1.33,.105,.07),wood)
 living=None
 if shot=='mirror':
  living,rig=own('mai_living',(-.16,.63,0),(.58,.30,1.60),pi-.22)
  bones(rig,[(0,{'Head':(.06,-.23,.03),'UpperArm_R':(-.12,0,.04)}),(.52,{'Head':(-.02,.34,.09),'UpperArm_R':(-.45,.02,.08)}),(1,{'Head':(-.04,.53,.12),'UpperArm_R':(-.60,.04,.12)})])
  c=cam((.84,-1.18,1.5),(-.19,.80,1.40),48);cg(c,[(0,(.95,-1.44,1.48),(-.13,.73,1.42)),(1,(.62,-.99,1.49),(-.15,.93,1.42))])
 else:
  ghost,rig=own('mai_bride',(-.12,.69,0),(.58,.32,1.62),.12)
  # Lens-space movement arises from physical translation over a 1.15m mark,
  # not a 2D image scaling up. No light flash, snap zoom, gore or borrowed audio.
  for u,loc,rot in [(0,(-.12,.82,0),(.035,0,.03)),(.41,(-.12,.80,0),(.05,.01,.06)),(.57,(-.07,.21,-.02),(.12,-.08,.02)),(.76,(.06,-.30,-.015),(.13,-.06,-.02)),(1,(.09,-.34,-.02),(.10,-.03,-.04))]:
   ghost.location=loc;ghost.rotation_euler=rot;kf(ghost,'location',1+round(u*(frames-1)));kf(ghost,'rotation_euler',1+round(u*(frames-1)))
  bones(rig,[(0,{'Head':(.07,0,.10),'UpperArm_R':(-.22,0,-.08)}),(.44,{'Head':(.10,0,.13),'UpperArm_R':(-.20,0,-.09)}),(.68,{'Head':(-.05,.11,-.14),'UpperArm_R':(-1.12,-.24,-.18)}),(1,{'Head':(.01,.08,-.09),'UpperArm_R':(-1.15,-.25,-.20)})])
  c=cam((.15,-1.0,1.45),(-.08,.72,1.49),49);cg(c,[(0,(.23,-1.07,1.47),(-.06,.80,1.44)),(1,(.18,-1.04,1.46),(-.03,.33,1.45))])
 light('moon shaft',(-.95,.82,2.1),(.51,.69,.81),62,.48,(0,.30,1.40))
 light('dim fill',(.67,-1.17,1.66),(.94,.70,.46),26,.43,(0,.40,1.35))
 light('warm rim',(.83,1.16,1.54),(1,.32,.14),26,.25,(0,.42,1.4))
sc.frame_start=1;sc.frame_end=frames;sc.render.filepath=str(out/(shot+'-'))
if os.environ.get('MH_HERO_TEST'):
 sc.frame_set(round(frames*.54));sc.render.filepath=str(out/(shot+'-test.jpg'));bpy.ops.render.render(write_still=True)
else:bpy.ops.render.render(animation=True)
