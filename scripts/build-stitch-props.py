"""Blender 4.3: original 3D props modeled from the user's Stitch concept sheets.
Run: blender -b -noaudio --python scripts/build-stitch-props.py
Exports real glTF geometry, UVs, PBR textures, named moving nodes (no image planes as props).
"""
from pathlib import Path
from math import pi,sin,cos,sqrt,sqrt as sq
from mathutils import Vector
import bpy, random, math, json, os
root=Path(__file__).resolve().parents[1]
out=root/'public/assets/stitch_props';out.mkdir(parents=True,exist_ok=True)
materials={}
def reset():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for m in list(bpy.data.materials):
  if m.users==0:bpy.data.materials.remove(m)
 materials.clear()
def mat(name,color,rough=.6,metal=0,tex=None,normal=.42):
 if name in materials:return materials[name]
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
 if tex:
  nodes=m.node_tree.nodes;links=m.node_tree.links
  for f,inp in [('color.jpg','Base Color'),('roughness.jpg','Roughness'),('normal.jpg','Normal')]:
   path=tex/f
   if not path.exists():continue
   im=bpy.data.images.load(str(path),check_existing=True)
   n=nodes.new('ShaderNodeTexImage');n.image=im; n.interpolation='Linear'
   if f!='color.jpg':im.colorspace_settings.name='Non-Color'
   if f=='normal.jpg':
    b=nodes.new('ShaderNodeNormalMap');b.inputs['Strength'].default_value=normal;links.new(n.outputs['Color'],b.inputs['Color']);links.new(b.outputs['Normal'],bs.inputs[inp])
   else:links.new(n.outputs['Color'],bs.inputs[inp])
 materials[name]=m;return m
def basic():
 source=out.parent/'stitch_materials'
 return dict(wood=mat('rough dark timber',(.13,.085,.052),.8,0,out.parent/'old_planks_02'), 
  brass=mat('oxidised brass',(.34,.22,.10),.45,.78,source/'brass',.27),
  iron=mat('dark steel',(.04,.047,.047),.48,.75,source/'brass',.4),
  fabric=mat('old burgundy embroidered silk',(.19,.035,.036),.91,0,source/'wedding_silk',.23),
  white=mat('aged fabric',(.37,.36,.30),.85,0,source/'linen_old',.24),
  paper=mat('paper',(.63,.52,.32),.88,0,source/'paper_old',.36),
  black=mat('charcoal',(.024,.023,.021),.91), gold=mat('aged gold leaf',(.49,.31,.105),.55,.57),
  mirror=mat('aged mirror',(.27,.35,.38),.25,.83), red=mat('muted red glass',(.19,.04,.035),.26,.1),
  green=mat('aged green glass',(.08,.19,.10),.22,.19), amber=mat('amber lens',(.48,.21,.046),.28,.1),
  enamel=mat('tea porcelain',(.62,.53,.37),.27,.02))
def assign(o,m):
 if m:o.data.materials.append(m)
 return o
def empty(name,loc=(0,0,0)):
 o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.location=loc;return o
def parent(o,p):
 if p:o.parent=p
 return o
def bevel(o,amount=.007,segments=3):
 if amount>0:
  mod=o.modifiers.new('beveled hand-worn edges','BEVEL');mod.width=amount;mod.segments=segments;mod.limit_method='ANGLE'
  no=o.modifiers.new('weighted normals','WEIGHTED_NORMAL');no.keep_sharp=True
 return o
def box(name,loc,size,m,b=.004,p=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);assign(o,m);bevel(o,min(b,min(size)/4));return parent(o,p)
def cyl(name,loc,r,dep,m,axis='z',n=64,p=None,r2=None,b=.0015):
 if r2 is None:bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=dep,location=loc)
 else:bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r2,depth=dep,location=loc)
 o=bpy.context.object;o.name=name
 if axis=='x':o.rotation_euler[1]=pi/2
 if axis=='y':o.rotation_euler[0]=pi/2
 assign(o,m)
 for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
 bevel(o,b,2);return parent(o,p)
def sphere(name,loc,scale,m,p=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=1,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;assign(o,m)
 for f in o.data.polygons:f.use_smooth=True
 return parent(o,p)
def torus(name,loc,r,t,m,axis='z',p=None):
 bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=10,location=loc,major_radius=r,minor_radius=t);o=bpy.context.object;o.name=name
 if axis=='x':o.rotation_euler[1]=pi/2
 if axis=='y':o.rotation_euler[0]=pi/2
 assign(o,m)
 for f in o.data.polygons:f.use_smooth=True
 return parent(o,p)
def line(name,pts,r,m,p=None):
 data=bpy.data.curves.new(name,'CURVE');data.dimensions='3D';data.resolution_u=8;data.bevel_depth=r;data.bevel_resolution=3
 s=data.splines.new('POLY');s.points.add(len(pts)-1)
 for a,co in zip(s.points,pts):a.co=(*co,1)
 o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);assign(o,m);return parent(o,p)
