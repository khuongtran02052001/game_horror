"""Optional digital-output smoke: AUDIO_QA_CHROME=/path/to/chromium python qa/check-audio-output.py http://localhost:4173.
Uses the real app warning/menu/settings routes with GPU disabled for isolated audio QA.
Requires Python Playwright. Samples the game's Web Audio output bus; cannot test physical speakers.
"""
import json, os, sys
from playwright.sync_api import sync_playwright

URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4173'
METER="""(() => {
 const original=AudioNode.prototype.connect;
 window.__mhProbes=[];window.__mhShots=0;
 const start=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){
   if(!this.loop)window.__mhShots++;
   return start.apply(this,args);
 };
 AudioNode.prototype.connect=function(...args){
   const result=original.apply(this,args);
   if(args[0] instanceof AudioDestinationNode){
     const meter=this.context.createAnalyser();meter.fftSize=2048;
     original.call(this,meter); window.__mhProbes.push({meter,ctx:this.context});
   }
   return result;
 };
 window.__mhRead=()=>{
  const probe=window.__mhProbes.at(-1);
  if(!probe)return {state:'none',rms:0,peak:0};
  const {meter,ctx}=probe,a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);
  return {state:ctx.state,rms:Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length),peak:Math.max(...a.map(Math.abs))};
 };
})()"""
with sync_playwright() as p:
 opts={'headless':True,'args':['--disable-webgl','--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=user-gesture-required']}
 if os.environ.get('AUDIO_QA_CHROME'):opts['executable_path']=os.environ['AUDIO_QA_CHROME']
 browser=p.chromium.launch(**opts)
 ctx=browser.new_context();ctx.add_init_script(METER);pg=ctx.new_page();pg.goto(URL)
 button=lambda id:pg.locator('#'+id)
 qt=lambda:pg.evaluate('window.__mhRead()')
 assert button('allowAudio').is_checked() and qt()['state']=='none'
 button('ackWarning').click()
 pg.wait_for_function("window.__mhRead().state==='running' && window.__mhRead().rms>.012")
 pg.wait_for_timeout(450)
 ambient=qt();assert .01<ambient['rms']<.3
 button('menuSettings').click()
 button('sAudio').uncheck()
 pg.wait_for_function("window.__mhRead().state==='suspended'")
 saved=pg.evaluate("JSON.parse(localStorage.getItem('minh-hon-save-v2'))")
 assert saved['audio'] is False
 # Old, already-progressed v0.7.4 save. Volume did not exist yet.
 pg.evaluate('''() => {
    const s=JSON.parse(localStorage.getItem('minh-hon-save-v2'));delete s.audioVolume;
    Object.assign(s,{room:1,started:true,seen:['0:0','0:1','0:2','0:3'],solved:[0],mechanisms:[0],films:['prologue','chapter-0']});
    localStorage.setItem('minh-hon-save-v2',JSON.stringify(s));
 }''')
 pg.reload();button('titleAudio').wait_for()
 assert 'Tắt' in button('titleAudio').inner_text() and qt()['state']=='none'
 pg.wait_for_timeout(400);assert not pg.evaluate('window.__mhProbes.length')
 button('titleAudio').click()
 pg.wait_for_function("window.__mhRead().state==='running' && window.__mhRead().rms>.01")
 pg.wait_for_timeout(300)
 resumed=pg.evaluate("JSON.parse(localStorage.getItem('minh-hon-save-v2'))")
 assert resumed['room']==1 and resumed['solved']==[0] and 'chapter-0' in resumed['films'] and resumed['audio']
 delta=pg.evaluate('''()=>{const n=__mhShots;for(let i=0;i<2;i++)window.dispatchEvent(new CustomEvent('mh:encounter-reveal',{detail:{room:1}}));return __mhShots-n;}''')
 assert delta==1,delta
 button('menuSettings').click()
 button('sVolume').fill('0');pg.wait_for_timeout(500)
 assert qt()['rms']<.001
 button('sVolume').fill('80');pg.wait_for_timeout(300)
 assert qt()['rms']>.01
 sample_count=pg.evaluate('__mhShots');button('testAudio').click();assert pg.evaluate('__mhShots')==sample_count+1
 test_peaks=pg.evaluate("""async()=>{let peak=0;for(let i=0;i<16;i++){peak=Math.max(peak,__mhRead().peak);await new Promise(r=>setTimeout(r,12));}return peak;}""")
 assert test_peaks>.13
 screen={'oldChapterProgressPreserved':True,'duplicateRevealStartedShots':delta}
 if os.environ.get('AUDIO_QA_FILM'):
  # Also validate the movie's own original soundtrack takes over from walking ambience.
  button('resume').click();button('uiOnly').click();button('start').click();button('enter').click()
  button('journal').click();pg.locator('[data-film="prologue"]').click()
  movie=pg.locator('#film video')
  pg.wait_for_function("document.querySelector('#film video')?.currentTime > 0.5")
  assert movie.evaluate("v=>!v.muted && v.volume>0 && v.videoWidth>0")
  foley=movie.evaluate('''async v=>{
    const output=v.captureStream();if(!output.getAudioTracks().length)return 0;
    const c=new AudioContext();await c.resume();const m=c.createAnalyser();
    c.createMediaStreamSource(output).connect(m);let peak=0;
    const a=new Float32Array(m.fftSize);for(let i=0;i<25;i++){
     await new Promise(r=>setTimeout(r,30));m.getFloatTimeDomainData(a);
     peak=Math.max(peak,Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length));
    }await c.close();return peak;
  }''')
  assert foley>.004,foley
  screen['movieDecodedTrackMaxRms']=round(foley,4)
  assert qt()['rms']<.001
  button('filmSkip').click()
  pg.wait_for_function("window.__mhRead().rms>.01")
  screen['movieWithOwnFoley']='playing; environment ducked below .001 RMS; restored on skip'
 print(json.dumps({**screen,'cleanStartBeforeGesture':'no context','freshWarning':ambient,'muted':'suspended','preservedMuteAfterReload':True,'oldSaveMenuUnmute':'running','volumeZero':'<0.001 RMS','testSoundPeak':round(test_peaks,4)},indent=2))
 browser.close()
