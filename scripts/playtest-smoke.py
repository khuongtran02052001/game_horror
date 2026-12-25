"""Isolated first-play session; no debug/gallery route, save injection or forced encounter.

pip install playwright  # no playwright browsers needed with a portable or --chromium
python scripts/playtest-smoke.py --portable path/to/MinhHon.exe --out out/playtest
python scripts/playtest-smoke.py --chromium path/to/chrome --url http://127.0.0.1:4173 --out out/playtest
Also supports an official Electron runtime with --app pointing to a staged desktop app.
"""
from __future__ import annotations
import argparse, base64, contextlib, json, os, pathlib, platform, shutil, subprocess, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright

PROBE = """
(() => {
 if(window.__mhPlaytest)return;
 const q=window.__mhPlaytest={contexts:[], maxRms:0, maxPeak:0, encounters:[], samples:0};const taps=[];const starts=[];const startSource=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){if(!this.loop){starts.push({t:performance.now(),duration:this.buffer?.duration});if(starts.length>160)starts.shift();}return startSource.apply(this,args);};
 const connect=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(target,...args){
  const result=connect.call(this,target,...args);
  if(target instanceof AudioDestinationNode){
   const probe=this.context.createAnalyser();probe.fftSize=1024;connect.call(this,probe);
   taps.push(probe);q.contexts.push(this.context);
  }
  return result;
 };
 setInterval(()=>{for(const t of taps){const arr=new Float32Array(t.fftSize);t.getFloatTimeDomainData(arr);
  let sum=0,pk=0;for(const x of arr){sum+=x*x;pk=Math.max(pk,Math.abs(x))};q.maxRms=Math.max(q.maxRms,Math.sqrt(sum/arr.length));q.maxPeak=Math.max(q.maxPeak,pk);q.samples++;
 }},75);
 window.addEventListener('mh:encounter-reveal', ev=>{
  const snap={time:performance.now(),room:ev.detail?.room,url:location.href,hidden:document.hidden,
   overlayHidden:document.querySelector('#overlay')?.hidden,filmHidden:document.querySelector('#film')?.hidden,
   fallbackHidden:document.querySelector('#fallback')?.hidden,
   fragment:[...document.querySelectorAll('.memory-fragment')].filter(x=>!x.hidden&&getComputedStyle(x).display!=='none'&&getComputedStyle(x).opacity!=='0'&&x.getBoundingClientRect().width>0).map(x=>({tag:x.tagName,source:x.currentSrc||x.src,width:x.videoWidth||x.naturalWidth||0,time:x.currentTime||0})),capture:''};
  const film=[...document.querySelectorAll('video.memory-fragment')].find(v=>!v.hidden&&getComputedStyle(v).opacity!=='0');
  if(film&&film.requestVideoFrameCallback)film.requestVideoFrameCallback((now,meta)=>{snap.followingFrame={time:meta.mediaTime,frames:meta.presentedFrames,width:meta.width};});
  q.encounters.push(snap);queueMicrotask(()=>{
   const hit=starts.at(-1);snap.impactAudioDeltaMs=hit?Math.round(100*(hit.t-snap.time))/100:null;snap.impactAudioDuration=hit?.duration??null;
  });
  const capture=src=>{try{const can=document.createElement('canvas');can.width=384;can.height=216;can.getContext('2d').drawImage(src,0,0,384,216);snap.capture=can.toDataURL('image/jpeg',.86);}catch{}};
  const shown=[...document.querySelectorAll('.memory-fragment')].find(x=>!x.hidden&&getComputedStyle(x).display!=='none'&&getComputedStyle(x).opacity!=='0');
  // Capture decoded media before a very slow software frame can outlast it.
  if(shown)capture(shown);else requestAnimationFrame(()=>requestAnimationFrame(()=>capture(document.querySelector('#scene canvas'))));
 });
})();
"""

def ui(page, selector):
    # Keyboard activation also works while the game has a pointer lock; no direct
    # handler calls, DOM click injection or state writes.
    button=page.locator(selector).first; button.wait_for(state="visible")
    button.focus(); button.press("Enter")

