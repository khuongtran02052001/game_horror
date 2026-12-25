"""CPU offline reference render of exported Three.js geometry and actual GLB model placements."""
import bpy, math, json, pathlib, os, sys
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parents[1]
data=json.loads(pathlib.Path(os.environ.get('MH_HOUSE_JSON','/tmp/minh-hon-v04-house.json')).read_text())
manifest={a['id']:a for a in json.loads((root/'public/assets/manifest.json').read_text())}
output=pathlib.Path(os.environ.get('MH_HOUSE_PREVIEW_DIR','/tmp/minh-hon-v04-house-renders'));output.mkdir(exist_ok=True)
requested=[int(i) for i in os.environ.get('MH_HOUSE_ROOMS','0,1,2').split(',')]
def v(p):return (p[0],-p[2],p[1])
def material(entry):
 name=entry['material'];key='qa_'+name
 if key in bpy.data.materials:return bpy.data.materials[key]
 m=bpy.data.materials.new(key);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*entry['color'],1);bs.inputs['Roughness'].default_value=entry['roughness'];bs.inputs['Metallic'].default_value=entry['metalness']
 if name=='moon window':bs.inputs['Emission Color'].default_value=(.14,.29,.5,1);bs.inputs['Emission Strength'].default_value=.5
 asset=manifest.get(name)
 if asset and 'color'in asset:
  nodes=m.node_tree.nodes;links=m.node_tree.links
  for k,inp in [('color','Base Color'),('roughness','Roughness'),('normal','Normal')]:
   im=bpy.data.images.load(str(root/'public'/asset[k]),check_existing=True);n=nodes.new('ShaderNodeTexImage');n.image=im
   if k!='color':im.colorspace_settings.name='Non-Color'
   if k=='normal':b=nodes.new('ShaderNodeNormalMap');b.inputs['Strength'].default_value=.65;links.new(n.outputs['Color'],b.inputs['Color']);links.new(b.outputs['Normal'],bs.inputs['Normal'])
   else:links.new(n.outputs['Color'],bs.inputs[inp])
  # Game textures repeat, adapt amount per material.
  uv=nodes.new('ShaderNodeTexCoord');map=nodes.new('ShaderNodeMapping');links.new(uv.outputs['UV'],map.inputs['Vector'])
  map.inputs['Scale'].default_value=(5,4,1) if name=='stitch_cement_flower' else ((4,3,1) if name in ['worn_tile_floor','rusty_corrugated_iron','clay_roof_tiles_02','brown_mud_leaves_01'] else (2,1.5,1))
  for n in nodes:
   if n.type=='TEX_IMAGE':links.new(map.outputs['Vector'],n.inputs['Vector'])
 return m
def bounds_check(e,center,limit=10):
 p=e['positions'];return min(p[0::3])<center[0]+limit and max(p[0::3])>center[0]-limit and min(p[2::3])<center[1]+limit and max(p[2::3])>center[1]-limit
