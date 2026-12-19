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
    for reduced in (False, True):
        page=browser.new_page(has_touch=True,viewport={"width":390,"height":844},reduced_motion="reduce" if reduced else "no-preference")
        page.set_default_timeout(6000)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("console",lambda msg:errors.append((msg.text,msg.location)) if msg.type=="error" else None)
        page.goto(url)
        if not reduced:
            page.wait_for_timeout(210)
            assert page.locator("#intro").is_visible()
            page.screenshot(path="/workspace/Avvio.png")
        else:
            assert not page.locator("#intro").is_visible()
        page.wait_for_selector("#intro",state="hidden")
        page.tap("#skip")
        page.tap("#play")
        page.tap("#pause")
        page.tap("#settings")
        page.tap("#privacy")
        assert "GitHub Pages" in page.inner_text("article")
        page.tap("#back")
        page.tap("#lang")
        page.tap("#privacy")
        assert "On your device" in page.inner_text("article")
        page.wait_for_selector('html[data-offline="ready"]')
        page.context.set_offline(True)
        page.goto(url+"privacy.html")
        assert "GitHub Pages" in page.inner_text("body")
        assert not errors,errors
        page.close()
    browser.close()
    print("Intro, reduced motion, IT/EN privacy, CSP and offline policy OK")
