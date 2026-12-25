"""Build distinct clothed, skinned 1968 cast from the CC0 MakeHuman base.
Historical costumes and blocking follow the user's Stitch turnaround sheet.
Blender armature + weighted garments/exposed head/hands; no proprietary meshes.
Animation is driven by the game via named bones, not claimed as Stitch export.
"""
from pathlib import Path
import importlib.util, bpy, math, numpy as np
from math import sin,cos,pi
from mathutils import Vector
script=Path(__file__).resolve()
spec=importlib.util.spec_from_file_location('props',script.with_name('build-stitch-props.py'));p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
source=p.root/'art/source/makehuman'
verts=[];uv=[];faces=[];faceuv=[];groups={};group=None
for line in (source/'base.obj').read_text().splitlines():
 if line.startswith('v '):verts.append(list(map(float,line.split()[1:4])))
 elif line.startswith('vt '):uv.append(tuple(map(float,line.split()[1:3])))
 elif line.startswith('g '):group=line.split()[1];groups.setdefault(group,set())
 elif line.startswith('f ') and group:
  pairs=[x.split('/') for x in line.split()[1:]];inds=[int(x[0])-1 for x in pairs];groups[group].update(inds)
  if group=='body':faces.append(inds);faceuv.append([int(x[1])-1 if len(x)>1 and x[1] else -1 for x in pairs])
base=np.array(verts)
def dye(name,color):
 m=p.mat(name,color,.83,0,p.out.parent/'stitch_materials'/'linen_old',.3)
 bs=m.node_tree.nodes.get('Principled BSDF')
 for l in list(m.node_tree.links):
  if l.to_socket==bs.inputs['Base Color']:m.node_tree.links.remove(l)
 bs.inputs['Base Color'].default_value=(*color,1)
 return m