def wait(page, expr, timeout=60000):
    # Playwright wait_for_function internally uses eval, which the packaged
    # app's CSP correctly forbids. Poll through CDP's read-only evaluate instead.
    end=time.monotonic()+timeout/1000
    while time.monotonic()<end:
        if page.evaluate(expr):return
        page.wait_for_timeout(200)
    raise TimeoutError('Predicate timed out: '+expr)

def sample_video(page):
    return page.evaluate("""()=>{const v=document.querySelector('#film video');if(!v||v.readyState<2)return null;
      const c=document.createElement('canvas');c.width=48;c.height=24;const g=c.getContext('2d');g.drawImage(v,0,0,48,24);
      const pix=g.getImageData(0,0,48,24).data;return {src:v.currentSrc,position:v.currentTime,width:v.videoWidth,height:v.videoHeight,
       presented:v.getVideoPlaybackQuality().totalVideoFrames, pixels:Array.from(pix).filter((v,i)=>i%4!==3)};}""")

def active_video(page,expected):
    wait(page,"(()=>{const v=document.querySelector('#film video');return v&&!v.paused&&v.currentTime>.12&&v.readyState>=2})()")
    a=sample_video(page);page.wait_for_timeout(700);b=sample_video(page)
    assert b and a and expected in b['src'] and b['width']>=320 and b['presented']>a['presented'] and b['position']>a['position'], (a and a['src'], b and b['src'])
    rgb=sum(abs(x-y) for x,y in zip(a['pixels'],b['pixels']))
    assert rgb>100, "video clock advances but decoded imagery appears unchanged"
    return {k:b[k] for k in ('src','width','height','position','presented')} | {'frameDelta':b['presented']-a['presented'],'sampledRGBDifference':rgb}

