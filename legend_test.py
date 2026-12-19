"""Integration checks with a temporary loopback origin and a clean browser profile."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=Path(__file__).parent)) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    p=browser.new_page(viewport={"width":390,"height":844},has_touch=True,reduced_motion="reduce")
    p.set_default_timeout(6000)
    p.goto(url)
    p.tap("#skip")
    p.tap("#play")
    p.evaluate("""() => {
      const d=JSON.parse(localStorage['spin-square-v1']);
      Object.assign(d.arcade.g,{phase:'choose',n:11,reels:[6,6,6,1,1,1,0,0,0]});
      localStorage['spin-square-v1']=JSON.stringify(d)
    }""")
    p.reload()
    p.tap("#resume")
    assert p.locator("#legend b").all_text_contents()==["500","300","200","150","120","110","100"]
    p.screenshot(path="/workspace/Legenda.png")
    p.tap("#legend")
    assert p.locator(".symbolValue").count()==7
    assert p.locator(".symbolValue span").all_text_contents()[3:5]==["Quadrifoglio","Stella"]
    p.screenshot(path="/workspace/Valori.png")
    p.tap("#back")
    for w,h in [(320,568),(390,844),(844,390),(1366,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        for left in [False, True]:
            p.evaluate('v=>document.body.classList.toggle("left",v)',left)
            legend=p.locator("#legend").bounding_box()
            assert 0<=legend['x'] and legend['x']+legend['width']<=w,(w,left,legend)
            assert p.evaluate("document.querySelector('#legend').scrollHeight<=document.querySelector('#legend').clientHeight+1"), (w,left)
    p.locator(".row").first.tap()
    p.wait_for_selector(".lever.live")
    assert p.locator('.board .cell img').first.get_attribute('src')=='a/31.webp'
    browser.close()
    print("Legend, left hand and red seven OK")
