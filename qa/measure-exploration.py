"""Compare identical game input, quality and buffer with real main-menu -> explore flow.
Install Python Playwright once; use its installed Chromium or pass --chromium.
Build both versions into *separate* directories. Run the following for each:
python qa/measure-exploration.py dist result.json --chromium /path/to/chromium
The isolated prelude skips the film and disables audio/scares for comparable movement.
Frame intervals are main-render submissions, not a Windows GPU benchmark."""
import argparse, json, math, time, threading, statistics
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('dist');parser.add_argument('output')
parser.add_argument('--chromium',help='or use playwright install chromium')
parser.add_argument('--width',type=int,default=480);parser.add_argument('--height',type=int,default=320)
parser.add_argument('--quality',type=float,default=.85,choices=[.85,1.2,1.5])
parser.add_argument('--room',type=int,default=0,choices=range(6))
parser.add_argument('--frames',type=int,default=36)
args=parser.parse_args();dist,out,room,count=args.dist,args.output,args.room,args.frames
if count<36:parser.error('Use at least 36 frames for one complete input cycle.')
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=dist))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 pg=browser.new_page(viewport={"width":args.width,"height":args.height},device_scale_factor=1)
 pg.set_default_timeout(240000)
 errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
 rows=[]
 def log(msg):
  t=msg.text
  if t.startswith('BENCH_JSON '):
   rows.append(json.loads(t.split(' ',1)[1]))
   if len(rows)%6==0:print('captured',len(rows),'frames',flush=True)
  elif 'MH3D' in t:print(t,flush=True)
 pg.on("console",log)
 state=dict(room=room,seen=[],mechanisms=[],solved=list(range(room)),films=["prologue"]+["chapter-"+str(i) for i in range(room)],advised=True,audio=False,scares=False,quality=args.quality,fpsCap=60,started=True)
 pg.add_init_script("localStorage.setItem('minh-hon-save-v2',JSON.stringify("+json.dumps(state)+"));")
 pg.add_init_script("""window.samples=[];window.phase=-1;window.__THREE_DEVTOOLS__=new EventTarget;window.__THREE_DEVTOOLS__.addEventListener('observe',e=>{
 const r=e.detail;if(!r.isWebGLRenderer)return; const render=r.render.bind(r);r.render=(s,c)=>{let main=r.domElement.parentElement?.id==='scene' && c.isPerspectiveCamera;
 if(main&&window.phase>=0&&window.phase<window.limit){const i=window.phase, fire=(type,key)=>window.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true})); if(i===6)fire('keydown','w');if(i===16){fire('keyup','w');fire('keydown','d')}if(i===26){fire('keyup','d');fire('keydown','s')}if(i===34)fire('keyup','s');}
 const t=performance.now();let v=render(s,c);if(main&&window.phase>=0&&window.phase<window.limit){window.samples.push({i:window.phase++,t:t,submit:performance.now()-t,draw:r.info.render.calls,tri:r.info.render.triangles,w:r.domElement.width,h:r.domElement.height,camera:c.position.toArray()});console.debug('BENCH_JSON '+JSON.stringify(window.samples.at(-1)));}
 return v;};});""")
 url='http://127.0.0.1:'+str(server.server_port)
 start=time.monotonic();pg.goto(url,wait_until="domcontentloaded"); pg.wait_for_function("document.querySelector('#start')&&!document.querySelector('#start').disabled")
 print('boot',round(time.monotonic()-start,2),flush=True)
 pg.locator('#start').dispatch_event("click"); print('start',pg.locator('#panel').inner_text()[:150],flush=True);pg.locator('#enter').dispatch_event("click"); print('entered',flush=True)
 pg.wait_for_function("document.querySelector('#overlay').hidden && !document.querySelector('#game').classList.contains('fallback-mode')")
 pg.evaluate("(n)=>{window.limit=n;window.phase=0;}",count); print('sampling',flush=True)
 try:pg.wait_for_function(f"window.samples.length>={count}",timeout=360000)
 except Exception:
  json.dump(dict(complete=False,frames=rows,pageErrors=errs),open(out,'w'),indent=2)
  raise
 data=pg.evaluate("window.samples");gpu=pg.evaluate("""()=>{const gl=document.querySelector('#scene canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}""")
 assert any(row['camera'][:1]!=data[0]['camera'][:1] or row['camera'][2]!=data[0]['camera'][2] for row in data),'Camera did not move!'
 dt=[b["t"]-a["t"] for a,b in zip(data[6:],data[7:])]
 def med(key):return round(statistics.median(r[key] for r in data[7:]),2)
 stat=dict(n=len(dt),maxFrameMs=round(max(dt),2),medianFrameMs=round(statistics.median(dt),2),p95FrameMs=round(sorted(dt)[math.ceil(len(dt)*.95)-1],2),medianSubmit=med('submit'),medianDraws=med('draw'),medianTriangles=med('tri'),buffer=[data[-1]['w'],data[-1]['h']],cameraTravel=[data[0]['camera'],data[-1]['camera']],gpu=gpu)
 json.dump(dict(stat=stat,frames=data,pageErrors=errs),open(out,"w"),indent=2)
 print(stat, 'errors',errs,flush=True); browser.close()
server.shutdown()
