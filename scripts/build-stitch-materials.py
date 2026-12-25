"""Original procedural texture authoring for Minh Hôn's Stitch-inspired 3D assets.
The images are newly synthesized material maps; no game screenshot is projected.
"""
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]/'public/assets/stitch_materials'
root.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(2311)
N=1024
Y,X=np.mgrid[0:N,0:N].astype('float32')
def noise(size):
 a=(rng.random((size,size))*255).astype('uint8')
 return np.asarray(Image.fromarray(a).resize((N,N),Image.Resampling.BICUBIC),dtype='float32')/255-.5
broad=noise(12); mid=noise(68);fine=noise(350);grain=rng.normal(0,.06,(N,N))
def save(name,albedo,height,rough):
 folder=root/name;folder.mkdir(exist_ok=True)
 rgb=np.uint8(np.clip(albedo,0,255));Image.fromarray(rgb).save(folder/'color.jpg',quality=91,optimize=True)
 dhx=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*1.5;dhy=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))*1.5
 norm=np.stack([-dhx,dhy,np.ones_like(dhx)],axis=2);norm/=np.sqrt((norm**2).sum(2,keepdims=True));Image.fromarray(np.uint8((norm*.5+.5)*255)).save(folder/'normal.jpg',quality=92,optimize=True)
 Image.fromarray(np.uint8(np.clip(rough,0,1)*255)).save(folder/'roughness.jpg',quality=91,optimize=True)
# Four quarter-flower cement tiles: repeated low-saturation vintage gạch bông.
u=(X%256)/128-1;v=(Y%256)/128-1;r=np.sqrt(u*u+v*v);theta=np.arctan2(v,u)
rosette=(r<(.43+.19*np.cos(8*theta)));diamond=(abs(u)+abs(v)<.98);outer=(np.maximum(abs(u),abs(v))>.86)
ring=(r>.41)&(r<.52);corners=(np.sqrt((abs(u)-.88)**2+(abs(v)-.88)**2)<.23)
al=np.zeros((N,N,3),np.float32)+np.array([143,133,112])
al[diamond]=[80,94,88];al[rosette]=[177,146,102];al[ring]=[96,84,65];al[corners]=[92,107,106];al[outer]=[116,113,97]
grout=(X%256<3)|(Y%256<3)|(X%256>252)|(Y%256>252)
wear=np.clip((mid+.5)*.30+(broad+.5)*.3,0,.44)
al=al*(1-wear[...,None])+np.array([125,122,108])*wear[...,None];al+=(broad*24+mid*18+fine*15+grain*25)[...,None];al[grout]=[65,62,55]
save('cement_flower',al, .1*mid+.17*fine-grout*.27, .64+.22*mid+.1*grain)
# Tarnished brass with coppery oxidation and tiny tool scratches.
patch=np.clip((broad+.15)*2,0,1);patina=np.clip((mid+.3)*.5+patch*.65,0,1)
al=np.array([143,108,65])[None,None,:]*(1-patina[...,None])+np.array([64,72,53])[None,None,:]*patina[...,None]
scr=np.maximum(0,np.sin(X*.38+Y*.008+mid*2)-.93)*36
al=al+(fine*22+grain*14+scr)[...,None]; save('brass',al,.25*mid+.11*fine+.03*scr,.44+.45*patina+.06*grain)
# Old wedding fabric: damask-like restrained repeating floral medallion, not a flat color.
uu=(X%128)/64-1;vv=(Y%128)/64-1;rr=np.sqrt(uu*uu+vv*vv);ang=np.arctan2(vv,uu);flower=(rr<.23+.13*np.cos(6*ang))&(rr>.1)
fineweave=(np.sin(X*2.3)+np.sin(Y*2.3))*.5
al=np.zeros((N,N,3))+np.array([90,34,33]);al[flower]=[117,67,46]
al+=(broad*28+mid*13+fineweave*4+grain*12)[...,None]
save('wedding_silk',al,.05*mid+.025*fineweave+.05*fine,.77+.16*fine)
# Black fabric with fine linen weave, for mosquito net/blankets and trousers.
al=np.zeros((N,N,3))+np.array([89,90,82]);al+=(broad*34+mid*28+fineweave*7+grain*18)[...,None]
save('linen_old',al,.1*mid+.06*fineweave,.85+.08*fine)
# Fibrous paper and leather cover, small blotches and rough edges.
al=np.zeros((N,N,3))+np.array([167,147,101]);stain=np.clip((broad+.1)*30+(mid+.2)*20,0,40);al-=stain[...,None];al+=(fine*25+grain*13)[...,None]
save('paper_old',al,.12*mid+.19*fine,.86+.08*mid)
print('Generated 5 original physically based material groups.')