def text(name,body,loc,sz,m,rot=(pi/2,0,0),p=None,extrude=.00035):
 cu=bpy.data.curves.new(name,'FONT');cu.body=body;
 font=Path('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf')
 if font.exists():cu.font=bpy.data.fonts.load(str(font),check_existing=True)
 cu.align_x='CENTER';cu.align_y='CENTER';cu.size=sz;cu.extrude=extrude;cu.bevel_depth=.0001
 o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;assign(o,m);return parent(o,p)
def mesh(name,verts,faces,m,uv=None,p=None,smooth=True):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);assign(o,m)
 if uv:
  layer=me.uv_layers.new(name='UVMap')
  for f in me.polygons:
   for i in f.loop_indices:layer.data[i].uv=uv[me.loops[i].vertex_index]
 if smooth:
  for f in me.polygons:f.use_smooth=True
 return parent(o,p)
def clothgrid(name,w,d,nx,ny,fn,m,p=None):
 verts=[];uv=[];faces=[]
 for j in range(ny+1):
  for i in range(nx+1):
   u=i/nx;v=j/ny;verts.append(fn((u-.5)*w,(v-.5)*d,u,v));uv.append((u,v))
 for j in range(ny):
  for i in range(nx):
   a=j*(nx+1)+i;faces.append((a,a+1,a+nx+2,a+nx+1))
 return mesh(name,verts,faces,m,uv,p)
def rivet(loc,p,m,r=.006):
 return sphere('riveted head',loc,(r,r*.4,r),m,p)
def export(name):
 p=out/(name+'.glb')
 bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',export_apply=True,export_yup=True,export_materials='EXPORT',export_animations=False)
 print('EXPORTED',p.name,p.stat().st_size,flush=True)
def lockbox():
 a=basic();p=empty('Lockbox')
 box('lockbox shell',(0,0,.14),(.50,.32,.28),a['brass'],.014,p);box('wood inset top',(0,0,.286),(.456,.28,.028),a['wood'],.006,p)
 box('front inset',(0,-.163,.132),(.41,.019,.16),a['black'],.005,p)
 for x in [-.229,.229]:
  for y in [-.146,.146]:
   box('worn corner guard',(x,y,.141),(.038,.035,.267),a['iron'],.004,p)
   for h in [.027,.252]:rivet((x*1.005,y-.007,h),p,a['gold'])
 for j,x in enumerate([-.09,0,.09]):
  d=empty('Dial_'+str(j),(x,-.174,.137));d.parent=p
  cyl('digit brass drum',(0,0,0),.041,.061,a['brass'],'x',48,d)
  for k in range(10):
   theta=k*2*pi/10
   text('engraved number '+str(k),str(k),(0,-.041*cos(theta),.041*sin(theta)),.026,a['black'],(pi/2-theta,0,0),d)
  for r in [-.031,.031]:cyl('dial rim',(r,0,0),.042,.004,a['iron'],'x',48,d)
 for x in [-.17,.17]:box('face plate screw',(x,-.181,.139),(.027,.006,.028),a['gold'],.003,p);rivet((x,-.189,.139),p,a['iron'],.008)
 box('latch',(0,-.173,.245),(.13,.025,.044),a['iron'],.004,p);torus('latch pull',(0,-.196,.239),.033,.0038,a['brass'],'y',p)
 for x in [-.13,.13]:box('hinge back',(x,.165,.255),(.068,.028,.039),a['iron'],.003,p)
 export('ritual_lockbox')
def signalbox():
 a=basic();p=empty('SignalBox')
 box('wood case',(0,0,.096),(.53,.325,.192),a['wood'],.013,p);box('brass face',(0,-.165,.10),(.49,.017,.156),a['brass'],.004,p)
 for i,x in enumerate([-.196,-.098,0,.098,.196]):
  cyl('lamp bezel',(x,-.184,.139),.026,.018,a['iron'],'y',48,p)
  sphere('SignalGlow_'+str(i),(x,-.195,.139),(.021,.009,.021),[a['amber'],a['green'],a['red'],a['amber'],a['green']][i],p)
  sw=empty('Switch_'+str(i),(x,-.184,.059));sw.parent=p
  box('rocker housing',(0,0,0),(.041,.022,.037),a['black'],.004,sw);box('rocker lever',(0,-.017,.008),(.021,.015,.024),a['brass'],.003,sw)
  text('lamp index',str(i+1),(x,-.176,.177),.021,a['black'],p=p)
 for x in [-.234,.234]:
  for z in [.043,.17]:rivet((x,-.183,z),p,a['iron'])
 for x in [-.18,.18]:torus('carry ring',(x,0,.2),.027,.005,a['brass'],'x',p)
 export('signal_box')
