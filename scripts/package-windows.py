"""Repackage previously verified official Electron x64 portable distribution, replacing the app.
Usage: python3 scripts/package-windows.py previous-desktop.zip output.zip"""
import sys,zipfile,pathlib,shutil,json,re,struct,io,zlib
from urllib.parse import unquote
from PIL import Image
root=pathlib.Path(__file__).resolve().parents[1];old=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);dist=root/'dist';desktop=root/'desktop';prefix='MinhHon/resources/app/game/';version=json.loads((desktop/'package.json').read_text())['version']
with zipfile.ZipFile(old) as original,zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=3,allowZip64=True) as z:
 for info in original.infolist():
  n=info.filename
  if n.startswith('MinhHon/resources/app/') or n in ('MinhHon/DOC-TRUOC-KHI-CHOI.txt','MinhHon/COT-TRUYEN.md','MinhHon/XEM-JUMPSCARE.bat','MinhHon/KIEM-TRA-V07.md','MinhHon/XEM-LOI-3D.bat','MinhHon/KIEM-TRA-V072.md'):continue
  if info.is_dir():continue
  with original.open(info) as src,z.open(n,'w',force_zip64=True) as dst:shutil.copyfileobj(src,dst,1024*1024)
 for f in sorted(dist.rglob('*')):
  if f.is_file():z.write(f,prefix+f.relative_to(dist).as_posix())
 for n in ('main.cjs','package.json'):z.write(desktop/n,'MinhHon/resources/app/'+n)
 z.writestr('MinhHon/XEM-JUMPSCARE.bat',(desktop/'XEM-JUMPSCARE.bat').read_text().replace('\n','\r\n'))
 z.write(desktop/'DOC-TRUOC-KHI-CHOI.txt','MinhHon/DOC-TRUOC-KHI-CHOI.txt')
 z.write(root/'docs/COT-TRUYEN.md','MinhHon/COT-TRUYEN.md')
 z.write(root/'docs/V07-KIEM-TRA.md','MinhHon/KIEM-TRA-V07.md')
 if (desktop/'XEM-LOI-3D.bat').exists():z.writestr('MinhHon/XEM-LOI-3D.bat',(desktop/'XEM-LOI-3D.bat').read_text().replace('\n','\r\n'))
 if (root/'docs/V072-ASSET-REPAIR.md').exists():z.write(root/'docs/V072-ASSET-REPAIR.md','MinhHon/KIEM-TRA-V072.md')
with zipfile.ZipFile(out) as z,zipfile.ZipFile(old) as original:
 assert z.testzip() is None
 names=set(z.namelist())
 assert z.getinfo('MinhHon/MinhHon.exe').CRC==original.getinfo('MinhHon/MinhHon.exe').CRC
 with z.open('MinhHon/MinhHon.exe') as f:
  h=f.read(4096);assert h[:2]==b'MZ';pe=struct.unpack_from('<I',h,0x3c)[0];assert h[pe:pe+4]==b'PE\0\0';assert struct.unpack_from('<H',h,pe+4)[0]==0x8664
 assert json.loads(z.read('MinhHon/resources/app/package.json'))['version']==version
 assert b"connect-src 'self' blob:" in z.read('MinhHon/resources/app/main.cjs')
 for n in ['index.html','scare-preview.html','scare-preview.css','scare-preview.js','assets/manifest.json','assets-performance/manifest.json']:
  assert prefix+n in names
 for n in ['index.html','scare-preview.html']:
  for a in re.findall(r'(?:src|href)="(/[^"]+)"',z.read(prefix+n).decode()):
   if a!='/': assert prefix+a.lstrip('/') in names,a
 manifest=json.loads(z.read(prefix+'assets/manifest.json'));models=glb_images=ext_images=0
 for a in manifest:
  for k in ('model','color','normal','roughness'):
   if k in a:assert prefix+a[k] in names
  if a.get('model','').endswith('.gltf'):
   n=a['model'];j=json.loads(z.read(prefix+n));base=pathlib.PurePosixPath(n).parent
   for e in j.get('buffers',[])+j.get('images',[]):
    uri=e.get('uri','')
    if uri and not uri.startswith('data:'):
     name=prefix+(base/unquote(uri)).as_posix();assert name in names
     if e in j.get('images',[]):Image.open(io.BytesIO(z.read(name))).verify();ext_images+=1
   models+=1
  if a.get('model','').endswith('.glb'):
   b=z.read(prefix+a['model']);assert b[:4]==b'glTF';size=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+size]);start=20+size+8
   for im in j.get('images',[]):
    if 'bufferView' not in im:continue
    v=j['bufferViews'][im['bufferView']];off=start+v.get('byteOffset',0);data=b[off:off+v['byteLength']];Image.open(io.BytesIO(data)).verify();glb_images+=1
   models+=1
 m=json.loads(z.read(prefix+'assets-performance/manifest.json'))
 for orig,new in m['mapping'].items():
  assert prefix+orig in names and prefix+new in names;Image.open(io.BytesIO(z.read(prefix+new))).verify()
 if prefix+'assets-packed/manifest.json' in names:
  pack=json.loads(z.read(prefix+'assets-packed/manifest.json'))
  assert all(prefix+a['model'] in names and a['model'].endswith('.glb') for a in pack if a.get('model'))
 print(json.dumps({'zipBytes':out.stat().st_size,'files':len(names),'manifest':len(manifest),'models':models,'glbImagesDecoded':glb_images,'externalImagesDecoded':ext_images,'optimizedImagesDecoded':len(m['mapping']),'PE':'x64, original Electron binary CRC matches v0.6','version':version},indent=2))
