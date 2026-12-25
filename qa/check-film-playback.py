"""Exercise film clock, accessibility route, recovery and return-to-game in the
real app UI. Isolated browser profile; no credentials/user saves. Ex:
MOVIE_QA_CHROME=/usr/bin/chromium python qa/check-film-playback.py http://localhost:5173
Requires Playwright. GPU is deliberately disabled to test video independent of 3D.
"""
import json,os,sys
from playwright.sync_api import sync_playwright
url=sys.argv[1];opts=dict(headless=True,args=['--disable-webgl','--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=user-gesture-required'])
if os.getenv('MOVIE_QA_CHROME'):opts['executable_path']=os.environ['MOVIE_QA_CHROME']
with sync_playwright() as p:
 browser=p.chromium.launch(**opts);pg=browser.new_page();console=[];pg.on('pageerror',lambda e:console.append(str(e)))
 pg.goto(url);pg.locator('#allowAudio').uncheck();pg.locator('#ackWarning').click();pg.locator('#uiOnly').click();pg.locator('#start').click()
 v=pg.locator('#storyMovie');pg.wait_for_function("document.querySelector('#storyMovie')?.currentTime>.15")
 clock=lambda:v.evaluate('v=>v.currentTime')
 assert v.evaluate("v=>v.muted&&v.videoWidth===864&&v.readyState>=2"), 'video did not decode automatically from Chơi mới'
 pg.locator('#filmPause').click();a=clock();pg.wait_for_timeout(450);assert abs(clock()-a)<.04
 pg.locator('#filmNext').click();pg.wait_for_function("Math.abs(document.querySelector('#storyMovie').currentTime-6)<.09")
 assert 'Hãy trở về' in pg.locator('#filmSubtitle').inner_text()
 pg.locator('#filmPause').click();pg.wait_for_function("document.querySelector('#storyMovie').currentTime>6.25")
 pg.locator('#filmSkip').click();pg.locator('#enter').click();assert pg.locator('#storyMovie').count()==0
 assert pg.evaluate("'prologue'===JSON.parse(localStorage.getItem('minh-hon-save-v2')).films[0]")
 pg.evaluate("""()=>{const k='minh-hon-save-v2',s=JSON.parse(localStorage.getItem(k));s.advised=true;s.started=true;s.room=2;s.solved=[0,1,2];s.mechanisms=[0,1,2];s.scares=false;s.films=['prologue','chapter-0','chapter-1','chapter-2'];localStorage.setItem(k,JSON.stringify(s));}""")
 pg.reload();pg.locator('#replayOpening').wait_for();before=pg.evaluate("localStorage.getItem('minh-hon-save-v2')");pg.locator('#replayOpening').click()
 pg.wait_for_function("document.querySelector('#storyMovie')?.currentTime>.15");pg.locator('#filmSkip').click();pg.locator('#replayOpening').wait_for()
 assert before==pg.evaluate("localStorage.getItem('minh-hon-save-v2')"), 'title replay altered an old save'
 pg.locator('#uiOnly').click();pg.locator('#start').click();pg.locator('#enter').click();pg.locator('#journal').click();pg.locator('[data-film="chapter-2"]').click()
 pg.wait_for_function("document.querySelector('#storyMovie')?.currentTime>.12")
 safe=v.evaluate("v=>({src:v.currentSrc,duration:v.duration})");assert safe['src'].endswith('/chapter-2-gentle.webm');assert abs(safe['duration']-23)<.12
 pg.locator('#filmSkip').click()
 pg.route('**/films/prologue.webm', lambda route:route.abort())
 pg.locator('[data-film="prologue"]').click();pg.wait_for_function("!document.querySelector('#storyMovie')&&document.querySelector('#filmMode').textContent.includes('dự phòng')")
 pg.locator('#filmSkip').click();assert pg.locator('[data-film="prologue"]').is_visible()
 assert not console,console
 print(json.dumps({'autoplayFromNewGame':True,'muteHonored':True,'pauseClockStable':True,'pausedNextShot':6,'skipReturnsToGame':True,'menuReplayPreservesSaveBytes':True,'oldSaveSafeCutDuration':safe['duration'],'decodeFailureFallback':'recoverable; exited to journal','uncaughtErrors':console},ensure_ascii=False,indent=2))
 browser.close()
