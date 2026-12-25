"""Mai character original adaptation of CC0 MakeHuman adult Asian-female head/hands.
Original áo dài, dark headpiece, sleeves and hair are authored geometry;
only exposed head and hands are exported (no bare body mesh).
"""
import importlib.util, pathlib, math, numpy as np, bpy
from math import pi, sin, cos
script=pathlib.Path(__file__).resolve()
spec=importlib.util.spec_from_file_location('props',script.with_name('build-stitch-props.py'));p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
p.reset();a=p.basic();root=p.empty('MaiBride')
source=p.root/'art/source/makehuman'
verts=[];uv=[];faces=[];faceuv=[];groups={};group=None
for line in (source/'base.obj').read_text().splitlines():
 if line.startswith('v '):verts.append(list(map(float,line.split()[1:4])))
 elif line.startswith('vt '):uv.append(tuple(map(float,line.split()[1:3])))
 elif line.startswith('g '):group=line.split()[1];groups.setdefault(group,set())
 elif line.startswith('f ') and group:
  pairs=[x.split('/') for x in line.split()[1:]];inds=[int(x[0])-1 for x in pairs];groups[group].update(inds)
  if group=='body':faces.append(inds);faceuv.append([int(x[1])-1 if len(x)>1 and x[1] else -1 for x in pairs])
v=np.array(verts)
for name in ['asian-female-young.target','female-adjust.target']:
 for line in (source/name).read_text().splitlines():
  t=line.split()
  if len(t)==4:
   try:v[int(t[0])]+=np.array([float(x) for x in t[1:]])
   except ValueError:pass
vmin=v[list(groups['body']),1].min();vmax=v[list(groups['body']),1].max();scale=1.61/(vmax-vmin)
def convert(c):return (float(c[0]*scale),float(-c[2]*scale),float((c[1]-vmin)*scale))
skin=p.mat('matte warm skin',(.30,.175,.12),.64,0);face=p.mat('brown shadowed lips',(.22,.055,.045),.72)
# Use entire exposed head and upper neck of the true adult base mesh, not a low-poly sphere.
selected=[i for i,f in enumerate(faces) if min(v[j][1] for j in f)>4.04 and max(abs(v[j][0])for j in f)<1.28]
def crop(name,indices,transform,material):
 old=sorted({j for i in indices for j in faces[i]});mapv={j:k for k,j in enumerate(old)}
 o=p.mesh(name,[transform(v[j]) for j in old],[[mapv[j]for j in faces[i]]for i in indices],material,p=root)
 layer=o.data.uv_layers.new(name='BaseUV')
 for poly,oldface in zip(o.data.polygons,indices):
  for li,k in zip(poly.loop_indices,faceuv[oldface]):
   if k>=0:layer.data[li].uv=uv[k]
 return o
head=crop('Mai head — MakeHuman CC0',selected,convert,skin)
# Hand-painted vertex colour on the actual topology (small-scale cheek tone, shaded eye sockets, lips).
col=head.data.color_attributes.new(name='SkinColor',type='FLOAT_COLOR',domain='POINT')
head.data.color_attributes.active_color=col
for i,vert in enumerate(head.data.vertices):
 x,y,z=vert.co
 front=max(0,min(1,(-y-.080)/.042))
 lip=front*math.exp(-(x/.021)**4-((z-1.436)/.008)**2)
 eyes=front*math.exp(-((abs(x)-.032)/.017)**2-((z-1.505)/.011)**2)
 cheek=front*math.exp(-((abs(x)-.044)/.028)**2-((z-1.469)/.024)**2)*.22
 base=np.array([.29,.166,.115])*(1-.36*eyes)+np.array([.035,.005,.0])*cheek
 base=base*(1-.65*lip)+np.array([.19,.038,.032])*.65*lip
 col.data[i].color=(*base,1)
vnode=skin.node_tree.nodes.new('ShaderNodeVertexColor');vnode.layer_name='SkinColor';skin.node_tree.links.new(vnode.outputs['Color'],skin.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])

# Eyes: small sclera and iris on the anatomical joint locations.
white=p.mat('sclera',(.63,.60,.54),.43);iris=p.mat('dark brown iris',(.028,.017,.011),.38);pupil=p.mat('black pupil',(.008,.007,.006),.25)
for side in ['l','r']:
 center=list(convert(v[list(groups['joint-'+side+'-eye'])].mean(axis=0)));center[1]-=.006
 p.sphere('eye white '+side,center,(.0122,.0122,.0115),white,root)
 p.sphere('iris '+side,(center[0],center[1]-.011,center[2]),(.0043,.0011,.0044),iris,root)
 p.sphere('pupil '+side,(center[0],center[1]-.0121,center[2]),(.0019,.0007,.0019),pupil,root)
 brow=[(center[0]+k*.0037,center[1]-.017,center[2]+.014+.004*cos(k*pi/4)) for k in range(-3,4)]
 p.line('brow '+side,brow,.0019,a['black'],root)
# Model gown with sewn profile, long panels with side slits and fine folds.
profile=[(.10,.228,.134),(.22,.219,.13),(.43,.191,.133),(.66,.177,.135),(.88,.176,.132),(1.01,.149,.115),(1.12,.138,.107),(1.23,.174,.116),(1.33,.192,.108),(1.40,.09,.070)]
def interp(z):
 for (z0,x0,y0),(z1,x1,y1) in zip(profile,profile[1:]):
  if z0<=z<=z1:
   t=(z-z0)/(z1-z0);return x0+(x1-x0)*t,y0+(y1-y0)*t
 return profile[-1][1:]