def seal():
 a=basic();p=empty('ThreeRingSeal')
 cyl('carved axial core',(0,0,.105),.083,.43,a['wood'],'x',64,p)
 for j,x in enumerate([-.135,0,.135]):
  d=empty('Seal_'+str(j),(x,0,.11));d.parent=p
  cyl('ancient wooden rotating band',(0,0,0),.099,.111,a['wood'],'x',72,d)
  torus('bronze trim',(-.052,0,0),.098,.004,a['brass'],'x',d);torus('bronze trim',(.052,0,0),.098,.004,a['brass'],'x',d)
  for k in range(4):
   theta=k*pi/2
   def glyph(points):
    mapped=[(u,-.104*cos(theta)+w*sin(theta),.104*sin(theta)+w*cos(theta))for u,w in points]
    line('engraved lunar / leaf / water / flame mark',mapped,.0017,a['gold'],d)
   if k==0:
    glyph([(.019*cos(t),.024*sin(t))for t in [i*pi/12 for i in range(-9,10)]])
    glyph([(.006+.014*cos(t),.024*sin(t))for t in [i*pi/12 for i in range(-8,9)]])
   elif k==1:
    glyph([(-.019,0),(-.008,.018),(.015,.024),(.02,.007),(.009,-.016),(-.019,-.018),(-.019,0)])
    glyph([(-.019,-.018),(.015,.019)])
   elif k==2:
    for h in [-.015,0,.015]:glyph([(-.022+i*.004,h+.005*sin(i*pi/3))for i in range(12)])
   else:glyph([(-.017,-.020),(-.025,-.002),(-.012,.022),(-.004,.009),(.009,.028),(.020,.007),(.022,-.011),(.011,-.024),(-.017,-.020)])

  for k in range(16):
   theta=k*pi/8; sphere('raised studs',(0,.101*cos(theta),.101*sin(theta)),(.003,.004,.004),a['brass'],d)
 for x in [-.215,.215]:
  cyl('end collar',(x,0,.105),.093,.035,a['brass'],'x',64,p);cyl('dark end ring',(x*1.10,0,.105),.061,.008,a['wood'],'x',64,p)
 export('carved_seal')
def book():
 a=basic();p=empty('Ledger')
 box('stiff cover lower',(0,0,.018),(.38,.275,.026),a['wood'],.004,p)
 rng=random.Random(10)
 for j in range(28):
  shift=rng.uniform(-.002,.002);box('individual warped paper',(shift,0,.034+j*.00245),(.344+rng.uniform(-.004,.004),.247,.0025),a['paper'],.00065,p)
 top=box('cracked leather top cover',(0,-.002,.113),(.38,.28,.026),a['fabric'],.006,p)
 cyl('bound spine',(-.182,0,.064),.060,.276,a['fabric'],'y',32,p)
 for y in [-.09,0,.09]:box('spine rib',(-.188,y,.063),(.019,.019,.11),a['wood'],.003,p)
 for x in [-.162,.162]:
  for y in [-.11,.11]:box('aged metal corner',(x,y,.129),(.033,.028,.005),a['brass'],.003,p)
 text('ledger cover','SỔ LỄ',(0,.026,.132),.047,a['gold'],(0,0,0),p)
 text('ledger name','HỌ TRẦN',(0,-.026,.131),.024,a['gold'],(0,0,0),p)
 for x,y in [(0,-.12),(.11,-.08),(-.08,.1)]:box('cloth tie ends',(x,y,.132),(.016,.14,.005),a['fabric'],.002,p)
 export('family_ledger')
def invitation():
 a=basic();p=empty('FoldedInvitation')
 m=mat('wedding invitation red',(.35,.045,.038),.93,0,out.parent/'stitch_materials'/'wedding_silk',.25)
 box('thick folded card',(0,0,.105),(.142,.009,.21),m,.0012,p);box('inner leaf',(.004,.003,.106),(.136,.004,.202),a['paper'],.001,p)
 # gold border and repeated ornate medallions actual relief
 for x in [-.061,.061]:box('gold leaf border',(x,-.006,.105),(.0024,.001,.184),a['gold'],.0003,p)
 for z in [.013,.197]:box('gold leaf border',(0,-.006,z),(.122,.001,.0024),a['gold'],.0002,p)
 text('invitation title','MINH HÔN',(0,-.007,.154),.022,a['gold'],p=p);text('invitation small','LỄ CƯỚI',(0,-.007,.128),.014,a['gold'],p=p)
 for j in range(12):
  ang=j*pi/6;sphere('gilded motif',(.022*cos(ang),-.008,.078+.022*sin(ang)),(.004,.0015,.006),a['gold'],p)
 torus('gold wreath',(0,-.008,.078),.023,.0015,a['gold'],'y',p);text('invitation mark','H',(0,-.009,.078),.025,a['gold'],p=p)
 export('red_invitation')