def room_render(i):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for m in list(bpy.data.materials):
  if m.users==0:bpy.data.materials.remove(m)
 room=data['rooms'][i];center=room['spawn']
 for e in data['meshes']:
  if not bounds_check(e,center,10):continue
  p=e['positions'];vs=[v(p[j:j+3]) for j in range(0,len(p),3)];idx=e['indices'];faces=[tuple(idx[j:j+3]) for j in range(0,len(idx)-2,3)]
  if not faces:continue
  me=bpy.data.meshes.new(e['material']);me.from_pydata(vs,[],faces);me.update();o=bpy.data.objects.new(e['type'],me);bpy.context.collection.objects.link(o);o.data.materials.append(material(e))
  if e['uv']:
   u=e['uv'];layer=me.uv_layers.new(name='UVMap')
   for poly in me.polygons:
    for li in poly.loop_indices:
     k=me.loops[li].vertex_index;layer.data[li].uv=u[k*2:k*2+2]
  for poly in me.polygons:poly.use_smooth=e['type'] not in ('BoxGeometry','PlaneGeometry')
 # Exact game positions and normalized glTF size (same transform convention).
 for m in data['models']:
  if math.hypot(m['pos'][0]-center[0],m['pos'][2]-center[1])>10:continue
  f=root/'public'/manifest[m['id']]['model'];before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(f));objects=[o for o in bpy.data.objects if o not in before]
  coords=[o.matrix_world@Vector(c) for o in objects if o.type=='MESH' for c in o.bound_box]
  if not coords:continue
  mi=Vector([min(p[k]for p in coords) for k in range(3)]);ma=Vector([max(p[k]for p in coords) for k in range(3)]);middle=(mi+ma)*.5;size=ma-mi
  group=bpy.data.objects.new(m['id'],None);bpy.context.collection.objects.link(group)
  child=bpy.data.objects.new(m['id']+' normalized',None);bpy.context.collection.objects.link(child)
  for o in objects:
   if o.parent is None:o.parent=child
  child.location=(-middle.x,-middle.y,-mi.z);child.parent=group
  dx,dy,dz=m['dimensions'];group.scale=(dx/max(size.x,.001),dz/max(size.y,.001),dy/max(size.z,.001));group.location=v(m['pos']);group.rotation_euler.z=m['yaw']
 for l in data['lights']:
  if math.hypot(l['pos'][0]-center[0],l['pos'][2]-center[1])>9:continue
  bpy.ops.object.light_add(type='SPOT' if l['type']=='SpotLight' else 'POINT',location=v(l['pos']));o=bpy.context.object;o.data.energy=l['power']*2.5;o.data.color=l['color'];o.data.shadow_soft_size=.06
  if l['target']:
   o.rotation_euler=(Vector(v(l['target']))-o.location).to_track_quat('-Z','Y').to_euler();o.data.spot_size=l['angle']*2;o.data.spot_blend=.6
  else:o.data.shadow_soft_size=.14
 bpy.ops.object.light_add(type='SUN',location=(-10,-4,13));sun=bpy.context.object;sun.rotation_euler=(Vector((0,3,1))-sun.location).to_track_quat('-Z','Y').to_euler();sun.data.energy=.22;sun.data.color=(.44,.64,1);sun.data.angle=.12
 # Initial first-person camera matching the source camera spawn. For a bedroom, face left.
 yaw=-.41 if i==0 else -.24 if i==1 else math.pi/2 if i in (2,4) else -math.pi/2 if i==3 else math.pi if i==5 else 0
 p=(center[0],1.65,center[1]);target=(p[0]-math.sin(yaw)*5,p[1]-.06,p[2]-math.cos(yaw)*5)
 bpy.ops.object.camera_add(location=v(p));camera=bpy.context.object;camera.rotation_euler=(Vector(v(target))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.sensor_fit='VERTICAL';camera.data.lens=24/(2*math.tan(math.radians(75)/2))
 bpy.ops.object.light_add(type='SPOT',location=v((p[0]+.16,p[1]+.02,p[2]+.12)));torch=bpy.context.object;torch.data.energy=42;torch.data.color=(.92,.81,.63);torch.data.spot_size=.88;torch.data.spot_blend=.78;torch.data.shadow_soft_size=.08;torch.rotation_euler=(Vector(v(target))-torch.location).to_track_quat('-Z','Y').to_euler()
 scene=bpy.context.scene;scene.camera=camera;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=int(os.environ.get('MH_SAMPLES','24'));scene.cycles.use_denoising=False;scene.cycles.max_bounces=5;scene.render.resolution_x=int(os.environ.get('MH_WIDTH','960'));scene.render.resolution_y=int(scene.render.resolution_x*9/16);scene.render.resolution_percentage=100;scene.world.color=(.032,.040,.061)
 scene.view_settings.view_transform='AgX';scene.render.filepath=str(output/f'chapter-{i+1}.png');bpy.ops.render.render(write_still=True);print('RENDERED',i+1,flush=True)
for i in requested:room_render(i)