for panel,ang0,ang1 in [('front',-pi,0),('back',0,pi)]:
 vv=[];uu=[];ff=[];rows=80;cols=56
 for j in range(rows+1):
  z=.11+(1.4-.11)*j/rows;rx,ry=interp(z)
  for i in range(cols+1):
   ang=ang0+(ang1-ang0)*i/cols
   fold=(.006*sin(ang*15+z*6)+.004*sin(ang*27-z*8))*max(.18,(1.4-z)/1.3)
   x=(rx+fold)*cos(ang);y=(ry+fold)*sin(ang)
   if z<.75:y+=(-.008 if panel=='front' else .008)*(1-z/.75)
   vv.append((x,y,z));uu.append((i/cols,j/rows))
 for j in range(rows):
  for i in range(cols):
   q=j*(cols+1)+i;ff.append((q,q+1,q+cols+2,q+cols+1))
 p.mesh('ao dai '+panel,vv,ff,a['fabric'],uu,root)
# Slightly high stand collar, gold-toned piping and closures.
p.cyl('ao dai collar',(0,0,1.405),.056,.067,a['fabric'],p=root,b=.001)
p.torus('collar edging',(0,0,1.439),.056,.0016,a['gold'],p=root)
p.line('diagonal decorative seam',[(0,-.066,1.438),(.035,-.09,1.39),(.082,-.106,1.35),(.13,-.08,1.30)],.0018,a['gold'],root)
for x,z in [(0,1.415),(.038,1.386),(.084,1.35),(.126,1.31)]:p.sphere('cloth knot button',(x,-.10,z),(.0045,.002,.0045),a['gold'],root)
# Dark trousers visible only at the lower hem, shoes and relaxed sleeves.
trouser=p.mat('old charcoal trousers',(.041,.038,.032),.95,0)
for s in [-1,1]:
 p.cyl('trouser leg',(s*.083,.005,.104),.068,.205,trouser,p=root,r2=.077)
 p.sphere('cloth shoe',(s*.083,-.044,.025),(.065,.107,.027),trouser,root)
 # tapered sleeve, curved from shoulder to wrist along an anatomically relaxed position
 vv=[];uu=[];ff=[];rows=34;cols=32
 for j in range(rows+1):
  t=j/rows;z=1.335-.445*t;cx=s*(.165+.052*sin(t*pi/2));cy=.004-.019*t;rx=.058*(1-t)+.032*t
  for i in range(cols+1):
   th=i*2*pi/cols;f=.0025*sin(7*th+t*8)
   vv.append((cx+(rx+f)*cos(th),cy+(rx*.88+f)*sin(th),z));uu.append((i/cols,t))
 for j in range(rows):
  for i in range(cols):
   k=j*(cols+1)+i;ff.append((k,k+1,k+cols+2,k+cols+1))
 p.mesh('long sleeve',vv,ff,a['fabric'],uu,root)
 p.torus('sleeve cuff',(s*.217,-.015,.89),.032,.0015,a['gold'],p=root)
 # Actual hand subset lowered to sleeve, using morphology rather than primitive fingers.
 key='joint-l-hand' if s>0 else 'joint-r-hand';w=v[list(groups[key])].mean(axis=0)
 inds=[i for i,f in enumerate(faces) if min(s*v[j][0] for j in f)>s*w[0]-.13 and max(v[j][1] for j in f)<2.8]
 if inds:
  def hand(c):
   delta=c-w
   return (float(s*.217+delta[1]*scale*.80),float(-.015-delta[2]*scale*.86),float(.89-s*delta[0]*scale))
  crop('exposed hand '+str(s),inds,hand,p.mat('matching hand skin',(.29,.166,.115),.64))
# Black hair: fitted cap plus separate layered wavy locks on the rear and shoulders.
hair=p.mat('long black hair',(.018,.014,.011),.78)
top=convert([0,vmax,0])[2]
p.sphere('hair crown',(0,.017,top-.052),(.090,.113,.085),hair,root)
for side in [-1,1]:
 for j in range(5):
  def fringe(x,y,u,t):
   return (side*(.055+.019*t+.004*j)+x*(.9-.39*t),-.112+.022*t+.006*j,top-.025-.32*t-.02*j+.012*sin(t*7+j))
  p.clothgrid('front side lock',.022,.32,8,36,fringe,hair,root)
for layer in range(2):
 for i in range(17):
  th=(i/16)*pi + (0.0 if layer==0 else .1);sx=.083*cos(th);sy=.073*sin(th)+.018
  width=.025 if layer==0 else .018;length=.39+.12*sin(i*1.2+layer)
  def strand(x,y,u,t):
   return (sx+x+.026*sin(t*5+i)*t,
           sy+.035*t+.012*cos(t*6+i),
           top-.069-length*t+.009*sin(u*pi))
  p.clothgrid('layered hair lock',width,length,7,28,strand,hair,root)
# Round traditional folded khăn đóng in dark worn gold/brown as seen in the concept.
headwrap=p.mat('aged bronze-brown head wrap',(.17,.114,.054),.88)
p.cyl('fabric cap fill',(0,.015,top+.009),.081,.027,headwrap,p=root,b=.003)
p.torus('khăn đóng outer',(0,.015,top-.006),.087,.013,headwrap,p=root)
p.torus('khăn đóng inner fold',(0,.015,top+.011),.081,.010,a['black'],p=root)
for j in range(3):p.torus('fine woven headwrap trim',(0,.015,top-.011+j*.008),.089-j*.003,.0018,a['gold'],p=root)
p.export('mai_bride')
print('Mai exposed head faces',len(selected),flush=True)
