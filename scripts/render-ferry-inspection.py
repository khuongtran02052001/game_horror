"""Independent CPU inspection render of game-exported ferry geometry & GLB placement, not live WebGL."""
import bpy,math,json,pathlib,os
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parents[1]
data=json.loads(pathlib.Path(os.environ['MH_FERRY_JSON']).read_text())
manifest={a['id']:a for a in json.loads((root/'public/assets/manifest.json').read_text())}
output=pathlib.Path(os.environ.get('MH_FERRY_OUT','/tmp/minh-hon-v06-ferry'));output.mkdir(exist_ok=True)
def v(p):return (p[0],-p[2],p[1])
def mat(e):
 name='qa_'+e['material']
 if name in bpy.data.materials:return bpy.data.materials[name]
 m=bpy.data.materials.new(name);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*e['color'],1);bs.inputs['Roughness'].default_value=e['roughness'];bs.inputs['Metallic'].default_value=e['metalness']
 if e['type']=='PlaneGeometry' and e['metalness']>.15:
  bs.inputs['Base Color'].default_value=(.038,.076,.105,1);bs.inputs['Roughness'].default_value=.2;bs.inputs['Metallic'].default_value=.51
 if e['material'] in manifest and 'color'in manifest[e['material']]:
  a=manifest[e['material']];nodes=m.node_tree.nodes;links=m.node_tree.links
  uv=nodes.new('ShaderNodeTexCoord');mapping=nodes.new('ShaderNodeMapping');links.new(uv.outputs['UV'],mapping.inputs['Vector']);mapping.inputs['Scale'].default_value=(3,3,1)
  for k,sock in [('color','Base Color'),('roughness','Roughness'),('normal','Normal')]:
   im=bpy.data.images.load(str(root/'public'/a[k]),check_existing=True);n=nodes.new('ShaderNodeTexImage');n.image=im;links.new(mapping.outputs['Vector'],n.inputs['Vector'])
   if k!='color':im.colorspace_settings.name='Non-Color'
   if k=='normal':
    b=nodes.new('ShaderNodeNormalMap');b.inputs['Strength'].default_value=.7;links.new(n.outputs['Color'],b.inputs['Color']);links.new(b.outputs['Normal'],bs.inputs['Normal'])
   else:links.new(n.outputs['Color'],bs.inputs[sock])
 return m
for d in data:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for e in d['meshes']:
  p=e['positions'];idx=e['indices'];vs=[v(p[j:j+3])for j in range(0,len(p),3)];faces=[tuple(idx[j:j+3])for j in range(0,len(idx)-2,3)]
  if not faces:continue
  me=bpy.data.meshes.new(e['material']);me.from_pydata(vs,[],faces);me.update();o=bpy.data.objects.new(e['type'],me);bpy.context.collection.objects.link(o);o.data.materials.append(mat(e))
  if e['uv']:
   u=e['uv'];layer=me.uv_layers.new(name='UVMap')
   for poly in me.polygons:
    for li in poly.loop_indices:
     k=me.loops[li].vertex_index;layer.data[li].uv=u[k*2:k*2+2]
  for poly in me.polygons:poly.use_smooth=e['type'] not in ('BoxGeometry','PlaneGeometry')
 for m in d['models']:
  f=root/'public'/manifest[m['id']]['model'];before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(f));objs=[o for o in bpy.data.objects if o not in before]
  coords=[o.matrix_world@Vector(c)for o in objs if o.type=='MESH' for c in o.bound_box]
  if not coords:continue
  mi=Vector([min(p[k]for p in coords)for k in range(3)]);ma=Vector([max(p[k]for p in coords)for k in range(3)]);mid=(mi+ma)*.5;size=ma-mi
  group=bpy.data.objects.new(m['id'],None);bpy.context.collection.objects.link(group)
  child=bpy.data.objects.new(m['id']+' normalized',None);bpy.context.collection.objects.link(child)
  for o in objs:
   if o.parent is None:o.parent=child
  child.location=(-mid.x,-mid.y,-mi.z);child.parent=group;dx,dy,dz=m['dimensions'];group.scale=(dx/max(size.x,.001),dz/max(size.y,.001),dy/max(size.z,.001));group.location=v(m['pos']);group.rotation_euler.z=m['yaw']
 for l in d['lights']:
  bpy.ops.object.light_add(type='POINT',location=v(l['pos']));o=bpy.context.object;o.data.energy=l['power']*4;o.data.color=l['color'];o.data.shadow_soft_size=.17
 historic=d['era']=='ferry1968'
 bpy.ops.object.light_add(type='SUN',location=(-3,8,11));sun=bpy.context.object;sun.rotation_euler=(Vector((2,0,0))-sun.location).to_track_quat('-Z','Y').to_euler();sun.data.energy=.38 if historic else .24;sun.data.color=(.50,.67,.95);sun.data.angle=.15
 bpy.ops.object.light_add(type='AREA',location=(-5,-4,4));fill=bpy.context.object;fill.data.energy=180 if historic else 85;fill.data.size=5;fill.data.color=(.63,.74,.90);fill.rotation_euler=(Vector((0,0,.25))-fill.location).to_track_quat('-Z','Y').to_euler()
 c=d['camera'];bpy.ops.object.camera_add(location=v(c['from']));cam=bpy.context.object;cam.rotation_euler=(Vector(v(c['look']))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.sensor_fit='VERTICAL';cam.data.lens=24/(2*math.tan(math.radians(c['fov'])/2))
 scene=bpy.context.scene;scene.camera=cam;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=20;scene.cycles.use_denoising=False;scene.cycles.max_bounces=4;scene.render.resolution_x=896;scene.render.resolution_y=504;scene.render.resolution_percentage=100
 scene.world.use_nodes=True;nodes=scene.world.node_tree.nodes;links=scene.world.node_tree.links;nodes.clear()
 out=nodes.new('ShaderNodeOutputWorld');bg=nodes.new('ShaderNodeBackground');bg.inputs['Strength'].default_value=.40 if historic else .30;links.new(bg.outputs[0],out.inputs[0]);tc=nodes.new('ShaderNodeTexCoord');sep=nodes.new('ShaderNodeSeparateXYZ');links.new(tc.outputs['Normal'],sep.inputs[0]);ramp=nodes.new('ShaderNodeValToRGB');links.new(sep.outputs['Z'],ramp.inputs[0]);ramp.color_ramp.elements[0].position=0;ramp.color_ramp.elements[0].color=(.19,.15,.13,1)if historic else(.035,.055,.075,1);ramp.color_ramp.elements[1].position=.40;ramp.color_ramp.elements[1].color=(.016,.034,.075,1);links.new(ramp.outputs[0],bg.inputs['Color'])
 scene.view_settings.view_transform='AgX';scene.render.filepath=str(output/(d['era']+'.png'));bpy.ops.render.render(write_still=True);print('RENDERED',d['era'],flush=True)
