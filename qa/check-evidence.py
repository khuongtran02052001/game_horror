"""Optional evidence colour/layout smoke through the player UI (no GPU required).
Start npm run dev. Install Playwright for Python and a Chromium browser, then run:
python qa/check-evidence.py http://localhost:5173 --chromium /path/to/chromium
An isolated browser context contains only a generated chapter II QA save.
"""
import argparse
import json
from playwright.sync_api import sync_playwright

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium',help='Executable path; omit to use Playwright Chromium')
    parser.add_argument('--screenshot')
    args=parser.parse_args()
    with sync_playwright() as runtime:
        browser=runtime.chromium.launch(executable_path=args.chromium,headless=True,args=['--disable-webgl'])
        page=browser.new_page(viewport={'width':860,'height':760})
        page.set_default_timeout(30000)
        page.add_init_script("""localStorage.setItem('minh-hon-save-v2',JSON.stringify({room:1,solved:[0],mechanisms:[0],seen:[],films:['prologue','chapter-0'],audio:false,started:true,advised:true}));""")
        page.goto(args.url)
        for selector in ['#uiOnly','#start','#enter','#objects','[data-obj="0"]']:
            page.locator(selector).click()
        for width,height in [(860,760),(360,640)]:
            page.set_viewport_size({'width':width,'height':height})
            page.evaluate('document.fonts.ready')
            for enlarged in (False,True):
                if enlarged:page.locator('#zoomPaper').click()
                val=page.locator('.evidence-copy').evaluate("""el=>({color:getComputedStyle(el).color, size:parseFloat(getComputedStyle(el).fontSize),paper:getComputedStyle(el.parentElement).backgroundColor,overflow:el.scrollWidth>el.clientWidth+1||document.getElementById('panel').scrollWidth>document.getElementById('panel').clientWidth+1,seen:JSON.parse(localStorage.getItem('minh-hon-save-v2')).seen})""")
                print(width,enlarged,json.dumps(val,ensure_ascii=False))
                assert val['color']=='rgb(52, 39, 31)' and val['paper']=='rgb(203, 180, 137)'
                assert val['size'] >= (23 if enlarged else 18)
                assert not val['overflow'] and '1:0' in val['seen']
                if args.screenshot and width==860 and not enlarged:
                    page.screenshot(path=args.screenshot,animations='disabled')
                if enlarged:page.locator('#zoomPaper').click()
        page.locator('#return').click()
        assert page.locator('#overlay').is_hidden()
        browser.close()

if __name__=='__main__':main()
