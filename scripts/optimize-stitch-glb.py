"""Optimize authored GLB textures for browser delivery, retaining geometry and named nodes."""
from pathlib import Path
import struct,json,io,os
from PIL import Image
root=Path(__file__).resolve().parents[1]/'public/assets/stitch_props'
for f in sorted(root.glob('*.glb')):
 if os.environ.get('MH_GLB_ONLY') and f.stem not in os.environ['MH_GLB_ONLY'].split(','):continue
 data=f.read_bytes();magic,version,length=struct.unpack_from('<4sII',data);assert magic==b'glTF' and version==2 and length==len(data)
 n,kind=struct.unpack_from('<I4s',data,12);assert kind==b'JSON'
 g=json.loads(data[20:20+n]);bl,btype=struct.unpack_from('<I4s',data,20+n);assert btype==b'BIN\x00';binary=data[28+n:28+n+bl]
 assert len(g['buffers'])==1
 imgs={i['bufferView']:i for i in g.get('images',[]) if 'bufferView'in i};dest=bytearray()
 for index,b in enumerate(g['bufferViews']):
  old=b.get('byteOffset',0);buf=binary[old:old+b['byteLength']]
  if index in imgs:
   try:
    im=Image.open(io.BytesIO(buf));im.thumbnail((768,768),Image.Resampling.LANCZOS)
    out=io.BytesIO();alpha='A'in im.getbands() and im.getchannel('A').getextrema()[0]<255
    if alpha:im.convert('RGBA').save(out,'PNG',optimize=True);mime='image/png'
    else:im.convert('RGB').save(out,'JPEG',quality=89,subsampling=0,optimize=True);mime='image/jpeg'
    result=out.getvalue()
    if len(result)<len(buf):buf=result;imgs[index]['mimeType']=mime
   except Exception:pass
  while len(dest)%4:dest.append(0)
  b['byteOffset']=len(dest);b['byteLength']=len(buf);dest.extend(buf)
 while len(dest)%4:dest.append(0)
 g['buffers'][0]['byteLength']=len(dest)
 j=json.dumps(g,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
 out=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(dest))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(dest),b'BIN\x00')+dest
 f.write_bytes(out);print(f.name,f'{len(data)/1e6:.2f} MB -> {len(out)/1e6:.2f} MB')