def clamp(x):return max(0,min(1,x))
def blend(a,b,t):return {a:1-t,b:t}
def model(kind):
 p.reset();a=p.basic()
 female=kind!='phuc';old=kind in ('phuc','lan_elder');v=base.copy()
 if female:
  for name in ['asian-female-young.target','female-adjust.target']:
   for line in (source/name).read_text().splitlines():
    t=line.split()
    if len(t)==4:
     try:v[int(t[0])]+=np.array([float(x) for x in t[1:]])
     except ValueError:pass
 vmin=v[list(groups['body']),1].min();vmax=v[list(groups['body']),1].max();scale=1.61/(vmax-vmin)
 def convert(c):
  x,y,z=float(c[0]*scale),float(-c[2]*scale),float((c[1]-vmin)*scale)
  if kind=='lan':x*=.91;y*=.98
  elif kind=='lan_elder':x*=.94;y*=.98
  elif kind=='phuc':x*=1.06;y*=1.04
  if z>1.40:
   # Distinct profiles, cheekbones, noses and age variation on the real mesh.
   front=clamp((-y-.072)/.052);jaw=math.exp(-((z-1.447)/.041)**2);nose=front*math.exp(-(x/.019)**2-((z-1.475)/.028)**2)
   if kind=='lan':x*=1-.07*jaw;y-=.006*nose
   elif kind=='lan_elder':x*=1+.045*jaw;y+=.003*nose;z-=.006*front*jaw
   elif kind=='phuc':x*=1+.12*jaw;y-=.008*nose;z-=.003*front*jaw
  return x,y,z
 skinColor={'mai_living':(.34,.203,.133),'lan':(.30,.17,.10),'lan_elder':(.29,.177,.11),'phuc':(.29,.171,.105)}[kind]
 skin=p.mat(kind+' skin',skinColor,.66);lips=p.mat(kind+' lips',(.17,.055,.047),.77);white=p.mat('sclera',(.64,.60,.54),.43);iris=p.mat('iris',(.027,.017,.01),.42);black=p.mat('pupil',(.011,.009,.008),.5)
 clothColor={'mai_living':(.24,.17,.117),'lan':(.18,.118,.077),'lan_elder':(.103,.097,.085),'phuc':(.052,.055,.052)}[kind]
 cloth=dye(kind+' worn cotton',clothColor);pants=dye(kind+' dark cotton trousers',(.027,.025,.021) if female else (.038,.039,.035))
 seam=p.mat('tailored collar seam',tuple(x*.62 for x in clothColor),.82);button=p.mat('aged horn buttons',(.077,.051,.032),.69)
 hair=p.mat('hair',(.020,.014,.011) if not old else (.078,.071,.060),.84)
 group_weights={}
 def touch(o,role):
  group_weights[o.name]=role;return o
 def crop(name,indices,transform,material,role):
  ix=sorted({j for i in indices for j in faces[i]});mp={j:k for k,j in enumerate(ix)}
  o=p.mesh(name,[transform(v[j]) for j in ix],[[mp[j]for j in faces[i]]for i in indices],material)
  layer=o.data.uv_layers.new(name='BaseUV')
  for poly,oldface in zip(o.data.polygons,indices):
   for li,k in zip(poly.loop_indices,faceuv[oldface]):
    if k>=0:layer.data[li].uv=uv[k]
  return touch(o,role)
 head=crop(kind+' real head',[i for i,f in enumerate(faces) if min(convert(v[j])[2] for j in f)>1.393 and max(abs(convert(v[j])[0])for j in f)<.139],convert,skin,'Head')
 col=head.data.color_attributes.new(name='SkinColor',type='FLOAT_COLOR',domain='POINT');head.data.color_attributes.active_color=col
 for i,vert in enumerate(head.data.vertices):
  x,y,z=vert.co;front=clamp((-y-.076)/.055)
  lip=front*math.exp(-(x/.022)**4-((z-1.436)/.009)**2)
  eyes=front*math.exp(-((abs(x)-.032)/.019)**2-((z-1.505)/.014)**2)
  cheek=front*math.exp(-((abs(x)-.045)/.029)**2-((z-1.469)/.026)**2)*.2
  tone=np.array(skinColor)*(1-.29*eyes)+np.array([.035,.006,.0])*cheek
  if old:
   wrinkle=front*math.exp(-((z-1.538)/.019)**2)*(.5+.5*sin(z*680+x*45))*.105
   tone*=1-wrinkle
  tone=tone*(1-.5*lip)+np.array([.17,.041,.034])*.5*lip
  col.data[i].color=(*tone,1)
 vn=skin.node_tree.nodes.new('ShaderNodeVertexColor');vn.layer_name='SkinColor';skin.node_tree.links.new(vn.outputs['Color'],skin.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
 for side in ['l','r']:
  c=list(convert(v[list(groups['joint-'+side+'-eye'])].mean(axis=0)));c[1]-=.004
  touch(p.sphere('eye white '+side,c,(.012,.012,.0115),white),'Head');touch(p.sphere('iris '+side,(c[0],c[1]-.0131,c[2]),(.0054,.0012,.0052),iris),'Head')
  touch(p.sphere('pupil '+side,(c[0],c[1]-.0145,c[2]),(.0024,.0010,.0025),black),'Head')
  brow=[(c[0]+k*.0039,c[1]-.016,c[2]+.015+.003*cos(k*pi/4))for k in range(-3,4)]
  touch(p.line('brow '+side,brow,.0015,hair),'Head')
 top=convert([0,vmax,0])[2]
 hv=[];hf=[];hu=[]
 for j in range(25):
  for i in range(65):
   a=i/64*2*pi;front=max(0,-sin(a));back=max(0,sin(a));lim=1.68-(.26 if female else .41)*front+.48*back;t=j/24*lim
   r=.003*sin(a*29+t*11);hv.append(((.093+r)*sin(t)*cos(a),.000+(.144+r)*sin(t)*sin(a),top-.078+.108*cos(t)));hu.append((i/64,j/24))
 for j in range(24):
  for i in range(64):
   k=j*65+i;hf.append((k,k+1,k+66,k+65))
 touch(p.mesh('fitted hair scalp',hv,hf,hair,hu),'Head')
 if female:
  for sign in [-1,1]:
   for j in range(8):
    k=j/7;touch(p.line('side swept front strand',[(sign*.003,-.119,top-.014),(sign*(.044+.004*k),-.121+.014*k,top-.044-.018*k),(sign*(.083+.004*k),-.048,top-.098-.019*k),(sign*.075,.040,top-.145-.011*k)],.0022,hair),'Head')
  touch(p.sphere('low tied bun',(0,.096,top-.118),(.050,.045,.052),hair),'Head')
  for j in range(25):
   ang=2*pi*j/25
   touch(p.line('fine swept hair',[(.083*cos(ang),.02+.096*sin(ang),top-.06),(.065*cos(ang),.052+.062*sin(ang),top-.044),(.018*cos(ang),.085,top-.104)],.0016,hair),'Head')
 else:
  for j in range(17):
   x=(j-8)*.009
   touch(p.line('silver swept strand',[(x,-.068,top-.04),(x*.88,.012,top-.003),(x*.63,.075,top-.043)],.0015,hair),'Head')
 # Full tailored blouse, sewn seam and relief from 1968 turnaround. No naked torso.
 shoulder=.188 if female else .215
 profile=[(.76,.229,.145),(.85,.22,.145),(.94,.207,.135),(1.05,.169,.112),(1.15,.166,.115),(1.24,shoulder,.122),(1.31,shoulder,.117),(1.35,shoulder*.90,.092),(1.38,.106,.072),(1.40,.064,.061)]
 def pr(z):
  for (a,x,y),(b,X,Y) in zip(profile,profile[1:]):
   if a<=z<=b:
    t=(z-a)/(b-a);return x+(X-x)*t,y+(Y-y)*t
  return profile[-1][1:]
 def tube(name,z0,z1,center,rs,material,role,rows=40,cols=40):
  vs=[];us=[];fs=[]
  for j in range(rows+1):
   t=j/rows;z=z0+(z1-z0)*t;x,y=center(t,z);rx,ry=rs(t,z)
   for i in range(cols+1):
    a=2*pi*i/cols;fold=(.0038*sin(a*11+t*8)+.0023*sin(a*23-t*13))*sin(pi*t)
    vs.append((x+(rx+fold)*cos(a),y+(ry+fold)*sin(a),z));us.append((i/cols,t))
  for j in range(rows):
   for i in range(cols):
    k=j*(cols+1)+i;fs.append((k,k+1,k+cols+2,k+cols+1))
  return touch(p.mesh(name,vs,fs,material,us),role)
 blouse=tube('sewn cotton blouse',.76,1.4,lambda t,z:(0,0),lambda t,z:pr(z),cloth,'Torso',65,64)
 # Small, repeating floral cotton pattern in a production texture created procedurally.
 if kind=='lan':
  n=256;yy,xx=np.mgrid[0:n,0:n];xx=xx/32%1-.5;yy=yy/32%1-.5;rad=np.hypot(xx,yy);a0=np.arctan2(yy,xx)
  petals=np.exp(-((rad-.20-.055*np.cos(a0*5))/.055)**2)*(rad<.33)
  center=np.exp(-(rad/.065)**2);mask=np.clip(petals*.53+center*.41,0,1)
  pix=np.empty((n,n,4),np.float32);pix[:,:,:3]=np.array([.19,.122,.076])*(1-mask[:,:,None])+np.array([.46,.285,.14])*mask[:,:,None];pix[:,:,3]=1
  im=bpy.data.images.new('Lan printed cotton',width=n,height=n,alpha=False);im.pixels.foreach_set(pix.ravel());im.pack()
  vn=cloth.node_tree.nodes.new('ShaderNodeTexImage');vn.image=im;cloth.node_tree.links.new(vn.outputs['Color'],cloth.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
 touch(p.line('front blouse seam',[(0,-pr(z)[1]-.002,z)for z in np.linspace(.78,1.36,30)],.002,seam),'Torso')
 touch(p.torus('neck binding',(0,0,1.394),.062,.003,seam),'Chest')
 for z in np.linspace(.86,1.33,7):touch(p.sphere('small horn button',(0,-pr(z)[1]-.003,z),(.0058,.0027,.0058),button),'Torso')
 for s in [-1,1]:
  side='L' if s<0 else 'R';sx=shoulder-.024;ex=sx+.045;wx=sx+.055
  tube('relaxed full sleeve '+side,.89,1.37,lambda t,z:(s*(wx-(wx-sx)*t-.032*clamp((t-.89)/.11)), -.016*(1-t)),lambda t,z:(.030+.027*t-.050*clamp((t-.91)/.09),.029+.023*t-.047*clamp((t-.91)/.09)),cloth,'Arm'+side,52,44)
  touch(p.torus('stitched sleeve hem '+side,(s*wx,-.016,.89),.030,.002,seam),'Forearm_'+side)
  key='joint-l-hand' if s>0 else 'joint-r-hand';w=v[list(groups[key])].mean(axis=0)
  inds=[i for i,f in enumerate(faces) if min(s*v[j][0] for j in f)>s*w[0]-.13 and max(v[j][1] for j in f)<2.8]
  if inds:
   def hand(c):
    delta=c-w
    return(float(s*wx+delta[1]*scale*.80),float(-.016-delta[2]*scale*.86),float(.89-s*delta[0]*scale))
   crop('real hand '+side,inds,hand,p.mat(kind+' hand tone',skinColor,.66),'Hand_'+side)
  def legcenter(t,z):return (s*(.084+.004*sin(pi*t)),.002)
  def legradius(t,z):return (.064+.015*t+.007*sin(pi*t),.056+.019*t)
  tube('folded cotton trouser '+side,.075,.95,legcenter,legradius,pants,'Leg'+side,48,40)
  touch(p.sphere('cloth sandal '+side,(s*.084,-.05,.036),(.061,.114,.034),p.mat('worn black footwear',(.041,.034,.025),.85)),'Foot_'+side)
 # Actual Blender armature, smooth weight blending across joints.
 armdata=bpy.data.armatures.new(kind+' skeleton');rig=bpy.data.objects.new(kind+'_Rig',armdata);bpy.context.collection.objects.link(rig)
 bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 def bone(name,head,tail,parent=None):
  b=armdata.edit_bones.new(name);b.head=head;b.tail=tail
  if parent:b.parent=armdata.edit_bones[parent]
  return b
 bone('Hips',(0,0,.87),(0,0,.99));bone('Spine',(0,0,.99),(0,0,1.18),'Hips');bone('Chest',(0,0,1.18),(0,0,1.40),'Spine');bone('Head',(0,0,1.40),(0,0,1.61),'Chest')
 for s in [-1,1]:
  side='L' if s<0 else 'R';sx=shoulder-.024;ex=sx+.045;wx=sx+.055
  bone('UpperArm_'+side,(s*sx,0,1.335),(s*ex,-.009,1.10),'Chest')
  bone('Forearm_'+side,(s*ex,-.009,1.10),(s*wx,-.016,.89),'UpperArm_'+side)
  bone('Hand_'+side,(s*wx,-.016,.89),(s*wx,-.025,.76),'Forearm_'+side)
  bone('Thigh_'+side,(s*.084,0,.92),(s*.084,0,.49),'Hips')
  bone('Shin_'+side,(s*.084,0,.49),(s*.084,0,.10),'Thigh_'+side)
  bone('Foot_'+side,(s*.084,0,.10),(s*.084,-.12,.035),'Shin_'+side)
 bpy.ops.object.mode_set(mode='OBJECT')
 objects=[]
 for o in list(bpy.context.scene.objects):
  if o==rig or o.name not in group_weights:continue
  role=group_weights[o.name]
  if o.type!='MESH':
   bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');o=bpy.context.object
  bpy.context.view_layer.update()
  for b in armdata.bones:o.vertex_groups.new(name=b.name)
  for vv in o.data.vertices:
   z=(o.matrix_world@vv.co).z
   if role=='Torso':
    w=blend('Hips','Spine',clamp((z-.82)/.27)) if z<1.09 else blend('Spine','Chest',clamp((z-1.09)/.16))
   elif role.startswith('Arm'):side=role[-1];w=blend('Forearm_'+side,'UpperArm_'+side,clamp((z-1.02)/.16))
   elif role.startswith('Leg'):side=role[-1];w=blend('Shin_'+side,'Thigh_'+side,clamp((z-.40)/.18))
   else:w={role:1}
   for name,weight in w.items():
    if weight>.00001:o.vertex_groups[name].add([vv.index],weight,'REPLACE')
  o.parent=rig;mod=o.modifiers.new('weighted skeleton','ARMATURE');mod.object=rig
  objects.append(o)
 # Keep multiple material primitives but one skinned mesh for performance.
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();bpy.context.object.name=kind+'_ClothedSkin'
 filename=p.out/(kind+'.glb')
 bpy.ops.export_scene.gltf(filepath=str(filename),export_format='GLB',export_yup=True,export_apply=False,export_animations=False,export_skins=True)
 print('SKINNED',filename.name,filename.stat().st_size,flush=True)
for kind in ('mai_living','lan','lan_elder','phuc'):model(kind)
