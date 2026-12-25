"""Offline CPU render of the actual exported GLB geometry; not a screenshot of live Three.js."""
import bpy, math, pathlib, os
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parents[1]
assets=root/'public/assets/stitch_props'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
# arrange the finished assets at consistent scale; model inspection only
def import_asset(name,location,scale=1.):
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(assets/(name+'.glb')));obs=[o for o in bpy.data.objects if o not in before]
 parent=bpy.data.objects.new(name+' stage',None);bpy.context.collection.objects.link(parent);parent.location=location;parent.scale=(scale,)*3
 for o in obs:
  if o.parent is None:o.parent=parent
 return parent
for name,loc,k in [
 ('ritual_lockbox',(-1.55,0.02,.14),1.3),('signal_box',(-.55,.02,.14),1.3),
 ('carved_seal',(.45,.02,.14),1.3),('family_ledger',(-1.55,-.85,.14),1.33),
 ('red_invitation',(-.55,-.85,.14),1.4),('brass_offering_tray',(.45,-.85,.14),1.03),
 ('mai_bride',(1.65,.02,0),1.15)]:
 import_asset(name,loc,k)
# floor and tables
def mat(name,rgba,rough=.7):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=rgba;b.inputs['Roughness'].default_value=rough;return m
floor=mat('studio charcoal',(.035,.035,.032,1))
bpy.ops.mesh.primitive_plane_add(size=20);bpy.context.object.data.materials.append(floor)
for loc in [(-1.55,.02,.06),(-.55,.02,.06),(.45,.02,.06),(-1.55,-.85,.06),(-.55,-.85,.06),(.45,-.85,.06)]:
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=(.91,.74,.12);o.data.materials.append(floor)
def area(name,loc,power,color,size,target=(0,0,.6)):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('key warm',(-3,-4,5),700,(1,.79,.54),4);area('fill cold',(3,-3,4),475,(.56,.72,1),3);area('rim',(1,4,4),550,(.82,.81,.72),3)
bpy.ops.object.camera_add(location=(0,-7.5,3.9));cam=bpy.context.object;cam.rotation_euler=(Vector((0,-.2,.65))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=4.9
scene=bpy.context.scene;scene.camera=cam;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.render.resolution_x=1200;scene.render.resolution_y=800;scene.render.resolution_percentage=100;scene.world.color=(.035,.035,.035)
scene.render.filepath=os.environ.get('MH_PROP_PREVIEW','/tmp/minh-hon-v04-props.png');bpy.ops.render.render(write_still=True)