def play(page,args,r):
    """First run, first porch clue, normal encounter, puzzle → second-room ledger."""
    step=lambda name:print('Playtest:',name,flush=True)
    page.set_default_timeout(35000);page.set_default_navigation_timeout(160000)
    if args.url:
        page.add_init_script(PROBE);page.goto(args.url,wait_until='domcontentloaded')
    else:
        # Attach before the first user gesture. A reload would start two parallel
        # model loads and would no longer be the actual first launch.
        page.wait_for_load_state('domcontentloaded');page.add_init_script(PROBE);page.evaluate(PROBE)
    wait(page,"!!document.querySelector('#allowAudio')",120000)
    r['defaults']=page.evaluate("()=>({audio:allowAudio.checked,scares:allowScares.checked,reduce:allowMotion.checked,existingProgress:JSON.parse(localStorage.getItem('minh-hon-save-v2'))?.started??false})")
    assert r['defaults']==dict(audio=True,scares=True,reduce=False,existingProgress=False),r['defaults']
    step('warning (clean profile)');ui(page,'#ackWarning')
    wait(page,"document.querySelector('#start')?.disabled===false",180000)
    r['renderer']=page.locator('#loadStatus').inner_text()
    assert '3D' in r['renderer'] and page.locator('#fallback').is_hidden()
    r['gl']=page.evaluate("""()=>{let g=document.querySelector('#scene canvas').getContext('webgl2');return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}""")
    step('start, visible prologue');ui(page,'#start')
    r['prologue']=active_video(page,'prologue.webm');ui(page,'#filmPause');page.screenshot(path=args.out/'prologue.jpg',type='jpeg',quality=80,timeout=30000)
    r['audio']=page.evaluate("()=>({states:__mhPlaytest.contexts.map(c=>c.state),rms:__mhPlaytest.maxRms,peak:__mhPlaytest.maxPeak,samples:__mhPlaytest.samples})")
    assert 'running' in r['audio']['states'] and r['audio']['rms']>.0005,r['audio']
    ui(page,'#filmSkip');ui(page,'#enter');assert page.locator('#overlay').is_hidden() and page.locator('#scene canvas').first.is_visible()
    step('read newly found invitation via in-game accessibility menu')
    ui(page,'#objects');ui(page,'[data-obj="0"]');ui(page,'#assistedRead')
    assert 'Tấm thiệp đỏ' in page.locator('#evidencePaper').inner_text()
    ui(page,'#return');page.keyboard.press('F2')
    step('explore porch without gallery, debug commands or save edits')
    deadline=time.monotonic()+115;turn=0
    while time.monotonic()<deadline and not page.evaluate('!!__mhPlaytest.encounters.length'):
        key=('w','d','s','a')[turn%4];page.keyboard.down(key);page.wait_for_timeout(800);page.keyboard.up(key)
        # Small genuine look inputs (never synthesize a game event).
        width=page.evaluate('innerWidth');height=page.evaluate('innerHeight')
        page.mouse.move(width*.5+(45 if turn%2 else -45),height*.52,steps=2);turn+=1
    if not page.evaluate('!!__mhPlaytest.encounters.length'):
        r['noEncounterState']=page.evaluate("()=>({hidden:document.hidden,stats:renderStats.innerText,overlay:!overlay.hidden,film:!film.hidden,view:panel.className,clue:count.textContent,media:[...document.querySelectorAll('.memory-fragment')].map(v=>({source:v.currentSrc||v.src,ready:v.readyState,error:v.error?.message,hidden:v.hidden}))})")
        raise AssertionError('No visible reveal during normal active exploration: '+str(r['noEncounterState']))
    page.wait_for_timeout(300)
    ev=page.evaluate("__mhPlaytest.encounters[0]");data=ev.pop('capture','')
    assert ev['room']==0 and not ev['hidden'] and ev['overlayHidden'] and ev['filmHidden'] and ev['fallbackHidden'],ev
    if data.startswith('data:image/jpeg;base64,'):(args.out/'encounter.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
    assert ev['fragment'] and ev['fragment'][0]['width']>0,'No rendered porch memory was visible at impact'
    assert ev.get('impactAudioDeltaMs') is not None and abs(ev['impactAudioDeltaMs'])<55,('Visual reveal lacked a synchronized audio source',ev)
    r['encounter']=ev;r['statsAtPlay']=page.locator('#renderStats').inner_text()
    step('finish chapter with actual evidence, lock and deduction')
    for index in (1,2,3):
        ui(page,'#objects');ui(page,f'[data-obj="{index}"]');ui(page,'#assistedRead');ui(page,'#return')
    ui(page,'#objects');ui(page,'[data-obj="-1"]')
    for digit in '729':ui(page,f'[data-val="{digit}"]')
    ui(page,'#check');ui(page,'[data-deduction="1"]')
    r['chapterCut']=active_video(page,'chapter-0.webm');ui(page,'#filmSkip')
    ui(page,'#advance');ui(page,'#enter');ui(page,'#objects');ui(page,'[data-obj="0"]');ui(page,'#assistedRead')
    r['ledger']=page.locator('#evidencePaper').evaluate("""n=>({title:n.querySelector('strong').innerText,body:n.querySelector('p').innerText,
      ink:getComputedStyle(n.querySelector('p')).color,paper:getComputedStyle(n).getPropertyValue('--leaf')})""")
    assert 'Trang sổ lệ' in r['ledger']['title'] and 'chén trà' in r['ledger']['body'];assert r['ledger']['ink'] not in ['rgb(255, 255, 255)','rgb(250, 250, 250)'],r['ledger']
    page.locator('#evidencePaper').screenshot(path=args.out/'ledger.jpg',type='jpeg',quality=90,timeout=30000)
    r['save']=page.evaluate("()=>{let s=JSON.parse(localStorage.getItem('minh-hon-save-v2'));return {room:s.room,seen:s.seen,solved:s.solved,films:s.films,audio:s.audio}}")
    assert r['save']['room']==1 and '1:0' in r['save']['seen'] and 0 in r['save']['solved'];step('PASS')

@contextlib.contextmanager
def launch(args,pw):
    flags=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] if args.software else []
    if os.name!='nt':flags+=['--no-sandbox','--disable-dev-shm-usage']
    if args.portable:
        with tempfile.TemporaryDirectory(prefix='minhhon-test-profile-',ignore_cleanup_errors=True) as profile:
            cmd=[str(args.portable.resolve()),*flags,'--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile]
            if args.headless:cmd+=['--headless','--ozone-platform=headless']
            if args.app:cmd+=[str(args.app.resolve())]
            with (args.out/'desktop.log').open('w') as log:
                env=os.environ.copy();env.update({'XDG_CACHE_HOME':profile,'XDG_RUNTIME_DIR':profile}) if os.name!='nt' else None
                process=subprocess.Popen(cmd,stdout=log,stderr=log,env=env)
                try:
                    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}));end=time.monotonic()+45;url=None
                    while time.monotonic()<end:
                        if process.poll() is not None:raise RuntimeError('Desktop exited before connecting; see desktop.log.')
                        try:
                            port=(pathlib.Path(profile)/'DevToolsActivePort').read_text().splitlines()[0];url='http://127.0.0.1:'+str(int(port))
                            pages=json.load(opener.open(url+'/json/list',timeout=1))
                            if any(x.get('url','').startswith('minhhon://game') for x in pages):break
                        except (OSError, ValueError, IndexError):pass
                        time.sleep(.15)
                    else:raise RuntimeError('Desktop did not offer game page on loopback.')
                    b=pw.chromium.connect_over_cdp(url);page=next(pg for c in b.contexts for pg in c.pages if pg.url.startswith('minhhon://game'))
                    # Log warnings separately: the GPU/software environment is not a Windows FPS benchmark.
                    yield b,page
                finally:
                    renderer_log=pathlib.Path(profile)/'minh-hon-render.log'
                    if renderer_log.exists():shutil.copyfile(renderer_log,args.out/'game.log')
                    if process.poll() is None:process.terminate()
                    try:process.wait(timeout=8)
                    except subprocess.TimeoutExpired:process.kill();process.wait()
    else:
        b=pw.chromium.launch(executable_path=str(args.chromium.resolve()),headless=True,args=flags)
        try:yield b,b.new_page()
        finally:b.close()