def tray():
 a=basic();p=empty('OfferingTray')
 cyl('cast brass tray',(0,0,.017),.282,.023,a['brass'],r2=.30,p=p)
 torus('hammered outer rim',(0,0,.035),.285,.012,a['brass'],p=p);torus('engraved inner rim',(0,0,.029),.252,.0025,a['gold'],p=p)
 for j in range(32):
  t=j*pi/16;sphere('stamped ornament',(.267*cos(t),.267*sin(t),.027),(.005,.005,.0015),a['gold'],p)
 # betel leaves are sculpted thin curved meshes placed in a small fan
 leaf=mat('areca leaf',(.075,.13,.055),.53)
 for i in range(4):
  ang=.4+i*.35;cx=-.10+i*.018;cy=.08+i*.01
  def fn(x,y,u,v):
   ww=sin(pi*v)*.051
   xx=(u-.5)*2*ww;yy=(v-.5)*.16
   return (cx+xx*cos(ang)-yy*sin(ang),cy+xx*sin(ang)+yy*cos(ang),.04+.022*sin(pi*v)+.01*cos(u*pi))
  clothgrid('curved betel leaf',.1,.16,10,18,fn,leaf,p)
 for j in range(4):sphere('areca nut',(.10+.03*(j%2),.03+.036*(j//2),.056),(.019,.014,.021),a['wood'],p)
 export('brass_offering_tray')
def bedding():
 a=basic();p=empty('Bedding')
 box('ticking mattress',(0,0,.085),(1.70,2.16,.16),a['white'],.065,p)
 # wrinkled blanket with folded edge draping down the bed frame
 def blanket(x,y,u,v):
  folds=.027*sin(u*19+v*11)+.02*sin(u*32-v*17)+.012*sin(v*47+u*5)
  fall=max(0,(abs(u-.5)-.405)/.095)**1.5*.25
  return (x,y+.24,.194+folds-fall)
 clothgrid('creased quilt',1.78,1.70,64,50,blanket,a['fabric'],p)
 for x in [-.41,.41]:
  pillow=sphere('compressed pillow',(x,-.82,.21),(.34,.23,.09),a['white'],p)
 export('rumpled_bedding')
def net():
 a=basic();p=empty('MosquitoNet')
 m=mat('old gauze',(.34,.37,.37),.9,0,out.parent/'stitch_materials'/'linen_old',.1)
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Alpha'].default_value=.35
 # draped canopy hanging from tether points; split entrance and open bottom
 for side in [-1,1]:
  def f(x,y,u,v):
   zz=2.03-(v**.75)*1.64+.12*sin(pi*u)*sin(pi*v)
   xx=side*(.84+.06*sin(14*pi*u)*v+.07*sin(pi*v))
   return (xx,x,zz)
  clothgrid('gauze side',2.30,1.65,56,28,f,m,p)
 for end in [-1,1]:
  def f(x,y,u,v):
   opening=.15+.22*v if end==-1 else .0
   return (x, end*(1.11+.2*v)+.035*sin(u*30)*v,2.05-1.56*v+.06*sin(pi*u)*v)
  clothgrid('gauze end curtain',1.85,1.6,50,26,f,m,p)
 def top(x,y,u,v):return (x,y,2.05-.18*sin(pi*u)*sin(pi*v))
 clothgrid('sagging top mosquito net',1.85,2.27,38,42,top,m,p)
 for x in [-.87,.87]:
  for y in [-1.09,1.09]:line('fine suspension rope',[(x,y,2.05),(x*.5,y*.5,2.42)],.004,a['white'],p)
 export('mosquito_net')
def flashlight():
 a=basic();p=empty('Flashlight')
 # Lay along Blender +Y (Three -Z) with head at the front.
 cyl('knurled aluminium body',(0,0,.035),.032,.23,a['iron'],'y',48,p)
 for y in [-.095,-.07,-.045,-.02,.005,.035,.065]:torus('grip ridges',(0,y,.035),.032,.0019,a['black'],'y',p)
 cyl('flared reflector',(0,.137,.035),.044,.064,a['iron'],'y',56,p,r2=.032)
 torus('machined outer ring',(0,.174,.035),.042,.005,a['iron'],'y',p)
 cyl('glass lens',(0,.177,.035),.036,.003,a['mirror'],'y',56,p)
 box('on off pushbutton',(0,-.07,.067),(.019,.027,.007),a['black'],.002,p)
 export('flashlight')
if __name__=='__main__':
 for f in [lockbox,signalbox,seal,book,invitation,tray,bedding,net,flashlight]:
  if os.environ.get('MH_PROPS') and f.__name__ not in os.environ['MH_PROPS'].split(','):continue
  reset();f()
 print('Generated 9 props',flush=True)
