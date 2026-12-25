"""Optional end-to-end: pip install playwright, serve an npm build, then:
python scripts/smoke-encounter.py http://127.0.0.1:4173 --chromium /usr/bin/chromium
Add --ui-only to exercise the explicit fallback route with WebGL disabled.
This test creates an isolated temporary profile, uses only normal UI actions,
and observes the same media/SFX event used by the game, not a debug trigger.
"""
import argparse, json
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser()
a.add_argument('url');a.add_argument('--chromium');a.add_argument('--decode-failure',action='store_true');a.add_argument('--no-scares',action='store_true');a.add_argument('--ui-only',action='store_true');a.add_argument('--timeout',type=int,default=180)
args=a.parse_args()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox',*(['--disable-webgl'] if args.ui_only else ['--use-angle=swiftshader','--enable-unsafe-swiftshader'])])
    context=browser.new_context(viewport={'width':720,'height':480},reduced_motion='no-preference')
    page=context.new_page();page.set_default_timeout(args.timeout*1000)
    page.add_init_script("""window.reveals=[];window.addEventListener('mh:encounter-reveal',e=>{
      const m=[...document.querySelectorAll('.memory-fragment')].find(x=>x.getClientRects().length&&getComputedStyle(x).opacity!=='0');
      window.reveals.push({room:e.detail.room,tag:m?.tagName,decoded:m?.videoWidth||m?.naturalWidth,hidden:document.hidden,overlay:!document.querySelector('#overlay').hidden});});""")
    if args.decode_failure:page.route('**/encounters/mai-door.webm',lambda route: route.abort())
    page.goto(args.url)
    if args.no_scares:page.locator('#allowScares').uncheck()
    page.locator('#ackWarning').click()
    if args.ui_only:page.locator('#uiOnly').click()
    page.locator('#start').click();page.locator('#filmSkip').click();page.locator('#enter').click()
    page.locator('#objects').click();page.locator('[data-obj="0"]').click()
    if not args.ui_only:page.locator('#assistedRead').click()
    page.wait_for_timeout(1300);assert not page.evaluate('window.reveals'), 'scare leaked onto document'
    page.locator('#return').click()
    if args.no_scares:
        page.wait_for_timeout(8500);assert not page.evaluate('window.reveals');assert not page.locator('.memory-fragment:visible').count();print('Opt-out respected');browser.close();raise SystemExit(0)
    page.wait_for_function('window.reveals.length === 1')
    hit=page.evaluate('window.reveals[0]');assert hit['room']==0 and hit['tag'] in ('IMG','VIDEO') and hit['decoded']>=512 and not hit['overlay'] and not hit['hidden'],hit
    if args.decode_failure:assert hit['tag']=='IMG',hit
    page.wait_for_timeout(1800)
    assert not page.locator('.memory-fragment:visible').count()
    print(json.dumps({'mode':'explicit UI fallback' if args.ui_only else '3D assisted clue','firstReveal':hit,'count':page.evaluate('window.reveals.length')}))
    browser.close()
