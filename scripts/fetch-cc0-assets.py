"""Fetch only selected public CC0 Poly Haven files, verify published MD5s.
Asset licenses: https://polyhaven.com/license"""
import concurrent.futures as cf, hashlib, json, pathlib, subprocess, time
ROOT=pathlib.Path(__file__).resolve().parents[1]/"public/assets"
MODELS=['wooden_table_02','painted_wooden_chair_02','vintage_oil_lamp','treasure_chest','vintage_cabinet_01','tea_set_01','brass_candleholders','old_bed_frame','vintage_suitcase','ornate_mirror_01','binder_notebook','wooden_bucket_01','ceramic_pot','desk_lamp_arm_01','wooden_broom','wooden_bowl_01','wooden_bookshelf_worn','book_encyclopedia_set_01','chinese_tea_table','chinese_console_table','fern_02','ceramic_vase_01']
TEXTURES=['old_planks_02','plaster_brick_01','worn_tile_floor','dark_wooden_planks','rusty_corrugated_iron','clay_roof_tiles_02','mossy_brick','brown_mud_leaves_01','worn_mossy_plasterwall']
def get(url):
 for attempt in range(3):
  try:
   return subprocess.check_output(['curl','-fLsS','--max-time','20',url])
  except subprocess.CalledProcessError:
   if attempt==2:raise
   time.sleep(1)
def save(entry, dest):
 dest.parent.mkdir(parents=True,exist_ok=True)
 if dest.exists() and hashlib.md5(dest.read_bytes()).hexdigest()==entry['md5']: return
 if not entry['url'].startswith('https://dl.polyhaven.org/'):raise ValueError(entry['url'])
 data=get(entry['url'])
 assert hashlib.md5(data).hexdigest()==entry['md5'],dest
 dest.write_bytes(data)
def work(name,model):
 data=json.loads(get('https://api.polyhaven.com/files/'+name))
 folder=ROOT/name;folder.mkdir(parents=True,exist_ok=True)
 if model:
  g=data['gltf']['1k']['gltf']
  path=folder/pathlib.Path(g['url']).name
  for fname,entry in g.get('include',{}).items():
   p=folder/fname
   assert p.resolve().is_relative_to(folder.resolve())
   save(entry,p)
  save(g,path)
  gltf=json.loads(path.read_bytes())
  for ref in [*(v.get('uri') for v in gltf.get('buffers',[])),*(v.get('uri') for v in gltf.get('images',[]))]:
   if ref and not ref.startswith('data:'): assert (folder/ref).exists(),ref
  result={'id':name,'model':'assets/'+name+'/'+path.name}
 else:
  result={'id':name}
  for component,logical in [('Diffuse','color'),('nor_gl','normal'),('Rough','roughness')]:
   formats=data[component]['1k']
   entry=formats.get('jpg') or formats.get('png')
   ext=pathlib.Path(entry['url']).suffix
   path=folder/(logical+ext)
   save(entry,path);result[logical]='assets/'+name+'/'+path.name
 result['source']='https://polyhaven.com/a/'+name;result['license']='CC0'
 print('Verified',name,flush=True)
 return result
results=[]
existing={a["id"]:a for a in json.loads((ROOT/"manifest.json").read_text())} if (ROOT/"manifest.json").exists() else {}
with cf.ThreadPoolExecutor(max_workers=5) as ex:
 futures={ex.submit(work,n,n in MODELS):n for n in MODELS+TEXTURES}
 for f in cf.as_completed(futures):
  try:results.append(f.result())
  except Exception as e:
   print('FAILED',futures[f],str(e),flush=True)
   if futures[f] in existing:results.append(existing[futures[f]])
known={a['id'] for a in results}
results+= [a for a in existing.values() if a['id'] not in known and not a.get('source','').startswith('https://polyhaven.com/a/')]
(ROOT/'manifest.json').write_text(json.dumps(results,indent=2))
print('Verified assets:',len(results))