def main():
    parser=argparse.ArgumentParser(description=__doc__);sources=parser.add_mutually_exclusive_group(required=True)
    sources.add_argument('--portable',type=pathlib.Path);sources.add_argument('--chromium',type=pathlib.Path)
    parser.add_argument('--url');parser.add_argument('--app',type=pathlib.Path);parser.add_argument('--headless',action='store_true')
    parser.add_argument('--software',action='store_true',help='Use software GPU; results are not native GPU performance.')
    parser.add_argument('--out',type=pathlib.Path,default=pathlib.Path('out/playtest'))
    parser.add_argument('--width',type=int,default=640);parser.add_argument('--height',type=int,default=400)
    args=parser.parse_args();args.out=args.out.resolve();args.out.mkdir(parents=True,exist_ok=True)
    if bool(args.url)!=bool(args.chromium):parser.error('--url is for the Chromium target only')
    result={'platform':platform.platform(),'software':args.software,'viewport':[args.width,args.height],'errors':[],'badResponses':[],'console':[],'pass':False}
    started=time.monotonic()
    try:
        with sync_playwright() as p,launch(args,p) as (browser,page):
            result['version']=browser.version;page.set_viewport_size({'width':args.width,'height':args.height})
            page.on('pageerror',lambda e:result['errors'].append(str(e)))
            page.on('console',lambda m:result['console'].append(m.text[:300]) if ('MH3D' in m.text or m.type=='error') and len(result['console'])<100 else None)
            page.on('response',lambda r:result['badResponses'].append([r.status,r.url]) if r.status>=400 else None)
            play(page,args,result);assert not result['errors'],result['errors'];assert not result['badResponses'],result['badResponses']
            result['pass']=True
    finally:
        result['seconds']=round(time.monotonic()-started,1);(args.out/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
if __name__=='__main__':main()
