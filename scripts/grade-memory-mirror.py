"""Final color timing for two night-mirror inserts. Run after Blender, before
finish-hero-films.py (once per fresh set of frames, see that file's workflow).
Keeps colors stable through the surprise: this pass introduces no flashes.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image
def grade(src,kind):
 a=np.asarray(src.convert('RGB')).astype(float)/255;hh,w,_=a.shape;y,x=np.mgrid[:hh,:w];x=x/w;y=y/hh
 lum=np.sum(a*np.array([.2126,.7152,.0722]),axis=2);sat=.82 if kind=='mirror' else .74
 a=a*sat+lum[:,:,None]*(1-sat)
 # Dense shadows below shelves and toward lens edges, warm skin, cooler penumbra.
 v=np.clip(1.04-.66*((x-.48)/.95)**2-.46*((y-.46)/.9)**2,.61,1)
 sh=np.clip(1-lum*1.8,0,1)
 a=a**(1.05 if kind=='mirror' else 1.14)
 tint=np.stack([1-.105*sh, .995+.005*sh, .955+.13*sh],axis=2);a*=tint*v[:,:,None]
 if kind=='visitation':
  # Vignette falls across the reflection, revealing the face instead of a bright
  # practical reflecting from behind the viewer.
  r=np.exp(-((x-.90)/.17)**2-((y-.38)/.37)**2);a*=(1-.46*r)[:,:,None]
 return Image.fromarray(np.uint8(np.clip(a*255,0,255)))
def main():
 folder=Path(sys.argv[1]);flag=folder/'.mirror-graded'
 if flag.exists():return
 for kind in ('mirror','visitation'):
  paths=sorted(folder.glob(kind+'-[0-9][0-9][0-9][0-9].jpg'));assert paths,kind
  for f in paths:
   out=grade(Image.open(f),kind);tmp=f.with_suffix('.tmp.jpg');out.save(tmp,quality=96,subsampling=0);tmp.replace(f)
 flag.touch()
if __name__=='__main__':main()
