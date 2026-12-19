"""Simulate a Pages rollout on one origin, including an existing offline install."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
from subprocess import run
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent

class Site(SimpleHTTPRequestHandler):
    current = root
    broken = False
    disconnected = False

    def __init__(self, *args):
        super().__init__(*args, directory=self.current)

    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.disconnected:
            self.close_connection = True
            return
        if self.broken and self.path.startswith('/game.min.css?'):
            self.send_error(503)
        else:
            try:
                super().do_GET()
            except (BrokenPipeError, ConnectionResetError):
                # The browser cancels parallel requests on a failed install.
                pass

    def end_headers(self):
        self.send_header("Cache-Control", "max-age=600")
        super().end_headers()

def test(browser, url, rollout):
    ctx = browser.new_context(viewport={"width":390, "height":844}, has_touch=True)
    ctx.set_default_timeout(12000)
    p = ctx.new_page()
    errors = []
    p.on("pageerror", lambda e: errors.append((Site.disconnected,Site.broken,str(e))))
    def ready(tab):
        tab.wait_for_selector('html[data-offline="ready"]')
    def data():
        return p.evaluate("localStorage['spin-square-v1']")
    def release(tab):
        return tab.get_attribute('html','data-release')
    def check_now():
        p.evaluate("window.dispatchEvent(new Event('online'))")

    legacy = os.getenv('LEGACY_SITE')
    Site.current = Path(legacy) if legacy else root
    p.goto(url)
    ready(p)
    p.tap('#skip')
    if legacy and p.locator('#arcade').count():
        p.tap('#arcade')
        p.tap('#launch')
    else:
        p.tap('#play')
    p.tap('.lever')
    p.wait_for_selector('.row')
    before = data()
    if legacy:
        Site.current = root
        # Older workers always return the old index, even for a query string.
        p.goto(url + "play.html?update=1")
        ready(p)
        assert release(p)
        p.tap('#resume')
        p.wait_for_selector('.row')
        assert before == data()
        print('Migrated previous cache', flush=True)
    first = release(p)
    other = ctx.new_page()
    other.goto(url)
    ready(other)
    other.wait_for_selector(".home")
    assert release(other) == first
    p.bring_to_front()

    Site.current = rollout
    Site.broken = True
    p.evaluate("""async () => {
      const reg = await navigator.serviceWorker.ready;
      await reg.update();
      const worker = reg.installing;
      if (worker) await new Promise(resolve => worker.addEventListener('statechange',
        () => {if (['redundant', 'activated'].includes(worker.state)) resolve()}));
    }""")
    assert not p.get_attribute('html','data-update')
    assert before == data()
    Site.broken = False
    check_now()
    p.wait_for_selector('html[data-update="ready"]')
    assert release(p)==first and p.locator('.row').count()==3
    assert before == data()
    other.bring_to_front()
    other.wait_for_selector('html[data-release]:not([data-release="'+first+'"]) .home')
    ready(other)
    second = release(other)
    assert 'test-release' in other.title()
    other.close()
    p.bring_to_front()
    p.tap('#pause')
    p.tap('#menu')
    p.wait_for_selector('html[data-release="'+second+'"] .home')
    ready(p)
    assert before==data()
    # Simulate an unreachable origin, including on WebKit where Playwright's
    # offline switch can abort a navigation before it reaches the worker.
    Site.disconnected = True
    if browser.browser_type.name == 'chromium':
        ctx.set_offline(True)
    p.goto(url + '?offline=1')
    p.reload()
    p.tap('#resume')
    p.wait_for_selector('.row')
    assert before==data() and release(p)==second
    assert not errors,errors
    ctx.close()
    Site.disconnected = False
    print(browser.browser_type.name, 'partial install, two tabs, safe activation and offline restore OK',flush=True)

with TemporaryDirectory() as tmp, ThreadingHTTPServer(("127.0.0.1",0),Site) as server, sync_playwright() as pw:
    stage = Path(tmp)/"stage"
    shutil.copytree(root,stage,ignore=shutil.ignore_patterns(".git","node_modules"))
    (stage/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
    template = stage/'template.html'
    template.write_text(template.read_text().replace('</title>',' test-release</title>'))
    run(['node','build.mjs'],cwd=stage,check=True)
    Thread(target=server.serve_forever,daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    for name in os.getenv('ENGINES','chromium').split(','):
        executable = '/usr/bin/chromium' if name=='chromium' else os.getenv('WEBKIT_PATH')
        browser = getattr(pw,name).launch(executable_path=executable)
        test(browser,url,stage)
        browser.close()
    server.shutdown()
