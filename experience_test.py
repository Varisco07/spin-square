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
    browser = pw.chromium.launch(executable_path=__import__("os").getenv("CHROMIUM","/usr/bin/chromium"))
    context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True)
    context.set_default_timeout(6000)
    errors = []
    def open_game():
        page = context.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        page.wait_for_selector('html[data-offline="ready"]')
        return page
    def state():
        return p.evaluate("JSON.parse(localStorage['spin-square-v1'])")
    p=open_game()
    p.wait_for_selector("#skip")
    assert "Tira la leva" in p.inner_text(".tutorial")
    assert state()["arcade"]["s"]["games"]==0 and state()["arcade"]["g"] is None
    p.wait_for_timeout(1100)
    p.screenshot(path="/tmp/Tutorial.png")
    p.tap("#legend")
    assert p.locator(".symbolValue").count()==7
    p.tap("#back")
    p.tap("#speed")
    for turn in range(2):
        p.wait_for_selector(".lever.live")
        assert p.locator(".steps .done").count()==turn
        assert p.evaluate("getComputedStyle(document.querySelector('.stick')).animationName")=="teachPull"
        p.tap(".lever")
        p.wait_for_selector('.row')
        assert p.locator(".guided").count()==1 and p.locator(".row:disabled").count()==2
        assert p.locator(".target").count()==3
        p.locator(".row").nth(1).tap()
    p.tap(".lever")
    for i,score in enumerate(["200","3600","120"]):
        p.locator(".row").nth(i).hover()
        assert score in p.inner_text(".hint").replace(".", "")
    p.locator(".row").nth(1).click()
    p.wait_for_selector("#more")
    for i,score in enumerate(["200","3600","120"]):
        p.locator(".lessonRows button").nth(i).tap()
        assert score in p.inner_text(".lessonMath").replace(".", "")
    p.locator(".lessonRows button").nth(1).tap()
    p.wait_for_timeout(300)
    p.screenshot(path="/tmp/result.png")
    p.tap("#more")
    p.wait_for_timeout(300)
    p.screenshot(path="/tmp/rules.png")
    p.tap("#finish")
    p.wait_for_selector("#play")
    assert state()["arcade"]["s"]["games"]==0 and state()["progress"]["balance"]==0
    p.reload()
    p.wait_for_selector("#play")
    assert not p.locator("#skip").count()
    def check_home():
        assert p.locator('.home button').count()==8
        assert p.locator('.home .mode').count()==2
        assert p.evaluate("Array.from(document.querySelectorAll('.mode')).every((b,i,a)=>!i || b.offsetTop >= a[i-1].offsetTop+a[i-1].offsetHeight)")
    check_home()
    p.tap('#play')
    p.tap('.lever')
    assert p.is_disabled('#speed')
    p.wait_for_selector('.row')
    before=state()
    p.tap('#pause')
    p.tap('#settings')
    p.tap('#tutorial')
    for _ in range(3):
        p.tap('.lever')
        p.locator('.row').nth(1).tap()
    p.locator("#speed",has_text="Salta").wait_for()
    p.tap('#speed')
    p.tap('#finish')
    p.wait_for_selector('#resume')
    assert state()==before
    p.tap('#resume')
    p.tap('#pause')
    p.tap('#menu')
    p.tap('#palette')
    assert p.locator('.styleCard').count() == 7
    p.tap('#back')
    p.tap('#resume')
    p.tap('#pause')
    p.tap('#restart')
    p.tap('#back')
    assert state()==before
    p.tap('#settings')
    with p.expect_download() as download:
        p.tap('#exportData')
    data=download.value.path()
    p.tap('#left')
    with p.expect_file_chooser() as picker:
        p.tap('#importData')
    picker.value.set_files(data)
    with p.expect_navigation():
        p.tap('#yes')
    assert state()==before
    p.tap('#resume')
    p.wait_for_selector('.row')
    assert state()==before
    p.tap('#pause')
    p.tap('#menu')
    for w,h in [(320,568),(375,667),(390,844),(430,932),(768,1024),(1366,768),(844,390)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(300)
        check_home()
        assert p.evaluate("Array.from(document.querySelectorAll('button')).every(b=>{let r=b.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})"),(w,h)
    p.tap('#resume')
    p.tap('#pause')
    p.tap('#restart')
    p.tap('#yes')
    assert state()["arcade"]['s']['games']==before["arcade"]['s']['games']+1
    assert state()["arcade"]['g']['phase']=='ready'
    assert not errors,errors
    browser.close()
    print("Tutorial, skip, export, restore and saved menu OK")
