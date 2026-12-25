"""Render the original 'under the lintel' memory using the game's authored Mai.
blender -b -t 4 -P scripts/render-encounter-fragment.py -- /tmp/mai-frames
bash scripts/encode-encounter-fragment.sh /tmp/mai-frames
The cut has no built-in audio, music, strobe or captions. The game mixes a single diegetic accent.
"""
import bpy, sys, pathlib, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
rootdir = pathlib.Path(__file__).resolve().parents[1]
out = pathlib.Path(sys.argv[sys.argv.index('--')+1]); out.mkdir(parents=True,exist_ok=True)
bpy.ops.import_scene.gltf(filepath=str(rootdir/'public/assets/stitch_props/mai_bride.glb'))
cast=bpy.data.objects['MaiBride']
def empty(name,xyz):
 o=bpy.data.objects.new(name,None);bpy.context.scene.collection.objects.link(o);o.location=xyz;return o
# Real head turn: the skin, brows, eyes, headpiece and locks share the neck pivot.
head=empty('Turn to witness',(0,0,1.43));head.parent=cast
for o in list(cast.children):
 if o!=head and any(s in o.name.lower() for s in ('head','cap','hair','lock','brow','eye ','iris','pupil','khăn','wrap')):
  o.parent=head;o.location.z-=1.43
def wood(name,dark,light):
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes;link=m.node_tree.links
 tc=n.new('ShaderNodeTexCoord');vec=n.new('ShaderNodeVectorMath');vec.operation='MULTIPLY';vec.inputs[1].default_value=(92,60,2.5)
 noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.3;noise.inputs['Detail'].default_value=3
 link.new(tc.outputs['Object'],vec.inputs[0]);link.new(vec.outputs[0],noise.inputs[0])
 ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*dark,1);ramp.color_ramp.elements[1].color=(*light,1);link.new(noise.outputs['Fac'],ramp.inputs[0])
 bs=n.get('Principled BSDF');link.new(ramp.outputs[0],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.64;return m
varnish=wood('Rain-darkened ironwood',(.009,.004,.003),(.115,.06,.031))
red=wood('Old red lacquer',(.009,.002,.002),(.16,.021,.013))
def box(name,xyz,size,m,parent=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=xyz);o=bpy.context.object;o.name=name;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if parent:o.parent=parent
 return o
for i in range(17):box('recessed passage plank',((i-8)*.147,.92,1.1),(.142,.04,2.2),varnish)
shutter=empty('shutter closing over the memory',(0,0,0))
for i in range(9):box('shutter seam',(-.69-i*.135,-.32,1.15),(.138,.07,2.3),red,shutter)
box('shutter lip',(-.603,-.34,1.16),(.042,.09,2.32),varnish,shutter)
box('right jamb',(.61,-.31,1.12),(.10,.16,2.24),varnish)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,xyz,target,color,power,size):
 d=bpy.data.lights.new(name,'AREA');o=bpy.data.objects.new(name,d);bpy.context.scene.collection.objects.link(o);o.location=xyz;aim(o,target);d.color=color;d.energy=power;d.shape='DISK';d.size=size
area('Light falling through the open shutter',(-.44,-.56,1.93),(0,0,1.43),(.62,.78,1),38,.34)
area('Paper lantern inside',(.42,.4,1.63),(0,0,1.42),(1,.38,.12),62,.32)
area('Light reflected by wet boards',(.25,-1.15,1.2),(0,0,1.47),(.65,.69,.74),7,.85)
s=bpy.context.scene
s.world=bpy.data.worlds.new('Covered porch');s.world.color=(.018,.023,.032)
bpy.ops.object.camera_add(location=(.07,-.90,1.50));camera=bpy.context.object;aim(camera,(.015,0,1.43));camera.data.lens=47;s.camera=camera
def key(o,path,f,v):
 setattr(o,path,v);o.keyframe_insert(data_path=path,frame=f)
for f,loc,rot,tr in [(1,(-.065,.04,0),(.035,0,-.44),(-.09,.16,-.39)),(5,(-.041,-.12,.012),(.065,-.035,-.16),(-.055,.13,-.07)),(10,(.008,-.27,.005),(.10,-.065,.028),(-.045,.04,.06)),(18,(.032,-.265,-.006),(.10,-.05,.048),(.01,.025,.11)),(29,(.04,-.12,-.018),(.043,.007,.39),(-.08,-.025,.43)),(36,(.08,.09,-.05),(.01,.07,.59),(-.12,-.04,.62))]:
 key(cast,'location',f,loc);key(cast,'rotation_euler',f,rot);key(head,'rotation_euler',f,tr)
for f,x in [(1,0),(17,0),(22,.12),(29,.68),(36,1.35)]:key(shutter,'location',f,(x,0,0))
s.render.engine='CYCLES';s.cycles.samples=9;s.cycles.use_denoising=False;s.cycles.max_bounces=3
s.render.resolution_x=768;s.render.resolution_y=432;s.render.resolution_percentage=100
s.render.fps=24;s.frame_start=1;s.frame_end=36;s.render.image_settings.file_format='PNG';s.render.filepath=str(out)+'/'
s.render.threads_mode='FIXED';s.render.threads=3
bpy.ops.render.render(animation=True)
