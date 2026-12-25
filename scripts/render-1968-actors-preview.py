"""Offline Blender inspection of exact exported skinned GLBs, not live gameplay."""
import bpy, pathlib, os
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parents[1]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for i,name in enumerate(['mai_living','lan','lan_elder','phuc']):
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(root/'public/assets/stitch_props'/f'{name}.glb'));objs=[o for o in bpy.data.objects if o not in before]
 parent=bpy.data.objects.new(name+' stage',None);bpy.context.collection.objects.link(parent);parent.location=((i-1.5)*.83,0,0)
 for o in objs:
  if o.parent is None:o.parent=parent
mat=bpy.data.materials.new('studio');mat.diffuse_color=(.03,.036,.04,1)
bpy.ops.mesh.primitive_plane_add(size=200);bpy.context.object.data.materials.append(mat)
def area(loc,power,color,size):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,.9))-o.location).to_track_quat('-Z','Y').to_euler()
area((-3,-4,5),650,(1,.82,.65),4);area((3,-4,3),500,(.6,.76,1),4);area((1,3,3),450,(.8,.82,.7),3)
bpy.ops.object.camera_add(location=(0,-5.5,1.35));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.83))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=3.75
sc=bpy.context.scene;sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.render.resolution_x=1000;sc.render.resolution_y=600;sc.render.resolution_percentage=100;sc.world.color=(.06,.06,.06)
sc.render.filepath=os.environ.get('MH_ACTOR_PREVIEW','/tmp/minh-hon-v06-actors.png');bpy.ops.render.render(write_still=True)
