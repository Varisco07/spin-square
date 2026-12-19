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
    def fixture(rows, lives):
        p.evaluate("""([rows,lives])=>{
          const db=JSON.parse(localStorage['spin-square-v1']);
          Object.assign(db.arcade.g,{rows,lives,phase:'full'});
          localStorage['spin-square-v1']=JSON.stringify(db);
        }""", [rows, lives])
        p.reload()
        p.tap('#resume')
    p = open_game()
    p.tap('#skip')
    p.tap('#play')
    p.tap('#pause')
    p.tap('#settings')
    p.tap('#left')
    p.tap("#rules")
    p.tap("#example")
    assert state()["arcade"]["s"]["total"] == 0
    p.tap("#forward")
    assert "Colonna" in p.inner_text("#detail")
    p.tap("#back")
    p.tap("#back")
    assert "disponibile" in p.inner_text("#offlineInfo")
    p.tap('#back')
    p.tap('#resume')
    assert p.locator('.lever').bounding_box()['x'] < 90
    p.keyboard.press('Space')
    p.wait_for_selector('.row')
    before = state()
    p.close()
    context.set_offline(True)
    p = open_game()
    p.tap('#resume')
    assert state() == before
    p.keyboard.press('2')
    p.wait_for_selector('.board .cell img')
    assert state()["arcade"]['g']['rows'][1] == before["arcade"]['g']['reels'][3:6]
    p.keyboard.press('Escape')
    p.tap('#settings')
    p.tap('#reduce')
    p.tap('#back')
    p.tap('#resume')
    fixture([[0,1,0],[1,1,1],[2,1,3]], 1)
    p.locator(".tag span",has_text="2").wait_for()
    p.tap('#pause')
    p.tap('#menu');p.tap('#stats');p.tap('#review')
    assert "3600" in p.inner_text("body").replace(".", ""), p.inner_text("body")
    assert p.locator('.hit').count() == 3
    p.tap('#forward')
    assert 'Colonna' in p.inner_text('#detail')
    p.tap('#forward')
    assert p.locator('.hit').count() == 5
    p.screenshot(path='/tmp/last-square.png')
    p.tap('#back');p.tap('#back')
    p.tap('#resume')
    assert state()["arcade"]['g']['score'] == 3600
    fixture([[0,1,2],[1,2,3],[3,0,1]],1)
    p.wait_for_selector('.bestSquare')
    assert p.locator('.bestSquare .cell').count() == 9
    assert p.locator('.bestSquare .hit').count() == 5
    assert "3600" in p.inner_text(".bestSquare").replace(".", "")
    p.tap('#again')
    stale = open_game()
    p.tap('.lever')
    p.wait_for_selector('.row')
    chosen = state()
    with stale.expect_navigation():
        stale.click('#resume')
    assert state() == chosen
    stale.close()
    p.reload()
    p.tap('#resume')
    assert state() == chosen
    assert p.evaluate("Array.from(document.images).every(i=>i.naturalWidth>0)")
    assert not errors, errors
    browser.close()
    server.shutdown()
    print('Offline reopen, controls, review, game over and stale tab OK')
