"""Generate optional efficient external PBR textures. Original assets untouched."""
import json, pathlib, urllib.parse
from PIL import Image
root=pathlib.Path(__file__).resolve().parents[1]/'public'; entries=json.loads((root/'assets/manifest.json').read_text())
excluded={'treasure_chest','plaster_brick_01','stitch_paper_old','stitch_linen_old','stitch_brass'}
refs=set()
for e in entries:
 if e['id'] in excluded:continue
 for key in ('color','normal','roughness'):
  if key in e:refs.add(e[key])
 if e.get('model','').endswith('.gltf'):
  m=root/e['model'];j=json.loads(m.read_text())
  for im in j.get('images',[]):
   uri=im.get('uri','')
   if uri and not uri.startswith(('data:','blob:')):refs.add((m.parent/urllib.parse.unquote(uri)).relative_to(root).as_posix())
mapping={};before=after=before_pixels=after_pixels=0
for path in sorted(refs):
 src=root/path
 im=Image.open(src);w,h=im.size
 before+=src.stat().st_size;before_pixels+=w*h
 im.thumbnail((768,768),Image.Resampling.LANCZOS)
 # preserve alpha for leaf cutouts; normal maps use full chroma.
 alpha='A' in im.getbands() and im.getchannel('A').getextrema()!=(255,255)
 ext='.png' if alpha else '.jpg'
 target=pathlib.Path('assets-performance')/path.removeprefix('assets/');target=target.with_suffix(ext)
 dst=root/target;dst.parent.mkdir(parents=True,exist_ok=True)
 if alpha:im.save(dst,optimize=True)
 else:im.convert('RGB').save(dst,quality=84,subsampling=0,optimize=True)
 if dst.stat().st_size>=src.stat().st_size and im.size==(w,h):
  dst.unlink();after+=src.stat().st_size;after_pixels+=w*h;continue
 mapping[path]=target.as_posix();after+=dst.stat().st_size;after_pixels+=im.width*im.height
meta={'mapping':mapping,'stats':{'files':len(mapping),'beforeBytes':before,'afterBytes':after,'beforeTexels':before_pixels,'afterTexels':after_pixels}}
dst=root/'assets-performance/manifest.json';dst.write_text(json.dumps(meta,indent=2))
print(json.dumps(meta['stats'],indent=2))
