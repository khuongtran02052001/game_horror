"""Original reference-based sampan and historical story props, Blender glTF."""
from pathlib import Path
import importlib.util, math
from math import sin,cos,pi
script=Path(__file__).resolve()
spec=importlib.util.spec_from_file_location('props',script.with_name('build-stitch-props.py'));p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
p.reset();a=p.basic();root=p.empty('FerrySampan')
# Actual curved shell with inner and outer surfaces, upturned tips, plank seams.
N=48;K=22
def cross(t,q,inner=False):
 x=2.2*t;width=.72*(.11+.89*(max(0,1-abs(t)**1.65))**.61)
 height=.49+.20*abs(t)**4
 radius=width-(.027 if inner else 0);zfloor=.055 if inner else .008
 return (x, radius*sin(q),zfloor+(height-zfloor)*(1-cos(q))+.115*abs(t)**6)
def surf(name,inner):
 v=[];u=[];f=[]
 for j in range(N+1):
  t=2*j/N-1
  for i in range(K+1):
   q=-pi/2+i*pi/K;v.append(cross(t,q,inner));u.append((j/N*3,i/K))
 for j in range(N):
  for i in range(K):
   k=j*(K+1)+i;f.append((k,k+1,k+K+2,k+K+1) if not inner else (k+1,k,k+K+1,k+K+2))
 return p.mesh(name,v,f,a['wood'],u,root)
surf('outer curved plank hull',False);surf('inner curved hull',True)
for side in [-1,1]:
 for q in [.61,1.05,1.52]:p.line('longitudinal caulk line',[cross(t,side*q)for t in [-1+i*2/56 for i in range(57)]],.012,a['black'],root)
 p.line('rounded gunwale',[cross(t,side*pi/2)for t in [-1+i*2/48 for i in range(49)]],.030,a['wood'],root)
for x in [-1.12,-.42,.45,1.16]:p.box('worn wooden thwart',(x,0,.375),(0.20,1.02,.042),a['wood'],.008,root)
for x in [-1.66,-.88,0,.92,1.65]:
 t=x/2.2;p.line('rib of hull',[cross(t,-pi/2+i*pi/20,True)for i in range(21)],.022,a['wood'],root)
# Low arched shade at stern, uneven canvas; no modern fittings.
for x in [-1.74,-.64]:
 p.line('bamboo canopy bow',[(x,.49*cos(i*pi/16),.41+.54*sin(i*pi/16))for i in range(17)],.024,a['wood'],root)
p.clothgrid('weathered canvas awning',1.13,1.54,16,32,lambda x,y,u,t:(-1.19+x,.49*cos(t*pi),.42+.54*sin(t*pi)+.012*sin(u*pi*11+t*8)),a['white'],root)
p.box('wooden ferry crate',(.87,-.24,.31),(.36,.31,.29),a['wood'],.012,root)
p.box('folded cloth bundle',(.75,.24,.30),(.39,.35,.19),a['white'],.05,root)
p.line('paddle long shaft',[(-1.8,.56,.59),(1.32,.56,.69)],.025,a['wood'],root)
p.box('flat paddle blade',(1.45,.56,.70),(.51,.20,.026),a['wood'],.012,root)
for ang in range(4):
 p.torus('coiled hemp rope',(1.42,.04,.40+ang*.015),.125,.010,a['white'],p=root)
p.export('historical_sampan')
# Two distinct memorial tablets, based on new orthographic sheet.
for name,display,date in [('mai_tablet','MAI','17 CHẠP'),('khai_tablet','KHẢI','MÙA TRƯỚC')]:
 p.reset();a=p.basic();root=p.empty('MemorialTablet')
 p.box('foot base',(0,0,.018),(.125,.075,.036),a['wood'],.009,root)
 p.box('tiered pedestal',(0,0,.045),(.107,.066,.022),a['gold'],.005,root)
 contour=[(-.047,0,.055),(.047,0,.055),(.047,0,.238),(.032,0,.263),(0,0,.282),(-.032,0,.263),(-.047,0,.238)]
 # Carved shaped tablet, rather than simple box, extruded front and rear.
 vs=[(x,y-.018,z)for x,y,z in contour]+[(x,y+.018,z)for x,y,z in contour];n=len(contour);faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)]
 p.mesh('black lacquer carved body',vs,faces,a['black'],p=root,smooth=False)
 p.line('faded gold border',[(x*.86,-.020,.055+(z-.055)*.92)for x,y,z in contour]+[(contour[0][0]*.86,-.020,.055)],.0017,a['gold'],root)
 p.text('engraved name',display,(0,-.021,.182),.027,a['gold'],p=root)
 p.text('engraved date',date,(0,-.021,.102),.014,a['gold'],p=root)
 p.export(name)
# Worn fountain pen and a key; independent props for closeup.
p.reset();a=p.basic();root=p.empty('LetterPen')
p.cyl('ebonite barrel',(0,0,.023),.008,.115,a['black'],'x',32,root)
p.cyl('brass nib ring',(.052,0,.023),.009,.012,a['gold'],'x',32,root)
p.mesh('split nib',[(.053,-.006,.023),(.053,.006,.023),(.080,0,.018),(.069,0,.028)],[(0,1,2),(0,2,3),(1,3,2),(0,3,1)],a['gold'],p=root)
p.export('historical_pen')
p.reset();a=p.basic();root=p.empty('BrassKey')
p.torus('key ring',(-.034,0,.014),.023,.006,a['brass'],p=root)
p.cyl('key shaft',(.025,0,.014),.005,.091,a['brass'],'x',32,root)
p.box('key tooth',(.064,.010,.014),(.018,.028,.008),a['brass'],.002,root)
p.box('key tooth two',(.045,.006,.014),(.010,.018,.008),a['brass'],.002,root)
p.export('historical_key')
